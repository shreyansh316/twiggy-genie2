"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquarePlus,
  Package,
  PlayCircle,
  Plug,
  ShoppingBag,
  SlidersHorizontal,
} from "lucide-react";
import { Wordmark } from "@/components/ui/Wordmark";
import { useSession } from "@/lib/session";

/** Three bars that morph into an X. */
function Burger({ open }: { open: boolean }) {
  const bar =
    "absolute left-0 h-[2px] w-[22px] rounded-full bg-current transition-[translate,rotate,scale,transform,opacity] duration-300 ease-[cubic-bezier(.2,.8,.2,1)]";
  return (
    <span aria-hidden="true" className="relative block h-[16px] w-[22px]">
      <span
        className={`${bar} top-0 ${open ? "translate-y-[7px] rotate-45" : ""}`}
      />
      <span
        className={`${bar} top-[7px] ${open ? "scale-x-0 opacity-0" : ""}`}
      />
      <span
        className={`${bar} top-[14px] ${open ? "-translate-y-[7px] -rotate-45" : ""}`}
      />
    </span>
  );
}

export function AppHeader({
  onCartClick,
  onNewChat,
}: {
  onCartClick?: () => void;
  onNewChat?: () => void;
  cartButtonClass?: string;
}) {
  const { user, cart, logout } = useSession();
  const path = usePathname();
  const count = cart?.item_count ?? 0;
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);
  const initial = (user?.name || user?.email || "?")
    .trim()
    .charAt(0)
    .toUpperCase();

  // Items slide in one after another when the panel opens.
  let n = 0;
  const stagger = () => {
    const i = n++;
    return {
      className: `transition-[translate,rotate,scale,transform,opacity] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] ${
        open ? "translate-x-0 opacity-100" : "-translate-x-3 opacity-0"
      }`,
      style: { transitionDelay: open ? `${90 + i * 35}ms` : "0ms" },
    };
  };
  const item = (active = false) =>
    `flex h-11 w-full items-center gap-3 rounded-[8px] px-3 text-left text-[15px] font-medium transition-colors ${
      active ? "bg-leaf-50 font-semibold text-leaf" : "text-ink hover:bg-ink/5"
    }`;
  const icon = { size: 18, strokeWidth: 1.8, "aria-hidden": true } as const;
  const row = (children: ReactNode) => <li {...stagger()}>{children}</li>;
  const divider = () => (
    <li aria-hidden="true" {...stagger()}>
      <div className="my-2.5 h-px bg-line" />
    </li>
  );
  const label = (text: string) => (
    <li {...stagger()}>
      <p className="px-3 pb-1 pt-0.5 text-[12px] font-semibold text-muted">
        {text}
      </p>
    </li>
  );

  return (
    <>
      <header
        data-scrolled={scrolled}
        className="app-header sticky top-0 z-30 border-b border-line bg-surface"
      >
        <div className="flex h-14 items-center justify-between px-4 md:h-16 md:px-6">
          {/* space held for the floating burger */}
          <span className="h-11 w-11" aria-hidden="true" />
          <Wordmark href="/chat" />
        </div>
      </header>

      {/* The burger floats above everything, so it morphs into an X while the panel slides out under it */}
      <button
        ref={btn}
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="side-nav"
        onClick={() => setOpen((o) => !o)}
        className="fixed left-2 top-1.5 z-[60] inline-flex h-11 w-11 items-center justify-center rounded-[var(--r-md)] text-ink transition-colors hover:bg-ink/5 md:left-4 md:top-2.5"
      >
        <Burger open={open} />
      </button>

      <div
        aria-hidden="true"
        onClick={close}
        className={`fixed inset-0 z-40 bg-ink/30 transition-opacity duration-500 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        ref={panel}
        id="side-nav"
        aria-label="Menu"
        inert={!open}
        className={`fixed inset-y-0 left-0 z-50 flex w-[300px] max-w-[85vw] flex-col bg-surface transition-[translate] duration-[520ms] ease-[cubic-bezier(.16,1,.3,1)] will-change-[translate] ${
          open ? "translate-x-0 shadow-[8px_0_40px_rgba(22,48,31,0.22)]" : "-translate-x-full"
        }`}
      >
        {/* top row matches the header height; the floating X sits in it on its own */}
        <div className="h-14 shrink-0 border-b border-line md:h-16" />
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <span className="font-display grid size-11 shrink-0 place-items-center rounded-full bg-leaf text-lg font-bold text-rice">
            {initial}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold text-ink">
              {user?.name}
            </p>
            <p className="truncate text-[13px] text-muted">{user?.email}</p>
          </div>
        </div>

        <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-3">
          <ul className="space-y-0.5">
            {onNewChat &&
              row(
                <button
                  type="button"
                  className={item()}
                  onClick={() => {
                    close();
                    onNewChat();
                  }}
                >
                  <MessageSquarePlus {...icon} /> New chat
                </button>,
              )}
            {row(
              <Link
                href="/chat"
                className={item(path === "/chat")}
                onClick={close}
              >
                <MessageCircle {...icon} /> Chat with Genie
              </Link>,
            )}
            {onCartClick &&
              row(
                <button
                  type="button"
                  className={item()}
                  onClick={() => {
                    close();
                    onCartClick();
                  }}
                >
                  <ShoppingBag {...icon} /> Cart
                  {count > 0 && (
                    <span className="tnum ml-auto rounded-[5px] bg-chilli px-1.5 text-[12px] font-bold text-white">
                      {count}
                    </span>
                  )}
                </button>,
              )}
            {row(
              <Link
                href="/orders"
                className={item(path === "/orders")}
                onClick={close}
              >
                <Package {...icon} /> Orders
              </Link>,
            )}

            {divider()}
            {label("Account")}
            {row(
              <Link
                href="/profile"
                className={item(path === "/profile")}
                onClick={close}
              >
                <SlidersHorizontal {...icon} /> Food preferences
              </Link>,
            )}
            {row(
              <Link
                href="/addresses"
                className={item(path === "/addresses")}
                onClick={close}
              >
                <MapPin {...icon} /> Delivery address
              </Link>,
            )}

            {divider()}
            {label("More")}
            {row(
              <Link
                href="/how-it-works"
                className={item(path === "/how-it-works")}
                onClick={close}
              >
                <PlayCircle {...icon} /> How Genie works
              </Link>,
            )}
            {row(
              <Link
                href="/connect"
                className={item(path === "/connect")}
                onClick={close}
              >
                <Plug {...icon} /> Use with MCP
              </Link>,
            )}
          </ul>
        </nav>

        <div className="border-t border-line p-3">
          <button
            type="button"
            onClick={logout}
            className="flex h-11 w-full items-center gap-3 rounded-[8px] px-3 text-left text-[15px] font-semibold text-chilli transition-colors hover:bg-chilli-50"
          >
            <LogOut {...icon} /> Log out
          </button>
        </div>
      </aside>
    </>
  );
}
