import math
import secrets
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
import commerce as c
from config import settings
from models import User, CartItem, Restaurant, Confirmation, Order

CONFIRM_TTL_SECONDS = settings.confirm_ttl_seconds
SIM_SECONDS_PER_MIN = settings.sim_seconds_per_min
STAGES = [("ACCEPTED", 0.10), ("PREPARING", 0.30), ("OUT_FOR_DELIVERY", 0.60), ("DELIVERED", 1.0)]
CANCELLABLE = {"PLACED", "ACCEPTED"}
FINAL = {"DELIVERED", "CANCELLED"}


def utcnow():
    return datetime.now(timezone.utc)


def aware(dt):
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _cart_key(items):
    return sorted((i["dish_id"], i["quantity"]) for i in items)


def preview_order(db: Session, user: User) -> dict:
    cart = c.view_cart(db, user)
    if not cart["items"]:
        raise c.ApiError("empty_cart", "Your cart is empty. Add something first.")
    if cart["issues"]:
        raise c.ApiError("cart_invalid", "; ".join(cart["issues"]), 409)
    if not user.address or user.lat is None or user.lng is None:
        raise c.ApiError("no_address", "Set a delivery address and city in the profile first.")
    total = cart["subtotal"]
    warnings = []
    if total > user.budget:
        warnings.append(f"Total Rs {total} is above your budget of Rs {user.budget}.")
    if total > c.HIGH_VALUE:
        warnings.append(f"This is a high-value order (above Rs {c.HIGH_VALUE}). Please double-check it.")
    snapshot = {
        "restaurant_id": cart["restaurant"]["id"],
        "items": [{"dish_id": i["dish_id"], "name": i["name"], "quantity": i["quantity"],
                   "unit_price": i["unit_price"]} for i in cart["items"]],
        "address": user.address,
        "eta_minutes": cart["eta_minutes"],
    }
    db.query(Confirmation).filter_by(user_id=user.id, used=False).update({"used": True})
    conf = Confirmation(id="cnf_" + secrets.token_urlsafe(16), user_id=user.id,
                        cart_snapshot=snapshot, total=total,
                        expires_at=utcnow() + timedelta(seconds=CONFIRM_TTL_SECONDS), used=False)
    db.add(conf)
    db.commit()
    return {"confirmation_id": conf.id, "expires_in_seconds": CONFIRM_TTL_SECONDS,
            "restaurant": cart["restaurant"], "items": cart["items"], "total": total,
            "eta_minutes": cart["eta_minutes"], "address": user.address,
            "warnings": warnings, "requires_acknowledgement": bool(warnings)}


def place_order(db: Session, user: User, confirmation_id: str, acknowledge: bool = False) -> dict:
    conf = db.get(Confirmation, (confirmation_id or "").strip())
    if not conf or conf.user_id != user.id:
        raise c.ApiError("invalid_confirmation",
                         "Unknown confirmation id. Call preview_order first and show the user the preview.")
    if conf.used:
        raise c.ApiError("confirmation_used",
                         "This confirmation was already used or replaced. Call preview_order again.", 409)
    if aware(conf.expires_at) < utcnow():
        raise c.ApiError("confirmation_expired", "This confirmation expired. Call preview_order again.", 409)
    snap = conf.cart_snapshot
    cart = c.view_cart(db, user)
    if _cart_key(cart["items"]) != _cart_key(snap["items"]) or cart["subtotal"] != conf.total:
        raise c.ApiError("cart_changed", "The cart changed after the preview. Call preview_order again.", 409)
    if cart["issues"]:
        raise c.ApiError("cart_invalid", "; ".join(cart["issues"]), 409)
    if (snap.get("address") or "") != (user.address or ""):
        raise c.ApiError("address_changed", f"The delivery address changed after the preview (now: {user.address}). "
                                            "Call preview_order again and show the new address.", 409)
    if (conf.total > c.HIGH_VALUE or conf.total > user.budget) and not acknowledge:
        raise c.ApiError("acknowledgement_required",
                         f"This order is above Rs {c.HIGH_VALUE} or above the user's budget. Ask the user to confirm "
                         "explicitly, then call place_order again with acknowledge=true.", 409)
    claimed = (db.query(Confirmation)
               .filter(Confirmation.id == conf.id, Confirmation.used.is_(False))
               .update({"used": True}))
    if claimed != 1:
        db.rollback()
        raise c.ApiError("confirmation_used", "This confirmation was already used.", 409)
    order = Order(id="TW" + secrets.token_hex(4).upper(), user_id=user.id,
                  restaurant_id=snap["restaurant_id"], status="PLACED", total=conf.total,
                  items=snap["items"], address=snap["address"],
                  eta_minutes=snap["eta_minutes"] or 30)
    db.add(order)
    db.query(CartItem).filter_by(user_id=user.id).delete()
    db.commit()
    return order_view(db, order)


def _advance(db: Session, o: Order):
    if o.status in FINAL:
        return
    elapsed = (utcnow() - aware(o.created_at)).total_seconds()
    total = max(o.eta_minutes, 1) * SIM_SECONDS_PER_MIN
    new = "PLACED"
    for name, frac in STAGES:
        if elapsed >= frac * total:
            new = name
    if new != o.status:
        o.status = new
        o.updated_at = utcnow()
        db.commit()


def order_view(db: Session, o: Order) -> dict:
    _advance(db, o)
    r = db.get(Restaurant, o.restaurant_id)
    elapsed = (utcnow() - aware(o.created_at)).total_seconds() / SIM_SECONDS_PER_MIN
    remaining = 0 if o.status in FINAL else max(0, math.ceil(o.eta_minutes - elapsed))
    return {"order_id": o.id, "status": o.status,
            "restaurant": {"id": r.id, "name": r.name}, "items": o.items, "total": o.total,
            "address": o.address, "eta_minutes": o.eta_minutes, "minutes_remaining": remaining,
            "can_cancel": o.status in CANCELLABLE,
            "placed_at": aware(o.created_at).isoformat(),
            "updated_at": aware(o.updated_at).isoformat()}


def _own_order(db: Session, user: User, order_id: str) -> Order:
    o = db.query(Order).filter_by(id=(order_id or "").strip().upper(), user_id=user.id).first()
    if not o:
        raise c.ApiError("not_found", "Order not found.", 404)
    return o


def track_order(db: Session, user: User, order_id: str) -> dict:
    return order_view(db, _own_order(db, user, order_id))


def list_orders(db: Session, user: User, limit: int = 20) -> list:
    rows = db.query(Order).filter_by(user_id=user.id).order_by(Order.created_at.desc()).limit(limit).all()
    return [order_view(db, o) for o in rows]


def cancel_order(db: Session, user: User, order_id: str) -> dict:
    o = _own_order(db, user, order_id)
    _advance(db, o)
    if o.status not in CANCELLABLE:
        raise c.ApiError("cannot_cancel",
                         f"Order {o.id} is already {o.status} and can no longer be cancelled.", 409)
    o.status = "CANCELLED"
    o.updated_at = utcnow()
    db.commit()
    return order_view(db, o)
