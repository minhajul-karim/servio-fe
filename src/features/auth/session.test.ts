import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearPendingLogin,
  clearPendingSignup,
  clearSession,
  getAccessToken,
  getPendingLogin,
  getPendingSignup,
  getRefreshToken,
  setPendingLogin,
  setPendingSignup,
  setSession,
} from "@/features/auth/session";

vi.mock("server-only", () => ({}));

interface CookieOptions {
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: string;
  path?: string;
  maxAge?: number;
}

interface SetCall {
  name: string;
  value: string;
  options: CookieOptions;
}

const jar = vi.hoisted(() => {
  const values = new Map<string, string>();
  const setCalls: SetCall[] = [];
  const deleteCalls: string[] = [];

  const cookieStore = {
    get: (name: string) => {
      const value = values.get(name);

      if (value === undefined) {
        return undefined;
      }

      return { name, value };
    },
    set: (name: string, value: string, options: CookieOptions) => {
      values.set(name, value);
      setCalls.push({ name, value, options });
    },
    delete: (name: string) => {
      values.delete(name);
      deleteCalls.push(name);
    },
  };

  return { values, setCalls, deleteCalls, cookieStore };
});

vi.mock("next/headers", () => ({
  cookies: () => Promise.resolve(jar.cookieStore),
}));

describe("session cookies", () => {
  beforeEach(() => {
    jar.values.clear();
    jar.setCalls.length = 0;
    jar.deleteCalls.length = 0;
    vi.restoreAllMocks();
  });

  it("sets session cookies with a 1 day refresh token when rememberMe is false", async () => {
    await setSession(
      { accessToken: "access-1", refreshToken: "refresh-1" },
      false,
    );

    expect(jar.setCalls).toEqual([
      {
        name: "servio-access-token",
        value: "access-1",
        options: {
          httpOnly: true,
          secure: false,
          sameSite: "lax",
          path: "/",
          maxAge: 15 * 60,
        },
      },
      {
        name: "servio-refresh-token",
        value: "refresh-1",
        options: {
          httpOnly: true,
          secure: false,
          sameSite: "lax",
          path: "/",
          maxAge: 24 * 60 * 60,
        },
      },
    ]);
  });

  it("sets a 30 day refresh token when rememberMe is true", async () => {
    await setSession(
      { accessToken: "access-1", refreshToken: "refresh-1" },
      true,
    );

    expect(jar.setCalls[1]?.options.maxAge).toBe(30 * 24 * 60 * 60);
  });

  it("reads the access and refresh tokens back", async () => {
    await setSession(
      { accessToken: "access-1", refreshToken: "refresh-1" },
      false,
    );

    await expect(getAccessToken()).resolves.toBe("access-1");
    await expect(getRefreshToken()).resolves.toBe("refresh-1");
  });

  it("clears the session cookies", async () => {
    await setSession(
      { accessToken: "access-1", refreshToken: "refresh-1" },
      false,
    );
    await clearSession();

    expect(jar.deleteCalls).toEqual([
      "servio-access-token",
      "servio-refresh-token",
    ]);
    await expect(getAccessToken()).resolves.toBeUndefined();
    await expect(getRefreshToken()).resolves.toBeUndefined();
  });

  it("round-trips the pending login cookie with an expiry timestamp", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1000000);

    await setPendingLogin("ada@example.com", 60);

    expect(jar.setCalls).toEqual([
      {
        name: "servio-pending-login",
        value: JSON.stringify({ email: "ada@example.com", resendAt: 1060000 }),
        options: {
          httpOnly: true,
          secure: false,
          sameSite: "lax",
          path: "/",
          maxAge: 10 * 60,
        },
      },
    ]);
    await expect(getPendingLogin()).resolves.toEqual({
      email: "ada@example.com",
      resendAt: 1060000,
    });

    await clearPendingLogin();

    expect(jar.deleteCalls).toEqual(["servio-pending-login"]);
    await expect(getPendingLogin()).resolves.toBeNull();
  });

  it("round-trips the next path in the pending login cookie", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1000000);

    await setPendingLogin("ada@example.com", 60, "/menu");

    expect(jar.setCalls[0]?.value).toBe(
      JSON.stringify({
        email: "ada@example.com",
        resendAt: 1060000,
        next: "/menu",
      }),
    );
    await expect(getPendingLogin()).resolves.toEqual({
      email: "ada@example.com",
      resendAt: 1060000,
      next: "/menu",
    });
  });

  it("ignores a non-string next path when reading the pending login", async () => {
    jar.values.set(
      "servio-pending-login",
      JSON.stringify({
        email: "ada@example.com",
        resendAt: 1060000,
        next: 123,
      }),
    );

    await expect(getPendingLogin()).resolves.toEqual({
      email: "ada@example.com",
      resendAt: 1060000,
    });
  });

  it("returns null for a malformed pending login value", async () => {
    jar.values.set("servio-pending-login", "not json");

    await expect(getPendingLogin()).resolves.toBeNull();
  });

  it("returns null for pending login values with an invalid shape", async () => {
    jar.values.set("servio-pending-login", JSON.stringify({ email: 123 }));

    await expect(getPendingLogin()).resolves.toBeNull();

    jar.values.set(
      "servio-pending-login",
      JSON.stringify({ email: "ada@example.com", resendAt: "soon" }),
    );

    await expect(getPendingLogin()).resolves.toBeNull();

    jar.values.set("servio-pending-login", JSON.stringify("just a string"));

    await expect(getPendingLogin()).resolves.toBeNull();
  });

  it("round-trips and clears the pending signup cookie", async () => {
    vi.spyOn(Date, "now").mockReturnValue(2000000);

    await setPendingSignup("new@example.com", 30);

    await expect(getPendingSignup()).resolves.toEqual({
      email: "new@example.com",
      resendAt: 2030000,
    });

    await clearPendingSignup();

    expect(jar.deleteCalls).toEqual(["servio-pending-signup"]);
    await expect(getPendingSignup()).resolves.toBeNull();
  });
});
