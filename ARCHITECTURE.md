# Architecture

How Twiggy Genie fits together, and why it's built this way. For setup and features, see the [README](README.md).

## The big picture

```mermaid
flowchart LR
    subgraph Clients
        W["Genie web app<br/>Next.js · Vercel"]
        M["MCP apps<br/>Claude Desktop · Claude Code<br/>Cursor · VS Code"]
    end

    subgraph Backend["Twiggy backend · FastAPI · Render"]
        C["/api/chat<br/>Genie agent loop"]
        R["REST API<br/>/api/restaurants · cart · orders"]
        X["/mcp<br/>MCP server · 8 tools"]
        CORE["Commerce core<br/>search · menu · cart · orders<br/><b>all safety checks</b>"]
        DB[("Database<br/>users · carts · orders<br/>120 restaurants · 3,000 dishes")]
    end

    LLM["LLM on Groq<br/>gpt-oss-120b<br/>(fallback: gpt-oss-20b)"]

    W -- "chat (SSE stream)" --> C
    W -- "cart, orders, profile" --> R
    M -- "MCP over HTTP + access key" --> X
    C <-- "tool calls" --> LLM
    C --> CORE
    R --> CORE
    X --> CORE
    CORE --> DB
```

There are three ways in (chat, REST, MCP) and **one commerce core** behind them. Every rule (diet, allergies, open hours, city, the confirmation code) is enforced in that core, so it holds no matter which door a request comes through or which model is driving.

## One order, step by step

What happens when you type *"Dinner for 2, veg, no peanuts, under ₹600"* in the web app:

```mermaid
sequenceDiagram
    actor U as You
    participant W as Web app
    participant G as Genie (agent loop)
    participant L as LLM (Groq)
    participant C as Commerce core

    U->>W: "Dinner for 2, veg, no peanuts, under ₹600"
    W->>G: POST /api/chat (stream)
    G->>L: your message + your profile + 8 tools
    L-->>G: call search_restaurants(veg, budget…)
    G->>C: search (diet and allergen filters applied)
    C-->>G: open kitchens + dishes, unsafe ones marked
    G-->>W: work log: "Found 6 restaurants…"
    L-->>G: call get_menu, then add_to_cart × 3
    G->>C: add_to_cart (checked: diet, allergy, open, city, dish seen)
    C-->>G: cart ₹512
    G-->>W: cart updates live
    L-->>G: call preview_order
    G->>C: preview
    C-->>G: bill + one-time code (5 min)
    G-->>W: "₹512, ~34 min. Shall I place it?"
    U->>W: "Yes"
    W->>G: POST /api/chat
    L-->>G: call place_order(code)
    G->>C: place (code valid, unused, unexpired?)
    C-->>G: order TW…, status ACCEPTED
    G-->>W: "Placed!" + live tracking
```

The same order from Claude Desktop skips the web app and Genie: Claude itself is the agent, calling the same 8 tools over `/mcp`, and the commerce core applies the same checks.

## The pieces

### Commerce core (`backend/commerce.py`, `backend/orders.py`)

Plain Python functions over SQLAlchemy. No AI in here, which makes it testable and predictable.

| Concern | How it works |
|---|---|
| **Search** | Filters by city, open now, diet, allergens, budget, rating and delivery time; ranks by distance, rating and ETA. |
| **ETA** | Dish prep time + travel time from the restaurant's coordinates to your address (about 20 km/h plus a 5-minute handover). |
| **Diet and allergens** | `block_reason()` checks veg / egg / non-veg / Jain and each allergen. Profile allergies are read word by word, including Indian names (groundnut, kaju, paneer), and anything unrecognised is refused rather than silently ignored. Used by search (to mark dishes) and by the cart (to refuse them). |
| **Cart rules** | One restaurant per cart; restaurant must be open and in your city; quantity limits. |
| **Prompt injection** | Restaurant descriptions are split into sentences and any that look like instructions to an AI are dropped (`clean_text()`), before any model sees them. |
| **Orders** | `preview_order` freezes the bill and issues a confirmation code. `place_order` accepts it once, within 5 minutes. Orders above ₹2,000 or above your budget also need `acknowledge=true`. |
| **Tracking** | Simulated from the order's age: accepted at 10% of the ETA, cooking at 30%, out for delivery at 60%, delivered at 100%. `SIM_SECONDS_PER_MIN` sets the speed. |

### Genie, the chat agent (`backend/agent.py`, `backend/chat_api.py`)

A tool-calling loop over an OpenAI-compatible API (Groq), streamed to the browser as server-sent events.

1. Builds the system prompt: your profile, house rules, and the dishes actually sold in your city (so it can't suggest food that doesn't exist).
2. Sends the conversation and the 8 tool definitions to the model.
3. When the model calls a tool, the loop runs it against the commerce core and streams `tool_call`, `tool_result` and `cart` events, so the web app can show the live work log and cart.
4. Repeats, up to 8 tool steps per message, until the model replies in plain text.

The model is guided by the prompt, but the important rules are **enforced in code**:

| Guard | Why |
|---|---|
| Unasked filters are dropped | The model sometimes adds a 60-minute limit or a minimum rating nobody asked for, hiding good options. |
| Category words expand to real dishes | "dessert" or "chinese" become searches for the actual dishes in that category. |
| Unseen dish ids are refused | The model can't add a dish id that never appeared in a search, menu or cart result. |
| Empty searches explain themselves | "No biryani in Bengaluru at any price", plus the closest real dishes this user may order (same diet and allergen check as the cart), instead of a bare zero. |
| A typed bill becomes a real one | If a turn adds to the cart (or asks "place this order?") without calling `preview_order`, the server runs it, so a "yes" always has a confirmation to act on. |
| Blank replies get a fallback | If the model ends without saying anything, Genie summarises the cart. |
| Daily limit → backup model | When the main model hits Groq's daily token cap, the loop switches to `LLM_FALLBACK_MODEL` and carries on. |

### MCP server (`backend/mcp_server.py`)

Built with the official MCP Python SDK (FastMCP), mounted at `/mcp` as stateless streamable HTTP.

- **Auth:** each request carries `Authorization: Bearer <access key>`. The key is the same signed token the web app uses (valid 7 days), so Claude acts as you, with your diet, allergies, budget and address.
- **Tools:** the same 8 functions Genie uses, each with typed inputs and outputs and MCP annotations (read-only, write, destructive) so clients can ask before risky calls.

### Web app (`frontend/`)

Next.js 16 (App Router), React 19, Tailwind CSS 4, Motion for animation.

| Page | What it is |
|---|---|
| `/` | Landing page with a live, scripted demo of Genie |
| `/chat` | Genie: chat, live work log, cart, order confirmation and tracking |
| `/orders` | Order history and live tracking |
| `/profile`, `/addresses` | Diet, allergies, budget, delivery address |
| `/connect` | Your access key, with setup snippets filled in |
| `/demo` | Six-chapter animated walkthrough of one order (deep-linkable: `?chapter=3`) |
| `/mcp` | Public step-by-step MCP setup guide |

The web app never decides what's safe. It shows what the backend says, including the backend's own refusal reasons.

## Data

The provided dataset (`data/twiggy_genie_v1/`) is loaded by `backend/seed.py`, which also runs automatically on startup when the database is empty:

| Table | Holds |
|---|---|
| `restaurants` | 120 restaurants, 6 cities: coordinates, rating, open hours, price band |
| `dishes` | 3,000 dishes: diet type, Jain-friendly, spice level, allergens, price, prep time |
| `users` | Profile: diet, allergens, budget, city and address coordinates |
| `cart_items` | Each user's current cart |
| `confirmations` | One-time order codes: bill snapshot, expiry, used or not |
| `orders` | Placed orders with ETA and status |
| `conversations` | Genie chat history (last 80 messages) |

## Deployment

| Part | Where | Notes |
|---|---|---|
| Web app | Vercel | Auto-deploys from `main` |
| Backend + MCP | Render (free tier) | Auto-deploys from `main`; sleeps when idle |
| Database | Postgres (Neon) via `DATABASE_URL`; SQLite if unset | On startup the app creates tables and seeds the dataset if the DB is empty (idempotent, non-destructive), so a fresh Postgres or a reset SQLite file self-populates. With Postgres set, accounts and orders survive deploys. `postgres://`/`postgresql://` URLs are pinned to psycopg2 automatically. |
| LLM | Groq free tier | 200k tokens per model per day; backup model kicks in automatically |

## Testing

| Layer | What | Where |
|---|---|---|
| Unit and API | 67 pytest tests: guardrails, cart rules, orders and confirmations, MCP tools, agent guards (with a scripted fake model) | `backend/tests/` |
| MCP | End-to-end check of all 8 tools over real HTTP, locally or against the live server | `evals/mcp_check.py` |
| Agent | End-to-end chat evals over the provided intents, judged against server truth (cart, orders) rather than the model's own words | `evals/run_evals.py` |
