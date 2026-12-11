"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { register, type RegisterFormState } from "@/features/auth/actions";
import { PasswordField } from "@/features/auth/components/PasswordField";
import { useDelayedFlag } from "@/features/auth/useDelayedFlag";

const initialRegisterState: RegisterFormState = {};

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(
    register,
    initialRegisterState,
  );

  const wakingUp = useDelayedFlag(pending, 5000);

  const isEmailInUse = state.code === "EMAIL_IN_USE";

  const isRateLimited = state.code === "RATE_LIMITED";

  const showGenericMessage =
    state.message !== undefined && !isEmailInUse && !isRateLimited;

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

      {isEmailInUse ? (
        <Alert
          variant="error"
          title="That email already has an account"
          className="mb-[22px]"
        >
          <p>Log in instead, or use a different email.</p>
          <Link
            href="/login"
            className="mt-2 inline-block font-semibold underline underline-offset-[3px]"
          >
            Log in
          </Link>
        </Alert>
      ) : null}

      {isRateLimited ? (
        <Alert variant="error" title="Too many attempts" className="mb-[22px]">
          Please wait a bit and try again.
        </Alert>
      ) : null}

      {showGenericMessage ? (
        <Alert variant="error" title={state.message} className="mb-[22px]" />
      ) : null}

      <form action={formAction} className="grid gap-[18px]">
        <div className="grid gap-1.5">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            defaultValue={state.name ?? ""}
            aria-invalid={state.fieldErrors?.name ? true : undefined}
            aria-describedby={
              state.fieldErrors?.name ? "name-error" : undefined
            }
          />
          {state.fieldErrors?.name ? (
            <p
              id="name-error"
              className="text-[13px] font-medium text-destructive"
            >
              {state.fieldErrors.name}
            </p>
          ) : null}
        </div>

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
              Creating account
            </>
          ) : (
            "Create account"
          )}
        </Button>
      </form>

      <p className="mt-7 text-sm text-muted-foreground">
        Already have an account?{" "}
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
