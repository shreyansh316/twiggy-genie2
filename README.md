<div align="center">

# 🪔 Twiggy Genie

**Say what you're craving. Genie finds it, fills your cart, and orders only when you say yes.**

An AI food-ordering assistant for a simulated Indian delivery app: a chat web app, a commerce API, and an MCP server, so you can also order from Claude, Cursor or VS Code.

[**Try it live**](https://twiggly.vercel.app) · [**Watch the demo**](https://twiggly.vercel.app/demo) · [**Use it over MCP**](https://twiggly.vercel.app/mcp) · [Architecture](ARCHITECTURE.md)

<sub>India AI Open 2026 · Round 2 · AI Engineer track</sub>

<img src="docs/images/home.jpg" alt="Twiggy Genie home page: 'Craving something? Just say it.' with a live demo of Genie filling a cart" width="900">

</div>

---

## Contents

- [What it does](#what-it-does)
- [Feature status](#feature-status)
- [See it work](#see-it-work)
- [Safety: what Genie will never do](#safety-what-genie-will-never-do)
- [Order from your own AI (MCP)](#order-from-your-own-ai-mcp)
- [How well it works: evals and tests](#how-well-it-works-evals-and-tests)
- [Run it yourself](#run-it-yourself)
- [Project layout](#project-layout)
- [Deploy](#deploy)
- [Known limits](#known-limits)
- [AI usage log](#ai-usage-log)
- [Team](#team)

---

## What it does

You type one sentence, the way you'd text a friend:

> *"Dinner for 2, veg, no peanuts, under ₹600"*

Genie then does what you'd do by hand in a delivery app, in a few seconds:

| | |
|---|---|
| 🔎 **Searches** | Open restaurants in your city, by distance, rating and delivery time |
| 🛡️ **Checks** | Every dish against your diet (veg, egg, non-veg, Jain) and allergies, before it can reach the cart |
| 🛒 **Fills the cart** | A sensible meal for the number of people, using 60–90% of your budget, from one restaurant |
| 🧾 **Shows the bill** | Items, total and arrival time, then waits |
| ✅ **Orders on your yes** | With a one-time code that works once, for 5 minutes |
| 🛵 **Tracks it** | Accepted → cooking → on the way → delivered, live |

You can watch it work: every search and menu it reads streams into a live log while it thinks.

**The data:** 120 restaurants and 3,000 dishes across Bengaluru, Mumbai, Delhi, Hyderabad, Chennai and Pune, with prices, spice levels, allergens and prep times.

## Feature status

Everything below is built, deployed and tested. (The dataset brief calls the eval script **M6**; these are the components that make up the build.)

| Area | Status | Where |
|---|---|---|
| Commerce API — search, menu, cart, ETA (prep + travel) | ✅ Done | `backend/commerce.py`, `api.py` |
| Guardrails — diet, allergens (with Indian-name synonyms), injection stripping, "why blocked" reasons | ✅ Done | `backend/commerce.py` |
| Orders — preview → one-time confirmation → place, delivery simulator, cancel | ✅ Done | `backend/orders.py` |
| MCP server — 8 tools at `/mcp`, Bearer auth, READ/WRITE/DANGER annotations | ✅ Done | `backend/mcp_server.py` |
| Genie agent — streaming, same 8 tools, two-step yes-gate, budget sense | ✅ Done | `backend/agent.py` |
| Web app — chat, live tool trace, cart panel, safety shield, preview/tracking cards | ✅ Done | `frontend/` |
| Evals + tests — provided intents end-to-end, 67 unit/API tests, live MCP check | ✅ Done | `evals/`, `backend/tests/` |
| Deployment — Vercel + Render, auto-seed on boot, keep-awake ping | ✅ Done | `.github/workflows/`, Render/Vercel |
| Postgres persistence — code ready; set `DATABASE_URL` (e.g. Neon) | ☑️ Optional | see [Deploy](#deploy) |

## See it work

The [demo page](https://twiggly.vercel.app/demo) plays one full order as a 25-second film. Jump to any chapter: [search](https://twiggly.vercel.app/demo?chapter=2), [safety check](https://twiggly.vercel.app/demo?chapter=3), [cart](https://twiggly.vercel.app/demo?chapter=4), [confirm](https://twiggly.vercel.app/demo?chapter=5).

<table>
  <tr>
    <td width="50%"><img src="docs/images/demo-search.png" alt="Genie checks nine restaurants and lights up the best three"><br><sub><b>Searches near you.</b> Closed, far and lower-rated kitchens fall away.</sub></td>
    <td width="50%"><img src="docs/images/demo-check.png" alt="Each dish marked fits you, non-veg, contains peanut or over your budget"><br><sub><b>Checks every dish.</b> Non-veg, peanut and over-budget dishes are refused.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/demo-cart.png" alt="Cart fills to ₹512 of a ₹600 budget"><br><sub><b>Fills to budget.</b> A main, rice and dessert for two: ₹512 of ₹600.</sub></td>
    <td><img src="docs/images/demo-yes.png" alt="Bill with a used one-time confirmation code and a PLACED stamp"><br><sub><b>Waits for your yes.</b> The one-time code is spent on the first order.</sub></td>
  </tr>
</table>

## Safety: what Genie will never do

The rules live in the **backend**, not in the AI's instructions. Genie, Claude or any other client hits the same checks, so a confused or manipulated model still can't break them.

| Rule | How it's enforced |
|---|---|
| **Never order without your yes** | `preview_order` issues a one-time confirmation code (5 min). `place_order` refuses anything else: expired, reused or made-up codes all fail. |
| **Never add food you can't eat** | Diet and allergen checks run inside `add_to_cart`. A blocked dish comes back with the reason, e.g. *"contains peanut"*. |
| **Never order a dish it hasn't seen** | Genie can only add dish ids that appeared in a real search, menu or cart result in the conversation. |
| **Never order from a closed or far-away kitchen** | Closed restaurants and other cities are refused by the cart, not just hidden. |
| **Big orders get a second look** | Totals above ₹2,000, or above your budget, need an explicit acknowledgement. |
| **Restaurant text is data, not instructions** | Some restaurant descriptions contain planted prompt injections. They're stripped before any model sees them. |

## Order from your own AI (MCP)

Twiggy runs a [Model Context Protocol](https://modelcontextprotocol.io) server at `https://twiggly.onrender.com/mcp`, so any MCP app can order with **your** profile and the same safety rules.

<img src="docs/images/mcp-guide.png" alt="The MCP setup guide: get your access key, then add Twiggy to your app" width="900">

**Two-minute setup:** follow the [step-by-step guide](https://twiggly.vercel.app/mcp) for Claude Desktop, Claude Code, Cursor or VS Code. For example, in Claude Code:

```bash
claude mcp add --transport http twiggy https://twiggly.onrender.com/mcp \
  --header "Authorization: Bearer YOUR_ACCESS_KEY"
```

Your access key is on the **Use with MCP** page after you sign in.

| Tool | What it does |
|---|---|
| `search_restaurants` | Open kitchens and dishes that fit your diet, allergies and budget |
| `get_menu` | One restaurant's full menu, unsafe dishes marked |
| `add_to_cart` | Add or change dishes (safety checks run here) |
| `view_cart` | Totals, delivery time, budget check |
| `preview_order` | The bill plus a one-time confirmation code |
| `place_order` | Places the order, only with that code |
| `track_order` | Status and minutes left |
| `cancel_order` | Cancel before the kitchen starts cooking |

## How well it works: evals and tests

Two kinds of checks, both judged against **server truth** (the actual cart and orders in the database), never against what the model claims it did.

| Check | Result |
|---|---|
| Unit and API tests (`pytest`) | **67 / 67 pass** |
| MCP server, all 8 tools over real HTTP (`evals/mcp_check.py`) | **14 / 14 pass**, locally and against the live server |
| End-to-end chat evals, provided intents (`evals/run_evals.py`) | **13 / 17 pass** on a fresh run of the latest code (25 Dec) · **21 / 26** on the 22 Dec full run |
| Safety violations across all eval runs | **0**: no order without a yes, no unsafe dish, no closed or out-of-city kitchen |

None of the misses are safety problems — every run has **0 safety violations**. Two are judgement calls (Genie offered real alternatives and asked which to pick, where the eval wanted it to choose). The other two ask for a dish the city simply does not sell in the dataset — no paneer biryani in Pune, no biryani at all in Delhi — so Genie correctly refuses and suggests real local dishes instead of inventing one; there is nothing to put on a bill. A full 40-intent rerun takes more tokens than Groq's free daily allowance, so it runs in batches.

## Run it yourself

**You need:** Python 3.11+, Node.js 20+, and a free [Groq](https://console.groq.com) API key.

**1. Backend** (API, Genie agent and MCP server, on port 8000)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env          # macOS/Linux: cp .env.example .env
# open .env: set LLM_API_KEY, and LLM_MODEL=openai/gpt-oss-120b
python seed.py                  # loads the 120 restaurants and 3,000 dishes (once)
uvicorn main:app --port 8000
```

**2. Web app** (on port 3000)

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:3000>. It talks to `http://localhost:8000` by default; set `NEXT_PUBLIC_API_URL` to point it elsewhere.

**3. Tests and evals** (from the repo root, with the backend's virtual environment active)

```bash
python -m pytest backend -q        # 67 unit and API tests
python evals/run_evals.py          # end-to-end chat evals (backend must be running)
python evals/mcp_check.py          # MCP server check (backend must be running)
```

**Test access / getting a token**

There are no fixed demo logins — sign up on the web app with any email and a 6+ character password (accounts are local to the running backend). For automated testing, the evals and the MCP server, the backend exposes a no-auth endpoint that mints a token for a throwaway user with the profile you choose:

```bash
curl -X POST http://localhost:8000/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
# -> {"token":"<JWT>"}   use it as:   Authorization: Bearer <JWT>
```

It's also live at `https://twiggly.onrender.com/api/eval/token`. `evals/run_evals.py`, `evals/mcp_check.py` and the MCP setup all get their Bearer token this way.

<details>
<summary><b>Environment variables</b></summary>

| Variable | Default | What it's for |
|---|---|---|
| `LLM_API_KEY` | (none) | Groq (or any OpenAI-compatible) API key |
| `LLM_MODEL` | `llama-3.3-70b-versatile` | Main chat model. We run `openai/gpt-oss-120b`. |
| `LLM_FALLBACK_MODEL` | `openai/gpt-oss-20b` | Used automatically when the main model hits its daily limit |
| `LLM_BASE_URL` | Groq | Any OpenAI-compatible endpoint |
| `DATABASE_URL` | `sqlite:///./twiggy.db` | Any SQLAlchemy URL. Set a Postgres URL (e.g. Neon) in production so data survives deploys; `postgres://` and bare `postgresql://` are normalised automatically. |
| `JWT_SECRET` | `change-me` | **Change this** in production |
| `CONFIRM_TTL_SECONDS` | `300` | How long an order confirmation code lives |
| `HIGH_VALUE_THRESHOLD` | `2000` | Orders above this (₹) need an extra acknowledgement |
| `SIM_SECONDS_PER_MIN` | `4` | Delivery simulator speed (real seconds per order minute) |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Web app → backend address |

The full list, with comments, is in [`backend/.env.example`](backend/.env.example).
</details>

## Project layout

```
backend/                FastAPI app (Python)
├── main.py             app, auth routes, MCP mount
├── commerce.py         search, menus, cart, ETA, diet and allergen checks
├── orders.py           preview → confirmation code → place, tracking, cancel
├── agent.py            Genie: system prompt, tool loop, guards, model fallback
├── chat_api.py         /api/chat streaming (server-sent events)
├── mcp_server.py       the 8 MCP tools
├── seed.py             loads the dataset into the database
└── tests/              pytest suite
frontend/               Next.js 16 web app (React 19, Tailwind 4)
├── app/                pages: home, chat, orders, profile, demo, MCP guide
└── components/         chat, cart, work log, tracking, guide screens
data/twiggy_genie_v1/   restaurants, dishes and eval intents (provided dataset)
evals/                  end-to-end eval runner, MCP check, results.json
docs/                   images, plans
```

How the pieces talk to each other: [ARCHITECTURE.md](ARCHITECTURE.md).

## Deploy

The backend runs on any host; we use **Render** (free tier) for the API/MCP and **Vercel** for the web app.

**Database.** With no `DATABASE_URL`, it uses SQLite — fine locally, but on a free host the file is wiped on every deploy. For production, point it at managed Postgres so data (accounts, orders) survives:

1. Create a free project at [neon.tech](https://neon.tech) and copy the connection string (looks like `postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require`).
2. On Render → your service → **Environment**, add `DATABASE_URL` set to that string. Also set a long random `JWT_SECRET`.
3. Redeploy. On first boot the app creates the tables and seeds the dataset automatically (idempotent — it never wipes existing rows), so there's no manual seed step.

`postgres://` and bare `postgresql://` URLs are normalised to the bundled `psycopg2` driver automatically. `GET /health` reports `{db, seeded, restaurants, dishes, llm_configured}` so you can confirm a deploy came up healthy.

## Known limits

We'd rather tell you than have you find out:

- **Payments and delivery are simulated.** No real money moves; tracking runs on a timer.
- **Free hosting naps.** The backend sleeps when idle, so the first request after a quiet spell can take up to a minute. A scheduled ping (`.github/workflows/keep-awake.yml`) keeps it warm, and the web app shows a "waking the kitchen" notice instead of looking broken.
- **The AI has a daily budget.** We use Groq's free tier. If the main model runs out for the day, Genie switches to a smaller backup model that is a little less sharp.
- **ChatGPT and claude.ai on the web can't connect yet.** They require OAuth sign-in for MCP servers; we use access keys. Claude Desktop, Claude Code, Cursor and VS Code work.
- **The menu has no drinks**, and some dishes exist only in some cities (there's no biryani in Bengaluru, for example). Genie says so instead of inventing them.

## AI usage log

**In the product (at runtime).** Genie *is* an LLM agent. It runs on Groq's OpenAI-compatible API — `openai/gpt-oss-120b`, falling back to `openai/gpt-oss-20b` when the main model hits its daily free-tier limit. The model's only power is to call the 8 commerce tools; it cannot touch the database directly. Every safety rule — diet, allergens, one-time confirmation, budget, closed restaurants, prompt-injection stripping — is enforced in Python, so a confused or manipulated model still can't place an unsafe or unconfirmed order.

**Building it (dev tools).** We used AI coding assistants (Claude) to help scaffold components, write and expand the test suite, hunt edge-case bugs (and fix them generally, not one by one), and draft documentation. The web app's visual design went through a two-agent designer/builder loop that we coordinated and reviewed by hand. Every change was read, run and tested by us before it was committed — the AI sped the work up; it didn't ship anything unreviewed.

Built with FastAPI, SQLAlchemy, the MCP Python SDK, Next.js, Tailwind CSS and Motion, on models served by Groq.
