"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login, type LoginFormState } from "@/features/auth/actions";
import { PasswordField } from "@/features/auth/components/PasswordField";
import { ResendVerificationForm } from "@/features/auth/components/ResendVerificationForm";
import { useDelayedFlag } from "@/features/auth/useDelayedFlag";

interface LoginFormProps {
  nextPath?: string;
}

const initialLoginState: LoginFormState = {};

export function LoginForm({ nextPath }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(login, initialLoginState);
  const wakingUp = useDelayedFlag(pending, 5000);

  const lockedMinutes = state.retryAfterSeconds
    ? Math.ceil(state.retryAfterSeconds / 60)
    : undefined;

  const isSendFailed = state.code === "EMAIL_SEND_FAILED";

  return (
    <>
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

      {state.code === "EMAIL_NOT_VERIFIED" ? (
        <Alert
          variant="warning"
          title="Verify your email first"
          className="mb-[22px]"
        >
          We sent a link when you signed up. Can&apos;t find it?
          <ResendVerificationForm email={state.email ?? ""} className="mt-2" />
        </Alert>
      ) : null}

      {state.code === "OTP_LOCKED" ? (
        <Alert
          variant="error"
          title="Too many wrong codes"
          className="mb-[22px]"
        >
          For your security, logging in is paused.
          {lockedMinutes !== undefined
            ? ` Try again in ${lockedMinutes} minutes.`
            : null}{" "}
          <Link
            href="/forgot-password"
            className="font-semibold underline underline-offset-[3px]"
          >
            Reset your password
          </Link>
        </Alert>
      ) : null}

      {state.code === "EMAIL_SEND_FAILED" ? (
        <Alert
          variant="error"
          title="We couldn't send your code"
          className="mb-[22px]"
        >
          Something went wrong on our side. Your details are still here. Try
          again.
        </Alert>
      ) : null}

      {state.code === "RATE_LIMITED" ? (
        <Alert variant="error" title="Too many attempts" className="mb-[22px]">
          Please wait a bit and try again.
        </Alert>
      ) : null}

      {state.message && !state.code ? (
        <Alert variant="error" title={state.message} className="mb-[22px]" />
      ) : null}

      <form action={formAction} className="grid gap-[18px]">
        {nextPath ? (
          <input type="hidden" name="next" defaultValue={nextPath} />
        ) : null}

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

        <PasswordField
          id="password"
          name="password"
          label="Password"
          forgot
          defaultValue={state.password ?? ""}
          error={state.fieldErrors?.password}
        />

        <Button type="submit" disabled={pending} className="w-full">
          {pending ? (
            <>
              <span
                aria-hidden="true"
                className="size-[18px] animate-spin rounded-full border-[2.5px] border-white/45 border-t-white"
              />
              Logging in
            </>
          ) : isSendFailed ? (
            "Try again"
          ) : (
            "Log in"
          )}
        </Button>
      </form>

      <p className="mt-7 text-sm text-muted-foreground">
        New to Servio?{" "}
        <Link
          href="/register"
          className="font-semibold text-primary underline underline-offset-[3px] hover:text-[#1F4D2C]"
        >
          Create an account
        </Link>
      </p>
    </>
  );
}
