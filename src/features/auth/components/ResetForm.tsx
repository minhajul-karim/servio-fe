"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  resetPassword,
  type ResetPasswordState,
} from "@/features/auth/actions";
import { PasswordField } from "@/features/auth/components/PasswordField";
import { ScreenMark } from "@/features/auth/components/ScreenMark";
import { useDelayedFlag } from "@/features/auth/useDelayedFlag";

interface ResetFormProps {
  token: string;
}

const initialResetState: ResetPasswordState = {};

export function ResetForm({ token }: ResetFormProps) {
  const [state, formAction, pending] = useActionState(
    resetPassword,
    initialResetState,
  );

  const wakingUp = useDelayedFlag(pending, 5000);

  if (state.done) {
    return (
      <>
        <ScreenMark kind="ok" />
        <h1 className="mb-1.5 text-[32px] leading-[1.2] font-extrabold tracking-[-0.025em]">
          Password updated
        </h1>
        <p className="mb-7 text-muted-foreground">
          You&apos;ve been logged out everywhere. Log in with your new password.
        </p>
        <Link href="/login" className={buttonVariants({ className: "w-full" })}>
          Log in
        </Link>
      </>
    );
  }

  if (state.code === "INVALID_LINK") {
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

  const isRateLimited = state.code === "RATE_LIMITED";

  return (
    <>
      <h1 className="mb-1.5 text-[32px] leading-[1.2] font-extrabold tracking-[-0.025em]">
        Choose a new password
      </h1>
      <p className="mb-7 text-muted-foreground">
        This logs you out on every device. You can log in again straight after.
      </p>

      {wakingUp && pending ? (
        <Alert
          variant="info"
          title="Waking the server up"
          className="mb-[22px]"
        >
          The first request after a quiet spell can take up to a minute. Hang
          tight.
        </Alert>
      ) : null}

      {isRateLimited ? (
        <Alert variant="error" title="Too many attempts" className="mb-[22px]">
          Please wait a bit and try again.
        </Alert>
      ) : null}

      {state.message && !isRateLimited ? (
        <Alert variant="error" title={state.message} className="mb-[22px]" />
      ) : null}

      <form action={formAction} className="grid gap-[18px]">
        <input type="hidden" name="token" defaultValue={token} />

        <PasswordField
          id="password"
          name="password"
          label="New password"
          autoComplete="new-password"
          hint="8 to 64 characters."
          defaultValue=""
          error={state.fieldErrors?.password}
        />

        <Button type="submit" disabled={pending} className="w-full">
          {pending ? (
            <>
              <span
                aria-hidden="true"
                className="size-[18px] animate-spin rounded-full border-[2.5px] border-white/45 border-t-white"
              />
              Saving
            </>
          ) : (
            "Save password"
          )}
        </Button>
      </form>
    </>
  );
}
