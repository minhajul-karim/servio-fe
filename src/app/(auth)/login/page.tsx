import { Suspense } from "react";

import { LoginForm } from "@/features/auth/components/LoginForm";
import { isSafeNext } from "@/features/auth/next-path";

async function LoginContent(props: PageProps<"/login">) {
  const params = await props.searchParams;
  const rawNext = params.next;
  const nextPath = isSafeNext(rawNext) ? rawNext : undefined;

  return (
    <>
      <h1 className="mb-1.5 text-[32px] leading-[1.2] font-extrabold tracking-[-0.025em]">
        Log in
      </h1>
      <p className="mb-7 text-muted-foreground">
        We&apos;ll email you a code to confirm it&apos;s you.
      </p>
      <LoginForm nextPath={nextPath} />
    </>
  );
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <Suspense>
      <LoginContent {...props} />
    </Suspense>
  );
}
