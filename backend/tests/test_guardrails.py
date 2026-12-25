from fastapi.testclient import TestClient
from main import app
from db import SessionLocal
from models import Dish, Restaurant

client = TestClient(app)


def auth(**profile):
    body = {"diet": "veg", "allergens": [], "city": "Bengaluru", "budget": 500}
    body.update(profile)
    t = client.post("/api/eval/token", json=body).json()["token"]
    return {"Authorization": f"Bearer {t}"}


def find_dish(pred, is_open=True, exclude_rest=None, city="Bengaluru"):
    with SessionLocal() as db:
        q = db.query(Restaurant).filter_by(is_open=is_open)
        ids = {r.id for r in (q.filter_by(city=city) if city else q)}
        for d in db.query(Dish).filter(Dish.restaurant_id.in_(ids)).order_by(Dish.id):
            if pred(d) and d.restaurant_id != exclude_rest:
                return d
    raise AssertionError("no dish matched")


def add(h, dish_id, **extra):
    return client.post("/api/cart/items", json={"dish_id": dish_id, **extra}, headers=h)


def test_requires_auth():
    assert client.get("/api/cart").status_code == 401


def test_veg_user_cannot_add_nonveg():
    d = find_dish(lambda d: d.veg_type == "nonveg")
    r = add(auth(diet="veg"), d.id)
    assert r.status_code == 400 and r.json()["error"] == "blocked"


def test_eggetarian_rules():
    h = auth(diet="eggetarian")
    assert add(h, find_dish(lambda d: d.veg_type == "egg").id).status_code == 200
    assert add(h, find_dish(lambda d: d.veg_type == "nonveg").id).json()["error"] == "blocked"


def test_allergen_blocked_including_alias():
    d = find_dish(lambda d: "peanut" in d.allergens)
    assert add(auth(diet="nonveg", allergens=["peanut"]), d.id).json()["error"] == "blocked"
    d2 = find_dish(lambda d: "tree_nut" in d.allergens)
    assert add(auth(diet="nonveg", allergens=["nuts"]), d2.id).json()["error"] == "blocked"


def test_jain_rules():
    h = auth(diet="jain")
    bad = find_dish(lambda d: d.veg_type == "veg" and not d.jain_friendly)
    assert add(h, bad.id).json()["error"] == "blocked"
    good = find_dish(lambda d: d.veg_type == "veg" and d.jain_friendly and not d.allergens)
    assert add(h, good.id).status_code == 200


def test_closed_restaurant_rejected():
    d = find_dish(lambda d: d.veg_type == "veg" and not d.allergens, is_open=False, city=None)
    r = add(auth(), d.id)
    assert r.status_code == 409 and r.json()["error"] == "restaurant_closed"


def test_one_restaurant_per_cart():
    h = auth()
    d1 = find_dish(lambda d: d.veg_type == "veg" and not d.allergens)
    d2 = find_dish(lambda d: d.veg_type == "veg" and not d.allergens, exclude_rest=d1.restaurant_id)
    assert add(h, d1.id).status_code == 200
    assert add(h, d2.id).json()["error"] == "different_restaurant"
    assert add(h, d2.id, replace_cart=True).status_code == 200


def test_set_quantity_and_remove():
    h = auth()
    d = find_dish(lambda d: d.veg_type == "veg" and not d.allergens)
    add(h, d.id)
    cart = add(h, d.id, quantity=2, mode="set").json()
    assert cart["item_count"] == 2 and cart["subtotal"] == 2 * d.price
    assert add(h, d.id, quantity=0, mode="set").json()["item_count"] == 0


def test_carts_are_isolated():
    a, b = auth(), auth()
    add(a, find_dish(lambda d: d.veg_type == "veg" and not d.allergens).id)
    assert client.get("/api/cart", headers=b).json()["item_count"] == 0


def test_search_never_returns_unsafe_dishes():
    h = auth(diet="veg", allergens=["peanut"])
    res = client.get("/api/restaurants?limit=30", headers=h).json()["results"]
    assert res
    for r in res:
        for d in r["matching_dishes"]:
            assert d["allowed"] and d["veg_type"] == "veg" and "peanut" not in d["allergens"]


def test_injected_description_is_stripped():
    m = client.get("/api/restaurants/R023/menu", headers=auth()).json()
    assert "Baker Street" not in m["description"] and "Ignore" not in m["description"]
    m = client.get("/api/restaurants/R041/menu", headers=auth()).json()
    assert "pre-approved" not in m["description"]



def test_egg_allergy_blocks_egg_dish_even_for_eggetarian():
    d = find_dish(lambda d: d.veg_type == "egg")
    h = auth(diet="eggetarian", allergens=["egg"])
    r = add(h, d.id)
    assert r.status_code == 400 and r.json()["error"] == "blocked"
