"use client";

import Link from "next/link";
import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PasswordFieldProps {
  id: string;
  name: string;
  label: string;
  autoComplete?: string;
  hint?: string;
  error?: string;
  forgot?: boolean;
  defaultValue?: string;
}

export function PasswordField({
  id,
  name,
  label,
  autoComplete = "current-password",
  hint,
  error,
  forgot,
  defaultValue,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="grid gap-1.5">
      {forgot ? (
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor={id}>{label}</Label>
          <Link
            href="/forgot-password"
            className="text-sm font-semibold text-primary underline underline-offset-[3px] hover:text-[#1F4D2C]"
          >
            Forgot password?
          </Link>
        </div>
      ) : (
        <Label htmlFor={id}>{label}</Label>
      )}
      <div className="relative">
        <Input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          defaultValue={defaultValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="pr-16"
        />
        <button
          type="button"
          aria-controls={id}
          onClick={() => {
            setVisible((current) => {
              return !current;
            });
          }}
          className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded px-2 py-1 text-[13px] font-semibold text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {error ? (
        <p
          id={`${id}-error`}
          className="text-[13px] font-medium text-destructive"
        >
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[13px] text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
