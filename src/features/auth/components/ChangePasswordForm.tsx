"use client";

import { useActionState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  changePassword,
  type ChangePasswordState,
} from "@/features/auth/actions";
import { PasswordField } from "@/features/auth/components/PasswordField";
import { useDelayedFlag } from "@/features/auth/useDelayedFlag";

const initialChangePasswordState: ChangePasswordState = {};

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(
    changePassword,
    initialChangePasswordState,
  );

  const wakingUp = useDelayedFlag(pending, 5000);

  const isRateLimited = state.code === "RATE_LIMITED";

  return (
    <>
      <h1 className="mb-1.5 text-2xl leading-[1.2] font-extrabold tracking-[-0.025em]">
        Change password
      </h1>
      <p className="mb-6 text-muted-foreground">
        You&apos;ll stay logged in here. Every other device will be logged out.
      </p>

      {state.done ? (
        <Alert variant="success" title="Password updated" className="mb-[22px]">
          Every other device has been logged out.
        </Alert>
      ) : null}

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
        <PasswordField
          id="currentPassword"
          name="currentPassword"
          label="Current password"
          error={state.fieldErrors?.currentPassword}
        />

        <PasswordField
          id="newPassword"
          name="newPassword"
          label="New password"
          autoComplete="new-password"
          hint="8 to 64 characters."
          error={state.fieldErrors?.newPassword}
        />

        <Button type="submit" disabled={pending}>
          {pending ? (
            <>
              <span
                aria-hidden="true"
                className="size-[18px] animate-spin rounded-full border-[2.5px] border-white/45 border-t-white"
              />
              Updating password
            </>
          ) : (
            "Update password"
          )}
        </Button>
      </form>
    </>
  );
}
