# Backend API contract (for the frontend only)

Base URL: `process.env.NEXT_PUBLIC_API_URL` (local: `http://localhost:8000`). CORS is open.
Auth: send `Authorization: Bearer <token>` on every `/api/*` call except signup/login.
Errors: JSON `{ "error": "<code>", "message": "<human text>" }` with a 4xx status. Show `message`.

## Auth & profile
- `POST /api/auth/signup` `{email, password(min 6), name}` → `{token, user}` (409 if email taken)
- `POST /api/auth/login` `{email, password}` → `{token, user}` (401 wrong)
- `GET /api/me` → `user`
- `PUT /api/me` `{name?, address?, city?, diet?, allergens?: string[], budget?}` → `user`

`user` = `{id, email, name, address, city, lat, lng, diet, allergens: string[], budget}`
- `diet`: `"veg" | "jain" | "eggetarian" | "nonveg"`
- `city`: one of `Bengaluru, Mumbai, Delhi, Hyderabad, Chennai, Pune`
- allergen values in data: `peanut, tree_nut, dairy, gluten, egg, soy, shellfish` (typed aliases like "nuts", "milk" also work)
- Chat needs city AND address set, or preview_order fails. Make onboarding require both.

## Cart & orders (for the side panel / orders page)
- `GET /api/cart` → `cart`
- `DELETE /api/cart/items/{dish_id}` → `cart`
- `DELETE /api/cart` → `cart`

`cart` = `{restaurant: {id,name,is_open}|null, items: [{dish_id, name, quantity, unit_price, line_total, veg_type, spice_level(1-5), allergens, allowed, blocked_reason}], subtotal, item_count, eta_minutes, budget, within_budget, needs_extra_confirmation, issues: string[]}`

- `GET /api/orders` → `{orders: [order]}`
- `GET /api/orders/{id}` → `order` (poll every ~4s for live status)
- `POST /api/orders/{id}/cancel` → `order`

`order` = `{order_id, status, restaurant:{id,name}, items, total, address, eta_minutes, minutes_remaining, can_cancel, placed_at, updated_at}`
`status`: `PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`, or `CANCELLED`.

Ordering itself happens through the chat (the agent calls preview/place). The UI must NOT place orders directly; confirming is the user typing/clicking "yes" which sends the message "Yes, place the order".

## Chat (the main thing): `POST /api/chat`
Body `{message, conversation_id?}`. Response is a **Server-Sent Events stream** (`text/event-stream`). Read it with `fetch` + `ReadableStream` (EventSource can't POST). Each event:
```
event: <type>
data: <json>
```
Event types, in the order they can arrive:
| type | data | UI |
|---|---|---|
| `conversation` | `{id}` | save as conversation_id for next messages |
| `text` | `{delta}` | append to the current Genie bubble (streaming) |
| `tool_call` | `{id, name, args}` | add a trace row "running" |
| `tool_result` | `{id, name, ok, result}` | mark that row done/failed; render rich cards (below) |
| `cart` | `{cart}` | update the cart panel |
| `usage` | `{usage}` | ignore |
| `error` | `{message}` | show an inline error in the bubble |
| `done` | `{}` | stream finished |

Tool names: `search_restaurants, get_menu, add_to_cart, view_cart, preview_order, place_order, track_order, cancel_order`.

Rich rendering from `tool_result.result`:
- `search_restaurants` → `{results:[{id,name,cuisine,rating,eta_minutes,distance_km,matching_dishes:[dish]}]}`
- `get_menu` → `{id,name,dishes:[dish]}`; dishes with `allowed:false` carry `blocked_reason` → "Why blocked?"
- `preview_order` → `{confirmation_id, restaurant, items, total, eta_minutes, address, warnings: string[], requires_acknowledgement}` → render an **Order preview card** with "Confirm order" (sends "Yes, place the order") and "Change something" (focuses input).
- `place_order` → `order` → render an **Order tracking card** (poll `GET /api/orders/{id}`).
- failed results: `{error, message}`. `error == "blocked_by_guardrail"` or a message containing "not added:" is a **guardrail block** → render as a Safety Shield notice, not a scary error.

`dish` = `{id, name, price, veg_type, spice_level, allergens, eta_minutes, allowed, blocked_reason}`

History: `GET /api/chat/{conversation_id}` → `{id, messages:[{role, content}]}`.
