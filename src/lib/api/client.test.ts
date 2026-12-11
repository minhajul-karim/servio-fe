import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const fetchMock = vi.fn<typeof fetch>();

async function loadApiFetch() {
  vi.resetModules();
  vi.stubEnv("API_BASE_URL", "https://api.example.com/");
  vi.stubGlobal("fetch", fetchMock);

  return import("@/lib/api/client");
}

describe("apiFetch", () => {
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("returns parsed JSON data on success", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ name: "Ada" }), { status: 200 }),
    );

    const { apiFetch } = await loadApiFetch();
    const result = await apiFetch<{ name: string }>("/api/auth/me");

    expect(result).toEqual({ ok: true, data: { name: "Ada" } });
  });

  it("returns undefined data for a 204 response", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    const { apiFetch } = await loadApiFetch();
    const result = await apiFetch<undefined>("/api/auth/logout");

    expect(result).toEqual({ ok: true, data: undefined });
  });

  it("joins the base URL and sends Authorization, content type and JSON body", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ accessToken: "abc" }), { status: 200 }),
    );

    const { apiFetch } = await loadApiFetch();
    await apiFetch("/api/auth/login", {
      method: "POST",
      body: { email: "ada@example.com", password: "secret" },
      accessToken: "token-123",
    });

    const call = fetchMock.mock.calls[0];

    expect(call?.[0]).toBe("https://api.example.com/api/auth/login");
    expect(call?.[1]).toMatchObject({
      method: "POST",
      body: JSON.stringify({ email: "ada@example.com", password: "secret" }),
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-123",
      },
    });
    expect(call?.[1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it("extracts code and retryAfterSeconds from an error body", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          message: "Too many attempts",
          code: "OTP_LOCKED",
          retryAfterSeconds: 840,
        }),
        { status: 429 },
      ),
    );

    const { apiFetch } = await loadApiFetch();
    const result = await apiFetch("/api/auth/login");

    expect(result).toEqual({
      ok: false,
      status: 429,
      code: "OTP_LOCKED",
      message: "Too many attempts",
      retryAfterSeconds: 840,
    });
  });

  it("extracts message when an error has no code", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: "Invalid email or password" }), {
        status: 401,
      }),
    );

    const { apiFetch } = await loadApiFetch();
    const result = await apiFetch("/api/auth/login");

    expect(result).toEqual({
      ok: false,
      status: 401,
      message: "Invalid email or password",
    });
  });

  it("extracts details from an error body", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          message: "Validation failed",
          details: { email: ["Invalid email address"] },
        }),
        { status: 400 },
      ),
    );

    const { apiFetch } = await loadApiFetch();
    const result = await apiFetch("/api/auth/register");

    expect(result).toEqual({
      ok: false,
      status: 400,
      message: "Validation failed",
      details: { email: ["Invalid email address"] },
    });
  });

  it("falls back to a generic message for a non-JSON error body", async () => {
    fetchMock.mockResolvedValue(new Response("oops", { status: 500 }));

    const { apiFetch } = await loadApiFetch();
    const result = await apiFetch("/api/auth/login");

    expect(result).toEqual({
      ok: false,
      status: 500,
      message: "Something went wrong. Please try again.",
    });
  });

  it("reports a timeout when the request times out", async () => {
    fetchMock.mockRejectedValue(new DOMException("Timed out", "TimeoutError"));

    const { apiFetch } = await loadApiFetch();
    const result = await apiFetch("/api/auth/login");

    expect(result).toEqual({
      ok: false,
      status: 0,
      message: "The server took too long to respond. Please try again.",
    });
  });

  it("reports a timeout when the request is aborted", async () => {
    fetchMock.mockRejectedValue(new DOMException("Aborted", "AbortError"));

    const { apiFetch } = await loadApiFetch();
    const result = await apiFetch("/api/auth/login");

    expect(result).toEqual({
      ok: false,
      status: 0,
      message: "The server took too long to respond. Please try again.",
    });
  });

  it("reports a network failure when fetch rejects", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    const { apiFetch } = await loadApiFetch();
    const result = await apiFetch("/api/auth/login");

    expect(result).toEqual({
      ok: false,
      status: 0,
      message:
        "Couldn't reach the server. Check your connection and try again.",
    });
  });
});
