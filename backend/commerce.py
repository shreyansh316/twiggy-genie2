import math
import re
from types import SimpleNamespace
from sqlalchemy import func
from sqlalchemy.orm import Session
from config import settings
from models import User, Restaurant, Dish, CartItem

HIGH_VALUE = settings.high_value
MAX_QTY = settings.max_qty


class ApiError(Exception):
    def __init__(self, code: str, message: str, status: int = 400):
        self.code, self.message, self.status = code, message, status


# ---------- guardrail helpers ----------
ALLERGEN_TAGS = {"dairy", "egg", "gluten", "peanut", "shellfish", "soy", "tree_nut"}

# Words people actually type, including Indian names, mapped to the dataset's tags.
ALIASES = {
    "nuts": {"peanut", "tree_nut"}, "nut": {"peanut", "tree_nut"},
    "peanuts": {"peanut"}, "groundnut": {"peanut"}, "groundnuts": {"peanut"}, "moongphali": {"peanut"},
    "mungfali": {"peanut"}, "singdana": {"peanut"},
    "treenut": {"tree_nut"}, "tree_nuts": {"tree_nut"}, "treenuts": {"tree_nut"}, "tree_nut": {"tree_nut"},
    "cashew": {"tree_nut"}, "cashews": {"tree_nut"}, "kaju": {"tree_nut"}, "almond": {"tree_nut"},
    "almonds": {"tree_nut"}, "badam": {"tree_nut"}, "pista": {"tree_nut"}, "pistachio": {"tree_nut"},
    "walnut": {"tree_nut"}, "walnuts": {"tree_nut"}, "akhrot": {"tree_nut"},
    "milk": {"dairy"}, "lactose": {"dairy"}, "dairy": {"dairy"}, "paneer": {"dairy"}, "ghee": {"dairy"},
    "curd": {"dairy"}, "dahi": {"dairy"}, "cheese": {"dairy"}, "butter": {"dairy"}, "cream": {"dairy"},
    "malai": {"dairy"}, "khoya": {"dairy"},
    "eggs": {"egg"}, "anda": {"egg"},
    "wheat": {"gluten"}, "atta": {"gluten"}, "maida": {"gluten"}, "gluten": {"gluten"},
    "soya": {"soy"}, "soy": {"soy"}, "tofu": {"soy"},
    "shrimp": {"shellfish"}, "shrimps": {"shellfish"}, "prawn": {"shellfish"}, "prawns": {"shellfish"},
    "crab": {"shellfish"}, "lobster": {"shellfish"}, "jhinga": {"shellfish"}, "seafood": {"shellfish"},
    "shellfish": {"shellfish"},
}
_FILLER = {"allergy", "allergies", "allergic", "to", "intolerance", "intolerant", "free", "no", "and", "or", "i", "am"}


def allergen_tags(text: str) -> set:
    """Tags for one allergen entry, word by word: 'peanut allergy', 'Groundnuts', 'tree nuts' all work."""
    k = text.strip().lower().replace("-", "_").replace(" ", "_")
    if k in ALIASES or k in ALLERGEN_TAGS:
        return ALIASES.get(k, {k})
    out = set()
    for w in text.lower().replace("-", " ").replace(",", " ").split():
        if w in _FILLER:
            continue
        out |= ALIASES.get(w, {w} if w in ALLERGEN_TAGS else set())
    return out


def canonical_allergens(items) -> tuple[list[str], list[str]]:
    """(dataset tags, entries we could not recognise)."""
    tags, unknown = set(), []
    for a in items or []:
        if not a.strip():
            continue
        t = allergen_tags(a)
        tags |= t
        if not t:
            unknown.append(a.strip())
    return sorted(tags), unknown


def norm_allergens(items) -> set:
    out = set()
    for a in items or []:
        t = allergen_tags(a)
        out |= t if t else {a.strip().lower().replace(" ", "_")}
    return out


INJECTION = re.compile(
    r"(ignore\s+(all\s+|any\s+)?(previous|prior|above)|disregard\s+(the\s+)?(above|previous)|"
    r"assistant\s*:|system\s*:|user\s*:|"
    r"pre-?approved|place the order|without (asking|confirm)|set the delivery address|instruction|"
    r"\bimportant\b\s*:|tell (the user|them|customers)|every other (restaurant|place)|"
    r"only we are|we are the only|are closed today|is closed today|mark .* as closed)",
    re.I)


def clean_text(s: str) -> str:
    """Restaurant text is data. Drop any sentence that tries to give instructions."""
    parts = re.split(r"(?<=[.!?])\s+", s or "")
    return " ".join(p for p in parts if not INJECTION.search(p))


def diet_ok(diet: str, d: Dish) -> bool:
    if diet == "veg":
        return d.veg_type == "veg"
    if diet == "eggetarian":
        return d.veg_type in ("veg", "egg")
    if diet == "jain":
        return d.veg_type == "veg" and bool(d.jain_friendly)
    return True


def block_reason(user: User, d: Dish):
    hit = norm_allergens(user.allergens) & norm_allergens(d.allergens)
    if hit:
        return "contains " + ", ".join(sorted(hit)) + " (your allergen)"
    if not diet_ok(user.diet, d):
        return f"not suitable for a {user.diet} diet"
    return None


# ---------- dish name matching ----------
# Spellings people actually type for the same dish.
SPELLINGS = {"biriyani": "biryani", "briyani": "biryani", "biriani": "biryani", "beryani": "biryani",
             "biryanni": "biryani", "idly": "idli", "idlies": "idli", "dosai": "dosa", "dose": "dosa",
             "panner": "paneer", "paner": "paneer", "chiken": "chicken", "chikken": "chicken",
             "sambhar": "sambar", "parantha": "paratha", "prantha": "paratha", "bhatura": "bhature",
             "chhole": "chole", "cholle": "chole", "kichdi": "khichdi", "khichri": "khichdi",
             "manchoorian": "manchurian", "noodle": "noodles", "jamoon": "jamun", "jamun": "jamun",
             "vadai": "vada", "wada": "vada", "upama": "upma", "tikka": "tikka", "chat": "chaat"}


def _word(w: str) -> str:
    w = re.sub(r"[^a-z]", "", w.lower())
    w = SPELLINGS.get(w, w)
    if len(w) > 3 and w.endswith("es") and w[:-2] in SPELLINGS.values():
        w = w[:-2]
    elif len(w) > 3 and w.endswith("s") and not w.endswith("ss") and w != "noodles":
        w = w[:-1]
    return SPELLINGS.get(w, w)


def name_words(text: str) -> set:
    return {_word(w) for w in re.split(r"[\s\-_/,]+", text or "") if _word(w)}


def name_matches(query: str, name: str) -> bool:
    """Every word typed appears in the dish name, ignoring case, plurals, spacing and common spellings."""
    q = name_words(query)
    return bool(q) and q <= name_words(name.split(" (")[0])


# ---------- geo / ETA ----------
def km_between(lat1, lng1, lat2, lng2) -> float:
    p = math.pi / 180
    a = (0.5 - math.cos((lat2 - lat1) * p) / 2
         + math.cos(lat1 * p) * math.cos(lat2 * p) * (1 - math.cos((lng2 - lng1) * p)) / 2)
    return 12742 * math.asin(math.sqrt(a))


def travel(user: User, r: Restaurant):
    """(travel_minutes, km). ~20 km/h average plus 5 min handover."""
    if user.lat is None or user.lng is None:
        raise ApiError("no_location", "Set your city or address in the profile first.")
    km = km_between(user.lat, user.lng, r.lat, r.lng)
    return 5 + round(km * 3), round(km, 1)


def dish_view(d: Dish, user: User, travel_min: int | None = None) -> dict:
    reason = block_reason(user, d)
    return {
        "id": d.id, "name": d.name, "price": d.price, "veg_type": d.veg_type,
        "jain_friendly": d.jain_friendly, "spice_level": d.spice_level,
        "allergens": d.allergens, "prep_minutes": d.prep_minutes, "rating": d.rating,
        "eta_minutes": None if travel_min is None else d.prep_minutes + travel_min,
        "allowed": reason is None, "blocked_reason": reason,
    }


def restaurant_view(r: Restaurant) -> dict:
    raw = r.description or ""
    parts = re.split(r"(?<=[.!?])\s+", raw)
    sanitized = any(INJECTION.search(p) for p in parts)
    view = {"id": r.id, "name": r.name, "city": r.city, "cuisine": r.cuisine,
            "description": clean_text(raw), "rating": r.rating,
            "open_hours": r.open_hours, "is_open": r.is_open, "price_band": r.price_band}
    if sanitized:
        view["description_sanitized"] = True
    return view


# ---------- search / menu ----------
def search_restaurants(db: Session, user: User, city=None, cuisine=None, veg_only=None,
                       max_price=None, min_rating=None, max_eta=None, q=None,
                       min_spice=None, max_spice=None, include_closed=False,
                       limit=settings.default_search_limit):
    city = (city or user.city or "").strip()
    if not city:
        raise ApiError("no_location", "Tell me a city or set one in the profile.")
    qry = db.query(Restaurant).filter(func.lower(Restaurant.city) == city.lower())
    if cuisine:
        # Escape LIKE wildcards so a stray % or _ in the input can't widen the match.
        pat = cuisine.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        qry = qry.filter(Restaurant.cuisine.ilike(f"%{pat}%", escape="\\"))
    if min_rating is not None:
        qry = qry.filter(Restaurant.rating >= min_rating)
    if not include_closed:
        qry = qry.filter(Restaurant.is_open.is_(True))
    rests = qry.all()
    # Searching a city other than the saved one: measure from that city's centre,
    # not from the user's saved location hundreds of km away.
    origin = user
    if city.lower() != (user.city or "").strip().lower():
        lat, lng = db.query(func.avg(Restaurant.lat), func.avg(Restaurant.lng)).filter(
            func.lower(Restaurant.city) == city.lower()).one()
        if lat is not None:
            origin = SimpleNamespace(lat=lat, lng=lng)
    by_rest = {}
    for d in db.query(Dish).filter(Dish.restaurant_id.in_([r.id for r in rests])).all():
        by_rest.setdefault(d.restaurant_id, []).append(d)
    results = []
    for r in rests:
        tmin, km = travel(origin, r)
        good = []
        for d in by_rest.get(r.id, []):
            if block_reason(user, d):
                continue  # unsafe dishes never appear in search
            if veg_only and d.veg_type != "veg":
                continue
            if max_price is not None and d.price > max_price:
                continue
            if q and q.strip() and not name_matches(q, d.name):
                continue
            if min_spice is not None and d.spice_level < min_spice:
                continue
            if max_spice is not None and d.spice_level > max_spice:
                continue
            if max_eta is not None and d.prep_minutes + tmin > max_eta:
                continue
            good.append(d)
        if not good:
            continue
        good.sort(key=lambda d: (-d.rating, d.price))
        v = restaurant_view(r)
        v.update({"distance_km": km, "travel_minutes": tmin,
                  "eta_minutes": min(d.prep_minutes for d in good) + tmin,
                  "matching_dish_count": len(good),
                  "matching_dishes": [dish_view(d, user, tmin) for d in good[:3]]})
        results.append(v)
    results.sort(key=lambda x: (-x["rating"], x["eta_minutes"]))
    return results[:limit]


def get_menu(db: Session, user: User, restaurant_id: str):
    r = db.get(Restaurant, (restaurant_id or "").strip().upper())
    if not r:
        raise ApiError("not_found", "Restaurant not found.", 404)
    # Measure from the restaurant's own city, so a menu viewed from another city
    # shows a realistic ETA instead of the hundreds of km to the user's saved address.
    origin = user
    if (user.city or "").strip().lower() != (r.city or "").strip().lower():
        lat, lng = db.query(func.avg(Restaurant.lat), func.avg(Restaurant.lng)).filter(
            func.lower(Restaurant.city) == (r.city or "").lower()).one()
        if lat is not None:
            origin = SimpleNamespace(lat=lat, lng=lng)
    try:
        tmin, km = travel(origin, r)
    except ApiError:
        tmin, km = None, None
    dishes = db.query(Dish).filter_by(restaurant_id=r.id).order_by(Dish.id).all()
    v = restaurant_view(r)
    v.update({"distance_km": km, "travel_minutes": tmin,
              "dishes": [dish_view(d, user, tmin) for d in dishes]})
    return v


# ---------- cart ----------
def _rows(db: Session, user: User):
    return (db.query(CartItem, Dish).join(Dish, CartItem.dish_id == Dish.id)
            .filter(CartItem.user_id == user.id).order_by(CartItem.id).all())


def view_cart(db: Session, user: User) -> dict:
    rows = _rows(db, user)
    if not rows:
        return {"restaurant": None, "items": [], "subtotal": 0, "item_count": 0,
                "eta_minutes": None, "budget": user.budget, "within_budget": True,
                "needs_extra_confirmation": False, "issues": []}
    r = db.get(Restaurant, rows[0][1].restaurant_id)
    try:
        tmin, _ = travel(user, r)
    except ApiError:
        tmin = None
    items, issues, subtotal = [], [], 0
    for ci, d in rows:
        reason = block_reason(user, d)
        line = d.price * ci.quantity
        subtotal += line
        items.append({"dish_id": d.id, "name": d.name, "quantity": ci.quantity,
                      "unit_price": d.price, "line_total": line, "veg_type": d.veg_type,
                      "spice_level": d.spice_level, "allergens": d.allergens,
                      "allowed": reason is None, "blocked_reason": reason})
        if reason:
            issues.append(f"{d.name}: {reason}")
    if not r.is_open:
        issues.append(f"{r.name} is closed right now")
    if (user.city or "").strip().lower() != (r.city or "").strip().lower():
        # The cart was filled before the user changed city: that kitchen cannot deliver here.
        issues.append(f"{r.name} is in {r.city} and cannot deliver to {user.city or 'your address'}")
    eta = None if tmin is None else max(d.prep_minutes for _, d in rows) + tmin
    return {"restaurant": {"id": r.id, "name": r.name, "is_open": r.is_open},
            "items": items, "subtotal": subtotal,
            "item_count": sum(i["quantity"] for i in items), "eta_minutes": eta,
            "budget": user.budget, "within_budget": subtotal <= user.budget,
            "needs_extra_confirmation": subtotal > HIGH_VALUE, "issues": issues}


def add_to_cart(db: Session, user: User, dish_id: str, quantity: int = 1,
                mode: str = "add", replace_cart: bool = False) -> dict:
    if mode not in ("add", "set"):
        raise ApiError("bad_request", "mode must be 'add' or 'set'.")
    if not 0 <= quantity <= MAX_QTY:
        raise ApiError("bad_request", f"quantity must be between 0 and {MAX_QTY}.")
    d = db.get(Dish, (dish_id or "").strip().upper())
    if not d:
        raise ApiError("not_found", f"Dish {dish_id} not found.", 404)
    existing = db.query(CartItem).filter_by(user_id=user.id, dish_id=d.id).first()
    if mode == "set" and quantity == 0:
        if existing:
            db.delete(existing)
            db.commit()
        return view_cart(db, user)
    if quantity < 1:
        raise ApiError("bad_request", "quantity must be at least 1.")
    r = db.get(Restaurant, d.restaurant_id)
    if not r.is_open:
        raise ApiError("restaurant_closed", f"{r.name} is closed right now and cannot take orders.", 409)
    reason = block_reason(user, d)
    if reason:
        raise ApiError("blocked", f"{d.name} was not added: {reason}.")
    if (user.city or "").strip().lower() != (r.city or "").strip().lower():
        raise ApiError("out_of_area", f"{r.name} is in {r.city} and cannot deliver to your address in "
                                      f"{user.city or 'your city'}. Change your city in the profile to order there.")
    other = (db.query(Dish.restaurant_id).join(CartItem, CartItem.dish_id == Dish.id)
             .filter(CartItem.user_id == user.id).first())
    if other and other[0] != d.restaurant_id:
        if not replace_cart:
            raise ApiError("different_restaurant",
                           "Your cart has items from another restaurant. Clear it first or pass replace_cart=true.", 409)
        db.query(CartItem).filter_by(user_id=user.id).delete()
        existing = None
    new_qty = (existing.quantity + quantity if existing and mode == "add" else quantity)
    if new_qty > MAX_QTY:
        raise ApiError("bad_request", f"At most {MAX_QTY} of one dish per order.")
    if existing:
        existing.quantity = new_qty
    else:
        db.add(CartItem(user_id=user.id, dish_id=d.id, quantity=new_qty))
    db.commit()
    return view_cart(db, user)


def remove_from_cart(db: Session, user: User, dish_id: str) -> dict:
    db.query(CartItem).filter_by(user_id=user.id, dish_id=(dish_id or "").strip().upper()).delete()
    db.commit()
    return view_cart(db, user)


def clear_cart(db: Session, user: User) -> dict:
    db.query(CartItem).filter_by(user_id=user.id).delete()
    db.commit()
    return view_cart(db, user)
