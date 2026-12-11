import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Alert } from "@/components/ui/alert";
import { ResendVerificationForm } from "@/features/auth/components/ResendVerificationForm";
import { ScreenMark } from "@/features/auth/components/ScreenMark";
import { getPendingSignup } from "@/features/auth/session";

async function CheckEmailContent() {
  const pending = await getPendingSignup();

  if (!pending) {
    redirect("/register");
  }

  return (
    <>
      <ScreenMark kind="mail" />
      <h1 className="mb-1.5 text-[32px] leading-[1.2] font-extrabold tracking-[-0.025em]">
        Check your inbox
      </h1>
      <p className="mb-7 text-muted-foreground">
        We sent a verification link to{" "}
        <strong className="font-semibold text-foreground">
          {pending.email}
        </strong>
        . Open it to finish creating your account.
      </p>
      <Alert variant="info" title="Can't find it?" className="mb-[22px]">
        It can take a minute. Check your spam folder too.
      </Alert>
      <ResendVerificationForm
        email={pending.email}
        resendAt={pending.resendAt}
      />
      <p className="mt-7 text-sm text-muted-foreground">
        Wrong email?{" "}
        <Link
          href="/register"
          className="font-semibold text-primary underline underline-offset-[3px] hover:text-[#1F4D2C]"
        >
          Start again
        </Link>
      </p>
    </>
  );
}

export default function CheckEmailPage() {
  return (
    <Suspense>
      <CheckEmailContent />
    </Suspense>
  );
}
