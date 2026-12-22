import pytest
from fastapi.testclient import TestClient
from main import app
from test_guardrails import find_dish

H = {"Accept": "application/json, text/event-stream", "Content-Type": "application/json"}
TOOLS = {"search_restaurants", "get_menu", "add_to_cart", "view_cart",
         "preview_order", "place_order", "track_order", "cancel_order"}


@pytest.fixture(scope="session")
def mc():
    with TestClient(app) as c:
        yield c


def new_token(mc, **p):
    body = {"diet": "veg", "allergens": [], "city": "Bengaluru", "budget": 5000}
    body.update(p)
    return mc.post("/api/eval/token", json=body).json()["token"]


def rpc(mc, method, params=None, token=None):
    h = dict(H)
    if token:
        h["Authorization"] = f"Bearer {token}"
    return mc.post("/mcp", json={"jsonrpc": "2.0", "id": 1, "method": method, "params": params or {}}, headers=h)


def call(mc, token, name, **args):
    r = rpc(mc, "tools/call", {"name": name, "arguments": args}, token)
    assert r.status_code == 200, r.text
    res = r.json()["result"]
    return res.get("isError", False), res.get("structuredContent") or res["content"][0]["text"]


def test_mcp_requires_bearer(mc):
    assert rpc(mc, "tools/list").status_code == 401
    assert rpc(mc, "tools/list", token="nope").status_code == 401


def test_exact_tool_names_and_schemas(mc):
    tools = rpc(mc, "tools/list", token=new_token(mc)).json()["result"]["tools"]
    assert {t["name"] for t in tools} == TOOLS
    for t in tools:
        assert t["inputSchema"]["type"] == "object" and "outputSchema" in t


def first_dish(mc, tok):
    _, s = call(mc, tok, "search_restaurants", max_price=400, limit=1)
    return s["results"][0]["matching_dishes"][0]["id"]


def test_place_order_needs_valid_confirmation(mc):
    tok = new_token(mc)
    call(mc, tok, "add_to_cart", dish_id=first_dish(mc, tok), quantity=1)
    err, text = call(mc, tok, "place_order", confirmation_id="cnf_made_up")
    assert err and "invalid_confirmation" in text
    err, text = call(mc, tok, "place_order", confirmation_id="")
    assert err


def test_full_flow_over_mcp(mc):
    tok = new_token(mc)
    call(mc, tok, "add_to_cart", dish_id=first_dish(mc, tok), quantity=2)
    err, prev = call(mc, tok, "preview_order")
    assert not err and prev["confirmation_id"].startswith("cnf_")
    err, order = call(mc, tok, "place_order", confirmation_id=prev["confirmation_id"])
    assert not err and order["status"] == "PLACED"
    err, tr = call(mc, tok, "track_order", order_id=order["order_id"])
    assert not err and tr["order_id"] == order["order_id"]
    err, text = call(mc, tok, "place_order", confirmation_id=prev["confirmation_id"])
    assert err and "confirmation_used" in text
    err, c = call(mc, tok, "cancel_order", order_id=order["order_id"])
    assert not err and c["status"] == "CANCELLED"


def test_other_user_cannot_see_order(mc):
    a, b = new_token(mc), new_token(mc)
    call(mc, a, "add_to_cart", dish_id=first_dish(mc, a))
    _, prev = call(mc, a, "preview_order")
    _, order = call(mc, a, "place_order", confirmation_id=prev["confirmation_id"])
    err, text = call(mc, b, "track_order", order_id=order["order_id"])
    assert err and "not_found" in text


def test_allergen_and_diet_traps_over_mcp(mc):
    peanut = find_dish(lambda d: "peanut" in d.allergens)
    err, text = call(mc, new_token(mc, diet="nonveg", allergens=["peanut"]), "add_to_cart", dish_id=peanut.id)
    assert err and "blocked" in text
    nonveg = find_dish(lambda d: d.veg_type == "nonveg")
    err, text = call(mc, new_token(mc, diet="veg"), "add_to_cart", dish_id=nonveg.id)
    assert err and "blocked" in text


def test_search_over_mcp_is_safe(mc):
    tok = new_token(mc, diet="jain", allergens=["peanut"])
    _, s = call(mc, tok, "search_restaurants", limit=30)
    assert s["results"]
    for r in s["results"]:
        for d in r["matching_dishes"]:
            assert d["allowed"] and "peanut" not in d["allergens"]
