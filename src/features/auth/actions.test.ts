import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  return {
    apiFetch: vi.fn(),
    setPendingLogin: vi.fn(),
    getPendingLogin: vi.fn(),
    setSession: vi.fn(),
    clearSession: vi.fn(),
    getRefreshToken: vi.fn(),
    getAccessToken: vi.fn(),
    clearPendingLogin: vi.fn(),
    clearPendingSignup: vi.fn(),
    setPendingSignup: vi.fn(),
    redirect: vi.fn(),
  };
});

vi.mock("@/lib/api/client", () => {
  return { apiFetch: mocks.apiFetch };
});

vi.mock("@/features/auth/session", () => {
  return {
    setPendingLogin: mocks.setPendingLogin,
    getPendingLogin: mocks.getPendingLogin,
    setSession: mocks.setSession,
    clearSession: mocks.clearSession,
    getRefreshToken: mocks.getRefreshToken,
    getAccessToken: mocks.getAccessToken,
    clearPendingLogin: mocks.clearPendingLogin,
    clearPendingSignup: mocks.clearPendingSignup,
    setPendingSignup: mocks.setPendingSignup,
  };
});

vi.mock("next/navigation", () => {
  return { redirect: mocks.redirect };
});

const {
  changePassword,
  forgotPassword,
  login,
  logout,
  register,
  resendOtp,
  resendVerification,
  resetPassword,
  verifyOtp,
} = await import("@/features/auth/actions");

function makeFormData(entries: Record<string, string>): FormData {
  const formData = new FormData();

  for (const [name, value] of Object.entries(entries)) {
    formData.set(name, value);
  }

  return formData;
}

function loginFormData(extra: Record<string, string> = {}): FormData {
  return makeFormData({
    email: "ada@example.com",
    password: "correct-horse",
    ...extra,
  });
}

function registerFormData(extra: Record<string, string> = {}): FormData {
  return makeFormData({
    name: "Ada Lovelace",
    email: "ada@example.com",
    password: "correct-horse-battery",
    ...extra,
  });
}

function resetFormData(extra: Record<string, string> = {}): FormData {
  return makeFormData({
    token: "token-1",
    password: "correct-horse-battery",
    ...extra,
  });
}

function changePasswordFormData(extra: Record<string, string> = {}): FormData {
  return makeFormData({
    currentPassword: "correct-horse-battery",
    newPassword: "new-horse-battery-staple",
    ...extra,
  });
}

describe("login action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.redirect.mockImplementation((path: string) => {
      throw new Error(`REDIRECT:${path}`);
    });
    mocks.setPendingLogin.mockResolvedValue(undefined);
  });

  it("sets pending login with a safe next and redirects to the code screen", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: true,
      data: { otpRequired: true, resendAfterSeconds: 60 },
    });

    await expect(login({}, loginFormData({ next: "/menu" }))).rejects.toThrow(
      "REDIRECT:/login/code",
    );

    expect(mocks.apiFetch).toHaveBeenCalledWith("/api/auth/login", {
      method: "POST",
      body: { email: "ada@example.com", password: "correct-horse" },
    });
    expect(mocks.setPendingLogin).toHaveBeenCalledWith(
      "ada@example.com",
      60,
      "/menu",
    );
    expect(mocks.redirect).toHaveBeenCalledWith("/login/code");
  });

  it("trims the email and drops an unsafe next", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: true,
      data: { otpRequired: true, resendAfterSeconds: 45 },
    });

    await expect(
      login(
        {},
        makeFormData({
          email: "  ada@example.com  ",
          password: "correct-horse",
          next: "//evil.com",
        }),
      ),
    ).rejects.toThrow("REDIRECT:/login/code");

    expect(mocks.apiFetch).toHaveBeenCalledWith("/api/auth/login", {
      method: "POST",
      body: { email: "ada@example.com", password: "correct-horse" },
    });
    expect(mocks.setPendingLogin).toHaveBeenCalledWith(
      "ada@example.com",
      45,
      undefined,
    );
  });

  it("returns field errors without calling the API when validation fails", async () => {
    const result = await login(
      {},
      makeFormData({ email: "not-an-email", password: "" }),
    );

    expect(result.email).toBe("not-an-email");
    expect(result.fieldErrors?.email).toBe("Enter a valid email address");
    expect(result.fieldErrors?.password).toBe("Enter your password");
    expect(mocks.apiFetch).not.toHaveBeenCalled();
    expect(mocks.setPendingLogin).not.toHaveBeenCalled();
  });

  it("rejects a password longer than 64 characters", async () => {
    const result = await login(
      {},
      makeFormData({ email: "ada@example.com", password: "x".repeat(65) }),
    );

    expect(result.fieldErrors?.password).toBe("Password is too long");
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("returns a 401 with no code and does not keep the password", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 401,
      message: "Invalid email or password",
    });

    const result = await login({}, loginFormData());

    expect(result).toEqual({
      message: "Invalid email or password",
      email: "ada@example.com",
    });
    expect(result.password).toBeUndefined();
    expect(mocks.setPendingLogin).not.toHaveBeenCalled();
  });

  it("returns EMAIL_NOT_VERIFIED with the email", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 403,
      code: "EMAIL_NOT_VERIFIED",
      message: "Email not verified",
    });

    const result = await login({}, loginFormData());

    expect(result.code).toBe("EMAIL_NOT_VERIFIED");
    expect(result.message).toBe("Email not verified");
    expect(result.email).toBe("ada@example.com");
    expect(result.password).toBeUndefined();
  });

  it("returns OTP_LOCKED with retryAfterSeconds", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 429,
      code: "OTP_LOCKED",
      message: "Too many wrong codes",
      retryAfterSeconds: 840,
    });

    const result = await login({}, loginFormData());

    expect(result.code).toBe("OTP_LOCKED");
    expect(result.retryAfterSeconds).toBe(840);
    expect(result.email).toBe("ada@example.com");
  });

  it("keeps the password when the code email fails to send", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 503,
      code: "EMAIL_SEND_FAILED",
      message: "Could not send email",
    });

    const result = await login({}, loginFormData());

    expect(result.code).toBe("EMAIL_SEND_FAILED");
    expect(result.email).toBe("ada@example.com");
    expect(result.password).toBe("correct-horse");
  });

  it("returns RATE_LIMITED without the password", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many attempts",
      retryAfterSeconds: 120,
    });

    const result = await login({}, loginFormData());

    expect(result.code).toBe("RATE_LIMITED");
    expect(result.retryAfterSeconds).toBe(120);
    expect(result.password).toBeUndefined();
  });
});

describe("verifyOtp action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.redirect.mockImplementation((path: string) => {
      throw new Error(`REDIRECT:${path}`);
    });
    mocks.getPendingLogin.mockResolvedValue({
      email: "ada@example.com",
      resendAt: 1000000,
      next: "/menu",
    });
    mocks.setSession.mockResolvedValue(undefined);
    mocks.clearPendingLogin.mockResolvedValue(undefined);
  });

  it("redirects to login when there is no pending login", async () => {
    mocks.getPendingLogin.mockResolvedValue(null);

    await expect(
      verifyOtp({}, makeFormData({ otp: "123456" })),
    ).rejects.toThrow("REDIRECT:/login");

    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("returns a message when the code is not 6 digits", async () => {
    const result = await verifyOtp({}, makeFormData({ otp: "123" }));

    expect(result.message).toBe("Enter the 6-digit code");
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("returns the API error when the code is wrong", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 401,
      message: "Invalid code",
    });

    const result = await verifyOtp({}, makeFormData({ otp: "123456" }));

    expect(result).toEqual({ message: "Invalid code" });
    expect(mocks.apiFetch).toHaveBeenCalledWith("/api/auth/verify-otp", {
      method: "POST",
      body: { email: "ada@example.com", otp: "123456", rememberMe: false },
    });
    expect(mocks.setSession).not.toHaveBeenCalled();
  });

  it("sets the session, clears pending login and redirects to the safe next", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: true,
      data: { accessToken: "access-1", refreshToken: "refresh-1" },
    });

    await expect(
      verifyOtp({}, makeFormData({ otp: "123456", rememberMe: "on" })),
    ).rejects.toThrow("REDIRECT:/menu");

    expect(mocks.setSession).toHaveBeenCalledWith(
      { accessToken: "access-1", refreshToken: "refresh-1" },
      true,
    );
    expect(mocks.clearPendingLogin).toHaveBeenCalledTimes(1);
    expect(mocks.redirect).toHaveBeenCalledWith("/menu");
  });

  it("redirects home when the stored next is unsafe or missing", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: true,
      data: { accessToken: "access-1", refreshToken: "refresh-1" },
    });
    mocks.getPendingLogin.mockResolvedValue({
      email: "ada@example.com",
      resendAt: 1000000,
      next: "//evil.com",
    });

    await expect(
      verifyOtp({}, makeFormData({ otp: "123456" })),
    ).rejects.toThrow("REDIRECT:/");

    mocks.getPendingLogin.mockResolvedValue({
      email: "ada@example.com",
      resendAt: 1000000,
    });

    await expect(
      verifyOtp({}, makeFormData({ otp: "123456" })),
    ).rejects.toThrow("REDIRECT:/");
  });
});

describe("resendOtp action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.redirect.mockImplementation((path: string) => {
      throw new Error(`REDIRECT:${path}`);
    });
    mocks.getPendingLogin.mockResolvedValue({
      email: "ada@example.com",
      resendAt: 1000000,
      next: "/menu",
    });
    mocks.setPendingLogin.mockResolvedValue(undefined);
  });

  it("redirects to login when there is no pending login", async () => {
    mocks.getPendingLogin.mockResolvedValue(null);

    await expect(resendOtp({}, new FormData())).rejects.toThrow(
      "REDIRECT:/login",
    );

    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("updates the pending login on success", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: true,
      data: { resendAfterSeconds: 60 },
    });

    const result = await resendOtp({}, new FormData());

    expect(result).toEqual({ resendAfterSeconds: 60 });
    expect(mocks.apiFetch).toHaveBeenCalledWith("/api/auth/resend-otp", {
      method: "POST",
      body: { email: "ada@example.com" },
    });
    expect(mocks.setPendingLogin).toHaveBeenCalledWith(
      "ada@example.com",
      60,
      "/menu",
    );
  });

  it("returns RESEND_TOO_SOON on a 429 with no code", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 429,
      message: "Please wait before resending",
    });

    const result = await resendOtp({}, new FormData());

    expect(result).toEqual({
      code: "RESEND_TOO_SOON",
      message: "Please wait before resending",
    });
    expect(mocks.setPendingLogin).not.toHaveBeenCalled();
  });

  it("redirects to login on a 400", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 400,
      message: "No pending login",
    });

    await expect(resendOtp({}, new FormData())).rejects.toThrow(
      "REDIRECT:/login",
    );
  });

  it("returns EMAIL_SEND_FAILED on a 503", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 503,
      code: "EMAIL_SEND_FAILED",
      message: "Could not send email",
    });

    const result = await resendOtp({}, new FormData());

    expect(result.code).toBe("EMAIL_SEND_FAILED");
    expect(result.message).toBe("Could not send email");
  });

  it("returns RATE_LIMITED as-is on a 429 with that code", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many attempts",
    });

    const result = await resendOtp({}, new FormData());

    expect(result.code).toBe("RATE_LIMITED");
    expect(result.message).toBe("Too many attempts");
  });
});

describe("resendVerification action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.redirect.mockImplementation((path: string) => {
      throw new Error(`REDIRECT:${path}`);
    });
  });

  it("returns the privacy-safe message on success", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: true,
      data: { message: "ok", resendAfterSeconds: 60 },
    });

    const result = await resendVerification(
      {},
      makeFormData({ email: "ada@example.com" }),
    );

    expect(result).toEqual({
      message:
        "If that account exists and is unverified, a new verification link has been sent.",
      resendAfterSeconds: 60,
    });
    expect(mocks.apiFetch).toHaveBeenCalledWith(
      "/api/auth/resend-verification",
      {
        method: "POST",
        body: { email: "ada@example.com" },
      },
    );
  });

  it("returns the API error on failure", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many attempts",
    });

    const result = await resendVerification(
      {},
      makeFormData({ email: "ada@example.com" }),
    );

    expect(result).toEqual({
      code: "RATE_LIMITED",
      message: "Too many attempts",
    });
  });

  it("does not call the API for an invalid email", async () => {
    const result = await resendVerification(
      {},
      makeFormData({ email: "nope" }),
    );

    expect(result.message).toBe("Enter a valid email address.");
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });
});

describe("register action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.redirect.mockImplementation((path: string) => {
      throw new Error(`REDIRECT:${path}`);
    });
    mocks.setPendingSignup.mockResolvedValue(undefined);
  });

  it("returns field errors without calling the API when validation fails", async () => {
    const result = await register(
      {},
      makeFormData({ name: "   ", email: "not-an-email", password: "short" }),
    );

    expect(result.name).toBe("   ");
    expect(result.email).toBe("not-an-email");
    expect(result.fieldErrors?.name).toBe("Enter your name");
    expect(result.fieldErrors?.email).toBe("Enter a valid email address");
    expect(result.fieldErrors?.password).toBe(
      "Password must be at least 8 characters",
    );
    expect(mocks.apiFetch).not.toHaveBeenCalled();
    expect(mocks.setPendingSignup).not.toHaveBeenCalled();
  });

  it("rejects a password over the UTF-8 byte limit without calling the API", async () => {
    const result = await register(
      {},
      registerFormData({ password: "😀".repeat(40) }),
    );

    expect(result.fieldErrors?.password).toBe("Password is too long");
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("rejects a password over 72 bytes even when under 64 characters", async () => {
    const result = await register(
      {},
      registerFormData({ password: "😀".repeat(20) }),
    );

    expect(result.fieldErrors?.password).toBe("Password is too long");
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("sets pending signup and redirects to check-email on success", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: true,
      data: {
        id: "user-1",
        email: "ada@example.com",
        name: "Ada Lovelace",
        role: "CUSTOMER",
        emailVerified: false,
        selectedRestaurantId: null,
      },
    });

    await expect(
      register(
        {},
        makeFormData({
          name: "  Ada Lovelace  ",
          email: "  ada@example.com  ",
          password: "correct-horse-battery",
        }),
      ),
    ).rejects.toThrow("REDIRECT:/register/check-email");

    expect(mocks.apiFetch).toHaveBeenCalledWith("/api/auth/register", {
      method: "POST",
      body: {
        name: "Ada Lovelace",
        email: "ada@example.com",
        password: "correct-horse-battery",
      },
    });
    expect(mocks.setPendingSignup).toHaveBeenCalledWith("ada@example.com", 60);
    expect(mocks.redirect).toHaveBeenCalledWith("/register/check-email");
  });

  it("returns EMAIL_IN_USE on a 409", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 409,
      message: "Email already in use",
    });

    const result = await register({}, registerFormData());

    expect(result).toEqual({
      code: "EMAIL_IN_USE",
      message: "Email already in use",
      name: "Ada Lovelace",
      email: "ada@example.com",
    });
    expect(mocks.setPendingSignup).not.toHaveBeenCalled();
  });

  it("maps the first detail message per known field on a 400", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 400,
      message: "Validation failed",
      details: {
        email: ["Enter a valid email address", "extra"],
        password: ["Password is too long"],
        role: ["ignored"],
      },
    });

    const result = await register({}, registerFormData());

    expect(result.message).toBe("Validation failed");
    expect(result.name).toBe("Ada Lovelace");
    expect(result.email).toBe("ada@example.com");
    expect(result.fieldErrors).toEqual({
      email: "Enter a valid email address",
      password: "Password is too long",
    });
    expect(mocks.setPendingSignup).not.toHaveBeenCalled();
  });

  it("returns RATE_LIMITED with name and email", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many attempts",
      retryAfterSeconds: 120,
    });

    const result = await register({}, registerFormData());

    expect(result.code).toBe("RATE_LIMITED");
    expect(result.message).toBe("Too many attempts");
    expect(result.name).toBe("Ada Lovelace");
    expect(result.email).toBe("ada@example.com");
  });

  it("returns a generic failure on a 400 without details", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 400,
      message: "Validation failed",
    });

    const result = await register({}, registerFormData());

    expect(result.message).toBe("Validation failed");
    expect(result.name).toBe("Ada Lovelace");
    expect(result.email).toBe("ada@example.com");
    expect(result.fieldErrors).toBeUndefined();
  });
});

describe("forgotPassword action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns a field error without calling the API when the email is invalid", async () => {
    const result = await forgotPassword(
      {},
      makeFormData({ email: "not-an-email" }),
    );

    expect(result.email).toBe("not-an-email");
    expect(result.sent).toBeUndefined();
    expect(result.fieldErrors?.email).toBe("Enter a valid email address");
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("returns a field error without an email when the field is missing", async () => {
    const result = await forgotPassword({}, new FormData());

    expect(result.email).toBeUndefined();
    expect(result.fieldErrors?.email).toBe("Enter a valid email address");
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("returns sent with the trimmed email when the API succeeds", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: true,
      data: {
        message:
          "If an account exists for that email, a reset link has been sent",
      },
    });

    const result = await forgotPassword(
      {},
      makeFormData({ email: "  ada@example.com  " }),
    );

    expect(result).toEqual({ sent: true, email: "ada@example.com" });
    expect(mocks.apiFetch).toHaveBeenCalledWith("/api/auth/forgot-password", {
      method: "POST",
      body: { email: "ada@example.com" },
    });
  });

  it("still returns sent when the API returns a generic error", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 401,
      message: "Invalid email or password",
    });

    const result = await forgotPassword(
      {},
      makeFormData({ email: "ada@example.com" }),
    );

    expect(result).toEqual({ sent: true, email: "ada@example.com" });
  });

  it("returns RATE_LIMITED with the email", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many attempts",
      retryAfterSeconds: 120,
    });

    const result = await forgotPassword(
      {},
      makeFormData({ email: "ada@example.com" }),
    );

    expect(result).toEqual({
      code: "RATE_LIMITED",
      message: "Too many attempts",
      email: "ada@example.com",
    });
    expect(result.sent).toBeUndefined();
  });
});

describe("resetPassword action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.clearSession.mockResolvedValue(undefined);
    mocks.clearPendingLogin.mockResolvedValue(undefined);
    mocks.clearPendingSignup.mockResolvedValue(undefined);
  });

  it("returns a password field error without calling the API when the password is too short", async () => {
    const result = await resetPassword(
      {},
      resetFormData({ password: "short" }),
    );

    expect(result.fieldErrors?.password).toBe(
      "Password must be at least 8 characters",
    );
    expect(result.message).toBeUndefined();
    expect(mocks.apiFetch).not.toHaveBeenCalled();
    expect(mocks.clearSession).not.toHaveBeenCalled();
  });

  it("rejects a password over 72 bytes even when under 64 characters", async () => {
    const result = await resetPassword(
      {},
      resetFormData({ password: "😀".repeat(20) }),
    );

    expect(result.fieldErrors?.password).toBe("Password is too long");
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("returns a message without calling the API when the token is missing", async () => {
    const result = await resetPassword(
      {},
      makeFormData({ password: "correct-horse-battery" }),
    );

    expect(result.message).toBe("This reset link doesn't work.");
    expect(result.fieldErrors).toBeUndefined();
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("returns both errors when the token and password are missing", async () => {
    const result = await resetPassword({}, new FormData());

    expect(result.message).toBe("This reset link doesn't work.");
    expect(result.fieldErrors?.password).toBe(
      "Password must be at least 8 characters",
    );
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("clears the session and pending groups and returns done on success", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: true,
      data: { success: true },
    });

    const result = await resetPassword({}, resetFormData());

    expect(result).toEqual({ done: true });
    expect(mocks.apiFetch).toHaveBeenCalledWith("/api/auth/reset-password", {
      method: "POST",
      body: { token: "token-1", password: "correct-horse-battery" },
    });
    expect(mocks.clearSession).toHaveBeenCalledTimes(1);
    expect(mocks.clearPendingLogin).toHaveBeenCalledTimes(1);
    expect(mocks.clearPendingSignup).toHaveBeenCalledTimes(1);
  });

  it("returns INVALID_LINK on a 400 without details", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 400,
      message: "Reset link is invalid or expired",
    });

    const result = await resetPassword({}, resetFormData());

    expect(result).toEqual({
      code: "INVALID_LINK",
      message: "Reset link is invalid or expired",
    });
    expect(mocks.clearSession).not.toHaveBeenCalled();
    expect(mocks.clearPendingLogin).not.toHaveBeenCalled();
    expect(mocks.clearPendingSignup).not.toHaveBeenCalled();
  });

  it("returns the first password detail on a 400 with details", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 400,
      message: "Validation failed",
      details: {
        password: ["Password is too long", "extra"],
      },
    });

    const result = await resetPassword({}, resetFormData());

    expect(result).toEqual({
      fieldErrors: { password: "Password is too long" },
    });
    expect(mocks.clearSession).not.toHaveBeenCalled();
  });

  it("returns RATE_LIMITED", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many attempts",
      retryAfterSeconds: 120,
    });

    const result = await resetPassword({}, resetFormData());

    expect(result).toEqual({
      code: "RATE_LIMITED",
      message: "Too many attempts",
    });
    expect(mocks.clearSession).not.toHaveBeenCalled();
  });

  it("returns a generic failure on other errors", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 500,
      message: "Something went wrong",
    });

    const result = await resetPassword({}, resetFormData());

    expect(result.message).toBe("Something went wrong");
    expect(result.done).toBeUndefined();
    expect(mocks.clearSession).not.toHaveBeenCalled();
  });
});

describe("changePassword action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.redirect.mockImplementation((path: string) => {
      throw new Error(`REDIRECT:${path}`);
    });
    mocks.getRefreshToken.mockResolvedValue("refresh-1");
    mocks.getAccessToken.mockResolvedValue("access-1");
    mocks.clearSession.mockResolvedValue(undefined);
    mocks.clearPendingLogin.mockResolvedValue(undefined);
  });

  it("clears the session and redirects without calling the API when there is no refresh token", async () => {
    mocks.getRefreshToken.mockResolvedValue(undefined);

    await expect(changePassword({}, changePasswordFormData())).rejects.toThrow(
      "REDIRECT:/login?next=/account/password",
    );

    expect(mocks.apiFetch).not.toHaveBeenCalled();
    expect(mocks.clearSession).toHaveBeenCalledTimes(1);
    expect(mocks.clearPendingLogin).toHaveBeenCalledTimes(1);
    expect(mocks.redirect).toHaveBeenCalledWith(
      "/login?next=/account/password",
    );
  });

  it("clears the session and redirects without calling the API when there is no access token", async () => {
    mocks.getAccessToken.mockResolvedValue(undefined);

    await expect(changePassword({}, changePasswordFormData())).rejects.toThrow(
      "REDIRECT:/login?next=/account/password",
    );

    expect(mocks.apiFetch).not.toHaveBeenCalled();
    expect(mocks.clearSession).toHaveBeenCalledTimes(1);
    expect(mocks.clearPendingLogin).toHaveBeenCalledTimes(1);
  });

  it("returns done and sends the refresh token in the body with the access token on success", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: true,
      data: { success: true },
    });

    const result = await changePassword({}, changePasswordFormData());

    expect(result).toEqual({ done: true });
    expect(mocks.apiFetch).toHaveBeenCalledWith("/api/auth/change-password", {
      method: "POST",
      body: {
        currentPassword: "correct-horse-battery",
        newPassword: "new-horse-battery-staple",
        refreshToken: "refresh-1",
      },
      accessToken: "access-1",
    });
    expect(mocks.clearSession).not.toHaveBeenCalled();
    expect(mocks.clearPendingLogin).not.toHaveBeenCalled();
  });

  it("returns a current password field error for INVALID_CURRENT_PASSWORD", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 400,
      code: "INVALID_CURRENT_PASSWORD",
      message: "Current password is incorrect",
    });

    const result = await changePassword({}, changePasswordFormData());

    expect(result).toEqual({
      fieldErrors: { currentPassword: "That's not your current password." },
    });
    expect(mocks.clearSession).not.toHaveBeenCalled();
  });

  it("returns a new password field error for SAME_PASSWORD", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 400,
      code: "SAME_PASSWORD",
      message: "New password must differ from the current password",
    });

    const result = await changePassword({}, changePasswordFormData());

    expect(result).toEqual({
      fieldErrors: {
        newPassword: "Pick a password different from your current one.",
      },
    });
    expect(mocks.clearSession).not.toHaveBeenCalled();
  });

  it("clears the session and redirects for INVALID_REFRESH_TOKEN", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 400,
      code: "INVALID_REFRESH_TOKEN",
      message: "Session is no longer valid",
    });

    await expect(changePassword({}, changePasswordFormData())).rejects.toThrow(
      "REDIRECT:/login?next=/account/password",
    );

    expect(mocks.clearSession).toHaveBeenCalledTimes(1);
    expect(mocks.clearPendingLogin).toHaveBeenCalledTimes(1);
    expect(mocks.redirect).toHaveBeenCalledWith(
      "/login?next=/account/password",
    );
  });

  it("clears the session and redirects on a 401", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 401,
      message: "Invalid access token",
    });

    await expect(changePassword({}, changePasswordFormData())).rejects.toThrow(
      "REDIRECT:/login?next=/account/password",
    );

    expect(mocks.clearSession).toHaveBeenCalledTimes(1);
    expect(mocks.clearPendingLogin).toHaveBeenCalledTimes(1);
    expect(mocks.redirect).toHaveBeenCalledWith(
      "/login?next=/account/password",
    );
  });

  it("returns the first detail message per field on a 400 with details", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 400,
      message: "Validation failed",
      details: {
        currentPassword: ["Enter your current password", "extra"],
        newPassword: ["Password is too long"],
      },
    });

    const result = await changePassword({}, changePasswordFormData());

    expect(result).toEqual({
      fieldErrors: {
        currentPassword: "Enter your current password",
        newPassword: "Password is too long",
      },
    });
    expect(mocks.clearSession).not.toHaveBeenCalled();
  });

  it("passes through RATE_LIMITED", async () => {
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many attempts",
      retryAfterSeconds: 120,
    });

    const result = await changePassword({}, changePasswordFormData());

    expect(result).toEqual({
      code: "RATE_LIMITED",
      message: "Too many attempts",
    });
    expect(mocks.clearSession).not.toHaveBeenCalled();
  });

  it("returns a new password field error without calling the API when the new password is too short", async () => {
    const result = await changePassword(
      {},
      changePasswordFormData({ newPassword: "short" }),
    );

    expect(result.fieldErrors?.newPassword).toBe(
      "Password must be at least 8 characters",
    );
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("returns a new password field error without calling the API when the current password is missing", async () => {
    const result = await changePassword(
      {},
      changePasswordFormData({ currentPassword: "" }),
    );

    expect(result.fieldErrors?.currentPassword).toBe(
      "Enter your current password",
    );
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });

  it("rejects a new password over 72 bytes even when under 64 characters", async () => {
    const result = await changePassword(
      {},
      changePasswordFormData({ newPassword: "😀".repeat(20) }),
    );

    expect(result.fieldErrors?.newPassword).toBe("Password is too long");
    expect(mocks.apiFetch).not.toHaveBeenCalled();
  });
});

describe("logout action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.redirect.mockImplementation((path: string) => {
      throw new Error(`REDIRECT:${path}`);
    });
    mocks.clearSession.mockResolvedValue(undefined);
    mocks.clearPendingLogin.mockResolvedValue(undefined);
  });

  it("calls the API, then clears and redirects even when the API fails", async () => {
    mocks.getRefreshToken.mockResolvedValue("refresh-1");
    mocks.apiFetch.mockResolvedValue({
      ok: false,
      status: 500,
      message: "Something went wrong",
    });

    await expect(logout()).rejects.toThrow("REDIRECT:/login");

    expect(mocks.apiFetch).toHaveBeenCalledWith("/api/auth/logout", {
      method: "POST",
      body: { refreshToken: "refresh-1" },
    });
    expect(mocks.clearSession).toHaveBeenCalledTimes(1);
    expect(mocks.clearPendingLogin).toHaveBeenCalledTimes(1);
    expect(mocks.redirect).toHaveBeenCalledWith("/login");
  });

  it("skips the API without a refresh token but still clears and redirects", async () => {
    mocks.getRefreshToken.mockResolvedValue(undefined);

    await expect(logout()).rejects.toThrow("REDIRECT:/login");

    expect(mocks.apiFetch).not.toHaveBeenCalled();
    expect(mocks.clearSession).toHaveBeenCalledTimes(1);
    expect(mocks.clearPendingLogin).toHaveBeenCalledTimes(1);
    expect(mocks.redirect).toHaveBeenCalledWith("/login");
  });
});
