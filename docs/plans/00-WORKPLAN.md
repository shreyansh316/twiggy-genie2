# Twiggy Genie: Overall Work Plan

Competition: India AI Open, Round 2, AI Engineer track. Team of two. Deadline Sun 27 Dec 2026, 11:59 PM IST.

## What is already done (Shreyansh, `backend/`)
All 39 tests pass locally.

| Piece | File | Status |
|---|---|---|
| Database models (users, restaurants, dishes, cart, confirmations, orders, conversations) | `models.py`, `db.py` | Done (SQLite; swap to Postgres for deploy) |
| Auth: signup, login, JWT, profile, `/api/eval/token` | `main.py`, `auth.py` | Done |
| Search, menu, cart, ETA | `commerce.py`, `api.py` | Done |
| Guardrails: allergens, diet, injection cleaning, "why blocked" reasons | `commerce.py` | Done |
| Preview → confirmation id → place, tracking simulator, cancel | `orders.py`, `orders_api.py` | Done |
| MCP server, 8 tools at `/mcp` | `mcp_server.py` | Done |
| Genie agent: streaming, same MCP tools, yes-gate | `agent.py`, `chat_api.py` | Done (needs `LLM_API_KEY` in `backend/.env`) |

## What is our work (Dhruv)
1. **Genie web app** (`frontend/`): the chat website. ← this plan
2. Deployment: backend on Render, frontend on Vercel, Postgres on Neon.
3. Eval script over 25+ intents, honest numbers in the README.
4. README + ARCHITECTURE.md.

## How we build the web app
Two roles, coordinated by Claude (the middleman). Neither role reads the backend; Claude hands them only what they need.

- **Designer**: writes `docs/plans/DESIGN.md` (the design spec), then reviews the build and lists fixes. Plan: `01-DESIGNER.md`.
- **Builder**: builds `frontend/` from DESIGN.md + the API contract, then applies the review fixes. Plan: `02-BUILDER.md`.

Order: Designer spec → Builder build → Designer review → Builder fixes → Claude verifies in the browser.

## Product scope for the web app
1. Landing page: what Genie is, the safety promise, sign up / log in.
2. Auth: sign up, log in (token in localStorage).
3. Onboarding / profile: city, address, diet, allergens, budget.
4. Chat (the main screen):
   - streaming replies
   - readable tool-call trace (collapsible per tool)
   - live cart panel
   - **Safety Shield** badge showing diet + allergens in force
   - **Why blocked?** reasons shown wherever a dish was blocked
   - order preview card with explicit confirm, then order tracking card
5. Orders page: list + live status.

## Brand rule
Max 3 colours: one major (60%), one secondary (30%), one accent (10%). Neutrals for text are allowed.
