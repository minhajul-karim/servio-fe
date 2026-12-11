import "server-only";

import { cookies } from "next/headers";

import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_MAX_AGE_SECONDS,
  PENDING_LOGIN_COOKIE,
  PENDING_MAX_AGE_SECONDS,
  PENDING_SIGNUP_COOKIE,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_MAX_AGE_SECONDS,
  REFRESH_TOKEN_REMEMBER_ME_MAX_AGE_SECONDS,
  baseCookieOptions,
} from "@/features/auth/cookies";

interface PendingValue {
  email: string;
  resendAt: number;
  next?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parsePendingValue(raw: string | undefined): PendingValue | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as unknown;

    if (!isRecord(parsed)) {
      return null;
    }

    if (typeof parsed.email !== "string") {
      return null;
    }

    if (typeof parsed.resendAt !== "number") {
      return null;
    }

    const value: PendingValue = {
      email: parsed.email,
      resendAt: parsed.resendAt,
    };

    if (typeof parsed.next === "string") {
      value.next = parsed.next;
    }

    return value;
  } catch {
    return null;
  }
}

export async function setSession(
  tokens: { accessToken: string; refreshToken: string },
  rememberMe: boolean,
): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
    ...baseCookieOptions,
    maxAge: ACCESS_TOKEN_MAX_AGE_SECONDS,
  });
  cookieStore.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
    ...baseCookieOptions,
    maxAge: rememberMe
      ? REFRESH_TOKEN_REMEMBER_ME_MAX_AGE_SECONDS
      : REFRESH_TOKEN_MAX_AGE_SECONDS,
  });
}

export async function getAccessToken(): Promise<string | undefined> {
  const cookieStore = await cookies();

  return cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
}

export async function getRefreshToken(): Promise<string | undefined> {
  const cookieStore = await cookies();

  return cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.delete(ACCESS_TOKEN_COOKIE);
  cookieStore.delete(REFRESH_TOKEN_COOKIE);
}

export async function setPendingLogin(
  email: string,
  resendAfterSeconds: number,
  next?: string,
): Promise<void> {
  const cookieStore = await cookies();

  const value: PendingValue = {
    email,
    resendAt: Date.now() + resendAfterSeconds * 1000,
  };

  if (next !== undefined) {
    value.next = next;
  }

  cookieStore.set(PENDING_LOGIN_COOKIE, JSON.stringify(value), {
    ...baseCookieOptions,
    maxAge: PENDING_MAX_AGE_SECONDS,
  });
}

export async function getPendingLogin(): Promise<PendingValue | null> {
  const cookieStore = await cookies();

  return parsePendingValue(cookieStore.get(PENDING_LOGIN_COOKIE)?.value);
}

export async function clearPendingLogin(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.delete(PENDING_LOGIN_COOKIE);
}

export async function setPendingSignup(
  email: string,
  resendAfterSeconds: number,
): Promise<void> {
  const cookieStore = await cookies();

  const value: PendingValue = {
    email,
    resendAt: Date.now() + resendAfterSeconds * 1000,
  };

  cookieStore.set(PENDING_SIGNUP_COOKIE, JSON.stringify(value), {
    ...baseCookieOptions,
    maxAge: PENDING_MAX_AGE_SECONDS,
  });
}

export async function getPendingSignup(): Promise<PendingValue | null> {
  const cookieStore = await cookies();

  return parsePendingValue(cookieStore.get(PENDING_SIGNUP_COOKIE)?.value);
}

export async function clearPendingSignup(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.delete(PENDING_SIGNUP_COOKIE);
}
