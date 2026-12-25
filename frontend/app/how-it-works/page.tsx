"use client";

import Link from "next/link";
import {
  ChevronDown,
  Search,
  ShoppingBag,
  ClipboardCheck,
  CircleCheck,
  Bike,
  Ban,
} from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { PageBand, panelClass } from "@/components/app/PageBand";
import { ProfileSkeleton } from "@/components/profile/ProfileForm";
import { SessionProvider, useSession } from "@/lib/session";
import { ALLERGENS } from "@/lib/types";

const STEPS = [
  {
    Icon: Search,
    title: "Finds what fits",
    body: "Searches kitchens open in your city that deliver to you, and drops any dish that clashes with your diet or allergies before you ever see it.",
    you: "Biryani for 4 under ₹1,200, no egg",
    tool: "search_restaurants · get_menu",
  },
  {
    Icon: ShoppingBag,
    title: "Fills your cart",
    body: "Adds the dishes and quantities you agreed on. One restaurant per cart, like any delivery app.",
    you: "Add 2 of the Hyderabadi one",
    tool: "add_to_cart · view_cart",
  },
  {
    Icon: ClipboardCheck,
    title: "Shows you the bill",
    body: "Items, total, delivery time and address in one card. You get a confirmation code that works once and lapses after 5 minutes.",
    you: "Looks good",
    tool: "preview_order",
  },
  {
    Icon: CircleCheck,
    title: "Orders on your yes",
    body: "Only after you say yes. If the total is above your budget or ₹2,000, Genie asks you to confirm that too.",
    you: "Yes, place it",
    tool: "place_order",
  },
  {
    Icon: Bike,
    title: "Tracks it to your door",
    body: "Ask where it is any time. You can cancel until the kitchen starts cooking.",
    you: "Where's my food?",
    tool: "track_order · cancel_order",
  },
];

const FAQ = [
  {
    q: "Can Genie order something I didn't approve?",
    a: "No. Placing an order needs a confirmation code from a bill you were shown. Each code works once and lapses after 5 minutes, so an old or made-up one is refused.",
  },
  {
    q: "Why did Genie leave a dish out?",
    a: "It conflicts with your diet or an allergy in your food preferences. In chat you'll see “Skipped a dish that doesn't fit you”. Update your preferences if something's wrong.",
  },
  {
    q: "What if my order is over budget?",
    a: "Genie still shows it, flags it on the bill, and asks you to confirm the extra spend separately before ordering.",
  },
  {
    q: "I waited too long to say yes. Now what?",
    a: "Ask Genie to check the order again. It makes a fresh bill with a new code; your cart is still there.",
  },
  {
    q: "How do I cancel?",
    a: "From Orders, or tell Genie. Cancelling works while the order is placed or accepted, before the kitchen starts cooking.",
  },
];

const DIET: Record<string, string> = {
  veg: "Vegetarian",
  jain: "Jain",
  eggetarian: "Eggetarian",
  nonveg: "Eats everything",
};

function Rules() {
  const { user } = useSession();
  const allergies = (user?.allergens ?? [])
    .map((a) => ALLERGENS.find((x) => x.value === a)?.label ?? a)
    .join(", ");
  const rows = [
    {
      k: "Diet",
      v: user?.diet ? (DIET[user.diet] ?? user.diet) : "Not set",
      href: "/profile",
    },
    { k: "Allergies", v: allergies || "None", href: "/profile" },
    {
      k: "Budget",
      v: user?.budget
        ? `₹${user.budget.toLocaleString("en-IN")} per order`
        : "Not set",
      href: "/profile",
    },
    {
      k: "Delivers to",
      v: user?.address ? `${user.address}, ${user.city}` : "Not set",
      href: "/addresses",
    },
  ];
  return (
    <section
      className={`${panelClass} rise-enter`}
      style={{ ["--i" as string]: 1 }}
    >
      <div className="border-b border-line px-5 py-4">
        <h2 className="text-base font-semibold text-ink">Your rules</h2>
        <p className="mt-0.5 text-[13px] text-muted">
          Genie checks every search and order against these.
        </p>
      </div>
      <dl className="divide-y divide-line">
        {rows.map((r) => (
          <div key={r.k} className="flex items-baseline gap-3 px-5 py-3">
            <dt className="w-24 shrink-0 text-[13px] text-muted">{r.k}</dt>
            <dd className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
              {r.v}
            </dd>
            <Link
              href={r.href}
              className="text-[13px] font-semibold text-leaf hover:underline"
            >
              Edit
            </Link>
          </div>
        ))}
      </dl>
      <div className="border-t border-line bg-rice/60 px-5 py-4">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-chilli">
          <Ban size={15} strokeWidth={2} aria-hidden="true" /> Genie will never
        </h3>
        <ul className="mt-2 space-y-1.5 text-[13px] text-ink">
          <li>Place an order you didn&apos;t say yes to</li>
          <li>Show you a dish that breaks your diet or allergies</li>
          <li>Reuse a confirmation code, or accept one older than 5 minutes</li>
          <li>Go over your budget without asking first</li>
        </ul>
      </div>
    </section>
  );
}

export default function HowItWorksPage() {
  return (
    <SessionProvider allowIncomplete fallback={<ProfileSkeleton />}>
      <AppHeader />
      <main>
        <PageBand
          title="How Genie works"
          sub="What happens between your message and your doorbell."
        />
        <div className="mx-auto -mt-10 grid max-w-[1200px] items-start gap-5 px-4 pb-16 md:px-8 lg:grid-cols-[1.35fr_1fr]">
          <div className="space-y-5">
            <section className={`${panelClass} rise-enter`}>
              <div className="flex items-center justify-between border-b border-line px-5 py-4 md:px-6">
                <h2 className="text-base font-semibold text-ink">
                  From message to doorbell
                </h2>
                <Link
                  href="/chat"
                  className="text-[13px] font-semibold text-leaf hover:underline"
                >
                  Try it in chat
                </Link>
              </div>
              <ol className="divide-y divide-line">
                {STEPS.map((s, i) => (
                  <li
                    key={s.title}
                    className="grid grid-cols-[36px_1fr] gap-x-4 px-5 py-4 md:px-6"
                  >
                    <span className="grid size-9 place-items-center rounded-[8px] bg-leaf-50 text-leaf">
                      <s.Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <h3 className="text-[15px] font-semibold text-ink">
                          <span className="tnum mr-1.5 text-muted">
                            {i + 1}.
                          </span>
                          {s.title}
                        </h3>
                        <code className="font-mono text-[11px] text-muted">
                          {s.tool}
                        </code>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-ink/80">
                        {s.body}
                      </p>
                      <p className="mt-2 inline-block rounded-[6px] border border-line bg-rice px-2.5 py-1 text-[13px] text-ink">
                        <span className="text-muted">You: </span>“{s.you}”
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section
              className={`${panelClass} rise-enter`}
              style={{ ["--i" as string]: 2 }}
            >
              <h2 className="border-b border-line px-5 py-4 text-base font-semibold text-ink md:px-6">
                Questions people ask
              </h2>
              <div className="divide-y divide-line">
                {FAQ.map((f) => (
                  <details key={f.q} className="group px-5 md:px-6">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                      {f.q}
                      <ChevronDown
                        size={16}
                        strokeWidth={2}
                        aria-hidden="true"
                        className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
                      />
                    </summary>
                    <p className="pb-4 text-sm leading-relaxed text-ink/80">
                      {f.a}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          </div>
          <div className="">
            <Rules />
          </div>
        </div>
      </main>
    </SessionProvider>
  );
}
