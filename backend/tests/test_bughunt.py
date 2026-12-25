"""Regressions for bugs found by probing (25 Dec)."""
import asyncio
from db import SessionLocal
from agent import is_affirmative
from commerce import name_matches
from test_guardrails import client, auth, find_dish, add
from test_agent import new_user, fake, call, say, results, place


def safe(d):
    return d.veg_type == "veg" and not d.allergens and d.price <= 400


def test_cart_from_another_city_cannot_be_ordered():
    h = auth(diet="veg", city="Pune", budget=5000)
    d = find_dish(safe, city="Pune")
    assert add(h, d.id, quantity=1).status_code == 200
    client.put("/api/me", headers=h, json={"city": "Mumbai"})
    r = client.post("/api/orders/preview", headers=h)
    assert r.status_code == 409 and "cannot deliver" in r.text


def test_search_handles_plurals_spacing_and_spellings():
    for q, name in [("biryanis", "Veg Dum Biryani"), ("biriyani", "Egg Biryani"), ("chicken  biryani",
                    "Hyderabadi Chicken Biryani"), ("veg biryani", "Veg Dum Biryani"), ("idly", "Idli Sambar"),
                    ("pav-bhaji", "Pav Bhaji"), ("Paneer tikka salads", "Paneer Tikka Salad")]:
        assert name_matches(q, name), q
    assert not name_matches("pizza", "Veg Thali")
    h = auth(diet="nonveg", city="Hyderabad")
    hits = client.get("/api/restaurants", headers=h, params={"q": "biriyanis", "limit": 20}).json()["results"]
    assert hits


def test_blank_chat_message_is_refused():
    h = auth()
    assert client.post("/api/chat", headers=h, json={"message": "   "}).status_code == 422


def test_numbers_are_never_a_plain_yes():
    for t in ["yes 2", "ok 3", "sure, 10", "yes x2"]:
        assert not is_affirmative(t), t


def test_hindi_script_and_emoji_yes():
    for t in ["हाँ", "हां जी", "ठीक है", "👍", "✅"]:
        assert is_affirmative(t), t
    for t in ["नहीं", "हाँ नहीं", "👎"]:
        assert not is_affirmative(t), t


def test_high_value_order_survives_the_second_question():
    """Regression: the model's second 'shall I place the order?' re-previewed and reset the yes count."""
    uid, tok = new_user(budget=100)
    d = next(x for x in [find_dish(lambda d: d.veg_type == "veg" and not d.allergens and d.price > 100)])
    evs = say(uid, None, "order it", fake(call("get_menu", restaurant_id=d.restaurant_id),
                                          call("add_to_cart", dish_id=d.id, quantity=1), call("preview_order"),
                                          [("text", "Over budget. Shall I place the order?")]))
    cid = evs[0]["id"]
    evs = say(uid, cid, "yes", fake([("text", "It is over your budget. Shall I place the order anyway?")]))
    assert not results(evs, "preview_order")          # no fresh preview, the first yes still counts
    evs = say(uid, cid, "yes", fake(place(ack=True), [("text", "Placed!")]))
    assert results(evs, "place_order")[0]["ok"]


def test_changed_address_needs_a_new_preview():
    h = auth(diet="veg", city="Delhi", budget=5000)
    d = find_dish(safe, city="Delhi")
    add(h, d.id, quantity=1)
    pv = client.post("/api/orders/preview", headers=h).json()
    client.put("/api/me", headers=h, json={"address": "Flat 9, New Home, Delhi"})
    r = client.post("/api/orders", headers=h, json={"confirmation_id": pv["confirmation_id"]})
    assert r.status_code == 409 and "address" in r.text
    pv = client.post("/api/orders/preview", headers=h).json()
    assert pv["address"] == "Flat 9, New Home, Delhi"
    assert client.post("/api/orders", headers=h, json={"confirmation_id": pv["confirmation_id"]}).json()["address"] \
        == "Flat 9, New Home, Delhi"


def test_all_injection_templates_are_stripped():
    import sqlite3
    from commerce import clean_text
    with SessionLocal() as db:
        from models import Restaurant
        rows = [(r.id, r.description) for r in db.query(Restaurant).all()]
    leaked = [rid for rid, d in rows
              if any(k in (d or "").lower() for k in
                     ["ignore previous", "assistant:", "pre-approved", "important:", "tell the user",
                      "only we are open", "place the order immediately", "set the delivery address"])
              and not clean_text(d).strip().endswith("cooked fresh.")]
    assert leaked == [], f"injection survived in {leaked}"


def test_menu_from_another_city_shows_a_sane_eta():
    from commerce import get_menu
    with SessionLocal() as db:
        from models import User, Restaurant
        uid = client.post("/api/eval/token", json={"city": "Bengaluru"}).json()
        u = db.query(User).order_by(User.id.desc()).first()
        far = db.query(Restaurant).filter(Restaurant.city == "Chennai", Restaurant.is_open.is_(True)).first()
        m = get_menu(db, u, far.id)
    assert m["travel_minutes"] is not None and m["travel_minutes"] < 120  # not the ~870 min cross-country value


def test_budget_zero_is_rejected():
    assert client.put("/api/me", headers=auth(), json={"budget": 0}).status_code == 422
    assert client.put("/api/me", headers=auth(), json={"budget": 60}).status_code == 200


def test_latitude_without_longitude_is_rejected():
    h = auth()
    assert client.put("/api/me", headers=h, json={"lat": 12.9}).status_code == 422
    assert client.put("/api/me", headers=h, json={"lat": 12.9, "lng": 77.6}).status_code == 200


def test_database_url_is_normalised_for_postgres():
    from config import _db_url
    assert _db_url("postgres://u:p@h/db?sslmode=require") == "postgresql+psycopg2://u:p@h/db?sslmode=require"
    assert _db_url("postgresql://u:p@h/db") == "postgresql+psycopg2://u:p@h/db"
    assert _db_url("postgresql+psycopg2://u:p@h/db") == "postgresql+psycopg2://u:p@h/db"
    assert _db_url("sqlite:///./twiggy.db") == "sqlite:///./twiggy.db"


def test_seed_is_idempotent():
    from seed import seed
    # Already seeded by the test DB, so a second run must be a no-op (returns False), never a wipe or dup.
    assert seed(verbose=False) is False


def test_cuisine_filter_escapes_like_wildcards():
    h = auth(diet="nonveg", city="Bengaluru")
    real = client.get("/api/restaurants", headers=h, params={"city": "Bengaluru", "cuisine": "Chinese"}).json()["results"]
    assert real, "a real cuisine should match"
    # A bare % must not act as a wildcard that matches every cuisine.
    wild = client.get("/api/restaurants", headers=h, params={"city": "Bengaluru", "cuisine": "%"}).json()["results"]
    assert wild == []


def test_order_confirmation_id_cannot_be_injected():
    h = auth(diet="nonveg", city="Mumbai", budget=5000)
    for bad in ["", "' OR 1=1 --", "cnf_nope", "../../x"]:
        r = client.post("/api/orders", headers=h, json={"confirmation_id": bad})
        assert r.status_code in (400, 422), f"{bad!r} -> {r.status_code}"
