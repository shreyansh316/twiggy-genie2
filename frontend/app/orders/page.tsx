"use client";

import { AppHeader } from "@/components/app/AppHeader";
import { OrdersList, OrdersSkeleton } from "@/components/orders/OrdersList";
import { SessionProvider } from "@/lib/session";

export default function OrdersPage() {
  return (
    <SessionProvider fallback={<OrdersSkeleton padded />}>
      <AppHeader />
      <main>
        <div className="bg-leaf text-rice">
          <div className="band-enter mx-auto max-w-[1200px] px-4 pb-16 pt-8 md:px-8 md:pt-10">
            <h1 className="font-display text-[26px] font-bold leading-tight">Your orders</h1>
            <p className="mt-0.5 text-sm text-rice/75">Live ones up top. Tap any order for the details.</p>
          </div>
        </div>
        <div className="mx-auto -mt-10 max-w-[1200px] px-4 pb-16 md:px-8">
          <OrdersList />
        </div>
      </main>
    </SessionProvider>
  );
}
