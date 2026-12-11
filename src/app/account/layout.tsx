import { Suspense } from "react";

import { AccountShell } from "@/features/auth/components/AccountShell";

export default function AccountLayout(props: LayoutProps<"/account">) {
  return (
    <Suspense>
      <AccountShell>{props.children}</AccountShell>
    </Suspense>
  );
}
