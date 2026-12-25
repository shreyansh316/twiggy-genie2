import Image from "next/image";
import Link from "next/link";
import {
  BellRing,
  ClipboardCheck,
  Clock,
  Flame,
  IndianRupee,
  Leaf,
  MapPin,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Users,
  UtensilsCrossed,
  Code2,
  SquareTerminal,
} from "lucide-react";
import { Footer, PublicHeader } from "@/components/landing/PublicHeader";
import { GenieDemo } from "@/components/landing/GenieDemo";
import { CountUp, Rotator, Spotlight } from "@/components/landing/MotionBits";
import { Reveal, Voice } from "@/components/landing/Playful";
import { LampMark } from "@/components/brand/Lamp";
import { AssistantLogo } from "@/components/brand/AssistantLogo";
import { ButtonLink } from "@/components/ui/Button";
import { FoodImage } from "@/components/ui/FoodImage";
import { foodAlt, foodSrc, type FoodKey } from "@/lib/food";

const marquee: { food: FoodKey; name: string; city: string }[] = [
  { food: "biryani", name: "Dum biryani", city: "Hyderabad" },
  { food: "dosa", name: "Masala dosa", city: "Bengaluru" },
  { food: "pavbhaji", name: "Pav bhaji", city: "Mumbai" },
  { food: "momos", name: "Momos", city: "Delhi" },
  { food: "meals", name: "Banana-leaf meals", city: "Chennai" },
  { food: "samosa", name: "Samosa", city: "Pune" },
  { food: "noodles", name: "Hakka noodles", city: "Mumbai" },
  { food: "idli", name: "Idli & chutney", city: "Chennai" },
  { food: "curry", name: "Butter masala", city: "Delhi" },
  { food: "thali", name: "Thali", city: "Pune" },
];

const asks = [
  "“Dinner for 6, mostly veg, under ₹2,000”",
  "“Something light, I've got a meeting in 40 min”",
  "“Biryani for 4 under ₹1,200”",
  "“Spicy, Jain, here in 30 minutes”",
  "“Paneer for two, but no dairy?”",
];

const checks = [
  { Icon: IndianRupee, t: "Budget", ex: "under ₹1,200 for 4" },
  { Icon: Clock, t: "Time", ex: "arrives in 30 min" },
  { Icon: Leaf, t: "Diet", ex: "veg, Jain, eggetarian" },
  { Icon: Flame, t: "Taste", ex: "extra spicy, not oily" },
  { Icon: Users, t: "Group", ex: "serves 2, 4 or 10" },
];

/** Apps that connect to Twiggy with an access key today (ChatGPT and claude.ai web need OAuth, which we do not run). */
const assistants = [
  { id: "claude", name: "Claude Desktop", Icon: null },
  { id: "claude-code", name: "Claude Code", Icon: SquareTerminal },
  { id: "editors", name: "Cursor & VS Code", Icon: Code2 },
];

/** The 8 MCP tools, grouped the way an order actually happens. */
const flow = [
  { Icon: Search, t: "Find", d: "Open restaurants near you, every dish with its price, spice level and allergens.", tools: ["search_restaurants", "get_menu"] },
  { Icon: ShoppingBag, t: "Fill", d: "Builds the cart and refuses anything that breaks your diet.", tools: ["add_to_cart", "view_cart"] },
  { Icon: ClipboardCheck, t: "Check", d: "Shows the full bill and arrival time before anything is placed.", tools: ["preview_order"] },
  { Icon: ShieldCheck, t: "Order", d: "Goes through only with a one-time yes from you, valid for 5 minutes.", tools: ["place_order"] },
  { Icon: BellRing, t: "After", d: "Live status till it reaches your door, or cancel before it leaves.", tools: ["track_order", "cancel_order"] },
];

const stats = [
  { Icon: MapPin, n: 6, l: "cities" },
  { Icon: Store, n: 120, l: "restaurants" },
  { Icon: UtensilsCrossed, n: 3000, plus: true, l: "dishes" },
  { Icon: ShieldCheck, n: 0, l: "orders without your yes" },
];

function Words({ text, from }: { text: string; from: number }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i} className="word-in mr-[0.2em]" style={{ ["--i" as string]: from + i }}>
          {w}
        </span>
      ))}
    </>
  );
}

function PhotoTile({ food, title, meta, className = "" }: { food: FoodKey; title: string; meta: string; className?: string }) {
  if (!foodSrc(food)) return null;
  return (
    <div className={`lift relative overflow-hidden rounded-[var(--r-lg)] ${className}`}>
      <FoodImage food={food} sizes="(max-width: 768px) 100vw, 400px" className="!absolute inset-0" imgClassName="lift-img" />
      <div className="scrim-g5 absolute inset-0" />
      <div className="absolute inset-x-0 bottom-0 p-4 text-rice">
        <p className="font-display text-lg font-bold leading-tight">{title}</p>
        <p className="text-[13px] text-rice/85">{meta}</p>
      </div>
    </div>
  );
}

export default function Landing() {
  const photos = marquee.filter((m) => foodSrc(m.food));
  const spread = foodSrc("spread");
  const band = foodSrc("meals") ?? foodSrc("thali");

  return (
    <>
      <PublicHeader overDark={!!spread} />
      <main>
        {/* ── Hero: food spread under a Curry-leaf wash ── */}
        <section
          className={`leaf-wash -mt-16 overflow-hidden px-4 pb-[150px] pt-24 text-rice md:-mt-[72px] md:px-6 md:pb-[190px] md:pt-[124px] ${spread ? "on-dark" : "bg-g2 on-dark"}`}
        >
          {spread && (
            <Image src={spread} alt="" fill priority sizes="100vw" className="wash-img object-cover" />
          )}
          <div className="mx-auto max-w-[1200px]">
            <h1 className="t-display max-w-[15ch] text-rice [line-height:0.98]">
              <Words text="Craving something?" from={0} />
              <span className="word-in" style={{ ["--i" as string]: 2 }}>
                <Voice tone="rice">Just say it.</Voice>
              </span>
            </h1>
            <p className="hero-enter t-lead mt-5 max-w-[540px] text-rice/85" style={{ ["--i" as string]: 4 }}>
              “Biryani for 4 under ₹1,200, no egg.” Genie finds it, fills your cart, and orders the moment you say yes.
            </p>
            <div className="hero-enter mt-7 flex flex-col gap-3 sm:flex-row" style={{ ["--i" as string]: 5 }}>
              <ButtonLink href="/signup" variant="primary" size="lg" arrow className="w-full sm:w-auto">
                Start ordering
              </ButtonLink>
              <ButtonLink
                href="#demo"
                variant="ghost"
                size="lg"
                className="glass-dark w-full !text-rice hover:!bg-rice/15 sm:w-auto"
              >
                See it in action
              </ButtonLink>
            </div>
            <dl
              className="hero-enter mt-10 grid grid-cols-2 gap-y-5 border-t border-rice/20 pt-6 md:mt-12 md:flex md:items-center md:gap-0"
              style={{ ["--i" as string]: 6 }}
            >
              {stats.map(({ Icon, n, plus, l }, i) => (
                <div
                  key={l}
                  className={`flex items-center gap-3 md:px-8 md:first:pl-0 ${i > 0 ? "md:border-l md:border-rice/20" : ""}`}
                >
                  <Icon size={22} strokeWidth={1.6} className="shrink-0 text-[var(--chilli-300)]" aria-hidden="true" />
                  <div className="flex flex-col-reverse">
                    <dt className="mt-1 text-[13px] text-rice/75">{l}</dt>
                    <dd className="font-display text-[26px] font-extrabold leading-none text-rice md:text-[30px]">
                      <CountUp to={n} />
                      {plus && "+"}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ── The demo, overlapping the hero ── */}
        <section id="demo" className="relative z-10 -mt-[118px] scroll-mt-24 px-3 md:-mt-[150px] md:px-6">
          <div className="relative mx-auto max-w-[1200px]">
            <div className="overflow-hidden rounded-[var(--r-xl)] border border-line bg-surface shadow-[0_30px_80px_-30px_rgba(22,48,31,0.45)]">
              <GenieDemo />
            </div>
            <p className="mt-4 text-center text-[15px] text-muted">
              Want the whole order, start to finish?{" "}
              <Link href="/demo" className="font-semibold text-ink underline decoration-chilli decoration-2 underline-offset-4 hover:text-chilli">
                Watch the full walkthrough
              </Link>
            </p>
          </div>
        </section>

        {/* ── Food marquee ── */}
        {photos.length >= 5 && (
          <div className="marquee mt-10 overflow-hidden py-2 md:mt-14" aria-hidden="true">
            <div className="marquee-track flex gap-3">
              {[...photos, ...photos].map((m, i) => (
                <span key={i} className="relative h-36 w-56 shrink-0 overflow-hidden rounded-[var(--r-lg)] md:h-44 md:w-64">
                  <FoodImage food={m.food} sizes="256px" decorative className="!absolute inset-0" />
                  <span className="scrim-g5 absolute inset-0" />
                  <span className="absolute bottom-2.5 left-3 text-rice">
                    <span className="font-voice block text-xl leading-tight">{m.name}</span>
                    <span className="text-[12px] text-rice/85">{m.city}</span>
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* ── Bento: what Genie handles ── */}
        <section id="how" className="scroll-mt-20 px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto max-w-[1200px]">
            <Reveal className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
              <h2 className="t-h2 max-w-[18ch] text-ink">
                Order the way you&apos;d tell a <Voice>friend</Voice>.
              </h2>
              <p className="max-w-[44ch] text-muted">
                No filters, no scrolling through 40 menus. One message with your budget, time and diet does it.
              </p>
            </Reveal>

            <div className="mt-8 grid auto-rows-[minmax(150px,auto)] gap-3 md:grid-cols-6 md:gap-4">
              {/* Say it your way */}
              <Reveal className="leaf-wash on-dark relative overflow-hidden rounded-[var(--r-xl)] p-6 text-rice md:col-span-3 md:row-span-2 md:p-8">
                {foodSrc("thali") && (
                  <Image src={foodSrc("thali")!} alt="" fill sizes="(max-width: 768px) 100vw, 600px" className="wash-img object-cover" />
                )}
                <p className="text-[13px] font-semibold text-rice/80">Say it however you like</p>
                <Rotator
                  items={asks.map((a) => (
                    <span key={a} className="font-voice block text-[30px] leading-[1.1] md:text-[40px]">
                      {a}
                    </span>
                  ))}
                  className="mt-4 min-h-[140px] md:min-h-[180px]"
                />
                <p className="mt-6 max-w-[40ch] text-rice/85">
                  Budget, time, diet, how many of you. Change your mind halfway? Just tell Genie.
                </p>
              </Reveal>

              {/* Checks */}
              <Reveal i={1} className="md:col-span-3">
                <Spotlight className="h-full rounded-[var(--r-xl)] border border-line bg-surface p-6 shadow-[var(--sh-2)] md:p-7">
                  <p className="text-[13px] font-semibold text-muted">Genie reads the fine print</p>
                  <ul className="mt-3 divide-y divide-line">
                    {checks.map(({ Icon, t, ex }) => (
                      <li key={t} className="flex items-center gap-3 py-2.5">
                        <Icon size={18} strokeWidth={1.75} className="shrink-0 text-chilli" aria-hidden="true" />
                        <span className="w-16 font-semibold text-ink">{t}</span>
                        <span className="t-mono text-muted">{ex}</span>
                      </li>
                    ))}
                  </ul>
                </Spotlight>
              </Reveal>

              {/* Yes gate */}
              <Reveal i={2} className="md:col-span-3">
                <Spotlight className="flex h-full flex-col justify-between gap-5 rounded-[var(--r-xl)] bg-leaf-50 p-6 md:flex-row md:items-center md:p-7">
                  <div>
                    <p className="text-[13px] font-semibold text-leaf">Nothing moves till you say yes</p>
                    <p className="t-h3 mt-2 max-w-[22ch] text-ink">
                      Every item and the final bill, first. Then you say <Voice>yes</Voice>.
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className="rounded-[18px] rounded-br-[6px] bg-leaf px-4 py-2.5 text-[15px] text-rice">
                      Yes, place the order
                    </span>
                    <span className="flex items-center gap-1.5 text-[12px] text-muted">
                      Order placed · 32 min
                    </span>
                  </div>
                </Spotlight>
              </Reveal>

              <PhotoTile food="dosa" title="Breakfast in Bengaluru" meta="Masala dosa · 22 min" className="min-h-[200px] md:col-span-2" />
              <PhotoTile food="momos" title="Late night in Delhi" meta="Steamed + fried momos · 28 min" className="min-h-[200px] md:col-span-2" />
              <PhotoTile food="salad" title="Desk lunch in Pune" meta="Protein bowl · under ₹300" className="min-h-[200px] md:col-span-2" />
            </div>
          </div>
        </section>

        {/* ── Full-bleed band ── */}
        <section className="leaf-wash on-dark overflow-hidden px-4 py-16 text-rice md:px-6 md:py-24">
          {band && <Image src={band} alt="" fill sizes="100vw" className="wash-img object-cover" />}
          <div className="mx-auto grid max-w-[1200px] items-center gap-10 md:grid-cols-[1.2fr_1fr]">
            <Reveal>
              <p className="text-[13px] font-semibold text-rice/80">Now delivering in</p>
              <p className="mt-3 font-display text-[40px] font-extrabold leading-[1.02] tracking-[-0.03em] md:text-[64px]">
                Bengaluru, Mumbai, Delhi, <Voice tone="rice">Hyderabad,</Voice> Chennai &amp; Pune.
              </p>
            </Reveal>
            <Reveal i={1} className="glass-dark rounded-[var(--r-xl)] p-6 md:p-7">
              <div className="flex items-start gap-3">
                <div>
                  <p className="font-display text-lg font-bold">“What are we eating today?”</p>
                  <p className="mt-1 text-rice/85">
                    Set your diet and allergies once. Genie remembers, so you never have to say it twice.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Assistants + MCP tools ── */}
        <section id="assistants" className="scroll-mt-20 px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto max-w-[1200px]">
            <Reveal className="flex flex-col gap-7">
              <div>
                <h2 className="t-h2 max-w-[20ch] text-ink">
                  Already chatting with an AI? <Voice>Order from there.</Voice>
                </h2>
                <p className="mt-3 max-w-[52ch] text-muted">
                  Add Twiggy to Claude, or to your code editor, with one access key. Same menus, same diet checks, and it
                  still waits for your yes.
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <ButtonLink href="/mcp" variant="primary" arrow>
                    Set it up in 2 minutes
                  </ButtonLink>
                  <ButtonLink href="/demo" variant="secondary">
                    Watch the demo
                  </ButtonLink>
                </div>
              </div>
              <ul className="flex flex-wrap items-center gap-y-4">
                {[...assistants.map((a) => ({ ...a, lamp: false })), { id: "genie", name: "Twiggy Genie", Icon: null, lamp: true }].map(
                  (a, i) => (
                    <li
                      key={a.id}
                      className={`flex items-center gap-2.5 px-5 first:pl-0 ${i > 0 ? "border-l border-line" : ""}`}
                    >
                      {a.lamp ? (
                        <LampMark size={26} />
                      ) : a.Icon ? (
                        <a.Icon size={24} strokeWidth={1.8} aria-hidden="true" className="text-ink" />
                      ) : (
                        <AssistantLogo name="claude" size={24} className="text-ink" />
                      )}
                      <span className="font-display text-[17px] font-bold text-ink">{a.name}</span>
                    </li>
                  ),
                )}
              </ul>
            </Reveal>

            <ol className="relative mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
              <span aria-hidden="true" className="absolute left-6 right-6 top-6 hidden border-t border-dashed border-leaf/30 lg:block" />
              {flow.map(({ Icon, t, d, tools }, i) => (
                <Reveal as="li" key={t} i={i} className="relative">
                  <span className="relative grid size-12 place-items-center rounded-full bg-leaf text-rice ring-8 ring-rice">
                    <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <p className="mt-4 font-display text-xl font-bold text-ink">{t}</p>
                  <p className="mt-1 text-[15px] leading-snug text-muted">{d}</p>
                  <p className="mt-3 flex flex-col gap-1">
                    {tools.map((tool) => (
                      <code key={tool} className="t-mono text-[12px] text-leaf">
                        {tool}
                      </code>
                    ))}
                  </p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* ── Final CTA ── */}
        <section className="px-4 pb-14 md:px-6 md:pb-20">
          <Reveal className="bg-g1 relative mx-auto grid max-w-[1200px] items-center gap-6 overflow-hidden rounded-[var(--r-xl)] border border-line px-6 py-10 md:grid-cols-[1fr_auto] md:px-12 md:py-14">
            <div>
              <h2 className="t-display text-ink">
                Hungry? <Voice>Tell Genie.</Voice>
              </h2>
              <p className="t-lead mt-3 max-w-[44ch] text-muted">Your first order is one message away.</p>
              <ButtonLink href="/signup" variant="primary" size="lg" arrow className="mt-6">
                Start ordering
              </ButtonLink>
            </div>
            <div className="relative hidden h-[220px] w-[300px] md:block" aria-hidden="true">
              {foodSrc("biryani") && (
                <div className="absolute right-0 top-0 h-[180px] w-[220px] rotate-3 overflow-hidden rounded-[var(--r-lg)] shadow-[var(--sh-3)]">
                  <Image src={foodSrc("biryani")!} alt={foodAlt("biryani")} fill sizes="220px" className="object-cover" />
                </div>
              )}
            </div>
          </Reveal>
        </section>
      </main>
      <Footer />
    </>
  );
}
