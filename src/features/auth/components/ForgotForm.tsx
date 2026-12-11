"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  forgotPassword,
  type ForgotPasswordState,
} from "@/features/auth/actions";
import { ScreenMark } from "@/features/auth/components/ScreenMark";
import { useDelayedFlag } from "@/features/auth/useDelayedFlag";

const initialForgotState: ForgotPasswordState = {};

export function ForgotForm() {
  const [state, formAction, pending] = useActionState(
    forgotPassword,
    initialForgotState,
  );

  const wakingUp = useDelayedFlag(pending, 5000);

  if (state.sent) {
    return (
      <>
        <ScreenMark kind="mail" />
        <h1 className="mb-1.5 text-[32px] leading-[1.2] font-extrabold tracking-[-0.025em]">
          Check your inbox
        </h1>
        <p className="mb-7 text-muted-foreground">
          If an account exists for{" "}
          <strong className="font-semibold text-foreground">
            {state.email ?? ""}
          </strong>
          , we&apos;ve sent a link to reset the password. It may land in spam.
        </p>
        <Link
          href="/login"
          className={buttonVariants({
            variant: "secondary",
            className: "w-full",
          })}
        >
          Back to log in
        </Link>
      </>
    );
  }

  return (
    <>
      <h1 className="mb-1.5 text-[32px] leading-[1.2] font-extrabold tracking-[-0.025em]">
        Reset your password
      </h1>
      <p className="mb-7 text-muted-foreground">
        Enter your account email and we&apos;ll send you a reset link.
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

      {state.code === "RATE_LIMITED" ? (
        <Alert variant="error" title="Too many attempts" className="mb-[22px]">
          Please wait a bit and try again.
        </Alert>
      ) : null}

      <form action={formAction} className="grid gap-[18px]">
        <div className="grid gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={state.email ?? ""}
            aria-invalid={state.fieldErrors?.email ? true : undefined}
            aria-describedby={
              state.fieldErrors?.email ? "email-error" : undefined
            }
          />
          {state.fieldErrors?.email ? (
            <p
              id="email-error"
              className="text-[13px] font-medium text-destructive"
            >
              {state.fieldErrors.email}
            </p>
          ) : null}
        </div>

        <Button type="submit" disabled={pending} className="w-full">
          {pending ? (
            <>
              <span
                aria-hidden="true"
                className="size-[18px] animate-spin rounded-full border-[2.5px] border-white/45 border-t-white"
              />
              Sending
            </>
          ) : (
            "Send reset link"
          )}
        </Button>
      </form>

      <p className="mt-7 text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary underline underline-offset-[3px] hover:text-[#1F4D2C]"
        >
          Log in
        </Link>
      </p>
    </>
  );
}
