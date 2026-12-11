"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { apiFetch } from "@/lib/api/client";
import type { components, paths } from "@/lib/api/schema";
import { isSafeNext } from "@/features/auth/next-path";
import {
  clearPendingLogin,
  clearPendingSignup,
  clearSession,
  getAccessToken,
  getPendingLogin,
  getRefreshToken,
  setPendingLogin,
  setPendingSignup,
  setSession,
} from "@/features/auth/session";

export interface LoginFormState {
  email?: string;
  password?: string;
  code?: string;
  message?: string;
  retryAfterSeconds?: number;
  fieldErrors?: { email?: string; password?: string };
}

export interface OtpFormState {
  code?: string;
  message?: string;
  resendAfterSeconds?: number;
}

export interface ResendOtpState {
  code?: string;
  message?: string;
  resendAfterSeconds?: number;
}

export interface ResendVerificationState {
  code?: string;
  message?: string;
  resendAfterSeconds?: number;
}

export interface RegisterFormState {
  name?: string;
  email?: string;
  code?: string;
  message?: string;
  fieldErrors?: { name?: string; email?: string; password?: string };
}

export interface ForgotPasswordState {
  email?: string;
  sent?: boolean;
  code?: string;
  message?: string;
  fieldErrors?: { email?: string };
}

export interface ResetPasswordState {
  done?: boolean;
  code?: string;
  message?: string;
  fieldErrors?: { password?: string };
}

export interface ChangePasswordState {
  done?: boolean;
  code?: string;
  message?: string;
  fieldErrors?: { currentPassword?: string; newPassword?: string };
}

type LoginResponse =
  paths["/api/auth/login"]["post"]["responses"]["200"]["content"]["application/json"];

type Tokens = components["schemas"]["Tokens"];

type ResendOtpResponse =
  paths["/api/auth/resend-otp"]["post"]["responses"]["200"]["content"]["application/json"];

type ResendVerificationResponse =
  paths["/api/auth/resend-verification"]["post"]["responses"]["200"]["content"]["application/json"];

type RegisterResponse =
  paths["/api/auth/register"]["post"]["responses"]["201"]["content"]["application/json"];

type ForgotPasswordResponse =
  paths["/api/auth/forgot-password"]["post"]["responses"]["200"]["content"]["application/json"];

type ResetPasswordResponse =
  paths["/api/auth/reset-password"]["post"]["responses"]["200"]["content"]["application/json"];

type ChangePasswordResponse =
  paths["/api/auth/change-password"]["post"]["responses"]["200"]["content"]["application/json"];

const emailSchema = z
  .string()
  .trim()
  .max(254, "Enter a valid email address")
  .pipe(z.email("Enter a valid email address"));

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(64, "Password is too long")
  .refine(
    (value) => {
      return new TextEncoder().encode(value).length <= 72;
    },
    { error: "Password is too long" },
  );

const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Enter your password")
    .max(64, "Password is too long"),
});

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name")
    .max(100, "Name is too long"),
  email: emailSchema,
  password: passwordSchema,
});

const resetSchema = z.object({
  token: z.string().min(1, "This reset link doesn't work."),
  password: passwordSchema,
});

const otpSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1, "Enter your current password")
    .max(64, "Password is too long"),
  newPassword: passwordSchema,
});

function formString(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);

  if (typeof value !== "string") {
    return undefined;
  }

  return value;
}

interface FieldIssue {
  path: readonly PropertyKey[];
  message: string;
}

function firstFieldErrors(issues: readonly FieldIssue[]): {
  name?: string;
  email?: string;
  password?: string;
} {
  const fieldErrors: { name?: string; email?: string; password?: string } = {};

  for (const issue of issues) {
    const field = issue.path[0];

    if (field === "name" && fieldErrors.name === undefined) {
      fieldErrors.name = issue.message;
    }

    if (field === "email" && fieldErrors.email === undefined) {
      fieldErrors.email = issue.message;
    }

    if (field === "password" && fieldErrors.password === undefined) {
      fieldErrors.password = issue.message;
    }
  }

  return fieldErrors;
}

function firstDetailErrors(
  details: Record<string, string[] | undefined>,
): RegisterFormState["fieldErrors"] {
  const fieldErrors: { name?: string; email?: string; password?: string } = {};

  const firstName = details.name?.[0];

  if (firstName !== undefined) {
    fieldErrors.name = firstName;
  }

  const firstEmail = details.email?.[0];

  if (firstEmail !== undefined) {
    fieldErrors.email = firstEmail;
  }

  const firstPassword = details.password?.[0];

  if (firstPassword !== undefined) {
    fieldErrors.password = firstPassword;
  }

  return fieldErrors;
}

function firstChangeFieldErrors(issues: readonly FieldIssue[]): {
  currentPassword?: string;
  newPassword?: string;
} {
  const fieldErrors: { currentPassword?: string; newPassword?: string } = {};

  for (const issue of issues) {
    const field = issue.path[0];

    if (
      field === "currentPassword" &&
      fieldErrors.currentPassword === undefined
    ) {
      fieldErrors.currentPassword = issue.message;
    }

    if (field === "newPassword" && fieldErrors.newPassword === undefined) {
      fieldErrors.newPassword = issue.message;
    }
  }

  return fieldErrors;
}

function firstChangeDetailErrors(
  details: Record<string, string[] | undefined>,
): ChangePasswordState["fieldErrors"] {
  const fieldErrors: { currentPassword?: string; newPassword?: string } = {};

  const firstCurrentPassword = details.currentPassword?.[0];

  if (firstCurrentPassword !== undefined) {
    fieldErrors.currentPassword = firstCurrentPassword;
  }

  const firstNewPassword = details.newPassword?.[0];

  if (firstNewPassword !== undefined) {
    fieldErrors.newPassword = firstNewPassword;
  }

  return fieldErrors;
}

export async function login(
  _prevState: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const rawEmail = formString(formData, "email");
  const rawPassword = formString(formData, "password");

  const parsed = loginSchema.safeParse({
    email: rawEmail ?? "",
    password: rawPassword ?? "",
  });

  if (!parsed.success) {
    return {
      ...(rawEmail !== undefined ? { email: rawEmail } : {}),
      fieldErrors: firstFieldErrors(parsed.error.issues),
    };
  }

  const { email, password } = parsed.data;

  const result = await apiFetch<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });

  if (!result.ok) {
    return {
      code: result.code,
      message: result.message,
      retryAfterSeconds: result.retryAfterSeconds,
      email,
      ...(result.code === "EMAIL_SEND_FAILED" ? { password } : {}),
    };
  }

  const rawNext = formString(formData, "next");
  const next = isSafeNext(rawNext) ? rawNext : undefined;

  await setPendingLogin(email, result.data.resendAfterSeconds, next);
  redirect("/login/code");
}

export async function verifyOtp(
  _prevState: OtpFormState,
  formData: FormData,
): Promise<OtpFormState> {
  const pending = await getPendingLogin();

  if (!pending) {
    redirect("/login");
  }

  const parsed = otpSchema.safeParse({
    otp: formString(formData, "otp") ?? "",
  });

  if (!parsed.success) {
    return {
      message: parsed.error.issues[0]?.message ?? "Enter the 6-digit code",
    };
  }

  const rememberMe = formData.get("rememberMe") === "on";

  const result = await apiFetch<Tokens>("/api/auth/verify-otp", {
    method: "POST",
    body: { email: pending.email, otp: parsed.data.otp, rememberMe },
  });

  if (!result.ok) {
    return { code: result.code, message: result.message };
  }

  await setSession(result.data, rememberMe);
  await clearPendingLogin();
  redirect(isSafeNext(pending.next) ? pending.next : "/");
}

export async function resendOtp(
  _prevState: ResendOtpState,
  _formData: FormData,
): Promise<ResendOtpState> {
  const pending = await getPendingLogin();

  if (!pending) {
    redirect("/login");
  }

  const result = await apiFetch<ResendOtpResponse>("/api/auth/resend-otp", {
    method: "POST",
    body: { email: pending.email },
  });

  if (!result.ok) {
    if (result.status === 400) {
      redirect("/login");
    }

    if (result.status === 429 && result.code !== "RATE_LIMITED") {
      return { code: "RESEND_TOO_SOON", message: result.message };
    }

    return { code: result.code, message: result.message };
  }

  await setPendingLogin(
    pending.email,
    result.data.resendAfterSeconds,
    pending.next,
  );

  return { resendAfterSeconds: result.data.resendAfterSeconds };
}

export async function register(
  _prevState: RegisterFormState,
  formData: FormData,
): Promise<RegisterFormState> {
  const rawName = formString(formData, "name");
  const rawEmail = formString(formData, "email");
  const rawPassword = formString(formData, "password");

  const parsed = registerSchema.safeParse({
    name: rawName ?? "",
    email: rawEmail ?? "",
    password: rawPassword ?? "",
  });

  if (!parsed.success) {
    return {
      ...(rawName !== undefined ? { name: rawName } : {}),
      ...(rawEmail !== undefined ? { email: rawEmail } : {}),
      fieldErrors: firstFieldErrors(parsed.error.issues),
    };
  }

  const { name, email, password } = parsed.data;

  const result = await apiFetch<RegisterResponse>("/api/auth/register", {
    method: "POST",
    body: { name, email, password },
  });

  if (result.ok) {
    await setPendingSignup(email, 60);
    redirect("/register/check-email");
  }

  if (result.status === 409) {
    return { code: "EMAIL_IN_USE", message: result.message, name, email };
  }

  if (result.status === 400 && result.details) {
    return {
      code: result.code,
      message: result.message,
      name,
      email,
      fieldErrors: firstDetailErrors(result.details),
    };
  }

  return { code: result.code, message: result.message, name, email };
}

export async function resendVerification(
  _prevState: ResendVerificationState,
  formData: FormData,
): Promise<ResendVerificationState> {
  const parsedEmail = emailSchema.safeParse(
    formString(formData, "email") ?? "",
  );

  if (!parsedEmail.success) {
    return { message: "Enter a valid email address." };
  }

  const result = await apiFetch<ResendVerificationResponse>(
    "/api/auth/resend-verification",
    {
      method: "POST",
      body: { email: parsedEmail.data },
    },
  );

  if (!result.ok) {
    return { code: result.code, message: result.message };
  }

  return {
    message:
      "If that account exists and is unverified, a new verification link has been sent.",
    resendAfterSeconds: result.data.resendAfterSeconds,
  };
}

export async function forgotPassword(
  _prevState: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const rawEmail = formString(formData, "email");

  const parsed = emailSchema.safeParse(rawEmail ?? "");

  if (!parsed.success) {
    const emailError =
      parsed.error.issues[0]?.message ?? "Enter a valid email address";

    return {
      ...(rawEmail !== undefined ? { email: rawEmail } : {}),
      fieldErrors: { email: emailError },
    };
  }

  const email = parsed.data;

  const result = await apiFetch<ForgotPasswordResponse>(
    "/api/auth/forgot-password",
    {
      method: "POST",
      body: { email },
    },
  );

  if (!result.ok && result.code === "RATE_LIMITED") {
    return { code: result.code, message: result.message, email };
  }

  // Mask other failures so the response cannot reveal whether the account exists.
  return { sent: true, email };
}

export async function resetPassword(
  _prevState: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const parsed = resetSchema.safeParse({
    token: formString(formData, "token") ?? "",
    password: formString(formData, "password") ?? "",
  });

  if (!parsed.success) {
    const passwordError = firstFieldErrors(parsed.error.issues).password;

    const tokenIssue = parsed.error.issues.find((issue) => {
      return issue.path[0] === "token";
    });

    return {
      ...(passwordError !== undefined
        ? { fieldErrors: { password: passwordError } }
        : {}),
      ...(tokenIssue !== undefined ? { message: tokenIssue.message } : {}),
    };
  }

  const { token, password } = parsed.data;

  const result = await apiFetch<ResetPasswordResponse>(
    "/api/auth/reset-password",
    {
      method: "POST",
      body: { token, password },
    },
  );

  if (result.ok) {
    await clearSession();
    await clearPendingLogin();
    await clearPendingSignup();

    return { done: true };
  }

  if (result.status === 400) {
    const passwordError = result.details?.password?.[0];

    if (passwordError !== undefined) {
      return { fieldErrors: { password: passwordError } };
    }

    return { code: "INVALID_LINK", message: result.message };
  }

  return { code: result.code, message: result.message };
}

export async function changePassword(
  _prevState: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formString(formData, "currentPassword") ?? "",
    newPassword: formString(formData, "newPassword") ?? "",
  });

  if (!parsed.success) {
    return { fieldErrors: firstChangeFieldErrors(parsed.error.issues) };
  }

  const refreshToken = await getRefreshToken();
  const accessToken = await getAccessToken();

  if (!refreshToken || !accessToken) {
    await clearSession();
    await clearPendingLogin();
    redirect("/login?next=/account/password");
  }

  const { currentPassword, newPassword } = parsed.data;

  const result = await apiFetch<ChangePasswordResponse>(
    "/api/auth/change-password",
    {
      method: "POST",
      body: { currentPassword, newPassword, refreshToken },
      accessToken,
    },
  );

  if (result.ok) {
    return { done: true };
  }

  if (result.code === "INVALID_CURRENT_PASSWORD") {
    return {
      fieldErrors: { currentPassword: "That's not your current password." },
    };
  }

  if (result.code === "SAME_PASSWORD") {
    return {
      fieldErrors: {
        newPassword: "Pick a password different from your current one.",
      },
    };
  }

  if (result.code === "INVALID_REFRESH_TOKEN" || result.status === 401) {
    await clearSession();
    await clearPendingLogin();
    redirect("/login?next=/account/password");
  }

  if (result.status === 400 && result.details) {
    return { fieldErrors: firstChangeDetailErrors(result.details) };
  }

  return { code: result.code, message: result.message };
}

export async function logout(): Promise<void> {
  const refreshToken = await getRefreshToken();

  if (refreshToken) {
    try {
      await apiFetch("/api/auth/logout", {
        method: "POST",
        body: { refreshToken },
      });
    } catch {
      // apiFetch doesn't throw; ignore failures anyway
    }
  }

  await clearSession();
  await clearPendingLogin();
  redirect("/login");
}
