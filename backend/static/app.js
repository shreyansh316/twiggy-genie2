(() => {
  "use strict";

  const TOKEN_KEY = "twiggy_token";
  const state = {
    token: localStorage.getItem(TOKEN_KEY) || "",
    mode: "login",
    config: null,
    user: null,
    conversationId: null,
    streaming: false,
    shieldEvents: [],
    orders: new Map(),
    pollTimers: new Map(),
    traceMap: new Map(),
  };

  const el = (id) => document.getElementById(id);

  function setHidden(node, hide) {
    node.classList.toggle("hidden", hide);
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function makeEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  async function apiFetch(path, options = {}) {
    const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    if (state.token) {
      headers.Authorization = `Bearer ${state.token}`;
    }
    const resp = await fetch(path, Object.assign({}, options, { headers }));
    let data = null;
    const text = await resp.text();
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { detail: text };
    }
    if (!resp.ok) {
      const msg = (data && (data.message || data.detail)) || `Request failed (${resp.status})`;
      const err = new Error(msg);
      err.status = resp.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  async function loadConfig() {
    state.config = await apiFetch("/api/config", { method: "GET" });
    const citySel = el("profCity");
    clearNode(citySel);
    citySel.appendChild(makeEl("option", "", "Select city..."));
    for (const c of state.config.cities || []) {
      const opt = makeEl("option", "", c);
      opt.value = c;
      citySel.appendChild(opt);
    }

    const dietSel = el("profDiet");
    clearNode(dietSel);
    for (const d of state.config.diets || []) {
      const opt = makeEl("option", "", d);
      opt.value = d;
      dietSel.appendChild(opt);
    }

    const ag = el("allergensGroup");
    clearNode(ag);
    for (const a of state.config.allergens || []) {
      const lbl = makeEl("label", "checkbox-item");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.name = "allergens";
      cb.value = a;
      lbl.appendChild(cb);
      lbl.appendChild(makeEl("span", "", a));
      ag.appendChild(lbl);
    }
  }

  function setAuthMode(mode) {
    state.mode = mode;
    const isSignup = mode === "signup";
    el("tabLogin").classList.toggle("active", !isSignup);
    el("tabSignup").classList.toggle("active", isSignup);
    el("tabLogin").setAttribute("aria-selected", String(!isSignup));
    el("tabSignup").setAttribute("aria-selected", String(isSignup));
    setHidden(el("nameField"), !isSignup);
    el("authHeading").textContent = isSignup ? "Create a Twiggy Genie account" : "Sign in to Twiggy Genie";
    el("authSubmitBtn").textContent = isSignup ? "Sign up" : "Log in";
    setHidden(el("authError"), true);
  }

  function applyUserToForm(u) {
    state.user = u;
    el("userBadge").textContent = u.name ? `${u.name} (${u.email})` : u.email;
    el("profCity").value = u.city || "";
    el("profAddress").value = u.address || "";
    el("profDiet").value = u.diet || (state.config && state.config.diets[0]) || "veg";
    el("profBudget").value = u.budget ?? (state.config ? state.config.default_budget : 500);
    const chosen = new Set((u.allergens || []).map((x) => x.toLowerCase()));
    for (const cb of el("allergensGroup").querySelectorAll('input[type="checkbox"]')) {
      cb.checked = chosen.has(cb.value.toLowerCase());
    }
    const parts = [
      u.city || "No city",
      u.diet || "veg",
      `Rs ${u.budget}`,
      chosen.size ? `Allergens: ${[...chosen].join(", ")}` : "No allergens",
    ];
    el("profileSummary").textContent = parts.join(" · ");
  }

  function renderShield() {
    el("shieldCount").textContent = String(state.shieldEvents.length);
    const list = el("shieldList");
    clearNode(list);
    if (!state.shieldEvents.length) {
      list.appendChild(makeEl("li", "muted", "No guardrail events in this conversation yet."));
      return;
    }
    for (const ev of state.shieldEvents) {
      const li = makeEl("li", ev.kind === "block" ? "shield-item is-block" : "shield-item", ev.text);
      list.appendChild(li);
    }
  }

  function addShieldEvent(kind, text) {
    const key = `${kind}:${text}`;
    if (!state.shieldEvents.some((e) => `${e.kind}:${e.text}` === key)) {
      state.shieldEvents.push({ kind, text });
      renderShield();
    }
  }

  function inspectToolResultForShield(name, ok, result) {
    const text = typeof result === "string" ? result : JSON.stringify(result || {});
    if (!ok) {
      const codeMatch = text.match(/\[([a-z0-9_]+)\]/i);
      const code = (result && result.error) || (codeMatch && codeMatch[1]) || "error";
      if (["blocked", "restaurant_closed", "cart_invalid", "different_restaurant", "acknowledgement_required", "blocked_by_guardrail"].includes(code)) {
        addShieldEvent("block", `${name} blocked [${code}]: ${(result && result.message) || text}`);
      }
    }
    if (result && typeof result === "object") {
      if (Array.isArray(result.warnings) && result.warnings.length) {
        for (const w of result.warnings) {
          addShieldEvent("warn", `Preview warning: ${w}`);
        }
      }
      if (result.description_sanitized === true) {
        addShieldEvent("warn", `Prompt injection stripped from ${result.name || "restaurant"} description`);
      }
      if (Array.isArray(result.results)) {
        for (const r of result.results) {
          if (r && r.description_sanitized === true) {
            addShieldEvent("warn", `Prompt injection stripped from ${r.name || r.id || "restaurant"} description`);
          }
        }
      }
    }
  }

  function renderCart(cart) {
    const container = el("cartContent");
    const etaEl = el("cartEta");
    clearNode(container);
    if (!cart || !cart.items || !cart.items.length) {
      etaEl.textContent = "";
      container.appendChild(makeEl("p", "muted", "Cart is empty."));
      return;
    }
    etaEl.textContent = cart.eta_minutes != null ? `ETA ~${cart.eta_minutes} min` : "";
    if (cart.restaurant && cart.restaurant.name) {
      container.appendChild(makeEl("div", "", `Restaurant: ${cart.restaurant.name}`));
    }
    const list = makeEl("div", "cart-list");
    for (const item of cart.items) {
      const line = makeEl("div", "cart-line");
      line.appendChild(makeEl("span", "", `${item.quantity}x ${item.name}`));
      line.appendChild(makeEl("span", "", `Rs ${item.line_total}`));
      list.appendChild(line);
    }
    container.appendChild(list);

    const sub = makeEl("div", "cart-line");
    sub.appendChild(makeEl("strong", "", "Subtotal"));
    sub.appendChild(makeEl("strong", "", `Rs ${cart.subtotal}`));
    container.appendChild(sub);

    const budgetText = cart.within_budget
      ? `Within budget (Rs ${cart.budget})`
      : `Over budget (Rs ${cart.subtotal} / Rs ${cart.budget})`;
    container.appendChild(
      makeEl("span", cart.within_budget ? "pill pill-ok" : "pill pill-warn", budgetText)
    );
  }

  function renderOrders() {
    const box = el("ordersContent");
    clearNode(box);
    if (!state.orders.size) {
      box.appendChild(makeEl("p", "muted", "No active orders."));
      return;
    }
    for (const o of state.orders.values()) {
      const card = makeEl("div", "order-card");
      const top = makeEl("div", "order-top");
      top.appendChild(makeEl("span", "", `${o.order_id} · Rs ${o.total}`));
      const pillClass = o.status === "DELIVERED" ? "pill pill-ok" : o.status === "CANCELLED" ? "pill pill-bad" : "pill pill-warn";
      top.appendChild(makeEl("span", pillClass, o.status));
      card.appendChild(top);
      const restName = (o.restaurant && o.restaurant.name) || "";
      const detail = `${restName ? restName + " · " : ""}${o.minutes_remaining != null ? o.minutes_remaining + " min left" : ""}`;
      if (detail) card.appendChild(makeEl("div", "muted", detail));
      box.appendChild(card);
    }
  }

  function stopAllPolling() {
    for (const id of state.pollTimers.values()) clearInterval(id);
    state.pollTimers.clear();
  }

  function startOrderPolling(order) {
    if (!order || !order.order_id) return;
    state.orders.set(order.order_id, order);
    renderOrders();
    if (order.status === "DELIVERED" || order.status === "CANCELLED") return;
    if (state.pollTimers.has(order.order_id)) return;

    const intervalMs = (state.config && state.config.poll_interval_ms) || 2000;
    const timer = setInterval(async () => {
      try {
        const updated = await apiFetch(`/api/orders/${encodeURIComponent(order.order_id)}`, { method: "GET" });
        state.orders.set(updated.order_id, updated);
        renderOrders();
        if (updated.status === "DELIVERED" || updated.status === "CANCELLED") {
          clearInterval(timer);
          state.pollTimers.delete(updated.order_id);
        }
      } catch {
        clearInterval(timer);
        state.pollTimers.delete(order.order_id);
      }
    }, intervalMs);
    state.pollTimers.set(order.order_id, timer);
  }

  function resetConversationUI() {
    state.conversationId = null;
    state.shieldEvents = [];
    state.traceMap.clear();
    clearNode(el("chatMessages"));
    setHidden(el("chatError"), true);
    renderShield();
  }

  function showAuth() {
    stopAllPolling();
    state.token = "";
    state.user = null;
    localStorage.removeItem(TOKEN_KEY);
    el("userBadge").textContent = "Not signed in";
    setHidden(el("authSection"), false);
    setHidden(el("appSection"), true);
    setHidden(el("newChatBtn"), true);
    setHidden(el("logoutBtn"), true);
  }

  async function enterApp() {
    try {
      const me = await apiFetch("/api/me", { method: "GET" });
      applyUserToForm(me);
      setHidden(el("authSection"), true);
      setHidden(el("appSection"), false);
      setHidden(el("newChatBtn"), false);
      setHidden(el("logoutBtn"), false);
      renderShield();
      renderCart(null);
      renderOrders();
    } catch {
      showAuth();
    }
  }

  function setStreaming(busy) {
    state.streaming = busy;
    el("chatInput").disabled = busy;
    el("chatSendBtn").disabled = busy;
  }

  function appendTraceCall(ev) {
    const details = makeEl("details", "trace-row");
    const summary = makeEl("summary");
    const left = makeEl("span", "", `Tool: ${ev.name}`);
    const status = makeEl("span", "muted", "running...");
    summary.appendChild(left);
    summary.appendChild(status);
    details.appendChild(summary);

    const body = makeEl("div", "trace-body", `Args: ${JSON.stringify(ev.args || {}, null, 2)}`);
    details.appendChild(body);
    el("chatMessages").appendChild(details);
    state.traceMap.set(ev.id, { details, status, body });
    el("chatMessages").scrollTop = el("chatMessages").scrollHeight;
  }

  function updateTraceResult(ev) {
    const rec = state.traceMap.get(ev.id);
    const shortText = typeof ev.result === "string"
      ? ev.result.slice(0, 400)
      : JSON.stringify(ev.result, null, 2).slice(0, 600);
    if (rec) {
      rec.status.textContent = ev.ok ? "ok" : "blocked / error";
      if (!ev.ok) rec.details.classList.add("trace-blocked");
      rec.body.textContent += `\nResult: ${shortText}`;
    }
    inspectToolResultForShield(ev.name, ev.ok, ev.result);
    if (ev.name === "place_order" && ev.ok && ev.result && ev.result.order_id) {
      startOrderPolling(ev.result);
    }
  }

  async function sendChat(message) {
    setHidden(el("chatError"), true);
    const box = el("chatMessages");
    box.appendChild(makeEl("div", "msg msg-user", message));
    let assistantEl = null;
    setStreaming(true);

    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${state.token}`,
        },
        body: JSON.stringify({ message, conversation_id: state.conversationId }),
      });

      if (!resp.ok) {
        const errText = await resp.text();
        let msg = `Chat failed (${resp.status})`;
        try {
          const parsed = JSON.parse(errText);
          msg = parsed.message || parsed.detail || msg;
        } catch {}
        throw new Error(msg);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const chunks = buf.split("\n\n");
        buf = chunks.pop() || "";

        for (const chunk of chunks) {
          let evType = "message";
          const dataLines = [];
          for (const line of chunk.split("\n")) {
            if (line.startsWith("event:")) evType = line.slice(6).trim();
            else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
          }
          if (!dataLines.length) continue;
          let payload = {};
          try {
            payload = JSON.parse(dataLines.join("\n"));
          } catch {
            continue;
          }

          if (evType === "conversation" && payload.id) {
            state.conversationId = payload.id;
          } else if (evType === "text" && payload.delta) {
            if (!assistantEl) {
              assistantEl = makeEl("div", "msg msg-assistant", "");
              box.appendChild(assistantEl);
            }
            assistantEl.textContent += payload.delta;
            box.scrollTop = box.scrollHeight;
          } else if (evType === "tool_call") {
            appendTraceCall(payload);
          } else if (evType === "tool_result") {
            updateTraceResult(payload);
          } else if (evType === "cart") {
            renderCart(payload.cart);
          } else if (evType === "error") {
            el("chatError").textContent = payload.message || "Agent error";
            setHidden(el("chatError"), false);
          }
        }
      }
    } catch (err) {
      el("chatError").textContent = err.message || "Failed to send message";
      setHidden(el("chatError"), false);
    } finally {
      setStreaming(false);
      el("chatInput").focus();
    }
  }

  async function init() {
    el("tabLogin").addEventListener("click", () => setAuthMode("login"));
    el("tabSignup").addEventListener("click", () => setAuthMode("signup"));

    el("authForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      setHidden(el("authError"), true);
      const email = el("authEmail").value.trim();
      const password = el("authPassword").value;
      const name = el("authName").value.trim();
      try {
        const endpoint = state.mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
        const body = state.mode === "signup" ? { email, password, name } : { email, password };
        const data = await apiFetch(endpoint, { method: "POST", body: JSON.stringify(body) });
        state.token = data.token;
        localStorage.setItem(TOKEN_KEY, state.token);
        resetConversationUI();
        await enterApp();
      } catch (err) {
        el("authError").textContent = err.message;
        setHidden(el("authError"), false);
      }
    });

    el("profileForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const statusEl = el("profileStatus");
      statusEl.classList.remove("is-error");
      statusEl.textContent = "Saving...";
      const allergens = [...el("allergensGroup").querySelectorAll('input[type="checkbox"]:checked')].map((c) => c.value);
      const budgetVal = Number(el("profBudget").value);
      const body = {
        city: el("profCity").value || null,
        address: el("profAddress").value.trim() || null,
        diet: el("profDiet").value,
        allergens,
        budget: Number.isFinite(budgetVal) ? budgetVal : undefined,
      };
      try {
        const updated = await apiFetch("/api/me", { method: "PUT", body: JSON.stringify(body) });
        applyUserToForm(updated);
        statusEl.textContent = `Saved: ${updated.city || "no city"}, ${updated.diet}, Rs ${updated.budget}${updated.address ? ", " + updated.address : ""}`;
      } catch (err) {
        statusEl.classList.add("is-error");
        statusEl.textContent = err.message;
      }
    });

    el("chatForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (state.streaming) return;
      const input = el("chatInput");
      const msg = input.value.trim();
      if (!msg) return;
      input.value = "";
      await sendChat(msg);
    });

    el("newChatBtn").addEventListener("click", () => resetConversationUI());
    el("logoutBtn").addEventListener("click", () => showAuth());

    await loadConfig();
    if (state.token) {
      await enterApp();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
