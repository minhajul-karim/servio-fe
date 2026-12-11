import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from "@/features/auth/cookies";

const mocks = vi.hoisted(() => {
  return {
    apiFetch: vi.fn(),
  };
});

vi.mock("@/lib/api/client", () => {
  return { apiFetch: mocks.apiFetch };
});

const proxy = (await import("@/proxy")).default;

function makeRequest(
  path: string,
  cookies: Record<string, string> = {},
): NextRequest {
  const headers = new Headers();
  const entries: string[] = [];

  for (const [name, value] of Object.entries(cookies)) {
    entries.push(`${name}=${value}`);
  }

  if (entries.length > 0) {
    headers.set("cookie", entries.join("; "));
  }

  return new NextRequest(`http://localhost:3000${path}`, { headers });
}

function setCookieValues(response: Response): string[] {
  return response.headers.getSetCookie();
}

describe("proxy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects a protected path without tokens to login with next", async () => {
    const response = await proxy(makeRequest("/account/password"));

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Faccount%2Fpassword",
    );
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("redirects / without tokens to login with next=%2F", async () => {
    const response = await proxy(makeRequest("/"));

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2F",
    );
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("keeps the search string in next when redirecting", async () => {
    const response = await proxy(makeRequest("/account?tab=security"));

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Faccount%3Ftab%3Dsecurity",
    );
  });

  it("passes a protected path through when an access token is present", async () => {
    const response = await proxy(
      makeRequest("/account/password", {
        [ACCESS_TOKEN_COOKIE]: "access-1",
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("redirects /login to / when an access token is present", async () => {
    const response = await proxy(
      makeRequest("/login", { [ACCESS_TOKEN_COOKIE]: "access-1" }),
    );

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("redirects /register to / when an access token is present", async () => {
    const response = await proxy(
      makeRequest("/register", { [ACCESS_TOKEN_COOKIE]: "access-1" }),
    );

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
  });

  it("refreshes on a protected path, passes through and forwards the new cookies", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: true,
      data: { accessToken: "access-2", refreshToken: "refresh-2" },
    });

    const response = await proxy(
      makeRequest("/account/password", {
        [REFRESH_TOKEN_COOKIE]: "refresh-1",
        other: "keep",
      }),
    );

    expect(mocks.apiFetch).toHaveBeenCalledWith("/api/auth/refresh", {
      method: "POST",
      body: { refreshToken: "refresh-1" },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.cookies.get(ACCESS_TOKEN_COOKIE)?.value).toBe("access-2");
    expect(response.cookies.get(REFRESH_TOKEN_COOKIE)?.value).toBe("refresh-2");

    const joined = setCookieValues(response).join("\n");

    expect(joined).toContain(`${ACCESS_TOKEN_COOKIE}=access-2`);
    expect(joined).toContain(`${REFRESH_TOKEN_COOKIE}=refresh-2`);
    expect(response.headers.get("x-middleware-override-headers")).toContain(
      "cookie",
    );
    expect(response.headers.get("x-middleware-request-cookie")).toContain(
      `${ACCESS_TOKEN_COOKIE}=access-2`,
    );
    expect(response.headers.get("x-middleware-request-cookie")).toContain(
      `${REFRESH_TOKEN_COOKIE}=refresh-2`,
    );
    expect(response.headers.get("x-middleware-request-cookie")).toContain(
      "other=keep",
    );
  });

  it("redirects to login with cleared cookies when refresh fails on a protected path", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 401,
      message: "Invalid refresh token",
    });

    const response = await proxy(
      makeRequest("/account/password", {
        [REFRESH_TOKEN_COOKIE]: "refresh-1",
      }),
    );

    expect(mocks.apiFetch).toHaveBeenCalledWith("/api/auth/refresh", {
      method: "POST",
      body: { refreshToken: "refresh-1" },
    });
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Faccount%2Fpassword",
    );
    expect(response.cookies.get(ACCESS_TOKEN_COOKIE)?.value).toBe("");
    expect(response.cookies.get(REFRESH_TOKEN_COOKIE)?.value).toBe("");

    const joined = setCookieValues(response).join("\n");

    expect(joined).toContain("Expires=Thu, 01 Jan 1970 00:00:00 GMT");
  });

  it("passes /login through with cleared cookies when refresh fails", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 401,
      message: "Invalid refresh token",
    });

    const response = await proxy(
      makeRequest("/login", { [REFRESH_TOKEN_COOKIE]: "refresh-1" }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.cookies.get(ACCESS_TOKEN_COOKIE)?.value).toBe("");
    expect(response.cookies.get(REFRESH_TOKEN_COOKIE)?.value).toBe("");

    const joined = setCookieValues(response).join("\n");

    expect(joined).toContain("Expires=Thu, 01 Jan 1970 00:00:00 GMT");
  });

  it("passes a public path through without tokens and does not call the API", async () => {
    const response = await proxy(makeRequest("/forgot-password"));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("does not refresh on a public path when only a refresh token is present", async () => {
    const response = await proxy(
      makeRequest("/forgot-password", {
        [REFRESH_TOKEN_COOKIE]: "refresh-1",
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("passes an auth path through without tokens", async () => {
    const response = await proxy(makeRequest("/login"));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("redirects /login to / carrying the new cookies when refresh succeeds", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: true,
      data: { accessToken: "access-2", refreshToken: "refresh-2" },
    });

    const response = await proxy(
      makeRequest("/login", { [REFRESH_TOKEN_COOKIE]: "refresh-1" }),
    );

    expect(mocks.apiFetch).toHaveBeenCalledWith("/api/auth/refresh", {
      method: "POST",
      body: { refreshToken: "refresh-1" },
    });
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
    expect(response.cookies.get(ACCESS_TOKEN_COOKIE)?.value).toBe("access-2");
    expect(response.cookies.get(REFRESH_TOKEN_COOKIE)?.value).toBe("refresh-2");
  });
});
