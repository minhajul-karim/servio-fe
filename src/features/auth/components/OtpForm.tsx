"use client";

import Link from "next/link";
import {
  useActionState,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { OtpInput } from "@/components/ui/input-otp";
import {
  resendOtp,
  verifyOtp,
  type OtpFormState,
  type ResendOtpState,
} from "@/features/auth/actions";

interface OtpFormProps {
  email: string;
  resendAt: number;
  nextPath?: string;
}

interface ResendOtpFormProps {
  email: string;
  nextPath?: string;
  secondsLeft: number;
  onResent: (seconds: number) => void;
}

const initialOtpState: OtpFormState = {};

const initialResendState: ResendOtpState = {};

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function ResendOtpForm({
  email,
  nextPath,
  secondsLeft,
  onResent,
}: ResendOtpFormProps) {
  const [resendState, formAction, resendPending] = useActionState(
    resendOtp,
    initialResendState,
  );

  useEffect(() => {
    if (resendState.resendAfterSeconds !== undefined) {
      onResent(resendState.resendAfterSeconds);
      return;
    }

    if (resendState.code === "RESEND_TOO_SOON") {
      onResent(60);
    }
  }, [onResent, resendState]);

  return (
    <form action={formAction}>
      <input type="hidden" name="email" defaultValue={email} />
      {nextPath ? (
        <input type="hidden" name="next" defaultValue={nextPath} />
      ) : null}
      <Button
        type="submit"
        variant="link"
        disabled={secondsLeft > 0 || resendPending}
        className="h-auto px-0 py-0 text-sm font-semibold text-primary underline underline-offset-[3px] disabled:no-underline"
      >
        {secondsLeft > 0
          ? `Resend code in ${formatCountdown(secondsLeft)}`
          : "Resend code"}
      </Button>
    </form>
  );
}

export function OtpForm({ email, resendAt, nextPath }: OtpFormProps) {
  const [state, formAction, pending] = useActionState(
    verifyOtp,
    initialOtpState,
  );

  const [digits, setDigits] = useState("");

  const [wrongAttempts, setWrongAttempts] = useState(0);

  const [currentResendAt, setCurrentResendAt] = useState(resendAt);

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

  const wasPendingRef = useRef(false);

  useEffect(() => {
    const wasPending = wasPendingRef.current;

    wasPendingRef.current = pending;

    if (wasPending && !pending && state.message) {
      setWrongAttempts((current) => {
        return current + 1;
      });
    }
  }, [pending, state]);

  const handleResent = useCallback((seconds: number) => {
    setCurrentResendAt(Date.now() + seconds * 1000);
  }, []);

  const secondsLeft = Math.max(0, Math.ceil((currentResendAt - now) / 1000));

  const locked = wrongAttempts >= 5;

  return (
    <>
      {locked ? (
        <Alert
          variant="error"
          title="Too many wrong codes"
          className="mb-[22px]"
        >
          For your security, logging in is paused for 15 minutes.{" "}
          <Link
            href="/forgot-password"
            className="font-semibold underline underline-offset-[3px]"
          >
            Reset your password
          </Link>
        </Alert>
      ) : null}

      <form action={formAction} className="grid gap-[18px]">
        <div className="grid gap-1.5">
          <span className="sr-only">Code</span>
          <OtpInput
            value={digits}
            onChange={setDigits}
            name="otp"
            invalid={Boolean(state.message) && !locked}
            disabled={pending}
          />
          {state.message && !locked ? (
            <p className="text-[13px] font-medium text-destructive">
              That code isn&apos;t right. Check the email and try again.
            </p>
          ) : null}
        </div>

        <label
          htmlFor="remember-me"
          className="flex cursor-pointer items-center gap-2.5 text-sm font-medium"
        >
          <Checkbox id="remember-me" name="rememberMe" />
          Keep me logged in for 30 days
        </label>

        <Button type="submit" disabled={pending || locked} className="w-full">
          Verify
        </Button>

        <div className="flex items-center justify-between gap-3">
          <ResendOtpForm
            email={email}
            nextPath={nextPath}
            secondsLeft={secondsLeft}
            onResent={handleResent}
          />
          <Link
            href="/login"
            className="text-sm font-semibold text-primary underline underline-offset-[3px] hover:text-[#1F4D2C]"
          >
            Use a different email
          </Link>
        </div>
      </form>
    </>
  );
}
