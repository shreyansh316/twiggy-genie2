"use client";

import { AppHeader } from "@/components/app/AppHeader";
import { ProfileForm, ProfileSkeleton } from "@/components/profile/ProfileForm";
import { SessionProvider } from "@/lib/session";

export default function ProfilePage() {
  return (
    <SessionProvider allowIncomplete fallback={<ProfileSkeleton />}>
      <AppHeader />
      <main>
        <ProfileForm mode="profile" />
      </main>
    </SessionProvider>
  );
}
