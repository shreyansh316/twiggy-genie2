"use client";

import { AppHeader } from "@/components/app/AppHeader";
import { AddressForm } from "@/components/profile/AddressForm";
import { ProfileSkeleton } from "@/components/profile/ProfileForm";
import { SessionProvider } from "@/lib/session";

export default function AddressesPage() {
  return (
    <SessionProvider allowIncomplete fallback={<ProfileSkeleton />}>
      <AppHeader />
      <main>
        <AddressForm />
      </main>
    </SessionProvider>
  );
}
