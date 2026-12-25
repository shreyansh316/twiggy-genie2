import type { Cart, Order, User, RestaurantResult } from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

const TOKEN_KEY = "twiggy.token";
const CONVO_KEY = "twiggy.conversation";
const FLASH_KEY = "twiggy.flash";

export const tokenStore = {
  get(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(TOKEN_KEY);
  },
  set(token: string) {
    window.localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(CONVO_KEY);
  },
};

export const conversationStore = {
  get(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(CONVO_KEY);
  },
  set(id: string) {
    window.localStorage.setItem(CONVO_KEY, id);
  },
  clear() {
    window.localStorage.removeItem(CONVO_KEY);
  },
};

/** One-shot message shown as a toast on the next page (e.g. "Please log in again"). */
export const flash = {
  set(msg: string) {
    window.sessionStorage.setItem(FLASH_KEY, msg);
  },
  take(): string | null {
    if (typeof window === "undefined") return null;
    const m = window.sessionStorage.getItem(FLASH_KEY);
    if (m) window.sessionStorage.removeItem(FLASH_KEY);
    return m;
  },
};

/**
 * "Waking the server" signal. The backend runs on a free tier that sleeps after
 * inactivity, so the first request can take up to a minute. When any request is
 * slow we flip this on; a banner reads it so a cold start looks like "loading",
 * not "broken".
 */
let slowCount = 0;
const wakeListeners = new Set<(waking: boolean) => void>();
export const wakeNotice = {
  subscribe(fn: (waking: boolean) => void) {
    wakeListeners.add(fn);
    return () => {
      wakeListeners.delete(fn);
    };
  },
  _inc() {
    slowCount += 1;
    if (slowCount === 1) wakeListeners.forEach((fn) => fn(true));
  },
  _dec() {
    slowCount = Math.max(0, slowCount - 1);
    if (slowCount === 0) wakeListeners.forEach((fn) => fn(false));
  },
};

/** Fire-and-forget ping so the server starts waking before the user acts. */
export function warmUp() {
  if (typeof window === "undefined") return;
  fetch(`${API_URL}/health`, { cache: "no-store" }).catch(() => {});
}

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Clears the session and sends the user to /login. */
export function handleUnauthorized() {
  if (typeof window === "undefined") return;
  tokenStore.clear();
  flash.set("Please log in again");
  // Hard navigation on purpose: this runs outside React (fetch wrapper) and should drop all in-memory state.
  if (!window.location.pathname.startsWith("/login")) window.location.assign(new URL("/login", window.location.origin));
}

export async function api<T>(
  path: string,
  init: { method?: string; body?: unknown; auth?: boolean; signal?: AbortSignal } = {},
): Promise<T> {
  const { method = "GET", body, auth = true, signal } = init;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const t = tokenStore.get();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  let res: Response;
  // If a request runs long, the free-tier server is probably waking: show the banner.
  let markedSlow = false;
  const slowTimer = setTimeout(() => {
    markedSlow = true;
    wakeNotice._inc();
  }, 4000);
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (e) {
    clearTimeout(slowTimer);
    if (markedSlow) wakeNotice._dec();
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError(0, "network", "Can't reach Twiggy right now. Check your connection and try again.");
  }
  clearTimeout(slowTimer);
  if (markedSlow) wakeNotice._dec();
  if (res.status === 401 && auth) {
    handleUnauthorized();
    throw new ApiError(401, "unauthorized", "Please log in again");
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const d = (data || {}) as { error?: string; message?: string; detail?: unknown };
    let detailMsg = "";
    if (typeof d.detail === "string") detailMsg = d.detail;
    else if (Array.isArray(d.detail)) {
      // FastAPI validation errors arrive as a list of { msg, loc }.
      const first = d.detail[0] as { msg?: string } | undefined;
      if (first?.msg) detailMsg = first.msg.replace(/^Value error, /, "");
    }
    const msg = d.message || detailMsg || "Something went wrong. Please try again.";
    throw new ApiError(res.status, d.error || String(res.status), msg);
  }
  return data as T;
}

export const Api = {
  signup: (b: { email: string; password: string; name: string }) =>
    api<{ token: string; user: User }>("/api/auth/signup", { method: "POST", body: b, auth: false }),
  login: (b: { email: string; password: string }) =>
    api<{ token: string; user: User }>("/api/auth/login", { method: "POST", body: b, auth: false }),
  me: () => api<User>("/api/me"),
  updateMe: (b: Partial<User>) => api<User>("/api/me", { method: "PUT", body: b }),
  cart: () => api<Cart>("/api/cart"),
  removeCartItem: (id: string | number) => api<Cart>(`/api/cart/items/${id}`, { method: "DELETE" }),
  clearCart: () => api<Cart>("/api/cart", { method: "DELETE" }),
  orders: () => api<{ orders: Order[] }>("/api/orders"),
  restaurants: (limit = 30, city?: string, signal?: AbortSignal) =>
    api<{ results: RestaurantResult[] }>(
      `/api/restaurants?limit=${limit}${city ? `&city=${encodeURIComponent(city)}` : ""}`,
      { signal },
    ),
  order: (id: string | number, signal?: AbortSignal) => api<Order>(`/api/orders/${id}`, { signal }),
  cancelOrder: (id: string | number) => api<Order>(`/api/orders/${id}/cancel`, { method: "POST" }),
  history: (id: string) =>
    api<{ id: string; messages: { role: string; content: unknown }[] }>(`/api/chat/${id}`),
};

export function profileComplete(u: User | null | undefined) {
  return !!(u && u.city && u.address && u.address.trim());
}
