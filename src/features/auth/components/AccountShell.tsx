import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { UserTopBar } from "@/features/auth/components/UserTopBar";
import { getCurrentUser } from "@/features/auth/dal";

interface AccountShellProps {
  children: ReactNode;
}

export async function AccountShell({ children }: AccountShellProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?next=/account/password");
  }

  return (
    <div className="min-h-screen">
      <UserTopBar user={user} />
      <div className="mx-auto grid max-w-[1040px] grid-cols-1 gap-5 px-4 pt-6 pb-24 md:grid-cols-[200px_minmax(0,1fr)] md:gap-12 md:px-6 md:py-10">
        <nav
          aria-label="Account"
          className="grid auto-cols-max grid-flow-col justify-start gap-0.5 overflow-x-auto md:auto-cols-auto md:grid-flow-row md:content-start md:overflow-visible"
        >
          <span
            aria-disabled="true"
            title="Coming soon"
            className="rounded-lg px-3 py-[9px] text-sm font-medium whitespace-nowrap text-muted-foreground"
          >
            Profile
          </span>
          <span
            aria-disabled="true"
            title="Coming soon"
            className="rounded-lg px-3 py-[9px] text-sm font-medium whitespace-nowrap text-muted-foreground"
          >
            Orders
          </span>
          <Link
            href="/account/password"
            aria-current="page"
            className="rounded-lg bg-[#E3EDE3] px-3 py-[9px] text-sm font-bold whitespace-nowrap text-[#1F4D2C]"
          >
            Password
          </Link>
        </nav>
        <div>{children}</div>
      </div>
    </div>
  );
}
