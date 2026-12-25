"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Wordmark } from "@/components/ui/Wordmark";
import { ButtonLink } from "@/components/ui/Button";

/** `overDark`: the page starts with a dark photo band, so the header is Rice until it turns glass. */
export function PublicHeader({ minimal = false, overDark = false }: { minimal?: boolean; overDark?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const dark = overDark && !scrolled;

  return (
    <header
      className={`sticky top-0 z-50 h-16 border-b transition-[background-color,border-color,box-shadow,backdrop-filter] duration-[700ms] ease-[cubic-bezier(.4,0,.2,1)] md:h-[72px] ${
        scrolled ? "glass-light !rounded-none !border-x-0 !border-t-0 !border-b-line !shadow-none" : "border-transparent bg-transparent"
      } ${dark ? "on-dark" : ""}`}
    >
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-4 md:px-6">
        <Wordmark href="/" tone={dark ? "dark" : "light"} />
        {!minimal && (
          <nav aria-label="Account" className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/login"
              className={`press inline-flex h-11 items-center whitespace-nowrap rounded-[var(--r-md)] px-2.5 text-[15px] font-semibold sm:px-4 ${
                dark ? "text-rice hover:bg-rice/10" : "text-ink hover:bg-ink/5"
              }`}
            >
              Log in
            </Link>
            <ButtonLink href="/signup" variant={dark ? "primary" : "dark"} size="sm">
              Get started
            </ButtonLink>
          </nav>
        )}
      </div>
    </header>
  );
}

export function Footer() {
  const links = [
    { href: "/signup", label: "Sign up" },
    { href: "/login", label: "Log in" },
    { href: "/demo", label: "Watch the demo" },
    { href: "/mcp", label: "Use with MCP" },
  ];
  return (
    <footer className="on-dark bg-g2 relative overflow-hidden text-rice">
      <div className="mx-auto max-w-[1200px] px-4 md:px-6">
        <div className="flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <Wordmark tone="dark" size="footer" href="/" />
            <p className="mt-3 text-sm text-rice/70 xl:whitespace-nowrap">
              Tell Genie what you feel like eating. It finds the food, fills the cart, and orders when you say yes.
            </p>
          </div>
          <nav aria-label="Footer" className="flex shrink-0 flex-wrap gap-x-7 gap-y-3 text-[15px] text-rice/80 md:flex-nowrap">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="whitespace-nowrap hover:text-rice">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex flex-col gap-3 border-t border-rice/15 py-6 text-sm text-rice/60 md:flex-row md:items-center md:justify-between">
          <p className="lg:whitespace-nowrap">Bengaluru · Mumbai · Delhi · Hyderabad · Chennai · Pune</p>
          <p className="lg:whitespace-nowrap">Built for India AI Open 2026</p>
        </div>
      </div>
    </footer>
  );
}
