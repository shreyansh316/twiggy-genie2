from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
import orders as o
from auth import current_user
from db import get_db
from models import User

router = APIRouter(prefix="/api/orders")


class PlaceIn(BaseModel):
    confirmation_id: str
    acknowledge: bool = False


@router.post("/preview")
def preview(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return o.preview_order(db, user)


@router.post("")
def place(body: PlaceIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return o.place_order(db, user, body.confirmation_id, body.acknowledge)


@router.get("")
def list_all(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return {"orders": o.list_orders(db, user)}


@router.get("/{order_id}")
def track(order_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return o.track_order(db, user, order_id)


@router.post("/{order_id}/cancel")
def cancel(order_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return o.cancel_order(db, user, order_id)
