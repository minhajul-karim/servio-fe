export const ACCESS_TOKEN_COOKIE = "servio-access-token";

export const REFRESH_TOKEN_COOKIE = "servio-refresh-token";

export const PENDING_LOGIN_COOKIE = "servio-pending-login";

export const PENDING_SIGNUP_COOKIE = "servio-pending-signup";

export const ACCESS_TOKEN_MAX_AGE_SECONDS = 15 * 60;

export const REFRESH_TOKEN_MAX_AGE_SECONDS = 24 * 60 * 60;

export const REFRESH_TOKEN_REMEMBER_ME_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export const PENDING_MAX_AGE_SECONDS = 10 * 60;

export const baseCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;
