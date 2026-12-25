"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ArrowRight, Check, Copy } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { ScreenConnected, ScreenKey, ScreenOrder, ScreenPaste } from "@/components/guide/GuideScreens";
import { MCP_APPS, MCP_TOOLS, mcpSnippet, type McpApp } from "@/lib/mcpConfig";

const PLACEHOLDER = "YOUR_ACCESS_KEY";

function CopyText({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        })
      }
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[6px] border border-rice/25 bg-rice/10 px-2.5 text-[12px] font-semibold text-rice hover:bg-rice/20"
    >
      {done ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
      {done ? "Copied" : "Copy"}
    </button>
  );
}

function Step({ n, title, children, screen }: { n: number; title: string; children: ReactNode; screen: ReactNode }) {
  return (
    <li className="grid items-center gap-8 border-t border-line py-12 first:border-t-0 md:grid-cols-[1fr_1.1fr] md:gap-14 md:py-16">
      <div>
        <p className="t-mono text-sm text-chilli">Step {n} of 4</p>
        <h2 className="mt-2 font-display text-[28px] font-extrabold leading-tight text-ink md:text-[34px]">{title}</h2>
        <div className="mt-4 text-[15px] leading-relaxed text-ink/80">{children}</div>
      </div>
      <div>{screen}</div>
    </li>
  );
}

export function McpGuide() {
  const [app, setApp] = useState<McpApp>("desktop");
  const A = MCP_APPS.find((a) => a.id === app)!;
  const snippet = mcpSnippet(app, PLACEHOLDER);

  return (
    <>
      {/* which apps */}
      <div className="border-b border-line bg-surface px-4 md:px-6">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-8 gap-y-2 py-4 text-sm">
          <span className="text-muted">Works with</span>
          {MCP_APPS.map((a) => (
            <span key={a.id} className="font-semibold text-ink">
              {a.name}
            </span>
          ))}
          <span className="text-muted md:ml-auto">Not yet: ChatGPT and claude.ai on the web (they need OAuth sign-in)</span>
        </div>
      </div>

      <ol className="mx-auto max-w-[1200px] px-4 md:px-6">
        <Step n={1} title="Get your access key" screen={<ScreenKey />}>
          <p>
            Sign up and set your diet, allergies and budget first. Claude orders with those same rules. Then open your key
            page and copy the key.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/connect" variant="primary" arrow>
              Open my access key
            </ButtonLink>
            <ButtonLink href="/signup" variant="secondary">
              New here? Sign up
            </ButtonLink>
          </div>
          <p className="mt-4 text-[13px] text-muted">The key lasts 7 days. Anyone with it can order as you, so don&apos;t share it.</p>
        </Step>

        <Step n={2} title="Add Twiggy to your app" screen={<ScreenPaste key={app} app={app} />}>
          <div role="tablist" aria-label="Your app" className="flex flex-wrap gap-1 border-b border-line">
            {MCP_APPS.map((a) => (
              <button
                key={a.id}
                role="tab"
                type="button"
                aria-selected={app === a.id}
                onClick={() => setApp(a.id)}
                className={`-mb-px border-b-2 px-3 pb-2 pt-1 text-sm font-semibold transition-colors ${
                  app === a.id ? "border-chilli text-ink" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {a.name}
              </button>
            ))}
          </div>
          <ol className="mt-4 list-decimal space-y-1.5 pl-5">
            {A.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <div className="mt-4 overflow-hidden rounded-[10px] bg-ink">
            <div className="flex items-center justify-between gap-2 border-b border-rice/10 px-3 py-2">
              <span className="truncate font-mono text-[12px] text-rice/60">{A.where}</span>
              <CopyText text={snippet} />
            </div>
            <pre className="overflow-x-auto px-4 py-3 font-mono text-[12px] leading-relaxed text-rice">
              <code>
                {snippet.split(PLACEHOLDER).map((part, i, arr) => (
                  <span key={i}>
                    {part}
                    {i < arr.length - 1 && <mark className="rounded-[3px] bg-chilli px-1 text-rice">{PLACEHOLDER}</mark>}
                  </span>
                ))}
              </code>
            </pre>
          </div>
          <p className="mt-3 text-[13px] text-muted">
            Swap <span className="font-semibold text-chilli">{PLACEHOLDER}</span> for your key. Logged in? The{" "}
            <Link href="/connect" className="font-semibold text-ink underline underline-offset-2">
              key page
            </Link>{" "}
            gives you this with your key already filled in.
            {app === "desktop" && " Needs Node.js installed, since it runs through npx."}
          </p>
        </Step>

        <Step n={3} title="Restart and check it's on" screen={<ScreenConnected />}>
          <p>
            Restart the app. Twiggy should show up with 8 tools. In Claude Desktop, use the Chat tab; that&apos;s where
            connectors run.
          </p>
          <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {MCP_TOOLS.map(([t, d]) => (
              <li key={t}>
                <code className="font-mono text-[12.5px] font-semibold text-ink">{t}</code>
                <p className="text-[13px] leading-snug text-muted">{d}</p>
              </li>
            ))}
          </ul>
        </Step>

        <Step n={4} title="Ask for food" screen={<ScreenOrder />}>
          <p>Talk normally. Say what you want, who it&apos;s for, and how much you want to spend.</p>
          <ul className="mt-4 space-y-2">
            {["Veg dinner for two under ₹600", "Something spicy in 30 minutes", "Biryani for 4, no egg", "Where's my order?"].map((ex) => (
              <li key={ex} className="flex items-center gap-2 font-medium text-ink">
                <ArrowRight size={15} className="text-chilli" aria-hidden="true" />“{ex}”
              </li>
            ))}
          </ul>
          <p className="mt-4">
            Claude shows the full bill first. Nothing is ordered until you say yes, and that yes works once, for 5 minutes.
          </p>
        </Step>
      </ol>

      {/* troubleshooting */}
      <section className="border-t border-line bg-surface px-4 py-14 md:px-6 md:py-20">
        <div className="mx-auto max-w-[1200px]">
          <h2 className="font-display text-[28px] font-extrabold text-ink md:text-[34px]">If it doesn&apos;t show up</h2>
          <dl className="mt-8 grid gap-x-12 gap-y-7 md:grid-cols-2">
            {[
              ["Twiggy isn't in the list", "Quit the app fully and reopen it. On Windows, closing the window leaves Claude running in the tray."],
              ["It says unauthorized", "Your key ran out (they last 7 days) or was copied with a space. Log in, copy a fresh key and paste it again."],
              ["The first request is slow", "The server naps when nobody's ordering. The first call can take up to a minute; after that it's quick."],
              ["Claude Desktop: npx not found", "Install Node.js from nodejs.org, then restart Claude."],
            ].map(([q, a]) => (
              <div key={q}>
                <dt className="font-semibold text-ink">{q}</dt>
                <dd className="mt-1 text-[15px] leading-relaxed text-muted">{a}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-12 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/signup" variant="primary" size="lg" arrow>
              Get my access key
            </ButtonLink>
            <ButtonLink href="/demo" variant="secondary" size="lg">
              Watch the demo first
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
