"use client";

import { ChatScreen } from "@/components/chat/ChatScreen";
import { HistorySkeleton } from "@/components/chat/Messages";
import { SessionProvider } from "@/lib/session";

export default function ChatPage() {
  return (
    <SessionProvider
      fallback={
        <div className="mx-auto max-w-[760px] px-4 pt-16 md:px-8">
          <HistorySkeleton />
        </div>
      }
    >
      <ChatScreen />
    </SessionProvider>
  );
}
