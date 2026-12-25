# Genie Design Review 1 (+ v2 direction)

Reviewer: Designer. Source: 9 screenshots of the running build (desktop 1200, narrow ~770), judged against `DESIGN.md`, including the new **§9 v2 direction**.

The build is faithful to v1: palette, type, radii, cards, chips, segmented control and empty states read correctly. The product owner's verdict is "professional but dull, no life", so this review has two parts:
- **Part A:** defects to fix whatever the direction.
- **Part B:** the v2 upgrade, in build order.

Items marked **[spec change]** amend `DESIGN.md`.

---

## Part A: Fixes

### Must-fix

**M1. Landing header is see-through when scrolled**
- Where: Landing, sticky header over "How it works" and the dark Shield band. The band heading shows through behind the logo and buttons.
- Fix: after `scrollY > 8`, apply **light glass** (§9.3): `rgba(255,247,238,0.72)`, `backdrop-filter: blur(14px) saturate(140%)`, `border-bottom: 1px solid #E9DFD3`. Fallback: solid `rgba(255,247,238,0.96)`. At `scrollY <= 8`, it stays transparent with no border. Transition bg/border over 200ms `ease-out`. Set `z-index: 50`, above hero cards, stickers and the band. Blur alone can still leave dark text faintly legible behind it, so the 0.72 opacity is the minimum; don't go lower.

**M2. Narrow app header shows a lone "t" circle that reads as a second avatar**
- Where: Chat/Orders header at ~770px.
- Fix **[spec change §6.4]**: never render an icon-only wordmark in the header. Use the full lockup (§9.6: steam-swirl mark 24px + "twiggy genie") at 22px (≥768) / 20px (<768). Remove the "t" circle.

**M3. Shield badge "Veg · 1" is cryptic**
- Where: Narrow app header, Safety Shield badge.
- Fix **[spec change §6.4]**:
  - ≥640: full content (`Veg · No peanut`, `+N` after 2).
  - <640: `Veg · 1 allergy` / `Veg · 3 allergies`, or `Veg` when there are none.
  - Always set `aria-label="Safety Shield: Veg, no peanut"` with the full list.
  - Keep 32px h, `leaf-50` bg, `leaf-100` border, Curry leaf text.

**M4. Raw developer error shown to users**
- Where: Chat, Genie error row "LLM_API_KEY is not set in backend/.env".
- Fix:
  - Primary line (`small`, `chilli-700` on `chilli-50`, 16px `AlertCircle`): "Genie can't reach the kitchen right now. Try again in a moment."
  - Raw message on a second line in `mono` 12/18 `muted`, rendered only when `NODE_ENV !== 'production'` or behind a "Details" disclosure.
  - Keep the ghost "Try again".

**M5. "Why blocked?" popovers clip inside scrolling containers**
- Where: Chat result cards, menu cards and the cart panel (builder-reported). The core safety explanation gets cut off.
- Fix: portal to `document.body` (Radix `Popover.Portal`), `side="bottom" align="end"`, `sideOffset={6}`, `collisionPadding={12}`, `avoidCollisions`. Keep the spec styling (`surface`, `r-md`, `sh-3`, 1px `line`, max 280px, padding 16), with z-index above the cart drawer and scrim. Esc closes and focus returns to the pill. Do the same for the Shield badge popover.

### Should-fix

**S1. Two Chilli primaries in the landing first view**
- Where: Landing hero, header "Get started" + hero "Start ordering".
- Fix **[spec change §6.1]**: on public pages, header "Get started" uses the **Dark** variant: bg G2-flat `#1F3D2B`, text Rice, hover `#16301F`, `sm` pill. The only Chilli in the header is then "genie".

**S2. Hero CTA has an off-spec sheen**
- Where: Landing "Start ordering". The fill lightens left→right, which is not the specced gradient.
- Fix: use exactly G3, `linear-gradient(180deg, #E0552F, #C73E1D)`, hover `linear-gradient(180deg, #C73E1D, #B3361A)`, active flat `#A8331A`. Remove any horizontal sheen or pseudo-element shine. Verify white text ≥4.5:1 on the top stop; if not, use `#D44A26`.

**S3. App switches to the mobile layout too early**
- Where: Chat/Orders at ~770px.
- Fix: the mobile header applies below `md` (768) only. At 768-1023, use the desktop header (lockup, full Shield badge, "Orders" link, cart, avatar), with the cart as a 360px right drawer. Use `md:`, not `lg:`.

**S4. Chat history restores text only**
- Where: Chat after reload (builder-reported).
- Fix: persist each turn's tool name + result with the message and re-render the cards.
  - A restored `preview_order` card always renders in the "Replaced by a newer preview" state (opacity .6, no buttons). It must never show a live Confirm.
  - A restored tracking card resumes polling only if it is not DELIVERED/CANCELLED.
  - Minimum fallback if time is short: a `small muted` line "Order details are in Orders" linking to `/orders`.

**S5. Error row is double-boxed**
- Where: Chat error turn. The `chilli-50` row sits inside an otherwise empty white bubble.
- Fix: if a turn has no text and only an error, render the row on its own next to the avatar: `chilli-50`, `r-lg` with bottom-left 6px, padding 12×14, no `surface` bubble around it.

### Nice

**N1. Stray hairline under "Save and start ordering"**
- Where: Onboarding, desktop.
- Fix: the sticky bar (`surface`, 1px `line` top, safe-area padding) applies <768 only. At ≥768 the button sits inline with no border or shadow.

**N2. Signup panel squeezes the form at narrow widths**
- Where: Signup at ~727px.
- Fix: hide the dark panel below `lg` (1024) and centre the form at max 400px on G1.

**N3. Verify unseen states**
- Run a keyboard pass at 1200 and 375. The focus ring (`2px #1F3D2B`, offset 2; Rice on dark/glass-dark) must show on chips, segments, prompt pills, the Shield badge, "Why blocked?", send and the avatar menu.
- Confirm `prefers-reduced-motion` turns off every loop listed in §9.9.

---

## Part B: v2 upgrade (product-owner direction; build in this order)

All specs are in `DESIGN.md` §9. These are not optional polish; they are the new direction. Each lands in one pass, and each should be screenshot-checked before moving on.

**V1. Brand mark + wordmark (§9.6)**
- Build the steam-swirl mark as an inline SVG component `<GenieMark size state />`.
- Build the "twiggy genie" lockup with the spark tittle on the "i" and the Chilli swash under "genie". Add Bricolage 800.
- Load motion (landing only) and hover motion as specced.
- Use the mark for the favicon (32 + 180 apple-touch, from the same SVG).

**V2. Genie avatar (§9.7)**
- Replace the "g" circle with `<GenieMark>` at 32px, with `idle / thinking / streaming / done / error` states wired to the stream events:
  - `thinking`: from send to first token, or while tools run;
  - `streaming`: while tokens arrive;
  - `done`: on the `done` event.
- 40px floating mark in the empty-chat hero.
- Thinking label: "Lifting lids…" / "Plating it up…".

**V3. Images (§9.5)**
- Curate about 14 Unsplash food photos into `frontend/public/img/food/`, with credits in `CREDITS.md`.
- Hero 16:10 photo stage with glass floating cards.
- How-it-works card photos.
- Restaurant card 16:9 covers.
- 48px dish thumbnails via a keyword→image lookup with the `UtensilsCrossed` fallback.
- Blocked dishes: grayscale .7.

**V4. Gradients, glass, tighter spacing (§9.2-9.4)**
- Apply G1 to the hero and auth, G2 to the Shield band, auth panel and footer band, G3 to Primary, and G4 to "gets it right".
- Glass on the scrolled header, hero cards and chat composer.
- Apply the §9.4 spacing table everywhere (section 88/56, cards 16, chat gaps 12/6).

**V5. Playful layer + motion (§9.8-9.9)**
- Landing:
  - "craving." squiggle,
  - wavy dividers (max 4),
  - 1-2 blobs behind photos,
  - 2 stickers per view max,
  - cuisine photo marquee,
  - scroll reveals,
  - card hover lifts.
- Feedback:
  - press springs,
  - chip check pops,
  - cart bump + wiggle,
  - delivered confetti.
- Micro-copy table §9.8 across all empty/loading states.
- Reduced-motion fallbacks for every item.

**v2 guardrails I will check on the next review:**
- No purple, blue or teal, and no multi-hue gradients.
- AA text on glass and photos.
- One Primary per view.
- Blocked dishes still calm green, never red.
- No emoji in chrome.
- ≤3 glass surfaces and ≤2 infinite loops per view.
- No layout shift from images: set explicit `width`/`height` or `aspect-ratio`.
