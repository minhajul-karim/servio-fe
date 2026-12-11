import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  return { apiFetch: vi.fn() };
});

vi.mock("server-only", () => ({}));

vi.mock("@/lib/api/client", () => {
  return { apiFetch: mocks.apiFetch };
});

const { verifyEmailToken } = await import("@/features/auth/verify-email");

describe("verifyEmailToken", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns success when the API verifies the token", async () => {
    mocks.apiFetch.mockResolvedValue({ ok: true, data: { success: true } });

    const result = await verifyEmailToken("a b&c");

    expect(result).toBe("success");
    expect(mocks.apiFetch).toHaveBeenCalledWith(
      "/api/auth/verify-email?token=a%20b%26c",
      { method: "GET" },
    );
  });

  it("returns rate-limited on a 429", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many attempts",
    });

    const result = await verifyEmailToken("token-1");

    expect(result).toBe("rate-limited");
  });

  it("returns invalid on other failures", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 400,
      message: "Invalid link",
    });

    const result = await verifyEmailToken("token-1");

    expect(result).toBe("invalid");
  });
});
