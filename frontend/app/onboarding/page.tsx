"use client";

import { Wordmark } from "@/components/ui/Wordmark";
import { ProfileForm, ProfileSkeleton } from "@/components/profile/ProfileForm";
import { SessionProvider } from "@/lib/session";

export default function OnboardingPage() {
  return (
    <>
      <header className="flex h-16 items-center border-b border-line bg-surface px-4 md:px-8">
        <Wordmark href="/" />
      </header>
      <main>
        <SessionProvider allowIncomplete fallback={<ProfileSkeleton />}>
          <ProfileForm mode="onboarding" />
        </SessionProvider>
      </main>
    </>
  );
}
