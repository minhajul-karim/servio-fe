import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { ScreenMark } from "@/features/auth/components/ScreenMark";
import { verifyEmailToken } from "@/features/auth/verify-email";

interface VerifyResultProps {
  kind: "ok" | "error";
  title: string;
  sub: string;
}

function VerifyResult({ kind, title, sub }: VerifyResultProps) {
  return (
    <>
      <ScreenMark kind={kind} />
      <h1 className="mb-1.5 text-[32px] leading-[1.2] font-extrabold tracking-[-0.025em]">
        {title}
      </h1>
      <p className="mb-7 text-muted-foreground">{sub}</p>
      <Link href="/login" className={buttonVariants({ className: "w-full" })}>
        Log in
      </Link>
    </>
  );
}

async function VerifyEmailContent(props: PageProps<"/verify-email">) {
  const params = await props.searchParams;
  const rawToken = params.token;
  const token = Array.isArray(rawToken) ? rawToken[0] : rawToken;

  if (!token) {
    return (
      <VerifyResult
        kind="error"
        title="This link doesn't work"
        sub="It may have been used already or expired. Log in: if your email still needs verifying, we'll offer to send a new link."
      />
    );
  }

  const outcome = await verifyEmailToken(token);

  if (outcome === "success") {
    return (
      <VerifyResult
        kind="ok"
        title="Email verified"
        sub="Your account is ready. Log in to start ordering."
      />
    );
  }

  if (outcome === "rate-limited") {
    return (
      <VerifyResult
        kind="error"
        title="This link doesn't work"
        sub="Too many attempts. Wait a bit, then open the link from your newest email again."
      />
    );
  }

  return (
    <VerifyResult
      kind="error"
      title="This link doesn't work"
      sub="It may have been used already or expired. Log in: if your email still needs verifying, we'll offer to send a new link."
    />
  );
}

export default function VerifyEmailPage(props: PageProps<"/verify-email">) {
  return (
    <Suspense>
      <VerifyEmailContent {...props} />
    </Suspense>
  );
}
