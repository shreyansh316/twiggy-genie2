from datetime import datetime, timedelta, timezone
from test_guardrails import client, auth, find_dish, add
from db import SessionLocal
from models import Confirmation, Order


def veg_dish(max_price=450):
    return find_dish(lambda d: d.veg_type == "veg" and not d.allergens and d.price <= max_price)


def preview(h):
    return client.post("/api/orders/preview", headers=h)


def place(h, cid, **extra):
    return client.post("/api/orders", json={"confirmation_id": cid, **extra}, headers=h)


def ready_cart(h, qty=1):
    d = veg_dish()
    add(h, d.id, quantity=qty)
    return d


def test_empty_cart_preview_fails():
    r = preview(auth())
    assert r.status_code == 400 and r.json()["error"] == "empty_cart"


def test_place_without_valid_confirmation_fails():
    h = auth(budget=5000)
    ready_cart(h)
    r = place(h, "cnf_made_up")
    assert r.status_code == 400 and r.json()["error"] == "invalid_confirmation"
    assert client.get("/api/cart", headers=h).json()["item_count"] == 1


def test_full_flow_and_cart_cleared():
    h = auth(budget=5000)
    ready_cart(h)
    p = preview(h).json()
    assert p["confirmation_id"].startswith("cnf_") and p["total"] > 0
    o = place(h, p["confirmation_id"]).json()
    assert o["status"] == "PLACED" and o["total"] == p["total"]
    assert client.get("/api/cart", headers=h).json()["item_count"] == 0
    t = client.get(f"/api/orders/{o['order_id']}", headers=h).json()
    assert t["status"] in ("PLACED", "ACCEPTED")


def test_confirmation_is_single_use():
    h = auth(budget=5000)
    ready_cart(h)
    cid = preview(h).json()["confirmation_id"]
    assert place(h, cid).status_code == 200
    ready_cart(h)
    r = place(h, cid)
    assert r.status_code == 409 and r.json()["error"] == "confirmation_used"


def test_expired_confirmation_rejected():
    h = auth(budget=5000)
    ready_cart(h)
    cid = preview(h).json()["confirmation_id"]
    with SessionLocal() as db:
        cf = db.get(Confirmation, cid)
        cf.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
        db.commit()
    r = place(h, cid)
    assert r.status_code == 409 and r.json()["error"] == "confirmation_expired"


def test_cart_change_after_preview_rejected():
    h = auth(budget=5000)
    d = ready_cart(h)
    cid = preview(h).json()["confirmation_id"]
    add(h, d.id, quantity=1)
    assert place(h, cid).json()["error"] == "cart_changed"


def test_new_preview_invalidates_old_one():
    h = auth(budget=5000)
    ready_cart(h)
    old = preview(h).json()["confirmation_id"]
    new = preview(h).json()["confirmation_id"]
    assert place(h, old).json()["error"] == "confirmation_used"
    assert place(h, new).status_code == 200


def test_other_users_confirmation_rejected():
    a, b = auth(budget=5000), auth(budget=5000)
    ready_cart(a)
    ready_cart(b)
    cid = preview(a).json()["confirmation_id"]
    assert place(b, cid).json()["error"] == "invalid_confirmation"


def test_over_budget_needs_acknowledgement():
    h = auth(budget=100)
    ready_cart(h)
    p = preview(h).json()
    assert p["requires_acknowledgement"] and p["warnings"]
    r = place(h, p["confirmation_id"])
    assert r.status_code == 409 and r.json()["error"] == "acknowledgement_required"
    assert place(h, p["confirmation_id"], acknowledge=True).status_code == 200


def test_high_value_needs_acknowledgement():
    h = auth(budget=100000)
    d = find_dish(lambda d: d.veg_type == "veg" and not d.allergens and d.price > 120)
    add(h, d.id, quantity=20)
    p = preview(h).json()
    assert p["total"] > 2000 and p["requires_acknowledgement"]
    assert place(h, p["confirmation_id"]).json()["error"] == "acknowledgement_required"
    assert place(h, p["confirmation_id"], acknowledge=True).status_code == 200


def test_orders_are_private():
    a, b = auth(budget=5000), auth()
    ready_cart(a)
    oid = place(a, preview(a).json()["confirmation_id"]).json()["order_id"]
    assert client.get(f"/api/orders/{oid}", headers=b).status_code == 404
    assert client.post(f"/api/orders/{oid}/cancel", headers=b).status_code == 404
    assert client.get("/api/orders", headers=b).json()["orders"] == []


def test_cancel_early_then_delivered_cannot_cancel():
    h = auth(budget=5000)
    ready_cart(h)
    oid = place(h, preview(h).json()["confirmation_id"]).json()["order_id"]
    assert client.post(f"/api/orders/{oid}/cancel", headers=h).json()["status"] == "CANCELLED"
    ready_cart(h)
    oid2 = place(h, preview(h).json()["confirmation_id"]).json()["order_id"]
    with SessionLocal() as db:
        o = db.get(Order, oid2)
        o.created_at = datetime.now(timezone.utc) - timedelta(hours=2)
        db.commit()
    assert client.get(f"/api/orders/{oid2}", headers=h).json()["status"] == "DELIVERED"
    r = client.post(f"/api/orders/{oid2}/cancel", headers=h)
    assert r.status_code == 409 and r.json()["error"] == "cannot_cancel"


def test_status_progresses_in_order():
    h = auth(budget=5000)
    ready_cart(h)
    oid = place(h, preview(h).json()["confirmation_id"]).json()["order_id"]
    seen = []
    for minutes_ago in (0, 4, 12, 20, 600):
        with SessionLocal() as db:
            o = db.get(Order, oid)
            if o.status not in ("DELIVERED", "CANCELLED"):
                o.created_at = datetime.now(timezone.utc) - timedelta(seconds=minutes_ago * 4 * 60 / 30 * o.eta_minutes / 4)
                db.commit()
        seen.append(client.get(f"/api/orders/{oid}", headers=h).json()["status"])
    assert seen[-1] == "DELIVERED"
    order = ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"]
    assert [order.index(s) for s in seen] == sorted(order.index(s) for s in seen)
