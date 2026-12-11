import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { ResetForm } from "@/features/auth/components/ResetForm";
import { ScreenMark } from "@/features/auth/components/ScreenMark";

export const metadata: Metadata = {
  title: "Choose a new password",
};

async function ResetPasswordContent(props: PageProps<"/reset-password">) {
  const params = await props.searchParams;
  const rawToken = params.token;
  const token = Array.isArray(rawToken) ? rawToken[0] : rawToken;

  if (!token) {
    return (
      <>
        <ScreenMark kind="error" />
        <h1 className="mb-1.5 text-[32px] leading-[1.2] font-extrabold tracking-[-0.025em]">
          This reset link doesn&apos;t work
        </h1>
        <p className="mb-7 text-muted-foreground">
          It may have expired or been used already. Request a new one and use
          the latest email.
        </p>
        <Link
          href="/forgot-password"
          className={buttonVariants({ className: "w-full" })}
        >
          Request a new link
        </Link>
      </>
    );
  }

  return <ResetForm token={token} />;
}

export default function ResetPasswordPage(props: PageProps<"/reset-password">) {
  return (
    <Suspense>
      <ResetPasswordContent {...props} />
    </Suspense>
  );
}
