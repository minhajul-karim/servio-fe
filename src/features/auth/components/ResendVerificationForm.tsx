"use client";

import { useActionState, useCallback, useEffect, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  resendVerification,
  type ResendVerificationState,
} from "@/features/auth/actions";

interface ResendVerificationFormProps {
  email: string;
  className?: string;
  resendAt?: number;
}

interface ResendVerificationInnerProps {
  email: string;
  className?: string;
  secondsLeft: number;
  onResent: (seconds: number) => void;
}

const initialResendState: ResendVerificationState = {};

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function ResendVerificationInner({
  email,
  className,
  secondsLeft,
  onResent,
}: ResendVerificationInnerProps) {
  const [resendState, formAction, resendPending] = useActionState(
    resendVerification,
    initialResendState,
  );

  useEffect(() => {
    if (resendState.resendAfterSeconds !== undefined) {
      onResent(resendState.resendAfterSeconds);
    }
  }, [onResent, resendState]);

  return (
    <form action={formAction} className={className}>
      <input type="hidden" name="email" defaultValue={email} />
      <Button
        type="submit"
        variant="secondary"
        disabled={resendPending || secondsLeft > 0}
        className="w-full"
      >
        {secondsLeft > 0
          ? `Resend in ${formatCountdown(secondsLeft)}`
          : "Resend verification email"}
      </Button>
      {resendState.message ? (
        resendState.code ? (
          <Alert variant="error" title={resendState.message} className="mt-3" />
        ) : (
          <p className="mt-3 text-sm">{resendState.message}</p>
        )
      ) : null}
    </form>
  );
}

export function ResendVerificationForm({
  email,
  className,
  resendAt,
}: ResendVerificationFormProps) {
  const [currentResendAt, setCurrentResendAt] = useState(resendAt ?? 0);

  const [now, setNow] = useState(() => {
    return Date.now();
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, []);

  const handleResent = useCallback((seconds: number) => {
    setCurrentResendAt(Date.now() + seconds * 1000);
  }, []);

  const secondsLeft = Math.max(0, Math.ceil((currentResendAt - now) / 1000));

  return (
    <ResendVerificationInner
      email={email}
      className={className}
      secondsLeft={secondsLeft}
      onResent={handleResent}
    />
  );
}
