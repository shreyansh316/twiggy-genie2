import type { Metadata } from "next";
import { Footer, PublicHeader } from "@/components/landing/PublicHeader";
import { DemoFilm } from "@/components/landing/DemoFilm";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Watch Genie order · Twiggy Genie",
  description: "One order, start to finish: the ask, the search, the safety check, the cart, your yes, and the ride to your door.",
};

export default function DemoPage() {
  return (
    <>
      <PublicHeader />
      <main>
        <section className="bg-leaf px-4 pb-44 pt-12 text-rice md:px-6 md:pb-52 md:pt-16">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <h1 className="font-display text-[40px] font-extrabold leading-[1.02] md:text-[60px]">
              One dinner,
              <br />
              start to finish
            </h1>
            <p className="max-w-[40ch] text-rice/80 md:text-right">
              Six chapters, about twenty-five seconds. Click any chapter to jump to it.
            </p>
          </div>
        </section>
        <section className="relative z-10 -mt-36 px-3 md:-mt-44 md:px-6">
          <div className="mx-auto max-w-[1200px]">
            <DemoFilm />
          </div>
        </section>
        <section className="px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <p className="font-display text-2xl font-bold text-ink md:text-3xl">Your turn. What are you hungry for?</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/signup" variant="primary" size="lg" arrow>
                Start ordering
              </ButtonLink>
              <ButtonLink href="/mcp" variant="secondary" size="lg">
                Use with MCP
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
