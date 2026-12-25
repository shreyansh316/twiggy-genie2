"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WifiOff } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { CartDrawer, CartPanel } from "@/components/cart/CartPanel";
import { FlashToast } from "@/components/ui/Toast";
import { Api, conversationStore } from "@/lib/api";
import { streamChat } from "@/lib/sse";
import { useSession } from "@/lib/session";
import type { Cart } from "@/lib/types";
import { Composer, type ComposerHandle } from "./Composer";
import { EmptyChat, GenieMessage, HistorySkeleton, UserBubble } from "./Messages";
import type { PreviewState } from "./Cards";
import {
  cardFor,
  clearTurns,
  guardrailMessage,
  loadTurns,
  saveTurns,
  turnsFromHistory,
  uid,
  type GenieTurn,
  type Turn,
} from "./model";

const CONFIRM_MESSAGE = "Yes, place the order";

export function ChatScreen() {
  const { user, setCart, refreshCart } = useSession();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [streaming, setStreaming] = useState(false);
  // ChatScreen only mounts client-side (after the session check), so reading localStorage here is safe.
  const [loadingHistory, setLoadingHistory] = useState(() => !!conversationStore.get());
  const [connLost, setConnLost] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [placingKey, setPlacingKey] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const composer = useRef<ComposerHandle>(null);
  const asideRef = useRef<HTMLElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);

  /* ───── history ───── */
  useEffect(() => {
    const id = conversationStore.get();
    if (!id) return;
    let alive = true;
    Api.history(id)
      .then((h) => {
        if (!alive) return;
        // Prefer the local rich copy (has cards); fall back to rebuilding from the server transcript.
        const cached = loadTurns(id);
        setTurns(cached?.length ? cached : turnsFromHistory(h.messages ?? []));
      })
      .catch(() => conversationStore.clear())
      .finally(() => alive && setLoadingHistory(false));
    return () => {
      alive = false;
    };
  }, []);

  /* ───── auto-scroll (only if the user is already near the bottom) ───── */
  useEffect(() => {
    const onScroll = () => {
      const gap = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
      stickToBottom.current = gap < 160;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (stickToBottom.current) bottomRef.current?.scrollIntoView({ block: "end" });
  }, [turns]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Persist finished turns so cards survive a reload.
  useEffect(() => {
    if (!streaming && turns.length) saveTurns(conversationStore.get(), turns);
  }, [turns, streaming]);

  const patchGenie = useCallback((id: string, fn: (t: GenieTurn) => GenieTurn) => {
    setTurns((prev) => prev.map((t) => (t.id === id && t.role === "genie" ? fn(t) : t)));
  }, []);

  /* ───── send ───── */
  const send = useCallback(
    async (text: string) => {
      const message = text.trim();
      if (!message || abortRef.current) return;
      setConnLost(null);
      stickToBottom.current = true;
      const gid = uid();
      const now = Date.now();
      setTurns((prev) => [
        ...prev,
        { role: "user", id: uid(), text: message },
        { role: "genie", id: gid, text: "", tools: [], cards: [], streaming: true, startedAt: now, prompt: message },
      ]);
      setStreaming(true);
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      try {
        await streamChat(
          { message, conversation_id: conversationStore.get() },
          ({ event, data }) => {
            const d = (data ?? {}) as Record<string, unknown>;
            switch (event) {
              case "conversation":
                if (d.id) conversationStore.set(String(d.id));
                break;
              case "text":
                if (typeof d.delta === "string") {
                  const delta = d.delta;
                  patchGenie(gid, (t) => ({ ...t, text: t.text + delta }));
                }
                break;
              case "tool_call":
                patchGenie(gid, (t) => ({
                  ...t,
                  tools: [
                    ...t.tools,
                    {
                      id: String(d.id ?? uid()),
                      name: String(d.name ?? ""),
                      args: (d.args as Record<string, unknown>) ?? {},
                      status: "running",
                      startedAt: Date.now(),
                    },
                  ],
                }));
                break;
              case "tool_result": {
                const ok = d.ok !== false;
                const name = String(d.name ?? "");
                const id = String(d.id ?? "");
                const isGuard = !!guardrailMessage(ok, d.result);
                const card = cardFor(name, ok, d.result, `${gid}-${id || uid()}`);
                patchGenie(gid, (t) => {
                  let matched = false;
                  const tools = t.tools.map((row) => {
                    if (!matched && (row.id === id || (!id && row.name === name && row.status === "running"))) {
                      matched = true;
                      return {
                        ...row,
                        status: isGuard ? ("guardrail" as const) : ok ? ("done" as const) : ("failed" as const),
                        result: d.result,
                        endedAt: Date.now(),
                      };
                    }
                    return row;
                  });
                  return { ...t, tools, cards: card ? [...t.cards, card] : t.cards };
                });
                break;
              }
              case "cart":
                if (d.cart) setCart(d.cart as Cart);
                break;
              case "error":
                patchGenie(gid, (t) => ({
                  ...t,
                  error: typeof d.message === "string" && d.message ? d.message : "Genie couldn't finish that.",
                }));
                break;
              case "done":
                patchGenie(gid, (t) => ({ ...t, streaming: false, endedAt: Date.now() }));
                break;
              default:
                break; // usage etc.
            }
          },
          ctrl.signal,
        );
      } catch (e) {
        if ((e as Error).name !== "AbortError") {
          setConnLost(message);
          patchGenie(gid, (t) => ({
            ...t,
            error: t.error ?? "Connection lost before Genie finished.",
          }));
        }
      } finally {
        abortRef.current = null;
        setStreaming(false);
        setPlacingKey(null);
        setTurns((prev) => {
          const g = prev.find((t) => t.id === gid) as GenieTurn | undefined;
          if (g) setAnnounce(g.error ? `Genie: ${g.error}` : g.text ? `Genie: ${g.text.slice(0, 280)}` : "");
          return prev.map((t) =>
            t.id === gid && t.role === "genie" ? { ...t, streaming: false, endedAt: t.endedAt ?? Date.now() } : t,
          );
        });
        // the agent may have changed the cart without a cart event
        refreshCart();
      }
    },
    [patchGenie, setCart, refreshCart],
  );

  const stop = () => abortRef.current?.abort();

  const newChat = () => {
    abortRef.current?.abort();
    clearTurns(conversationStore.get());
    conversationStore.clear();
    setTurns([]);
    setConnLost(null);
    composer.current?.focus();
  };

  /* ───── preview cards: latest is live, older ones are replaced, placed ones settle ───── */
  const previewStates = useMemo(() => {
    const map = new Map<string, PreviewState>();
    const flat: { key: string; kind: string; restored?: boolean }[] = [];
    for (const t of turns)
      if (t.role === "genie") for (const c of t.cards) flat.push({ key: c.key, kind: c.kind, restored: t.restored });
    const previews = flat.filter((c) => c.kind === "preview");
    const latest = previews[previews.length - 1]?.key;
    flat.forEach((c, i) => {
      if (c.kind !== "preview") return;
      const placedAfter = flat.slice(i + 1).some((x) => x.kind === "tracking");
      if (placedAfter) map.set(c.key, "settled");
      // a restored preview never shows a live Confirm (REVIEW-1 S4)
      else if (c.key !== latest || c.restored) map.set(c.key, "replaced");
      else if (placingKey === c.key) map.set(c.key, "placing");
      else map.set(c.key, "active");
    });
    return map;
  }, [turns, placingKey]);

  const confirm = (key: string) => {
    setPlacingKey(key);
    send(CONFIRM_MESSAGE);
  };

  const openCart = () => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      asideRef.current?.querySelector<HTMLElement>("button, h2")?.focus();
    } else setDrawer(true);
  };
  const closeDrawer = useCallback(() => setDrawer(false), []);
  const askReview = () => {
    setDrawer(false);
    send("Preview my order");
  };

  const lastUserPrompt = [...turns].reverse().find((t) => t.role === "user")?.text;

  return (
    <div className="min-h-dvh">
      <AppHeader onCartClick={openCart} onNewChat={newChat} />

      {connLost && (
        <div role="alert" className="sticky top-24 z-20 flex items-center justify-center gap-2 bg-chilli-50 px-4 py-2 text-sm text-chilli-700 sm:top-14 md:top-16">
          <WifiOff size={16} strokeWidth={1.5} aria-hidden="true" className="text-chilli" />
          Connection lost.
          <button
            type="button"
            disabled={streaming}
            onClick={() => {
              const m = connLost || lastUserPrompt;
              setConnLost(null);
              if (m) send(m);
            }}
            className="font-semibold underline underline-offset-[3px] hover:text-chilli"
          >
            Retry
          </button>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[1fr_340px] xl:grid-cols-[1fr_380px]">
        <main className="flex min-h-[calc(100dvh-96px)] min-w-0 flex-col sm:min-h-[calc(100dvh-56px)] md:min-h-[calc(100dvh-64px)]">
          <div className="flex w-full flex-1 flex-col px-4 md:px-8">
            <div
              role="log"
              aria-live="polite"
              aria-busy={streaming}
              aria-label="Conversation with Genie"
              className="mx-auto w-full max-w-[860px] flex-1 pb-4 pt-5"
            >
              {loadingHistory ? (
                <HistorySkeleton />
              ) : turns.length === 0 ? (
                <EmptyChat onPick={send} name={user?.name} />
              ) : (
                <div className="flex flex-col">
                  {turns.map((t, i) => {
                    const prev = turns[i - 1];
                    const gap = !prev ? "" : prev.role === t.role ? "mt-1.5" : "mt-3";
                    return (
                      <div key={t.id} className={gap}>
                        {t.role === "user" ? (
                          <UserBubble turn={t} />
                        ) : (
                          <GenieMessage
                            turn={t}
                            busy={streaming}
                            onRetry={send}
                            onSend={send}
                            previewState={(k) => previewStates.get(k) ?? "active"}
                            onConfirm={confirm}
                            onChangeSomething={() => composer.current?.focus()}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              <div ref={bottomRef} />
            </div>
            <p className="sr-only" aria-live="polite">
              {announce}
            </p>

          </div>
          <div className="sticky bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] transition-colors focus-within:border-leaf">
            <Composer ref={composer} onSend={send} onStop={stop} streaming={streaming} />
          </div>
        </main>

        <aside
          ref={asideRef}
          aria-label="Cart"
          className="sticky top-16 hidden h-[calc(100dvh-64px)] border-l border-line bg-surface lg:block"
        >
          <CartPanel onAsk={askReview} busy={streaming} />
        </aside>
      </div>

      <CartDrawer open={drawer} onClose={closeDrawer}>
        <CartPanel onAsk={askReview} onClose={closeDrawer} busy={streaming} />
      </CartDrawer>
      <FlashToast />
    </div>
  );
}
