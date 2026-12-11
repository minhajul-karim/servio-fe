import { redirect } from "next/navigation";
import { Suspense } from "react";

import { OtpForm } from "@/features/auth/components/OtpForm";
import { getPendingLogin } from "@/features/auth/session";

async function CodeContent() {
  const pending = await getPendingLogin();

  if (!pending) {
    redirect("/login");
  }

  return (
    <>
      <h1 className="mb-1.5 text-[32px] leading-[1.2] font-extrabold tracking-[-0.025em]">
        Check your email
      </h1>
      <p className="mb-7 text-muted-foreground">
        Enter the 6-digit code we sent to{" "}
        <strong className="font-semibold text-foreground">
          {pending.email}
        </strong>
        . It expires in 10 minutes.
      </p>
      <OtpForm
        email={pending.email}
        resendAt={pending.resendAt}
        nextPath={pending.next}
      />
    </>
  );
}

export default function CodePage() {
  return (
    <Suspense>
      <CodeContent />
    </Suspense>
  );
}
