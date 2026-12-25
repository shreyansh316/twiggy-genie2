import { PublicHeader } from "@/components/landing/PublicHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Genie } from "@/components/brand/Genie";
import { LampMark } from "@/components/brand/Lamp";

export default function NotFound() {
  return (
    <>
      <PublicHeader />
      <main className="bg-g1 -mt-16 flex min-h-dvh flex-col items-center justify-center px-4 text-center md:-mt-[72px]">
        <div className="relative flex items-end" aria-hidden="true">
          <span className="font-voice text-[120px] leading-none text-chilli md:text-[180px]">4</span>
          <span className="relative mx-1 inline-flex flex-col items-center md:mx-2">
            <Genie size={96} mood="error" className="mb-[-14px] md:h-[128px] md:w-[128px]" />
            <LampMark size={84} className="md:h-[110px] md:w-[110px]" />
          </span>
          <span className="font-voice text-[120px] leading-none text-chilli md:text-[180px]">4</span>
        </div>
        <h1 className="t-h2 mt-6 max-w-[22ch] text-ink">
          <span className="sr-only">404. </span>Genie looked everywhere. This page isn&apos;t on the menu.
        </h1>
        <p className="mt-2 text-muted">It may have gone out for delivery and never come back.</p>
        <ButtonLink href="/" variant="primary" size="lg" arrow className="mt-8">
          Back to the kitchen
        </ButtonLink>
      </main>
    </>
  );
}
