import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("env", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("exports apiBaseUrl from a valid API_BASE_URL", async () => {
    vi.stubEnv("API_BASE_URL", "https://servio-be-lt5w.onrender.com/");

    const { env } = await import("@/lib/env");

    expect(env.apiBaseUrl).toBe("https://servio-be-lt5w.onrender.com");
  });

  it("throws naming API_BASE_URL when it is missing", async () => {
    delete process.env.API_BASE_URL;

    await expect(import("@/lib/env")).rejects.toThrow(/API_BASE_URL/);
  });

  it("throws naming API_BASE_URL when it is not a valid URL", async () => {
    vi.stubEnv("API_BASE_URL", "not a url");

    await expect(import("@/lib/env")).rejects.toThrow(/API_BASE_URL/);
  });
});
