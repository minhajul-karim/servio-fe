"use client";

import { useRef } from "react";
import type { ChangeEvent, ClipboardEvent, KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  name?: string;
  className?: string;
}

const OTP_LENGTH = 6;

function digitsFrom(value: string): string[] {
  return Array.from({ length: OTP_LENGTH }, (_unused, index) => {
    return value[index] ?? "";
  });
}

function OtpInput({
  value,
  onChange,
  disabled,
  invalid,
  name,
  className,
}: OtpInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const focusInput = (index: number) => {
    inputRefs.current[index]?.focus();
  };

  const setDigits = (digits: string[]) => {
    onChange(digits.join(""));
  };

  const clearDigit = (index: number) => {
    const digits = digitsFrom(value);

    digits[index] = "";
    setDigits(digits);
  };

  const handleKeyDown = (
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) => {
    if (/^[0-9]$/.test(event.key)) {
      event.preventDefault();
      const digits = digitsFrom(value);

      digits[index] = event.key;
      setDigits(digits);

      if (index < OTP_LENGTH - 1) {
        focusInput(index + 1);
      }

      return;
    }

    if (event.key === "Backspace") {
      event.preventDefault();
      const digits = digitsFrom(value);

      if (digits[index]) {
        clearDigit(index);
        return;
      }

      if (index > 0) {
        focusInput(index - 1);
        clearDigit(index - 1);
      }
    }
  };

  const handleChange = (
    index: number,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const digitsOnly = event.target.value.replace(/\D/g, "");

    if (!digitsOnly) {
      clearDigit(index);
      return;
    }

    if (digitsOnly.length > 2) {
      const digits = digitsFrom(value);

      for (let offset = 0; offset < digitsOnly.length; offset += 1) {
        const position = index + offset;

        if (position >= OTP_LENGTH) {
          break;
        }

        digits[position] = digitsOnly[offset] ?? "";
      }

      setDigits(digits);
      focusInput(Math.min(index + digitsOnly.length, OTP_LENGTH - 1));
      return;
    }

    const digits = digitsFrom(value);

    digits[index] = digitsOnly[digitsOnly.length - 1] ?? "";
    setDigits(digits);

    if (index < OTP_LENGTH - 1) {
      focusInput(index + 1);
    }
  };

  const handlePaste = (
    index: number,
    event: ClipboardEvent<HTMLInputElement>,
  ) => {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "");

    if (!pasted) {
      return;
    }

    event.preventDefault();
    const digits = digitsFrom(value);

    for (let offset = 0; offset < pasted.length; offset += 1) {
      const position = index + offset;

      if (position >= OTP_LENGTH) {
        break;
      }

      digits[position] = pasted[offset] ?? "";
    }

    setDigits(digits);
    focusInput(Math.min(index + pasted.length, OTP_LENGTH - 1));
  };

  const digits = digitsFrom(value);

  return (
    <div className={cn("flex gap-2", className)}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(instance) => {
            inputRefs.current[index] = instance;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${index + 1}`}
          aria-invalid={invalid ? true : undefined}
          disabled={disabled}
          value={digit}
          onKeyDown={(event) => {
            handleKeyDown(index, event);
          }}
          onChange={(event) => {
            handleChange(index, event);
          }}
          onPaste={(event) => {
            handlePaste(index, event);
          }}
          className={cn(
            "h-12 w-11 rounded-[10px] border-[1.5px] bg-white text-center text-lg font-bold text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
            invalid
              ? "border-destructive aria-invalid:ring-destructive/20"
              : "border-input",
          )}
        />
      ))}
      {name ? <input type="hidden" name={name} value={value} /> : null}
    </div>
  );
}

export { OtpInput, type OtpInputProps };
