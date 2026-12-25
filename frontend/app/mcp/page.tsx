import type { Metadata } from "next";
import { Footer, PublicHeader } from "@/components/landing/PublicHeader";
import { McpGuide } from "@/components/guide/McpGuide";

export const metadata: Metadata = {
  title: "Use Twiggy over MCP · Twiggy Genie",
  description: "Add Twiggy to Claude Desktop, Claude Code, Cursor or VS Code in about two minutes, then order food from chat.",
};

export default function McpPage() {
  return (
    <>
      <PublicHeader />
      <main>
        <section className="bg-leaf px-4 pb-14 pt-12 text-rice md:px-6 md:pb-20 md:pt-16">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <h1 className="font-display text-[40px] font-extrabold leading-[1.02] md:text-[60px]">
              Order from the AI
              <br />
              you already use
            </h1>
            <p className="max-w-[42ch] text-rice/80 md:text-right">
              Twiggy speaks MCP. Add it to Claude Desktop, Claude Code, Cursor or VS Code in about two minutes.
            </p>
          </div>
        </section>
        <McpGuide />
      </main>
      <Footer />
    </>
  );
}
