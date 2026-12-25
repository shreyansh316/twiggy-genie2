"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Eye, EyeOff, Info } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { PageBand, panelClass } from "@/components/app/PageBand";
import { ProfileSkeleton } from "@/components/profile/ProfileForm";
import { tokenStore } from "@/lib/api";
import { MCP_APPS, MCP_TOOLS, MCP_URL, mcpSnippet, type McpApp } from "@/lib/mcpConfig";
import { SessionProvider } from "@/lib/session";

const TOOLS = MCP_TOOLS;

function CopyButton({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        });
      }}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[6px] border border-line-strong bg-surface px-2.5 text-[13px] font-semibold text-ink transition-colors hover:border-muted"
    >
      {done ? (
        <Check
          size={14}
          strokeWidth={2.2}
          className="text-leaf"
          aria-hidden="true"
        />
      ) : (
        <Copy size={14} strokeWidth={2} aria-hidden="true" />
      )}
      {done ? "Copied" : label}
    </button>
  );
}

function Snippet({ code, shown }: { code: string; shown: string }) {
  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-[8px] bg-ink px-4 py-3.5 pr-24 font-mono text-[12.5px] leading-relaxed text-rice">
        <code>{shown}</code>
      </pre>
      <div className="absolute right-2 top-2">
        <CopyButton text={code} />
      </div>
    </div>
  );
}

function Connect() {
  const [token, setToken] = useState("");
  const [reveal, setReveal] = useState(false);
  const [tab, setTab] = useState<McpApp>("desktop");
  useEffect(() => {
    const t = setTimeout(() => setToken(tokenStore.get() ?? ""), 0);
    return () => clearTimeout(t);
  }, []);

  const url = MCP_URL;
  const masked = token
    ? `${token.slice(0, 10)}${"•".repeat(18)}${token.slice(-6)}`
    : "…";
  const shownToken = reveal ? token : masked;

  const app = MCP_APPS.find((a) => a.id === tab)!;

  return (
    <div className="mx-auto -mt-10 grid max-w-[1200px] items-start gap-5 px-4 pb-16 md:px-8 lg:grid-cols-[1.35fr_1fr]">
      <section className={`${panelClass} rise-enter`}>
        <div className="border-b border-line px-5 py-4 md:px-6">
          <h2 className="text-base font-semibold text-ink">Set it up</h2>
          <p className="mt-0.5 text-[13px] text-muted">
            Takes about two minutes. Claude then orders as you, with your food
            rules.
          </p>
        </div>

        <div className="divide-y divide-line">
          <div className="px-5 py-4 md:px-6">
            <h3 className="text-sm font-semibold text-ink">
              <span className="tnum mr-1.5 text-muted">1.</span>Server address
            </h3>
            <div className="mt-2 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-[6px] border border-line bg-rice px-3 py-1.5 font-mono text-[13px] text-ink">
                {url}
              </code>
              <CopyButton text={url} />
            </div>
          </div>

          <div className="px-5 py-4 md:px-6">
            <h3 className="text-sm font-semibold text-ink">
              <span className="tnum mr-1.5 text-muted">2.</span>Your access key
            </h3>
            <div className="mt-2 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-[6px] border border-line bg-rice px-3 py-1.5 font-mono text-[13px] text-ink">
                {shownToken}
              </code>
              <button
                type="button"
                onClick={() => setReveal((r) => !r)}
                aria-label={reveal ? "Hide key" : "Show key"}
                className="grid size-8 shrink-0 place-items-center rounded-[6px] border border-line-strong text-ink hover:border-muted"
              >
                {reveal ? (
                  <EyeOff size={15} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Eye size={15} strokeWidth={2} aria-hidden="true" />
                )}
              </button>
              <CopyButton text={token} />
            </div>
            <p className="mt-1.5 text-[12px] text-muted">
              Anyone with this key can order as you, so keep it to yourself. It
              lasts 7 days; log in again for a new one.
            </p>
          </div>

          <div className="px-5 py-4 md:px-6">
            <h3 className="text-sm font-semibold text-ink">
              <span className="tnum mr-1.5 text-muted">3.</span>Add it to your app
            </h3>
            <div
              role="tablist"
              aria-label="Your app"
              className="mt-2 flex flex-wrap gap-1 border-b border-line"
            >
              {MCP_APPS.map(({ id, name: label }) => (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={`-mb-px border-b-2 px-3 pb-2 pt-1 text-sm font-semibold transition-colors ${
                    tab === id
                      ? "border-chilli text-ink"
                      : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-3 space-y-3">
              <ol className="list-decimal space-y-1 pl-5 text-sm text-ink/80">
                {app.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <Snippet code={mcpSnippet(tab, token)} shown={mcpSnippet(tab, shownToken)} />
              <p className="text-[12px] text-muted">
                {tab === "desktop" ? "Needs Node.js installed, since it runs through npx. " : ""}
                Stuck?{" "}
                <a href="/mcp" className="font-semibold text-ink underline underline-offset-2">
                  See the step-by-step guide
                </a>
                .
              </p>
            </div>
          </div>

          <div className="px-5 py-4 md:px-6">
            <h3 className="text-sm font-semibold text-ink">
              <span className="tnum mr-1.5 text-muted">4.</span>Ask for food
            </h3>
            <p className="mt-1 text-sm text-ink/80">
              Try “Find me a veg thali under ₹250 on Twiggy”. Claude shows you
              the bill and waits for your yes, same as Genie.
            </p>
          </div>
        </div>
      </section>

      <div className="space-y-5">
        <section
          className={`${panelClass} rise-enter`}
          style={{ ["--i" as string]: 1 }}
        >
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-base font-semibold text-ink">
              What Claude gets
            </h2>
            <p className="mt-0.5 text-[13px] text-muted">
              The same 8 tools Genie uses. Nothing else on your account.
            </p>
          </div>
          <ul className="divide-y divide-line">
            {TOOLS.map(([name, desc]) => (
              <li key={name} className="px-5 py-2.5">
                <code className="font-mono text-[12.5px] font-semibold text-ink">
                  {name}
                </code>
                <p className="text-[13px] text-muted">{desc}</p>
              </li>
            ))}
          </ul>
        </section>
        <div
          className="rise-enter flex gap-2.5 rounded-[10px] border border-line bg-surface px-4 py-3 text-[13px] text-ink/80"
          style={{ ["--i" as string]: 2 }}
        >
          <Info
            size={16}
            strokeWidth={2}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-muted"
          />
          <p>
            ChatGPT and claude.ai web connectors sign in with OAuth, which
            Twiggy doesn&apos;t support yet. Use Claude Desktop or Claude Code
            for now.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ConnectPage() {
  return (
    <SessionProvider allowIncomplete fallback={<ProfileSkeleton />}>
      <AppHeader />
      <main>
        <PageBand
          title="Use with MCP"
          sub="Order from Twiggy inside Claude, Cursor or VS Code."
        />
        <Connect />
      </main>
    </SessionProvider>
  );
}
