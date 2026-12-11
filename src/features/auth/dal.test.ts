import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  return {
    apiFetch: vi.fn(),
    getAccessToken: vi.fn(),
  };
});

vi.mock("server-only", () => ({}));

vi.mock("@/lib/api/client", () => {
  return { apiFetch: mocks.apiFetch };
});

vi.mock("@/features/auth/session", () => {
  return { getAccessToken: mocks.getAccessToken };
});

async function loadDal(): Promise<typeof import("@/features/auth/dal")> {
  vi.resetModules();

  return import("@/features/auth/dal");
}

describe("getCurrentUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null without an access token and does not call the API", async () => {
    mocks.getAccessToken.mockResolvedValue(undefined);

    const { getCurrentUser } = await loadDal();
    const user = await getCurrentUser();

    expect(user).toBeNull();
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("returns null when /me fails", async () => {
    mocks.getAccessToken.mockResolvedValue("access-1");
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 401,
      message: "Unauthorized",
    });

    const { getCurrentUser } = await loadDal();
    const user = await getCurrentUser();

    expect(user).toBeNull();
    expect(mocks.apiFetch).toHaveBeenCalledWith("/api/auth/me", {
      method: "GET",
      accessToken: "access-1",
    });
  });

  it("returns only id, name and email on success", async () => {
    mocks.getAccessToken.mockResolvedValue("access-1");
    mocks.apiFetch.mockResolvedValue({
      ok: true,
      data: {
        id: "user-1",
        name: "Ada Lovelace",
        email: "ada@example.com",
        role: "CUSTOMER",
        emailVerified: true,
        selectedRestaurantId: null,
      },
    });

    const { getCurrentUser } = await loadDal();
    const user = await getCurrentUser();

    expect(user).toEqual({
      id: "user-1",
      name: "Ada Lovelace",
      email: "ada@example.com",
    });
  });
});
