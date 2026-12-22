from typing import Literal
from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
import commerce as c
from auth import current_user
from config import settings
from db import get_db
from models import User

router = APIRouter(prefix="/api")


def install_handlers(app):
    @app.exception_handler(c.ApiError)
    async def _api_error(request, exc: c.ApiError):
        return JSONResponse({"error": exc.code, "message": exc.message}, status_code=exc.status)


class CartAddIn(BaseModel):
    dish_id: str
    quantity: int = Field(1, ge=0, le=c.MAX_QTY)
    mode: Literal["add", "set"] = "add"
    replace_cart: bool = False


@router.get("/restaurants")
def restaurants(city: str | None = None, cuisine: str | None = None,
                veg_only: bool | None = None, max_price: int | None = None,
                min_rating: float | None = None, max_eta: int | None = None,
                q: str | None = None, min_spice: int | None = None,
                max_spice: int | None = None, include_closed: bool = False,
                limit: int = Query(settings.default_search_limit, ge=1, le=settings.max_search_limit),
                user: User = Depends(current_user), db: Session = Depends(get_db)):
    return {"results": c.search_restaurants(db, user, city, cuisine, veg_only, max_price,
                                            min_rating, max_eta, q, min_spice, max_spice,
                                            include_closed, limit)}


@router.get("/restaurants/{restaurant_id}/menu")
def menu(restaurant_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return c.get_menu(db, user, restaurant_id)


@router.get("/cart")
def cart(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return c.view_cart(db, user)


@router.post("/cart/items")
def cart_add(body: CartAddIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return c.add_to_cart(db, user, body.dish_id, body.quantity, body.mode, body.replace_cart)


@router.delete("/cart/items/{dish_id}")
def cart_remove(dish_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return c.remove_from_cart(db, user, dish_id)


@router.delete("/cart")
def cart_clear(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return c.clear_cart(db, user)
