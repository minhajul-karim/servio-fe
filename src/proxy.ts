import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_MAX_AGE_SECONDS,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_REMEMBER_ME_MAX_AGE_SECONDS,
  baseCookieOptions,
} from "@/features/auth/cookies";
import { apiFetch } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";

type Tokens = components["schemas"]["Tokens"];

function isProtectedPath(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/account" ||
    pathname.startsWith("/account/")
  );
}

function isAuthPath(pathname: string): boolean {
  return pathname === "/login" || pathname === "/register";
}

function setSessionCookies(response: NextResponse, tokens: Tokens): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
    ...baseCookieOptions,
    maxAge: ACCESS_TOKEN_MAX_AGE_SECONDS,
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
    ...baseCookieOptions,
    maxAge: REFRESH_TOKEN_REMEMBER_ME_MAX_AGE_SECONDS,
  });
}

function clearSessionCookies(response: NextResponse): void {
  response.cookies.delete(ACCESS_TOKEN_COOKIE);
  response.cookies.delete(REFRESH_TOKEN_COOKIE);
}

function headersWithTokens(req: NextRequest, tokens: Tokens): Headers {
  const cookieValues = new Map<string, string>();

  for (const cookie of req.cookies.getAll()) {
    cookieValues.set(cookie.name, cookie.value);
  }

  cookieValues.set(ACCESS_TOKEN_COOKIE, tokens.accessToken);
  cookieValues.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken);

  const requestHeaders = new Headers(req.headers);

  requestHeaders.set(
    "cookie",
    [...cookieValues.entries()]
      .map(([name, value]) => {
        return `${name}=${value}`;
      })
      .join("; "),
  );

  return requestHeaders;
}

export default async function proxy(req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  const protectedPath = isProtectedPath(pathname);
  const authPath = isAuthPath(pathname);

  let accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  let refreshedTokens: Tokens | null = null;
  let refreshFailed = false;

  if (!accessToken && refreshToken && (protectedPath || authPath)) {
    const result = await apiFetch<Tokens>("/api/auth/refresh", {
      method: "POST",
      body: { refreshToken },
    });

    if (result.ok) {
      refreshedTokens = result.data;
      accessToken = result.data.accessToken;
    } else {
      refreshFailed = true;
    }
  }

  if (protectedPath && !accessToken) {
    const loginUrl = new URL("/login", req.url);

    loginUrl.searchParams.set("next", `${pathname}${req.nextUrl.search}`);

    const response = NextResponse.redirect(loginUrl, 302);

    if (refreshFailed) {
      clearSessionCookies(response);
    }

    return response;
  }

  if (authPath && accessToken) {
    const response = NextResponse.redirect(new URL("/", req.url), 302);

    if (refreshedTokens) {
      setSessionCookies(response, refreshedTokens);
    }

    return response;
  }

  if (refreshedTokens) {
    const response = NextResponse.next({
      request: { headers: headersWithTokens(req, refreshedTokens) },
    });

    setSessionCookies(response, refreshedTokens);

    return response;
  }

  const response = NextResponse.next();

  if (refreshFailed) {
    clearSessionCookies(response);
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
