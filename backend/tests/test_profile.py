from test_guardrails import client, auth


def me(h):
    return client.get("/api/me", headers=h).json()


def test_changing_city_moves_coordinates():
    h = auth(city="Bengaluru")
    before = me(h)
    r = client.put("/api/me", json={"city": "Mumbai"}, headers=h)
    assert r.status_code == 200
    after = me(h)
    assert after["city"] == "Mumbai"
    assert (after["lat"], after["lng"]) != (before["lat"], before["lng"])


def test_same_city_keeps_coordinates():
    h = auth(city="Bengaluru")
    before = me(h)
    client.put("/api/me", json={"city": "Bengaluru", "address": "Flat 2, Indiranagar"}, headers=h)
    after = me(h)
    assert (after["lat"], after["lng"]) == (before["lat"], before["lng"])


def test_explicit_coordinates_win():
    h = auth(city="Bengaluru")
    client.put("/api/me", json={"city": "Delhi", "lat": 28.6, "lng": 77.2}, headers=h)
    after = me(h)
    assert (after["lat"], after["lng"]) == (28.6, 77.2)


def test_search_other_city_measures_from_that_city():
    h = auth(city="Bengaluru")
    r = client.get("/api/restaurants?city=Mumbai&limit=30", headers=h).json()["results"]
    assert r and max(x["distance_km"] for x in r) < 50


def test_cannot_add_dish_from_another_city():
    from test_guardrails import client
    t = client.post("/api/eval/token", json={"diet": "veg", "allergens": [], "city": "Mumbai", "budget": 800}).json()["token"]
    H = {"Authorization": f"Bearer {t}"}
    delhi = client.get("/api/restaurants?city=Delhi&limit=20", headers=H).json()
    rows = delhi.get("results", delhi) if isinstance(delhi, dict) else delhi
    dish = next(d for r in rows if r.get("is_open", True) for d in r.get("matching_dishes", []))
    r = client.post("/api/cart/items", json={"dish_id": dish["id"], "quantity": 1}, headers=H)
    assert r.status_code >= 400 and "out_of_area" in r.text
