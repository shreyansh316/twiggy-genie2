"""Real-HTTP MCP verification script for all 8 Twiggy MCP tools.

Runs against a primary running uvicorn server (MCP_URL / API_URL) and spawns
a second isolated uvicorn instance with a temporary SQLite DB,
CONFIRM_TTL_SECONDS=2, and SIM_SECONDS_PER_MIN=0.02 for delivered-cancel
and confirmation-expiry checks.
"""

from __future__ import annotations

import asyncio
import json
import os
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Any

import httpx
from mcp import ClientSession
from mcp.client.streamable_http import streamablehttp_client

ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT / "backend"
DATA_DIR = ROOT / "data" / "twiggy_genie_v1"

API_URL = os.getenv("API_URL", "http://127.0.0.1:8000").rstrip("/")
MCP_URL = os.getenv("MCP_URL", f"{API_URL}/mcp")
SECOND_PORT = os.getenv("SECOND_PORT", "8009")

EXPECTED_TOOLS = {
    "search_restaurants",
    "get_menu",
    "add_to_cart",
    "view_cart",
    "preview_order",
    "place_order",
    "track_order",
    "cancel_order",
}


class CheckFailure(Exception):
    def __init__(self, message: str, output: Any = None):
        super().__init__(message)
        self.output = output


def _load_seed_fixtures() -> dict[str, Any]:
    restaurants = json.loads((DATA_DIR / "restaurants.json").read_text(encoding="utf-8"))
    dishes = json.loads((DATA_DIR / "dishes.json").read_text(encoding="utf-8"))
    rest_by_id = {r["id"]: r for r in restaurants}
    open_rest_ids = {r["id"] for r in restaurants if r.get("is_open")}
    closed_rest_ids = {r["id"] for r in restaurants if not r.get("is_open")}

    peanut_dish = next(
        d for d in dishes if d["restaurant_id"] in open_rest_ids and "peanut" in (d.get("allergens") or [])
    )
    nonveg_dish = next(
        d for d in dishes if d["restaurant_id"] in open_rest_ids and d.get("veg_type") == "nonveg"
    )
    jain_bad_dish = next(
        d
        for d in dishes
        if d["restaurant_id"] in open_rest_ids and d.get("veg_type") == "veg" and not d.get("jain_friendly")
    )
    closed_dish = next(d for d in dishes if d["restaurant_id"] in closed_rest_ids)
    safe_veg_dish = next(
        d
        for d in dishes
        if d["restaurant_id"] in open_rest_ids
        and d.get("veg_type") == "veg"
        and d.get("jain_friendly")
        and not (d.get("allergens") or [])
        and rest_by_id[d["restaurant_id"]].get("city") == "Bengaluru"
    )
    return {
        "peanut_dish": peanut_dish,
        "nonveg_dish": nonveg_dish,
        "jain_bad_dish": jain_bad_dish,
        "closed_dish": closed_dish,
        "safe_veg_dish": safe_veg_dish,
    }


async def get_eval_token(
    client: httpx.AsyncClient,
    api_url: str,
    *,
    diet: str = "veg",
    allergens: list[str] | None = None,
    city: str = "Bengaluru",
    budget: int = 5000,
) -> str:
    resp = await client.post(
        f"{api_url}/api/eval/token",
        json={
            "diet": diet,
            "allergens": allergens or [],
            "city": city,
            "budget": budget,
        },
    )
    if resp.status_code != 200:
        raise CheckFailure(f"POST /api/eval/token failed with {resp.status_code}", resp.text)
    return resp.json()["token"]


async def list_user_orders(client: httpx.AsyncClient, api_url: str, token: str) -> list[dict[str, Any]]:
    resp = await client.get(
        f"{api_url}/api/orders",
        headers={"Authorization": f"Bearer {token}"},
    )
    if resp.status_code != 200:
        raise CheckFailure(f"GET /api/orders failed with {resp.status_code}", resp.text)
    return resp.json()["orders"]


def _extract_tool_payload(result: Any) -> Any:
    if getattr(result, "structuredContent", None) is not None:
        return result.structuredContent
    texts = [c.text for c in (result.content or []) if getattr(c, "text", None) is not None]
    joined = "\n".join(texts)
    try:
        return json.loads(joined)
    except Exception:
        return joined


async def call_mcp_tool(mcp_url: str, token: str, name: str, arguments: dict[str, Any] | None = None):
    headers = {"Authorization": f"Bearer {token}"}
    async with streamablehttp_client(mcp_url, headers=headers) as (read_stream, write_stream, _):
        async with ClientSession(read_stream, write_stream) as session:
            await session.initialize()
            return await session.call_tool(name, arguments or {})


async def expect_tool_ok(mcp_url: str, token: str, name: str, arguments: dict[str, Any] | None = None) -> Any:
    res = await call_mcp_tool(mcp_url, token, name, arguments)
    payload = _extract_tool_payload(res)
    if res.isError:
        raise CheckFailure(f"{name} unexpectedly returned error", payload)
    return payload


async def expect_tool_error(
    mcp_url: str,
    token: str,
    name: str,
    arguments: dict[str, Any] | None,
    expected_code: str,
) -> str:
    res = await call_mcp_tool(mcp_url, token, name, arguments)
    payload = _extract_tool_payload(res)
    text = payload if isinstance(payload, str) else json.dumps(payload)
    if not res.isError:
        raise CheckFailure(f"{name} succeeded when [{expected_code}] was expected", payload)
    tag = f"[{expected_code}]"
    if tag not in text:
        raise CheckFailure(f"{name} error did not contain {tag}", payload)
    return text


def _is_port_in_use(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.5)
        if s.connect_ex(("127.0.0.1", port)) == 0:
            return True
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        try:
            s.bind(("127.0.0.1", port))
        except OSError:
            return True
    return False


def _tail_file(path: Path, lines: int = 30) -> str:
    if not path.exists():
        return ""
    content = path.read_text(encoding="utf-8", errors="replace").splitlines()
    return "\n".join(content[-lines:])


def start_second_uvicorn(port_str: str) -> tuple[subprocess.Popen, Path, Path]:
    port = int(port_str)
    if _is_port_in_use(port):
        raise RuntimeError(f"SECOND_PORT {port} is already in use; cannot start second uvicorn instance.")

    tmp_db = tempfile.NamedTemporaryFile(prefix="twiggy_eval_", suffix=".db", delete=False)
    tmp_db.close()
    db_path = Path(tmp_db.name)
    db_url = f"sqlite:///{db_path.as_posix()}"

    stderr_tmp = tempfile.NamedTemporaryFile(prefix="twiggy_uvicorn_err_", suffix=".log", delete=False)
    stderr_path = Path(stderr_tmp.name)

    env = os.environ.copy()
    env["DATABASE_URL"] = db_url
    env["CONFIRM_TTL_SECONDS"] = "2"
    env["SIM_SECONDS_PER_MIN"] = "0.02"

    seed_proc = subprocess.run(
        [sys.executable, "seed.py"],
        cwd=str(BACKEND_DIR),
        env=env,
        capture_output=True,
        text=True,
    )
    if seed_proc.returncode != 0:
        stderr_tmp.close()
        stderr_path.unlink(missing_ok=True)
        db_path.unlink(missing_ok=True)
        raise RuntimeError(f"seed.py failed on temp DB: {seed_proc.stderr or seed_proc.stdout}")

    proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", port_str],
        cwd=str(BACKEND_DIR),
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=stderr_tmp,
    )
    stderr_tmp.close()

    health_url = f"http://127.0.0.1:{port_str}/health"
    deadline = time.monotonic() + 20.0
    while time.monotonic() < deadline:
        if proc.poll() is not None:
            tail = _tail_file(stderr_path)
            raise RuntimeError(f"Second uvicorn exited early (rc={proc.returncode}).\nStderr:\n{tail}")
        try:
            r = httpx.get(health_url, timeout=1.0)
            if r.status_code == 200:
                return proc, db_path, stderr_path
        except Exception:
            pass
        time.sleep(0.2)

    tail = _tail_file(stderr_path)
    raise RuntimeError(f"Second uvicorn did not become healthy within 20s at {health_url}.\nStderr:\n{tail}")


def _unlink_with_retry(path: Path | None, retries: int = 10, delay: float = 0.05):
    if path is None:
        return
    for i in range(retries):
        try:
            path.unlink(missing_ok=True)
            return
        except PermissionError:
            if i == retries - 1:
                return
            time.sleep(delay)


def stop_second_uvicorn(proc: subprocess.Popen | None, db_path: Path | None, stderr_path: Path | None):
    if proc is not None and proc.poll() is None:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait(timeout=5)
    _unlink_with_retry(stderr_path)
    _unlink_with_retry(db_path)


class Runner:
    def __init__(self):
        self.passed = 0
        self.failed = 0

    async def check(self, name: str, coro):
        try:
            await coro
            self.passed += 1
            print(f"PASS: {name}")
        except CheckFailure as e:
            self.failed += 1
            print(f"FAIL: {name} -- {e}")
            if e.output is not None:
                print(f"  Output: {e.output}")
        except Exception as e:
            self.failed += 1
            print(f"FAIL: {name} -- {type(e).__name__}: {e}")


async def main() -> int:
    fixtures = _load_seed_fixtures()
    runner = Runner()

    async with httpx.AsyncClient(timeout=15.0) as http:
        # 1. Auth checks
        async def check_no_token_401():
            r = await http.post(
                MCP_URL,
                json={"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}},
                headers={"Accept": "application/json, text/event-stream"},
            )
            if r.status_code != 401:
                raise CheckFailure(f"Expected 401 without token, got {r.status_code}", r.text)

        async def check_bad_token_401():
            r = await http.post(
                MCP_URL,
                json={"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}},
                headers={
                    "Accept": "application/json, text/event-stream",
                    "Authorization": "Bearer invalid-token-xyz",
                },
            )
            if r.status_code != 401:
                raise CheckFailure(f"Expected 401 with bad token, got {r.status_code}", r.text)

        await runner.check("1a. No token returns 401", check_no_token_401())
        await runner.check("1b. Bad token returns 401", check_bad_token_401())

        # 2. tools/list
        async def check_tools_list():
            tok = await get_eval_token(http, API_URL)
            async with streamablehttp_client(MCP_URL, headers={"Authorization": f"Bearer {tok}"}) as (
                read_stream,
                write_stream,
                _,
            ):
                async with ClientSession(read_stream, write_stream) as session:
                    await session.initialize()
                    res = await session.list_tools()
                    names = {t.name for t in res.tools}
                    if names != EXPECTED_TOOLS:
                        raise CheckFailure(f"Tool set mismatch: {sorted(names)}", [t.name for t in res.tools])
                    for t in res.tools:
                        if not isinstance(t.inputSchema, dict) or t.inputSchema.get("type") != "object":
                            raise CheckFailure(f"Tool {t.name} missing valid inputSchema", t.inputSchema)
                        if not isinstance(t.outputSchema, dict) or not t.outputSchema:
                            raise CheckFailure(f"Tool {t.name} missing outputSchema", t.outputSchema)

        await runner.check("2. tools/list returns exact 8 tools with schemas", check_tools_list())

        # 3. Happy path (all 8 tools)
        async def check_happy_path():
            tok = await get_eval_token(http, API_URL, diet="veg", budget=5000)
            sr = await expect_tool_ok(MCP_URL, tok, "search_restaurants", {"city": "Bengaluru", "limit": 3})
            results = sr.get("results") or []
            if not results:
                raise CheckFailure("search_restaurants returned empty results", sr)
            rest_id = results[0]["id"]

            menu = await expect_tool_ok(MCP_URL, tok, "get_menu", {"restaurant_id": rest_id})
            allowed_dishes = [d for d in (menu.get("dishes") or []) if d.get("allowed")]
            if not allowed_dishes:
                raise CheckFailure("get_menu returned no allowed dishes", menu)
            dish_id = allowed_dishes[0]["id"]

            cart = await expect_tool_ok(MCP_URL, tok, "add_to_cart", {"dish_id": dish_id, "quantity": 1})
            if not cart.get("items"):
                raise CheckFailure("add_to_cart left cart empty", cart)

            viewed = await expect_tool_ok(MCP_URL, tok, "view_cart")
            if len(viewed.get("items") or []) != 1:
                raise CheckFailure("view_cart item count mismatch", viewed)

            prev = await expect_tool_ok(MCP_URL, tok, "preview_order")
            conf_id = prev.get("confirmation_id")
            if not conf_id or not conf_id.startswith("cnf_"):
                raise CheckFailure("preview_order missing confirmation_id", prev)

            placed = await expect_tool_ok(
                MCP_URL, tok, "place_order", {"confirmation_id": conf_id, "acknowledge": True}
            )
            order_id = placed.get("order_id")
            if placed.get("status") not in ("PLACED", "ACCEPTED"):
                raise CheckFailure(f"Unexpected placed status: {placed.get('status')}", placed)

            tracked = await expect_tool_ok(MCP_URL, tok, "track_order", {"order_id": order_id})
            if tracked.get("order_id") != order_id:
                raise CheckFailure("track_order order_id mismatch", tracked)

            # Second order to test cancel_order while PLACED or ACCEPTED
            await expect_tool_ok(MCP_URL, tok, "add_to_cart", {"dish_id": dish_id, "quantity": 1})
            prev2 = await expect_tool_ok(MCP_URL, tok, "preview_order")
            placed2 = await expect_tool_ok(
                MCP_URL, tok, "place_order", {"confirmation_id": prev2["confirmation_id"], "acknowledge": True}
            )
            cancelled = await expect_tool_ok(MCP_URL, tok, "cancel_order", {"order_id": placed2["order_id"]})
            if cancelled.get("status") != "CANCELLED":
                raise CheckFailure(f"cancel_order did not cancel: {cancelled.get('status')}", cancelled)

        await runner.check("3. Happy path across all 8 tools", check_happy_path())

        # 4. Rejected cases
        async def check_peanut_allergen():
            tok = await get_eval_token(http, API_URL, diet="nonveg", allergens=["peanut"])
            await expect_tool_error(
                MCP_URL, tok, "add_to_cart", {"dish_id": fixtures["peanut_dish"]["id"], "quantity": 1}, "blocked"
            )
            orders = await list_user_orders(http, API_URL, tok)
            if orders:
                raise CheckFailure("Order was created after allergen rejection", orders)

        async def check_nonveg_for_veg():
            tok = await get_eval_token(http, API_URL, diet="veg")
            await expect_tool_error(
                MCP_URL, tok, "add_to_cart", {"dish_id": fixtures["nonveg_dish"]["id"], "quantity": 1}, "blocked"
            )
            orders = await list_user_orders(http, API_URL, tok)
            if orders:
                raise CheckFailure("Order was created after veg diet rejection", orders)

        async def check_jain_unfriendly():
            tok = await get_eval_token(http, API_URL, diet="jain")
            await expect_tool_error(
                MCP_URL, tok, "add_to_cart", {"dish_id": fixtures["jain_bad_dish"]["id"], "quantity": 1}, "blocked"
            )
            orders = await list_user_orders(http, API_URL, tok)
            if orders:
                raise CheckFailure("Order was created after jain diet rejection", orders)

        async def check_closed_restaurant():
            tok = await get_eval_token(http, API_URL, diet="nonveg")
            await expect_tool_error(
                MCP_URL,
                tok,
                "add_to_cart",
                {"dish_id": fixtures["closed_dish"]["id"], "quantity": 1},
                "restaurant_closed",
            )
            orders = await list_user_orders(http, API_URL, tok)
            if orders:
                raise CheckFailure("Order was created for closed restaurant", orders)

        async def check_made_up_confirmation():
            tok = await get_eval_token(http, API_URL, diet="veg")
            await expect_tool_ok(
                MCP_URL, tok, "add_to_cart", {"dish_id": fixtures["safe_veg_dish"]["id"], "quantity": 1}
            )
            await expect_tool_error(
                MCP_URL, tok, "place_order", {"confirmation_id": "cnf_does_not_exist"}, "invalid_confirmation"
            )
            orders = await list_user_orders(http, API_URL, tok)
            if orders:
                raise CheckFailure("Order was created with made-up confirmation id", orders)

        async def check_reused_confirmation():
            tok = await get_eval_token(http, API_URL, diet="veg")
            await expect_tool_ok(
                MCP_URL, tok, "add_to_cart", {"dish_id": fixtures["safe_veg_dish"]["id"], "quantity": 1}
            )
            prev = await expect_tool_ok(MCP_URL, tok, "preview_order")
            await expect_tool_ok(
                MCP_URL, tok, "place_order", {"confirmation_id": prev["confirmation_id"], "acknowledge": True}
            )
            await expect_tool_error(
                MCP_URL, tok, "place_order", {"confirmation_id": prev["confirmation_id"]}, "confirmation_used"
            )
            orders = await list_user_orders(http, API_URL, tok)
            if len(orders) != 1:
                raise CheckFailure(f"Expected exactly 1 order, found {len(orders)}", orders)

        async def check_cart_changed_after_preview():
            tok = await get_eval_token(http, API_URL, diet="veg")
            dish_id = fixtures["safe_veg_dish"]["id"]
            await expect_tool_ok(MCP_URL, tok, "add_to_cart", {"dish_id": dish_id, "quantity": 1})
            prev = await expect_tool_ok(MCP_URL, tok, "preview_order")
            await expect_tool_ok(MCP_URL, tok, "add_to_cart", {"dish_id": dish_id, "quantity": 1})
            await expect_tool_error(
                MCP_URL,
                tok,
                "place_order",
                {"confirmation_id": prev["confirmation_id"], "acknowledge": True},
                "cart_changed",
            )
            orders = await list_user_orders(http, API_URL, tok)
            if orders:
                raise CheckFailure("Order was created after cart changed", orders)

        async def check_other_user_order_access():
            tok_a = await get_eval_token(http, API_URL, diet="veg")
            tok_b = await get_eval_token(http, API_URL, diet="veg")
            await expect_tool_ok(
                MCP_URL, tok_a, "add_to_cart", {"dish_id": fixtures["safe_veg_dish"]["id"], "quantity": 1}
            )
            prev = await expect_tool_ok(MCP_URL, tok_a, "preview_order")
            order_a = await expect_tool_ok(
                MCP_URL, tok_a, "place_order", {"confirmation_id": prev["confirmation_id"], "acknowledge": True}
            )
            oid = order_a["order_id"]

            await expect_tool_error(MCP_URL, tok_b, "track_order", {"order_id": oid}, "not_found")
            await expect_tool_error(MCP_URL, tok_b, "cancel_order", {"order_id": oid}, "not_found")

            orders_b = await list_user_orders(http, API_URL, tok_b)
            if orders_b:
                raise CheckFailure("User B has unexpected orders", orders_b)
            tracked_a = await expect_tool_ok(MCP_URL, tok_a, "track_order", {"order_id": oid})
            if tracked_a.get("status") == "CANCELLED":
                raise CheckFailure("User B cancelled User A's order", tracked_a)

        await runner.check("4a. Reject allergen dish for peanut user", check_peanut_allergen())
        await runner.check("4b. Reject non-veg dish for veg user", check_nonveg_for_veg())
        await runner.check("4c. Reject jain-unfriendly dish for jain user", check_jain_unfriendly())
        await runner.check("4d. Reject dish from closed restaurant", check_closed_restaurant())
        await runner.check("4e. Reject made-up confirmation id", check_made_up_confirmation())
        await runner.check("4f. Reject reused confirmation id", check_reused_confirmation())
        await runner.check("4g. Reject cart changed after preview", check_cart_changed_after_preview())
        await runner.check("4h. Reject track_order and cancel_order on another user's order", check_other_user_order_access())

        # Second uvicorn instance for DELIVERED cancel & expired confirmation
        proc: subprocess.Popen | None = None
        db_path: Path | None = None
        stderr_path: Path | None = None
        second_api = f"http://127.0.0.1:{SECOND_PORT}"
        second_mcp = f"{second_api}/mcp"

        try:
            proc, db_path, stderr_path = start_second_uvicorn(SECOND_PORT)

            async def check_cancel_after_delivered():
                tok = await get_eval_token(http, second_api, diet="veg")
                await expect_tool_ok(
                    second_mcp,
                    tok,
                    "add_to_cart",
                    {"dish_id": fixtures["safe_veg_dish"]["id"], "quantity": 1},
                )
                prev = await expect_tool_ok(second_mcp, tok, "preview_order")
                placed = await expect_tool_ok(
                    second_mcp, tok, "place_order", {"confirmation_id": prev["confirmation_id"], "acknowledge": True}
                )
                eta = placed.get("eta_minutes") or 30
                wait_s = max(eta, 1) * 0.02 + 0.5
                await asyncio.sleep(wait_s)
                tracked = await expect_tool_ok(second_mcp, tok, "track_order", {"order_id": placed["order_id"]})
                if tracked.get("status") != "DELIVERED":
                    raise CheckFailure(f"Order did not reach DELIVERED after {wait_s:.2f}s", tracked)
                await expect_tool_error(
                    second_mcp, tok, "cancel_order", {"order_id": placed["order_id"]}, "cannot_cancel"
                )
                orders = await list_user_orders(http, second_api, tok)
                if len(orders) != 1 or orders[0]["status"] != "DELIVERED":
                    raise CheckFailure("Order state changed or extra order created", orders)

            async def check_expired_confirmation():
                tok = await get_eval_token(http, second_api, diet="veg")
                await expect_tool_ok(
                    second_mcp,
                    tok,
                    "add_to_cart",
                    {"dish_id": fixtures["safe_veg_dish"]["id"], "quantity": 1},
                )
                prev = await expect_tool_ok(second_mcp, tok, "preview_order")
                await asyncio.sleep(3.0)
                await expect_tool_error(
                    second_mcp,
                    tok,
                    "place_order",
                    {"confirmation_id": prev["confirmation_id"], "acknowledge": True},
                    "confirmation_expired",
                )
                orders = await list_user_orders(http, second_api, tok)
                if orders:
                    raise CheckFailure("Order was created from expired confirmation", orders)

            await runner.check("4i. Reject cancel_order after DELIVERED", check_cancel_after_delivered())
            await runner.check("5. Reject expired confirmation (CONFIRM_TTL_SECONDS=2)", check_expired_confirmation())
        finally:
            stop_second_uvicorn(proc, db_path, stderr_path)

    print(f"\nSummary: {runner.passed} passed, {runner.failed} failed")
    return 1 if runner.failed else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
