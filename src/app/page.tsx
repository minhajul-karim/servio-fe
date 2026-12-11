import { Suspense } from "react";

import { UserTopBar } from "@/features/auth/components/UserTopBar";
import { getCurrentUser } from "@/features/auth/dal";

async function HomeContent() {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Please log in");
  }

  return (
    <div className="min-h-screen">
      <UserTopBar user={user} />
      <main className="mx-auto max-w-[1040px] px-6 py-10">
        <h1 className="text-2xl font-bold tracking-[-0.02em]">
          Welcome, {user.name}
        </h1>
        <p className="mt-2 text-muted-foreground">{user.email}</p>
      </main>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense>
      <HomeContent />
    </Suspense>
  );
}
