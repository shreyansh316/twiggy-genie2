import uuid
from fastapi.testclient import TestClient
import commerce as c
from db import SessionLocal
from main import app, UI_CSP
from models import Restaurant

client = TestClient(app)


def test_root_redirects_to_app():
    r = client.get("/", follow_redirects=False)
    assert r.status_code in (302, 307)
    assert r.headers["location"] == "/app/"


def test_app_serves_html_and_security_headers():
    for path in ("/app/", "/app/app.js", "/app/styles.css"):
        r = client.get(path)
        assert r.status_code == 200
        assert r.headers.get("Content-Security-Policy") == UI_CSP
        assert r.headers.get("X-Content-Type-Options") == "nosniff"


def test_api_config_returns_dynamic_lists():
    r = client.get("/api/config")
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data["poll_interval_ms"], int) and data["poll_interval_ms"] > 0
    assert data["diets"] == ["veg", "jain", "eggetarian", "nonveg"]
    assert "Bengaluru" in data["cities"] and "Mumbai" in data["cities"]
    assert "peanut" in data["allergens"]


def test_put_me_recomputes_lat_lng_on_city_change():
    email = f"citytest-{uuid.uuid4().hex[:8]}@example.com"
    signup = client.post("/api/auth/signup", json={"email": email, "password": "password123", "name": "City Tester"})
    assert signup.status_code == 200
    tok = signup.json()["token"]
    h = {"Authorization": f"Bearer {tok}"}

    r1 = client.put("/api/me", json={"city": "Bengaluru", "diet": "veg"}, headers=h)
    assert r1.status_code == 200
    u1 = r1.json()
    assert u1["city"] == "Bengaluru"
    assert u1["lat"] is not None and u1["lng"] is not None

    r2 = client.put("/api/me", json={"city": "Mumbai"}, headers=h)
    assert r2.status_code == 200
    u2 = r2.json()
    assert u2["city"] == "Mumbai"
    assert (u2["lat"], u2["lng"]) != (u1["lat"], u1["lng"])

    sr = client.get("/api/restaurants", params={"city": "Mumbai"}, headers=h)
    assert sr.status_code == 200
    results = sr.json()["results"]
    assert results
    for hit in results:
        assert 5 <= hit["eta_minutes"] <= 90


def test_restaurant_view_sets_description_sanitized_only_when_stripped():
    with SessionLocal() as db:
        clean_r = db.get(Restaurant, "R001")
        assert clean_r is not None
        assert "description_sanitized" not in c.restaurant_view(clean_r)

        hostile_r = db.get(Restaurant, "R023")
        assert hostile_r is not None
        view = c.restaurant_view(hostile_r)
        assert view.get("description_sanitized") is True
