from mcp_server import mcp_lifespan, mount_mcp
import logging
from pathlib import Path
import uuid
from typing import Literal, get_args
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import func
from sqlalchemy.orm import Session
from config import settings
from db import Base, engine, get_db
from models import User, Restaurant, Dish
from auth import hash_pw, check_pw, make_token, current_user
from commerce import ALLERGEN_TAGS, canonical_allergens
import re

logging.basicConfig(level=getattr(logging, settings.log_level, logging.INFO), force=True)
Base.metadata.create_all(engine)
# Seed an empty database on startup so a fresh Postgres, or a reset SQLite file on redeploy,
# comes up already populated. Idempotent and non-destructive: a seeded DB is left untouched.
from seed import ensure_seeded
ensure_seeded()
app = FastAPI(title="Twiggy Commerce API", lifespan=mcp_lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

if settings.jwt_secret in ("", "change-me"):
    logging.getLogger("twiggy").critical(
        "JWT_SECRET is unset or still the default 'change-me'. Anyone could forge a login. "
        "Set a long random JWT_SECRET in the environment before serving real users.")

Diet = Literal["veg", "jain", "eggetarian", "nonveg"]
DIETS = list(get_args(Diet))
UI_CSP = (
    "default-src 'self'; connect-src 'self'; img-src 'self' data:; "
    "style-src 'self'; script-src 'self'; frame-ancestors 'none'"
)


@app.middleware("http")
async def ui_security_headers(request: Request, call_next):
    resp = await call_next(request)
    if request.url.path == "/app" or request.url.path.startswith("/app/"):
        resp.headers["Content-Security-Policy"] = UI_CSP
        resp.headers["X-Content-Type-Options"] = "nosniff"
    return resp


EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class SignupIn(BaseModel):
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=6, max_length=128)
    name: str = Field(default="", max_length=80)


class LoginIn(BaseModel):
    email: str
    password: str


class ProfileIn(BaseModel):
    name: str | None = Field(default=None, max_length=80)
    address: str | None = Field(default=None, max_length=300)
    city: str | None = Field(default=None, max_length=60)
    lat: float | None = Field(default=None, ge=-90, le=90)
    lng: float | None = Field(default=None, ge=-180, le=180)
    diet: Diet | None = None
    allergens: list[str] | None = None
    budget: int | None = Field(default=None, ge=50, le=100000)


class EvalProfileIn(BaseModel):
    diet: Diet = "veg"
    allergens: list[str] = []
    city: str = "Bengaluru"
    budget: int = Field(default=settings.default_budget, ge=50, le=100000)


def city_center(db: Session, city: str):
    row = db.query(func.avg(Restaurant.lat), func.avg(Restaurant.lng)).filter(
        func.lower(Restaurant.city) == city.lower()).one()
    return (row[0], row[1]) if row[0] is not None else (None, None)


def public(u: User) -> dict:
    return {"id": u.id, "email": u.email, "name": u.name, "address": u.address,
            "city": u.city, "lat": u.lat, "lng": u.lng, "diet": u.diet,
            "allergens": u.allergens, "budget": u.budget}


@app.get("/health")
def health(db: Session = Depends(get_db)):
    """Liveness + a quick readiness snapshot: DB reachable, data seeded, LLM configured.
    Used by the uptime pinger and handy for judges checking the service is healthy."""
    try:
        restaurants = db.query(func.count(Restaurant.id)).scalar() or 0
        dishes = db.query(func.count(Dish.id)).scalar() or 0
        db_ok = True
    except Exception:
        restaurants = dishes = 0
        db_ok = False
    return {
        "ok": db_ok and restaurants > 0,
        "db": db_ok,
        "restaurants": restaurants,
        "dishes": dishes,
        "seeded": restaurants > 0 and dishes > 0,
        "llm_configured": bool(settings.llm_api_key),
        "model": settings.llm_model,
    }


@app.post("/api/auth/signup")
def signup(body: SignupIn, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    if not EMAIL_RE.match(email):
        raise HTTPException(422, "That doesn't look like an email address.")
    if db.query(User).filter_by(email=email).first():
        raise HTTPException(409, "Email already registered")
    u = User(email=email, password_hash=hash_pw(body.password), name=body.name)
    db.add(u)
    db.commit()
    return {"token": make_token(u.id), "user": public(u)}


@app.post("/api/auth/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    u = db.query(User).filter_by(email=body.email.strip().lower()).first()
    if not u or not u.password_hash or not check_pw(body.password, u.password_hash):
        raise HTTPException(401, "Wrong email or password")
    return {"token": make_token(u.id), "user": public(u)}


@app.get("/api/me")
def me(user: User = Depends(current_user)):
    return public(user)


@app.put("/api/me")
def update_me(body: ProfileIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    data = body.model_dump(exclude_none=True)
    if "allergens" in data:
        tags, unknown = canonical_allergens(data["allergens"])
        if unknown:
            raise HTTPException(422, f"Unknown allergen: {', '.join(unknown)}. Use any of: "
                                     f"{', '.join(sorted(ALLERGEN_TAGS))} (common names like nuts, milk or groundnut work too).")
        data["allergens"] = tags
    if ("lat" in data) != ("lng" in data):
        raise HTTPException(422, "Send latitude and longitude together, or neither.")
    if data.get("city"):
        known = {c.lower(): c for (c,) in db.query(Restaurant.city).distinct()}
        if data["city"].strip().lower() not in known:
            raise HTTPException(422, f"Twiggy delivers in {', '.join(sorted(known.values()))} only.")
        data["city"] = known[data["city"].strip().lower()]
    city_changed = "city" in data and (data["city"] or "").strip().lower() != (user.city or "").strip().lower()
    for k, v in data.items():
        setattr(user, k, v)
    if "city" in data and "lat" not in data and "lng" not in data and (city_changed or user.lat is None or user.lng is None):
        user.lat, user.lng = city_center(db, user.city)
    db.commit()
    return public(user)


@app.post("/api/eval/token")
def eval_token(body: EvalProfileIn, db: Session = Depends(get_db)):
    lat, lng = city_center(db, body.city)
    u = User(email=f"eval-{uuid.uuid4().hex[:12]}@eval.local", name="Eval user",
             city=body.city, lat=lat, lng=lng, address=f"Test address, {body.city}",
             diet=body.diet, allergens=canonical_allergens(body.allergens)[0] or sorted({a.strip().lower() for a in body.allergens}),
             budget=body.budget)
    db.add(u)
    db.commit()
    return {"token": make_token(u.id)}

from api import router, install_handlers
install_handlers(app)
app.include_router(router)

from orders_api import router as orders_router
app.include_router(orders_router)


from chat_api import router as chat_router
app.include_router(chat_router)
@app.get("/api/config")
def get_config(db: Session = Depends(get_db)):
    cities = sorted({c for (c,) in db.query(Restaurant.city).distinct().all() if c})
    allergens = sorted({
        a.strip().lower()
        for (items,) in db.query(Dish.allergens).all()
        for a in (items or [])
        if a and a.strip()
    })
    return {
        "poll_interval_ms": settings.ui_poll_interval_ms,
        "default_budget": settings.default_budget,
        "high_value": settings.high_value,
        "max_qty": settings.max_qty,
        "confirm_ttl_seconds": settings.confirm_ttl_seconds,
        "diets": DIETS,
        "cities": cities,
        "allergens": allergens,
    }


@app.get("/")
def root_redirect():
    return RedirectResponse(url="/app/")


STATIC_DIR = Path(__file__).resolve().parent / "static"
STATIC_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/app", StaticFiles(directory=str(STATIC_DIR), html=True), name="static")
mount_mcp(app)

