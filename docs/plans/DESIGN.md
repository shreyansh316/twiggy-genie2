# Genie Design Spec (v1)

Owner: Designer. Builder implements this in Next.js + Tailwind. If something is not specified here, pick the option that adds the least visual noise and flag it in your build notes. Do not invent new colours, fonts, radii or shadows.

> **§9 "v2 direction" (at the end) overrides anything below that conflicts with it**: gradients, glass, spacing, images, motion and the Genie avatar. Where §9 is silent, §1-8 still apply.

---

## 1. Concept & voice

Genie is Twiggy's ordering assistant. You say what you want in plain words; Genie finds it, checks it against your diet and allergies, shows you the exact order and waits for your yes. The promise is **provably safe ordering**: every block has a reason you can read, nothing is placed without your confirmation. The look is a warm kitchen, not a lab: cream paper, curry-leaf green for trust, a chilli-red spark for action. Voice is short, warm and specific ("Kept out 2 dishes with peanuts"), never clinical ("Guardrail violation"), never cute ("Oopsie!").

Copy rules:
- Sentence case everywhere. No exclamation marks except the order-delivered moment.
- Numbers are concrete: `₹249`, `28 min`, `Spice 3/5`. Rupee sign with no space. Use tabular numerals for prices and times.
- Blocks are framed as protection: "Kept out: contains peanuts", never "Error" or "Denied".

---

## 2. Colour

### Brand colours (exactly 3)

| Role | Share | Name | Hex | Used for |
|---|---|---|---|---|
| Major | 60% | Rice | `#FFF7EE` | Page canvas on every screen, input fields' page backdrop, landing sections |
| Secondary | 30% | Curry leaf | `#1F3D2B` | Header text/logo, headings on landing, Safety Shield badge, secondary buttons (outline), user chat bubble fill, footer band, veg mark, focus rings, tool-trace "done" ticks, dark landing band |
| Accent | 10% | Chilli | `#C73E1D` | Primary CTA fill (one per view), "Confirm order" button, cart count dot, active progress step, non-veg mark, real errors, text-link hover |

### Allowed shades (same hue, never new colours)

| Token | Hex | Use |
|---|---|---|
| `leaf-50` | `#EAF0EB` | Safety Shield tint, "Why blocked?" pill bg, selected chip bg, trace row bg on hover |
| `leaf-100` | `#D3E0D6` | Selected chip border, progress track (done) |
| `leaf-700` | `#16301F` | Secondary hover/pressed |
| `chilli-50` | `#FBEAE4` | Error banner bg, warning row bg in order preview |
| `chilli-600` | `#B3361A` | Primary hover |
| `chilli-700` | `#A8331A` | Primary pressed; chilli text on `chilli-50` |

### Neutrals (text and structure only)

| Token | Hex | Use |
|---|---|---|
| `surface` | `#FFFFFF` | Cards, chat Genie bubble, inputs, popovers, cart panel |
| `ink` | `#1A1714` | Body text, headings in app |
| `muted` | `#6B635B` | Secondary text, captions, placeholders, trace args |
| `line` | `#E9DFD3` | Hairline borders, dividers |
| `line-strong` | `#D6C9BA` | Input border, disabled button border |
| `disabled-bg` | `#F3ECE3` | Disabled fills |

### Contrast (WCAG AA, 4.5:1 normal text, 3:1 large/UI)

| Foreground on background | Ratio | Pass |
|---|---|---|
| `ink` on Rice | 16.8:1 | AA/AAA |
| `ink` on `surface` | 17.9:1 | AA/AAA |
| `muted` on Rice | 5.6:1 | AA |
| `muted` on `surface` | 5.9:1 | AA |
| Curry leaf on Rice | 11.2:1 | AAA |
| `#FFFFFF` on Curry leaf | 11.9:1 | AAA |
| Rice on Curry leaf | 11.2:1 | AAA |
| `#FFFFFF` on Chilli | 5.1:1 | AA |
| Chilli on Rice (links, error text) | 4.8:1 | AA |
| `chilli-700` on `chilli-50` | 5.7:1 | AA |
| Curry leaf on `leaf-50` | 10.4:1 | AAA |

Never: Chilli text under 14px on `chilli-50`; `muted` on `leaf-50` for anything essential; white text on `leaf-100`.

### Veg / diet marks
Use the Indian FSSAI square marks, 14×14px, 1.5px border, 2px radius, centered 6px shape:
- Veg: Curry leaf border + filled circle.
- Non-veg: Chilli border + filled triangle (point up).
- Egg: `muted` border + filled circle in `muted`. (Label "Egg" in tooltip.)
- Jain dishes: veg mark + text tag "Jain" in `muted` 12px.

---

## 3. Type

Load with `next/font/google`, `display: 'swap'`, subsets `latin` (+ `latin-ext`).

| Family | Role | Weights |
|---|---|---|
| **Bricolage Grotesque** | Display + headings (h1-h3), prices in cards | 600, 700 |
| **Geist** | Body, UI, buttons, inputs | 400, 500, 600 |
| **Geist Mono** | Tool-trace args/results, confirmation ids | 400, 500 |

Rupee `₹` renders in Geist; set `font-variant-numeric: tabular-nums` on all prices, ETAs, counts.

| Token | Font | Size / line-height (desktop) | Mobile (375) | Weight | Tracking |
|---|---|---|---|---|---|
| `display` | Bricolage | 72 / 76 | 44 / 48 | 700 | -0.03em |
| `h1` | Bricolage | 44 / 52 | 32 / 38 | 700 | -0.02em |
| `h2` | Bricolage | 32 / 40 | 26 / 32 | 600 | -0.015em |
| `h3` | Bricolage | 20 / 28 | 18 / 26 | 600 | -0.01em |
| `lead` | Geist | 20 / 30 | 17 / 26 | 400 | 0 |
| `body` | Geist | 16 / 24 | 16 / 24 | 400 | 0 |
| `body-strong` | Geist | 16 / 24 | 16 / 24 | 600 | 0 |
| `small` | Geist | 14 / 20 | 14 / 20 | 400/500 | 0 |
| `caption` | Geist | 12 / 16 | 12 / 16 | 500 | 0.01em |
| `overline` | Geist | 12 / 16 | 12 / 16 | 600, uppercase | 0.08em |
| `mono` | Geist Mono | 13 / 20 | 12 / 18 | 400 | 0 |
| `price-lg` | Bricolage | 24 / 28 | 22 / 26 | 700 | -0.01em |

Max line length for prose: 64ch. Chat bubbles max 68ch.

---

## 4. Tokens

### Spacing (4px base)
`0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128` px. Section vertical padding on landing: 128 desktop / 80 mobile. App page gutter: 32 desktop / 16 mobile. Card padding: 20 (compact 16). Gap between stacked cards: 12.

### Layout
- Landing container max 1200px, centered. App max width: chat column 760px; with cart panel the shell is `1fr 360px`.
- Grid: 12 cols, 24px gutter desktop; 4 cols, 16px gutter mobile.
- Breakpoints: `sm 640`, `md 768`, `lg 1024`, `xl 1280`.

### Radius
| Token | px | Use |
|---|---|---|
| `r-sm` | 8 | Chips, small badges, trace rows, inputs inside cards |
| `r-md` | 12 | Inputs, buttons (non-pill), popovers |
| `r-lg` | 16 | Cards, chat bubbles, preview/tracking cards |
| `r-xl` | 24 | Hero floating cards, cart panel (desktop), modals |
| `r-pill` | 999 | Pill CTAs, Safety Shield badge, "Why blocked?" pill, suggested prompts |

Chat bubbles: `r-lg` with the corner nearest the speaker at 6px (Genie: bottom-left 6; user: bottom-right 6).

### Shadow (warm, low; tinted with ink at low alpha)
| Token | Value | Use |
|---|---|---|
| `sh-1` | `0 1px 2px rgba(26,23,20,0.06)` | Inputs, chips at rest |
| `sh-2` | `0 1px 2px rgba(26,23,20,0.04), 0 4px 12px rgba(26,23,20,0.06)` | Cards, bubbles |
| `sh-3` | `0 2px 4px rgba(26,23,20,0.04), 0 12px 32px rgba(26,23,20,0.10)` | Popovers, drawer, hero floating cards, hovered cards |
No coloured glows. No inner shadows. Borders are `1px solid line` on all cards in addition to the shadow.

### Motion
| Token | Value | Use |
|---|---|---|
| `dur-fast` | 120ms | Hover colour, press |
| `dur-base` | 200ms | Chips, popovers, trace expand |
| `dur-slow` | 320ms | Drawer, card enter, progress step |
| `dur-hero` | 600ms | Landing entrance only |
| `ease-out` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Enter, expand |
| `ease-in-out` | `cubic-bezier(0.4, 0, 0.2, 1)` | Moves, drawer |
| `ease-in` | `cubic-bezier(0.4, 0, 1, 1)` | Exit (use 0.8× duration) |

Rules:
- Animate only `transform` and `opacity` (and `background-color`/`border-color` for hover).
- Card enter: `opacity 0→1`, `translateY(8px→0)`, `dur-slow ease-out`. Stagger lists by 40ms, max 6 items.
- Button press: `scale(0.98)` for `dur-fast`.
- Hero floating cards: idle drift `translateY ±6px`, 6s, `ease-in-out`, infinite alternate, each card offset by 1.2s.
- Streaming caret: 2×16px Curry leaf bar, blink 1s steps(2).
- `prefers-reduced-motion: reduce`: disable drift, stagger, translate and caret blink; keep opacity fades at 120ms; progress steps change instantly.

---

## 5. Components

All interactive elements: min hit area 44×44px (40px height allowed on desktop with padding to 44). Focus-visible ring everywhere: `outline: 2px solid #1F3D2B; outline-offset: 2px` (on dark Curry-leaf surfaces use Rice `#FFF7EE`). Never remove outlines without this replacement.

### Buttons
| Variant | Rest | Hover | Active | Focus-visible | Disabled |
|---|---|---|---|---|---|
| **Primary** (Chilli) | bg `#C73E1D`, text `#FFF`, 600 | bg `chilli-600` | bg `chilli-700`, scale .98 | ring Curry leaf | bg `disabled-bg`, text `muted`, border `line-strong`, `cursor: not-allowed` |
| **Secondary** (outline) | bg transparent, 1.5px border Curry leaf, text Curry leaf | bg `leaf-50` | bg `leaf-100` | ring | border `line-strong`, text `muted` |
| **Dark** (landing only) | bg Curry leaf, text Rice | bg `leaf-700` | scale .98 | ring offset Rice | as above |
| **Ghost** | text `ink`, no bg | bg `rgba(26,23,20,0.05)` | bg `rgba(26,23,20,0.08)` | ring | text `muted` |
| **Link** | text Curry leaf, underline 1px offset 3px | text Chilli | — | ring | — |

Sizes: `lg` 52px h, 24px x-pad, 16px text, pill radius (landing CTAs). `md` 44px h, 20px x-pad, 15px text, `r-md`. `sm` 36px h, 14px x-pad, 14px text, `r-sm` (visual 36, hit area padded to 44). Loading state: label stays, a 16px spinner replaces the leading icon, button width locked, `aria-busy="true"`.

**Only one Primary button visible per view.** Everything else is Secondary or Ghost.

### Inputs (text, email, password, textarea, select)
- 48px h, `r-md`, bg `surface`, 1px `line-strong`, `sh-1`, 16px text (prevents iOS zoom), padding 0 14px.
- Label above: `small` 500 `ink`, 6px gap. Help text below: `caption` `muted`.
- Hover: border `muted`. Focus: border Curry leaf + ring `0 0 0 3px #EAF0EB`. Error: border Chilli, message below in Chilli `small` with 16px alert icon; `aria-invalid`, `aria-describedby`. Disabled: bg `disabled-bg`, text `muted`.
- Password: show/hide ghost icon button inside right.

### Chat composer
- Sticky bottom, bg `surface`, `r-xl`, 1px `line`, `sh-3`, min 56px, grows to 160px. Placeholder: "Ask for anything, like 'spicy veg under ₹300'".
- Send: 40px round Primary icon button (arrow-up). Disabled when empty or streaming. While streaming it becomes a Secondary "Stop" square icon.
- Enter sends, Shift+Enter newline.

### Chips
- 36px h, 14px x-pad, `r-pill`, 14px 500. Rest: bg `surface`, 1px `line-strong`, text `ink`.
- Hover: border `muted`. Selected: bg `leaf-50`, border `leaf-100`, text Curry leaf, leading 16px check icon. Focus: ring. Disabled: text `muted`, bg `disabled-bg`.
- Allergen chips are toggle buttons (`aria-pressed`).

### Segmented control (diet)
- Container 48px h, bg `disabled-bg`, `r-md`, 4px padding. Segments equal width. Selected: bg `surface`, `sh-1`, text Curry leaf 600; slide indicator `dur-base ease-out`. `role="radiogroup"`, arrow keys move.

### Cards
- bg `surface`, 1px `line`, `r-lg`, `sh-2`, padding 20. Hover (only if clickable): `sh-3`, `translateY(-1px)`, `dur-base`.

### Badges
| Badge | Spec |
|---|---|
| **Safety Shield** | Pill, 32px h, bg `leaf-50`, 1px `leaf-100`, text Curry leaf 13px 600, leading 16px shield-check icon (Lucide `ShieldCheck`). Content: `Veg · No peanut, dairy`. Truncate after 2 allergens with `+N`. Click/Enter opens popover listing diet + every allergen + "Edit in profile" link. If no profile set: Chilli outline variant "Set your safety profile". |
| **Why blocked?** | Pill, 24px h, bg `leaf-50`, text Curry leaf 12px 600, leading 14px `ShieldCheck`, label "Why blocked?". Click/hover(desktop)/tap opens popover (below). It is a `<button>`. |
| **Status** | 24px h, `r-pill`, 12px 600. Live states: bg `leaf-50`, text Curry leaf. Delivered: bg Curry leaf, text Rice. Cancelled: bg `disabled-bg`, text `muted`. |
| **Spice** | 5 small 6px dots, filled Chilli for level, `line-strong` for rest, `aria-label="Spice 3 of 5"`. |
| **Cart count** | 18px circle, Chilli bg, white 11px 700, on the cart icon. |

### Popover ("Why blocked?" and Shield)
- `surface`, `r-md`, `sh-3`, 1px `line`, max 280px, padding 16. Title `small` 600 `ink` "Genie kept this out"; body `small` `muted` = `blocked_reason` verbatim, capitalised first letter. Footer link "Change safety profile". Enter: opacity + scale .96→1, `dur-base ease-out`. Esc closes, focus returns to trigger. Use Radix Popover or equivalent.

### Icons
Lucide only, 1.5px stroke, 16/20/24px, `currentColor`. No emoji anywhere in UI chrome. No food clip-art.

---

## 6. Screens

### 6.1 Landing (`/`)

**Header** (all public pages): 72px h, transparent over Rice, becomes `surface`/95% with 1px `line` bottom after 8px scroll. Left: wordmark "twiggy" Bricolage 700 22px Curry leaf + "genie" 22px 600 Chilli (the only Chilli in header). Right: Ghost "Log in", Primary sm pill "Get started". Mobile: same, "Log in" collapses to text link.

**Hero** (desktop min-height 760px):
- Centered column, max 840px, top padding 96.
- Overline pill: bg `leaf-50`, Curry leaf, "Now in Bengaluru, Mumbai, Delhi, Hyderabad, Chennai, Pune".
- `display`, `ink`: **"Say what you're craving. Genie gets it right."** The words "gets it right" in Curry leaf.
- `lead` `muted`, max 560px: "Order from Twiggy in plain words. Genie checks every dish against your diet and allergies, shows you the exact order, and only places it when you say yes."
- Two pill CTAs, `lg`, 12px gap: Primary "Start ordering" → `/signup`; Secondary "See how it works" → scrolls to `#how`.
- **Hero visual** below CTAs (desktop 1100×420 stage, 48px from CTAs): a central mock chat card (`r-xl`, `sh-3`, 420px wide) showing one user bubble "Something spicy under ₹300, I'm veg, no peanuts" and a Genie reply with 2 dish rows. Orbiting it, 4 floating cards (`r-xl`, `surface`, `sh-3`, each with idle drift):
  1. top-left: Safety Shield card "Veg · No peanut" with shield icon.
  2. bottom-left: blocked dish row "Satay Noodles" with Why-blocked pill and popover text "Contains peanut".
  3. top-right: ETA card "Arrives in 26 min", price-lg "₹278".
  4. bottom-right: mini 5-step progress "Preparing".
  Cards overlap the central card edges by 24-40px, slight rotation −2° / +2° max. Behind the stage: a single soft radial of `leaf-50` (600px, 100% → transparent). No other gradients.
- Mobile: headline 44px, CTAs full-width stacked (Primary on top), hero visual = central chat card only at 100% width, plus Safety Shield card and ETA card tucked under top corners. Drift disabled under 768px.
- Entrance: headline, lead, CTAs, stage fade-up in sequence, 80ms apart, `dur-hero ease-out`. Once only.

**How it works** (`#how`, Rice bg): overline "How it works", h2 "Three steps. No surprises." 3 cards in a row (stack on mobile), each: 40px circle `leaf-50` with Curry leaf numeral (Bricolage 600 18px), h3, body `muted`.
1. "Say it your way" — "Budget, time, spice, cuisine, diet. One sentence is enough."
2. "Genie checks everything" — "Every dish is checked against your allergies and diet before it reaches your cart."
3. "You confirm, then it's ordered" — "You see the full order and total first. Nothing is placed until you say yes."

**Safety Shield promise** (dark band: Curry leaf bg, Rice text, `r-xl` inset band inside container on desktop, full-bleed on mobile, padding 80/48):
- Left (6 cols): overline in `leaf-100` "The Safety Shield", h2 Rice "If it's not safe for you, it doesn't reach your cart.", body Rice at 80% opacity. 3 bullet rows with Rice `ShieldCheck` 20px: "Allergens and diet checked on every dish", "Every block comes with a reason you can read", "Explicit yes before any order is placed".
- Right (6 cols): static card stack — one dish card in "blocked" state with open popover. Mobile: stack below.
- This band is where Secondary dominates; it must not contain any Chilli except the non-veg mark if shown.

**Works everywhere** (Rice): h2 "Same Genie, wherever you chat." small `muted`: "Twiggy's tools work in any MCP-capable assistant, and here in Genie." Row of 3 neutral text tiles: "Claude", "ChatGPT", "Gemini" set in Geist 600 `muted` inside `surface` cards (text only; no third-party logos).

**Final CTA**: centered h2 "Hungry? Tell Genie." + Primary lg pill "Start ordering".

**Footer**: Rice, 1px `line` top, 48px padding, `small` `muted`: wordmark, "Built for India AI Open 2026", links Log in / Sign up.

### 6.2 Sign up / Log in (`/signup`, `/login`)
- Desktop: 2 columns. Left 5/12: Curry leaf panel, Rice text, h2 "Order safe, every time.", 3 Shield bullets, a single floating Safety Shield card bottom. Right 7/12: Rice, form centered, max 400px.
- Mobile: header + form only, panel hidden.
- Form: h1 "Create your account" / "Welcome back"; fields: Name (signup only), Email, Password (min 6; helper "At least 6 characters"). Primary md full-width "Create account" / "Log in". Below: `small` "Already have an account? Log in" link.
- States: inline field errors on blur and submit; API `message` shown in a `chilli-50` banner above the button (`r-md`, 12px pad, Chilli alert icon, `chilli-700` text). 409 → "That email already has an account. Log in instead?" with link. Loading: button spinner, fields disabled.
- After signup → `/onboarding`. After login → `/chat` if profile has city + address, else `/onboarding`.

### 6.3 Onboarding / Profile (`/onboarding`, `/profile`, same component)
- Single column 560px, Rice bg, card `surface` sections stacked with 16px gap. Header shows step text "Step 1 of 1 · Your safety profile" on onboarding; "Profile" on `/profile`.
- Sections (each a card, h3 + `small muted` subtitle):
  1. **Where to deliver** — City select (6 cities, required), Address textarea 3 rows (required, helper "Flat, building, street, area").
  2. **Your diet** — Segmented: `Veg | Jain | Egg | Non-veg` (maps `veg, jain, eggetarian, nonveg`). Each segment shows the FSSAI mark left of label.
  3. **Allergies** — chips: Peanut, Tree nuts, Dairy, Gluten, Egg, Soy, Shellfish (values `peanut, tree_nut, dairy, gluten, egg, soy, shellfish`). Subtitle: "Genie will never add dishes with these."
  4. **Usual budget** — number input with `₹` prefix inside field, step 50, placeholder 300, helper "Per order. Genie will ask before going over."
- Sticky bottom bar (mobile) / end of form (desktop): Primary "Save and start ordering" (onboarding) / "Save changes" (profile). Disabled until city + address present.
- Live preview: above the button, the Safety Shield badge as it will appear, updating as user picks.
- States: loading = skeleton cards (bg `disabled-bg`, 1.2s opacity pulse 0.6↔1); save success on profile = toast "Saved" (bottom center, Curry leaf bg, Rice text, `r-pill`, 2.4s); error = `chilli-50` banner top of form.

### 6.4 Chat (`/chat`) — the main screen

**Shell (desktop ≥1024):** 
- App header 64px, `surface`, 1px `line` bottom: wordmark left; center-left Safety Shield badge; right: "Orders" ghost link, cart icon button with count (toggles panel at <1280), avatar menu (Profile, Log out).
- Body: `grid-template-columns: 1fr 360px`. Left: chat column centered, max 760px, Rice bg. Right: cart panel, `surface`, 1px `line` left border, full height under header, sticky.
- 1024-1279: cart panel collapses; cart icon opens it as right drawer (360px).

**Mobile (375):** header 56px: wordmark (icon only), Shield badge (compact: shield icon + "Veg · 2"), cart icon. Cart = bottom sheet drawer (max 85vh, `r-xl` top corners, drag handle 36×4 `line-strong`, scrim `rgba(26,23,20,0.4)`). Composer sticky bottom with 12px safe-area padding.

**Empty chat:**
- Centered in column, 30vh from top: h2 "What are you in the mood for?", `small muted` "Genie checks your diet and allergies on every dish."
- 4 suggested prompt pills (wrap, 8px gap), Secondary-outline style, `small` 500, leading Lucide icon (`Flame`, `Wallet`, `Clock`, `Leaf`):
  - "Something spicy under ₹300"
  - "Dinner for two under ₹600"
  - "Fastest thing near me"
  - "Healthy veg lunch"
- Click fills and sends.

**Messages:**
- User bubble: right aligned, bg Curry leaf, text Rice `body`, padding 12×16, `r-lg` (bottom-right 6), max 80%.
- Genie message: left aligned, 28px Genie avatar (circle `leaf-50`, Curry leaf "g" Bricolage 700 14px), bubble bg `surface`, 1px `line`, `sh-1`, padding 14×16. Markdown: bold, lists, inline code (mono, `disabled-bg` bg, `r-sm`). Gap between messages 16; between consecutive same-speaker 8.
- Order inside one Genie turn: tool trace (top) → text bubble → rich cards (below text, full column width, not in bubble).
- **Streaming:** text appends with the caret at end. Before first token: 3-dot typing indicator (6px dots, `muted`, opacity wave 1.2s). Composer send becomes Stop.
- **Error event:** inline row in the bubble: 16px Chilli alert + `small` `chilli-700` message, bg `chilli-50`, `r-sm`, + ghost "Try again" (resends last user message).

**Tool trace** (per Genie turn):
- Collapsed summary row above the bubble: `small` `muted`, chevron, e.g. "Used 3 tools · 1.8s" (or "Working…" with spinner while any is running). Expanded by default while running; auto-collapses 600ms after `done`.
- Each row: 36px h, `r-sm`, padding 0 10, mono icon area left: running = 14px spinner Curry leaf; done = `Check` Curry leaf; failed = `X` Chilli; guardrail = `ShieldCheck` Curry leaf. Label in Geist `small` 500 `ink`; args summary in `mono` `muted` truncated to one line (e.g. `"spicy" · veg · ≤₹300`). Click row → expands to a `disabled-bg` mono block (max 240px h, scroll) with pretty args + result JSON.
- Readable names:

| Tool | Running | Done |
|---|---|---|
| `search_restaurants` | Searching restaurants | Found N restaurants |
| `get_menu` | Reading the menu | Read menu · {restaurant} |
| `add_to_cart` | Adding to cart | Added to cart |
| `view_cart` | Checking your cart | Checked cart |
| `preview_order` | Preparing your order preview | Order preview ready |
| `place_order` | Placing your order | Order placed |
| `track_order` | Checking order status | Status: {status} |
| `cancel_order` | Cancelling order | Order cancelled |

**Restaurant result card** (from `search_restaurants`, horizontal scroll row on mobile, 2-col grid desktop, max 6):
- Name h3, line 2 `small muted`: cuisine · `★ 4.3` · `28 min` · `2.1 km`. Then up to 3 dish rows (see below). Footer ghost sm "View menu" (sends "Show me the menu of {name}").

**Dish row** (used in results, menu, cart):
- 56px min h, grid: FSSAI mark | name (`body` 500) + meta line (`caption muted`: spice dots, allergens as "Contains dairy, gluten") | price (`body-strong` tabular, right).
- **Blocked dish** (`allowed:false`): whole row text `muted`, name not struck through, price hidden, replaced by **Why blocked?** pill on the right. Row bg `#FFFFFF` stays (no red). Popover shows `blocked_reason`.
- Menu (`get_menu`): card with restaurant h3, then allowed dishes first, then a divider labelled `caption muted` "Kept out for your safety (N)" and blocked dishes, collapsed after 3 with "Show all".

**Guardrail notice** (failed tool result that is a guardrail block):
- Card, bg `leaf-50`, 1px `leaf-100`, `r-lg`, padding 16. 20px `ShieldCheck` Curry leaf + title `body-strong` Curry leaf "Safety Shield kept this out" + message `small ink`. No Chilli, no alert icon.

**Order preview card** (`preview_order`):
- Card `r-lg`, `sh-3`, 1px `line`, padding 20, max 520px. Top overline `muted` "Review your order"; h3 restaurant name; `caption muted` confirmation id in mono.
- Items list: qty × name, line price right (tabular). Divider. Rows: Subtotal, Delivering to (address, 2 lines clamp), Arrives in `{eta} min`. Total row: `price-lg` ink.
- Warnings (`warnings[]`): each a row with bg `chilli-50`, `chilli-700` `small`, 16px `AlertTriangle`, `r-sm`, above the buttons. If `requires_acknowledgement`: a checkbox "I've read the warnings" (Curry leaf when checked) must be ticked before Confirm enables.
- Actions: Primary md "Confirm order · ₹{total}" (sends "Yes, place the order"), Secondary md "Change something" (focuses composer). Full-width stacked on mobile, side by side desktop (Primary right).
- After click: both buttons disable, Primary shows spinner, label "Placing…". If a newer preview arrives, older cards grey out (opacity .6, buttons removed, caption "Replaced by a newer preview").

**Order tracking card** (`place_order` → poll `GET /api/orders/{id}` every 4s until DELIVERED/CANCELLED):
- Card like preview. Header: h3 "Order placed" + status badge right; `small muted` restaurant · order id mono.
- **5-step progress** (horizontal desktop, vertical mobile): Placed → Accepted → Preparing → Out for delivery → Delivered. Node 12px circle; done = Curry leaf fill; current = Chilli fill with 4px `chilli-50` ring pulse (1.6s, disabled under reduced motion); upcoming = `line-strong` outline. Connector 2px: Curry leaf for done, `line` for upcoming. Labels `caption`, current in `ink` 600, others `muted`.
- Big line: `price-lg` "{minutes_remaining} min" + `small muted` "estimated arrival". Delivered: replace with h3 "Delivered. Enjoy your meal!" in Curry leaf.
- Ghost sm "Cancel order" (only if `can_cancel`) → inline confirm "Cancel this order?" with Secondary "Keep it" + Ghost Chilli-text "Yes, cancel". Cancelled: all nodes `line-strong`, badge Cancelled.
- `aria-live="polite"` on status text.

**Cart panel** (`cart` event / `GET /api/cart`):
- Header 56px: h3 "Your cart" + `caption muted` restaurant name; ghost icon "Clear" (trash) with confirm.
- Items: dish rows with qty "×2" and a 32px ghost remove (X) icon per row (`DELETE /api/cart/items/{id}`). Blocked items in cart (`allowed:false`) show Why-blocked pill.
- Summary footer (sticky bottom of panel, 1px `line` top, padding 20): Subtotal (tabular), "Arrives in ~{eta} min", budget meter: 4px bar, track `line`, fill Curry leaf; if over budget fill Chilli and `small chilli` "₹{over} over your ₹{budget} budget". `issues[]` listed as `small muted` rows with info icon.
- No checkout button in the panel. Instead: Secondary full-width "Ask Genie to review my order" (sends "Preview my order"). Ordering only happens through chat.
- Empty: centered 40px `ShoppingBag` icon in `muted`, `body` "Your cart is empty", `small muted` "Ask Genie for something and it'll show up here."
- Loading: 3 skeleton rows.

**Chat-level states:**
- Loading history: skeleton bubbles (2 left, 1 right).
- Network/stream failure: banner under header `chilli-50` "Connection lost. Retrying…" + "Retry" link.
- 401 anywhere → redirect `/login` with toast "Please log in again".

### 6.5 Orders (`/orders`)
- App header as chat. Page: container 760px, h1 "Your orders".
- List of order cards (gap 12): left: restaurant h3, `small muted` placed date/time ("Today, 8:42 PM") · item count · `₹total` tabular; right: status badge. Live orders (not DELIVERED/CANCELLED) on top under overline "On the way", show mini progress bar (5 segments, 4px) + "{minutes_remaining} min"; poll every 4s.
- Click card → expands inline (`dur-base`) to items list, address, and the full tracking component; cancel if `can_cancel`.
- Empty: h3 "No orders yet", `small muted` "Your orders from Genie will appear here.", Primary "Start ordering" → `/chat`.
- Loading: 3 skeleton cards. Error: `chilli-50` banner + Retry.

---

## 7. Accessibility checklist
- Semantic landmarks: `header`, `main`, `aside` (cart), `nav`.
- Chat log: `role="log"`, `aria-live="polite"`; announce only completed Genie messages, not each token.
- All icon-only buttons have `aria-label`. Popovers are keyboard reachable; Esc closes; focus trapped in drawer/sheet and restored on close.
- Colour is never the only signal: veg marks have shapes, statuses have text, errors have icons + text.
- Tap targets ≥44px. Body text never under 14px (captions 12px only for metadata).

---

## 8. Do / Don't (builder must obey)

**Do**
- Use only the colour tokens above. Define them once in `tailwind.config` / CSS variables and reference by name.
- Keep Rice as the dominant surface on every screen; white `surface` only for cards, bubbles, inputs, panel.
- One Primary (Chilli) button per view. Chilli total area ≈10% or less.
- Render blocks with Curry leaf + shield, calm and reassuring. Show `blocked_reason` verbatim.
- Use tabular numerals and `₹` with no space for all money.
- Keep cards flat: 1px `line` border + `sh-2`. Generous whitespace.
- Respect `prefers-reduced-motion`.
- Confirm orders only via the chat message "Yes, place the order".

**Don't**
- No purple, blue, or any gradient except the single `leaf-50` radial behind the hero stage.
- No glassmorphism, no backdrop blur (the scrolled header is plain `surface` at 95% opacity), no neon glows, no coloured shadows.
- No emoji as icons, no stock food photos, no illustrations of robots/genies/lamps/sparkles. The "AI" is shown through the product, not mascots.
- No red for blocked dishes. Chilli means "act" or "real error", never "we protected you".
- No raw tool names (`search_restaurants`) in the UI outside the expanded JSON block.
- No centered body text longer than 2 lines (except hero lead).
- No ALL CAPS except `overline`. No font sizes off the scale. No extra font weights.
- No placing orders from buttons that call the API directly; no checkout button in the cart panel.
- No layout shift while streaming: reserve card space, lock button widths.

---

## 9. v2 direction (overrides §1-8 where they conflict)

Product-owner feedback: "professional but dull, no life." v2 keeps the system (3 brand colours, Bricolage/Geist, tokens, a11y, one Primary per view, blocks are never red) and adds warmth, food, motion and a real brand mark. The target is playful-confident, like a good Indian food brand, not a fintech. Taste guardrails still hold:
- No purple, blue or teal.
- No rainbow or multi-hue gradients.
- No neon glows.
- Text stays readable (AA) on every surface, including glass and photos.

### 9.1 Palette extension (tints of the same 3 hues only)
| Token | Hex | Use |
|---|---|---|
| `leaf-500` | `#2E5A3F` | Gradient partner for Curry leaf; mark background highlight |
| `leaf-300` | `#3F7A55` | Gradient text end-stop only (large display text) |
| `chilli-400` | `#E0552F` | Primary gradient top stop; spark on dark |
| `chilli-300` | `#F26B45` | Spark/sticker accents on Curry leaf (decorative, never body text) |
| `turmeric-glow` | `rgba(199,62,29,0.10)` | Warm radial wash on Rice (a Chilli tint, not a new hue) |

Share is still roughly 60/30/10. Chilli tints count toward the 10%.

### 9.2 Gradients (only these)
| Id | CSS | Where |
|---|---|---|
| G1 hero wash | `radial-gradient(55% 45% at 15% 10%, rgba(199,62,29,0.10), transparent 70%), radial-gradient(50% 50% at 88% 18%, rgba(31,61,43,0.14), transparent 70%), #FFF7EE` | Landing hero background, auth right side |
| G2 dark band | `radial-gradient(40% 60% at 92% 8%, rgba(242,107,69,0.18), transparent 70%), linear-gradient(135deg, #1F3D2B 0%, #16301F 55%, #2E5A3F 100%)` | Safety Shield band, auth left panel, footer band |
| G3 primary | `linear-gradient(180deg, #E0552F 0%, #C73E1D 100%)`; hover `linear-gradient(180deg, #C73E1D 0%, #B3361A 100%)`; active flat `#A8331A` | All Primary buttons. Verify white text ≥4.5:1 on the top stop; if it fails, top stop becomes `#D44A26`. |
| G4 display text | `linear-gradient(92deg, #1F3D2B 10%, #3F7A55 90%)` + `background-clip:text` | Hero words "gets it right" and 1 word per landing h2 max. ≥32px only. |
| G5 photo scrim | `linear-gradient(180deg, rgba(26,23,20,0) 40%, rgba(26,23,20,0.55) 100%)` | Any text or chip placed on a photo |
| G6 mark | `linear-gradient(140deg, #2E5A3F 0%, #1F3D2B 70%)` | Genie mark / avatar disc |

### 9.3 Glass (max 3 glass surfaces per view; never on text-dense cards like dish lists, order preview, tracking)
| Recipe | Values |
|---|---|
| **Light glass** | `background: rgba(255,247,238,0.72); backdrop-filter: blur(14px) saturate(140%); border: 1px solid rgba(255,255,255,0.6); box-shadow: sh-3;` |
| **Dark glass** | `background: rgba(31,61,43,0.55); backdrop-filter: blur(16px) saturate(130%); border: 1px solid rgba(255,247,238,0.14); color: #FFF7EE;` |
| Fallback | `@supports not (backdrop-filter: blur(1px))` → solid `rgba(255,247,238,0.96)` / `#1F3D2B` |

Use light glass on:
- the scrolled public header (replaces "surface 95%"),
- hero floating cards over the photo,
- the chat composer,
- the mobile app header when the chat scrolls under it.

Use dark glass on:
- stickers and cards placed on the dark band,
- the photo caption chips.

### 9.4 Spacing (tighter)
| Was | Now |
|---|---|
| Landing section padding 128 / 80 | **88 / 56** |
| Hero top padding 96, min-h 760 | **56**, min-h **680** |
| Hero CTA → stage gap 48 | **36** |
| App gutter 32 / 16 | **24 / 16** |
| Card padding 20 (compact 16) | **16 (compact 12)** |
| Stacked card gap 12 | **12 between cards, 8 inside lists** (stay on the 4px scale) |
| Chat message gap 16 / 8 | **12 / 6** |
| Onboarding section gap 16 | **12** |
| Max prose 64ch | unchanged |

### 9.5 Images
- **Source:** Unsplash (free licence). Download a curated set into `frontend/public/img/food/` as `.webp`. Longest side 1600px for hero and 800px for cards, quality 75. Record each photo (photographer + URL) in `frontend/public/img/CREDITS.md`. Local files keep the demo working offline and need no `next.config` remote patterns. Use `next/image`; set `priority` on the hero image only and lazy-load everything else.
- **Selection rules:** overhead or 45° shots, warm daylight, dark or wooden tables, real Indian food. Wanted: thali, biryani, dosa, paneer tikka, chole bhature, momos, Indo-Chinese noodles, pav bhaji, idli, masala chai, desserts. Avoid: neon or blue-toned shots, hands holding phones, stock models, Western fast food as the hero. All photos in one view must share the same warm temperature.
- **Treatment:** `object-fit: cover`. Radius `r-xl` for the hero, `r-lg` for cards, `r-sm` for thumbnails. No filters, except on blocked dishes: `filter: grayscale(0.7); opacity: .7`. Text on a photo always sits on G5 or on a dark-glass chip.
- **Placement:**
  - **Hero:** a 16:10 photo stage (`r-xl`, 1100×560 desktop, full width mobile) sits behind the central chat card. The 4 floating cards move to light glass and sit on the photo edges.
  - **How it works:** each step card gets a 4:3 photo top (r-lg top corners).
  - **Works everywhere** strip: a 5-photo marquee (see 9.7).
  - **Chat restaurant card:** 16:9 cover, 112px tall.
  - **Dish rows:** a 48px square thumbnail (`r-sm`) left of the FSSAI mark, mapped by cuisine/dish keyword through a local lookup.
  - **Fallback:** a `leaf-50` tile with a Lucide `UtensilsCrossed` icon (20px, Curry leaf).
- Alt text describes the food ("Vegetable biryani in a copper handi"). Photos are illustrative; never imply they are the exact restaurant's dish in copy.

### 9.6 Brand mark & wordmark ("the steam swirl")
**Concept:** a serving cloche (dome) whose steam curls up into a swirl that ends in a spark. Food (cloche) + magic (swirl, spark) + order-on-arrival (the reveal), with no lamps and no mascots. The swirl's curl is shaped like a lowercase "g".

**Mark SVG** (`viewBox="0 0 32 32"`, used at 24/28/32/40/64):
```svg
<svg viewBox="0 0 32 32" aria-hidden="true">
  <defs><linearGradient id="gm" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#2E5A3F"/><stop offset=".7" stop-color="#1F3D2B"/></linearGradient></defs>
  <circle cx="16" cy="16" r="16" fill="url(#gm)"/>
  <!-- plate -->
  <rect x="7" y="22" width="18" height="2.2" rx="1.1" fill="#FFF7EE"/>
  <!-- dome -->
  <path d="M8.6 21.6a7.4 7.4 0 0 1 14.8 0Z" fill="#FFF7EE"/>
  <!-- steam swirl (the "g" curl) -->
  <path class="swirl" d="M16 13.6c0-2 2.8-2.3 2.8-4.4 0-1.7-1.6-2.6-3-2.1-1.2.4-1.5 1.9-.5 2.5"
        fill="none" stroke="#FFF7EE" stroke-width="1.8" stroke-linecap="round" pathLength="1"/>
  <!-- spark -->
  <path class="spark" d="M23.5 5.2l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z" fill="#F26B45"/>
</svg>
```
Flat variants:
- One colour: everything `currentColor` on transparent, the disc removed, and the dome/plate/swirl in Curry leaf.
- Reversed: the disc becomes `#FFF7EE` and the shapes become `#1F3D2B`.

**Wordmark** (lockup = mark + 8px gap + text, baseline-aligned to the plate):
- **"twiggy"**: Bricolage Grotesque **800**, Curry leaf, tracking −0.045em. The two "g"s keep their natural descenders.
- **"genie"**: Bricolage Grotesque **600**, G3-flat Chilli `#C73E1D`, tracking −0.02em, set 2px lower (baseline shift +0.06em) so the word "floats" a touch.
  - The tittle of the "i" is replaced by a 0.28em 4-point spark (same path as the mark, `#C73E1D`).
  - Under "genie" runs a swash: one SVG curve 0.12em thick, Chilli at 100%, from the "g" descender to past the "e". Path in a 100×12 box: `M2 8 C 25 2, 60 12, 98 4`, stroke-linecap round.
- Load Bricolage weight **800** in addition to 600/700 (logo + hero display only).
- Sizes: header 22px (≥768) / 20px (<768); footer 28px; auth panel 26px reversed (Rice + `chilli-300` for "genie").
- Never icon-only in the app header (REVIEW-1 M2). The mark alone is used for the favicon, the Genie avatar and loading states.
- Build "twiggy genie" as live text plus inline SVG for the spark and swash (keep `aria-label="Twiggy Genie"` on the link). Do not ship the wordmark as an image.

**Logo motion:**
- **Load (once, landing only):**
  - The swirl draws in (`stroke-dasharray:1; stroke-dashoffset:1→0`, 600ms `ease-out`).
  - The spark then pops (`scale 0→1.15→1`, 320ms, `cubic-bezier(0.34,1.56,0.64,1)`).
  - The swash draws in (500ms, 120ms delay).
- **Hover on the header logo:** the spark rotates 90° and scales 1.15 (240ms spring) and the swirl redraws (400ms).
- **Reduced motion:** static, no draw or pop.

### 9.7 Genie chat avatar (replaces the "g" circle)
- The mark above at **32px** (Genie messages), **40px** in the empty-chat hero, and **20px** inline in the tool-trace header. Use `role="img" aria-label="Genie"` only where it is not decorative.
- **States** (CSS classes on the svg):
  - `idle`: static.
  - `thinking` (before the first token / tools running):
    - swirl redraw loop: dashoffset 1→0→−1, 1.4s `ease-in-out` infinite;
    - spark twinkle: `scale .8↔1.15` + `rotate 0→45°`, 1.2s infinite alternate;
    - dome "peek": the dome path `translateY(-1.5px) rotate(-8deg)`, transform-origin `8.6px 21.6px`, 1.6s infinite alternate.
  - `streaming`: spark twinkle only.
  - `done`: one spark pop (320ms spring), then idle.
  - `error`: the spark turns `#FFF7EE` at 60% for the error turn (no motion). The disc stays green, because errors don't get to be scary on the avatar; the row carries the error.
- **Empty-chat hero:** the 40px mark floats (`translateY ±4px`, 3s `ease-in-out` alternate), with a soft G1 wash behind the heading.
- **Reduced motion:** all loops off. `thinking` = spark opacity .5↔1 at 1.2s, or static if that is also too much.

### 9.8 Playful layer (shapes, stickers, type moments, copy)
- **Wavy dividers:** between landing sections, use an SVG wave 24px tall (desktop) / 16px (mobile). Path in a 1440×24 box: `M0 12 C 180 0, 360 24, 540 12 S 900 0, 1080 12 S 1440 24, 1440 12 V24 H0Z`, filled with the colour of the section below. Use them on these edges only:
  - hero → how it works,
  - how it works → dark band (top and bottom),
  - final CTA → footer.
  
  Max 4 waves on the page.
- **Blobs:** 1-2 soft organic shapes per section, behind photos only, never behind text. Desktop only.
  - Shape: `border-radius: 42% 58% 63% 37% / 41% 44% 56% 59%`.
  - Size: 280-420px.
  - Fill: `leaf-50`, or `rgba(199,62,29,0.08)` on Rice.
  - Motion: slow morph (`border-radius` keyframes between 2 values, 14s `ease-in-out` alternate).
- **Stickers** (die-cut badge look):
  - Style: pill or circle, `r-pill`, Bricolage 700 13px, 2px Rice outline, `sh-2`, rotated −6° to +8°.
  - Max 2 per view, never covering a CTA or the text being read.
  - Set:
    - "No peanuts. Promised." (dark glass, on the hero photo top-right),
    - "Hot in 26 min" (Chilli fill, Rice text),
    - "Checked ✓ every dish" (Curry leaf fill; the ✓ is a Lucide `Check` 14px, not a glyph),
    - "Yes means yes" (on the dark band, `chilli-300` text on dark glass, ≥18px so it is decorative-large).
  - **Hover:** `rotate(0deg) scale(1.06)`, 240ms spring.
- **Expressive type moments:**
  - The hero word **"craving."** gets a hand-drawn Chilli squiggle underline (SVG, 0.14em stroke, round caps). Path in a 200×14 box: `M3 9 C 30 2, 55 13, 80 7 S 130 2, 155 8 S 190 11, 197 5`. It draws in 700ms after the headline lands.
  - Hero "gets it right." uses G4.
  - Each landing h2 may italicise nothing (Bricolage has no italic). Instead, emphasise one word with G4 or a Chilli squiggle. Max one emphasised word per h2.
  - Hero display bumps to Bricolage **800**, 76/78 desktop, 46/50 mobile.
- **Delight feedback:**
  - **Buttons:** press `scale(.96)`, release springs back over 240ms `cubic-bezier(0.34,1.56,0.64,1)`.
  - **Primary CTAs:** hover → trailing `ArrowRight` icon `translateX(3px)` in 160ms.
  - **Chips/allergen toggles:** on select, the check icon pops (`scale 0→1`, 200ms spring) and the chip makes a 1-frame `scale(1.04)` bounce.
  - **Diet segment indicator:** slides with spring.
  - **Cart count:** bumps `scale 1→1.3→1` in 280ms when it changes; the cart icon wiggles `rotate ±8°` twice (400ms).
  - **Add to cart:** the tool-trace row shows a check pop.
  - **Delivered:** a one-shot confetti of 14 small shapes (`chilli-300`, Curry leaf, Rice-on-leaf dots), 900ms, transform/opacity only, then removed. This is the only exclamation-mark moment, as in §1.
- **Fun micro-copy** (warm and specific, never cringe, no emoji):

  | Spot | Copy |
  |---|---|
  | Empty chat h2 | "{Name}, what's the craving?" |
  | Empty chat sub | "Tell me like you'd tell a friend. I'll check every dish against your diet and allergies." |
  | Thinking label | "Lifting lids…" (tools running) / "Plating it up…" (writing the reply) |
  | Blocked popover title | "Genie kept this off your plate" |
  | Empty cart | "Your cart's hungry." / "Ask for something and it'll land here." |
  | Empty orders | "No orders yet. Your first one's a sentence away." |
  | Order placed h3 | "Order's in. Kitchen's on it." |
  | Delivered | "Delivered. Enjoy your meal!" |
  | 404 | "This page went out for delivery and never came back." |
  | Error (user line) | "Genie can't reach the kitchen right now. Try again in a moment." |

### 9.9 Motion catalogue (v2; all `transform`/`opacity`, except SVG stroke draws and the blob `border-radius` morph)
| Name | Spec |
|---|---|
| `spring` easing | `cubic-bezier(0.34, 1.56, 0.64, 1)` (press release, pops, stickers) |
| Hero entrance | headline words stagger 60ms (`opacity 0→1`, `translateY 24→0`, `dur-hero ease-out`) → squiggle draw → lead → CTAs → photo `scale 1.06→1` 900ms `ease-out` |
| Hero parallax | floating cards follow the pointer, max ±8px, eased by lerp 0.08. Desktop with `(pointer:fine)` only. |
| Hero drift | as §4, ±6px 6s |
| Scroll reveal | IntersectionObserver threshold .2, once: `opacity 0→1`, `translateY 16→0`, 480ms `ease-out`, stagger 60ms max 6 |
| Card hover | `translateY(-3px)` + `sh-3`, 200ms; photo inside `scale(1.04)` 320ms `ease-out` (overflow hidden) |
| Marquee | between hero and How it works: a row of round 56px food photos + cuisine names, 40s linear infinite, duplicated track, pauses on hover/focus, `aria-hidden` (decorative) |
| Shield icons | the band's 3 `ShieldCheck`s stroke-draw on reveal, 600ms, stagger 120ms |
| Avatar / logo | §9.6 / 9.7 |
| Feedback | §9.8 |

**Performance:**
- Use CSS + IntersectionObserver only. No new animation library unless framer-motion is already installed.
- `will-change` only while animating.
- No scroll-jacking or scroll-linked scrubbing.
- Max 2 infinite loops visible at once, excluding the marquee.

**Reduced motion:**
- Turn off parallax, drift, marquee (it becomes a static row), blob morph, confetti, squiggle draw (shown drawn), stagger and translate.
- Keep 120ms opacity fades.

### 9.10 Replaced Don'ts (§8)
- ~~No gradients except the hero radial~~ → only G1-G6.
- ~~No glassmorphism/backdrop blur~~ → only the 9.3 recipes, on the listed surfaces, max 3 per view.
- ~~No stock food photos~~ → curated Unsplash food per 9.5.
- ~~No illustrations of genies/lamps/sparkles~~ → the steam-swirl mark and spark are the brand. Still no lamp, robot or cartoon genie characters.
- ~~Keep it airy~~ → tighter spacing per 9.4.
- Still true: no emoji in UI chrome (stickers use Lucide icons); no red for blocked dishes; one Primary per view; no raw tool names; AA contrast everywhere.
