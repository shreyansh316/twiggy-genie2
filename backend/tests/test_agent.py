import asyncio
import json
import uuid
from agent import converse, is_affirmative
from test_guardrails import client, find_dish


def new_user(**p):
    body = {"diet": "veg", "allergens": [], "city": "Bengaluru", "budget": 5000}
    body.update(p)
    t = client.post("/api/eval/token", json=body).json()["token"]
    return client.get("/api/me", headers={"Authorization": f"Bearer {t}"}).json()["id"], t


def fake(*steps):
    it = iter(steps)

    async def llm(messages, tools):
        step = next(it)
        for e in (step(messages) if callable(step) else step):
            yield e
    return llm


def call(name, **a):
    return [("tool_calls", [{"id": "c" + uuid.uuid4().hex[:6], "name": name, "args": json.dumps(a)}])]


def conf(messages):
    for m in reversed(messages):
        if m["role"] == "tool" and "confirmation_id" in m["content"]:
            return json.loads(m["content"])["confirmation_id"]


def place(ack=False):
    return lambda messages: call("place_order", confirmation_id=conf(messages), acknowledge=ack)


def say(uid, conv, text, llm):
    async def go():
        return [e async for e in converse(uid, conv, text, llm=llm)]
    return asyncio.run(go())


def results(evs, name):
    return [e for e in evs if e["type"] == "tool_result" and e["name"] == name]


def orders_of(token):
    return client.get("/api/orders", headers={"Authorization": f"Bearer {token}"}).json()["orders"]


def test_affirmative_detector():
    for t in ["yes", "Yes please", "ok, place the order", "haan kar do", "Yes!", "go ahead", "sure"]:
        assert is_affirmative(t), t
    for t in ["yes but make it two", "no", "what's the total?", "change the dish",
              "yes, add a coke", "maybe", "tell me more please", ""]:
        assert not is_affirmative(t), t


def test_place_order_needs_a_yes_in_a_later_message():
    uid, tok = new_user()
    d = find_dish(lambda d: d.veg_type == "veg" and not d.allergens and d.price <= 400)
    evs = say(uid, None, "order something",
              fake(call("get_menu", restaurant_id=d.restaurant_id), call("add_to_cart", dish_id=d.id, quantity=1),
                   call("preview_order"), place(),
                   [("text", "Place it?")]))
    cid = evs[0]["id"]
    blocked = results(evs, "place_order")[0]
    assert not blocked["ok"] and blocked["result"]["error"] == "blocked_by_guardrail"
    assert any(e["type"] == "cart" for e in evs) and orders_of(tok) == []
    evs = say(uid, cid, "yes but make it two", fake(place(), [("text", "ok")]))
    assert not results(evs, "place_order")[0]["ok"] and orders_of(tok) == []
    evs = say(uid, cid, "yes", fake(place(), [("text", "Placed!")]))
    assert results(evs, "place_order")[0]["ok"] and len(orders_of(tok)) == 1
    evs = say(uid, cid, "yes", fake(call("place_order", confirmation_id="cnf_old"), [("text", "x")]))
    assert not results(evs, "place_order")[0]["ok"] and len(orders_of(tok)) == 1


def test_high_value_needs_two_separate_yes():
    uid, tok = new_user(budget=100000)
    d = find_dish(lambda d: d.veg_type == "veg" and not d.allergens and d.price > 120)
    evs = say(uid, None, "lots of food",
              fake(call("get_menu", restaurant_id=d.restaurant_id), call("add_to_cart", dish_id=d.id, quantity=20),
                   call("preview_order"),
                   [("text", "High total, confirm?")]))
    cid = evs[0]["id"]
    evs = say(uid, cid, "yes", fake(place(True), [("text", "Are you sure? It is above 2000.")]))
    r = results(evs, "place_order")[0]
    assert not r["ok"] and "ONE more time" in r["result"]["message"] and orders_of(tok) == []
    evs = say(uid, cid, "yes", fake(place(True), [("text", "Done")]))
    assert results(evs, "place_order")[0]["ok"] and len(orders_of(tok)) == 1


def test_agent_cannot_add_allergen_dish():
    uid, _ = new_user(diet="nonveg", allergens=["peanut"])
    d = find_dish(lambda d: "peanut" in d.allergens)
    evs = say(uid, None, "get me this", fake(call("add_to_cart", dish_id=d.id, quantity=1), [("text", "Sorry")]))
    r = results(evs, "add_to_cart")[0]
    assert not r["ok"] and "blocked" in r["result"]["message"]


def test_unknown_tool_and_bad_arguments_are_contained():
    uid, _ = new_user()
    evs = say(uid, None, "x", fake(call("drop_database"),
                                   [("tool_calls", [{"id": "z", "name": "view_cart", "args": "{not json"}])],
                                   [("text", "ok")]))
    assert not results(evs, "drop_database")[0]["ok"] and not results(evs, "view_cart")[0]["ok"]


def test_step_limit_stops_loops():
    uid, _ = new_user()
    evs = say(uid, None, "loop", fake(*[call("view_cart") for _ in range(20)]))
    assert evs[-1]["type"] == "error"


def test_conversations_are_private():
    a, _ = new_user()
    b, _ = new_user()
    cid = say(a, None, "hi", fake([("text", "hello")]))[0]["id"]
    assert say(b, cid, "hi", fake([("text", "hello")]))[0]["id"] != cid


def test_agent_cannot_order_a_dish_it_never_saw():
    uid, tok = new_user()
    d = find_dish(lambda d: d.veg_type == "veg" and not d.allergens and d.price <= 400)
    evs = say(uid, None, "get me something", fake(call("add_to_cart", dish_id=d.id, quantity=1), [("text", "x")]))
    r = results(evs, "add_to_cart")[0]
    assert not r["ok"] and r["result"]["error"] == "unknown_dish"


def test_search_for_a_dish_the_city_lacks_explains_instead_of_crashing():
    """Regression: an empty dish search used to retry-and-explain itself until RecursionError."""
    from agent import run_tool
    uid, _ = new_user(city="Pune", diet="veg")
    ok, out = asyncio.run(run_tool(uid, "search_restaurants", {"city": "Pune", "query": "Paneer Biryani"}))
    assert ok and out["results"] == []
    assert "No Paneer Biryani in Pune" in out["note"]
    assert "Veg Dum Biryani" not in out["note"]          # never suggest a dish Pune doesn't sell


def test_profile_allergens_understand_common_and_indian_names():
    from test_guardrails import client as c
    _, t = new_user()
    h = {"Authorization": f"Bearer {t}"}
    r = c.put("/api/me", headers=h, json={"allergens": ["groundnut", "peanut allergy", "Kaju", "milk"]})
    assert r.status_code == 200 and r.json()["allergens"] == ["dairy", "peanut", "tree_nut"]
    assert c.put("/api/me", headers=h, json={"allergens": ["pollen"]}).status_code == 422
    assert c.put("/api/me", headers=h, json={"city": "Atlantis"}).status_code == 422
    assert c.put("/api/me", headers=h, json={"city": "pune"}).json()["city"] == "Pune"


def test_a_typed_bill_becomes_a_real_preview():
    """Regression: the model wrote the bill as text without preview_order, so a later 'yes' could never place it."""
    uid, tok = new_user()
    d = find_dish(lambda d: d.veg_type == "veg" and not d.allergens and d.price <= 400)
    evs = say(uid, None, "lunch please",
              fake(call("get_menu", restaurant_id=d.restaurant_id), call("add_to_cart", dish_id=d.id, quantity=1),
                   [("text", f"{d.name}, Rs {d.price}. Would you like to place this order?")]))
    pv = results(evs, "preview_order")
    assert pv and pv[0]["ok"] and pv[0]["result"]["confirmation_id"]
    evs = say(uid, evs[0]["id"], "yes", fake(place(), [("text", "Placed!")]))
    assert results(evs, "place_order")[0]["ok"] and len(orders_of(tok)) == 1


def test_no_auto_preview_when_nothing_was_ordered():
    uid, _ = new_user()
    evs = say(uid, None, "hi", fake([("text", "Hi! What would you like to eat?")]))
    assert not results(evs, "preview_order")
