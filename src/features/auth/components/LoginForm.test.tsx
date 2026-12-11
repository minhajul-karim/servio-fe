import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  return {
    login: vi.fn(),
    resendVerification: vi.fn(),
  };
});

vi.mock("@/features/auth/actions", () => {
  return {
    login: mocks.login,
    resendVerification: mocks.resendVerification,
  };
});

const { LoginForm } = await import("@/features/auth/components/LoginForm");

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Log in" }));
}

describe("LoginForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.login.mockResolvedValue({});
    mocks.resendVerification.mockResolvedValue({});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the email and password fields, forgot link and footer", async () => {
    const user = userEvent.setup();

    render(<LoginForm nextPath="/menu" />);

    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Forgot password?" }),
    ).toHaveAttribute("href", "/forgot-password");
    expect(
      screen.getByRole("link", { name: "Create an account" }),
    ).toHaveAttribute("href", "/register");
    const passwordInput = screen.getByLabelText("Password");

    expect(passwordInput).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Show" }));

    expect(passwordInput).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide" })).toBeInTheDocument();
  });

  it("shows the invalid email or password alert returned by the action", async () => {
    mocks.login.mockResolvedValue({
      message: "Invalid email or password",
      email: "ada@example.com",
    });

    render(<LoginForm />);
    await fillAndSubmit("ada@example.com", "correct-horse");

    expect(
      await screen.findByText("Invalid email or password"),
    ).toBeInTheDocument();
  });

  it("shows field errors returned by the action", async () => {
    mocks.login.mockResolvedValue({
      email: "nope",
      fieldErrors: {
        email: "Enter a valid email address",
        password: "Enter your password",
      },
    });

    render(<LoginForm />);
    await fillAndSubmit("ada@example.com", "x");

    expect(
      await screen.findByText("Enter a valid email address"),
    ).toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("shows how many minutes OTP_LOCKED lasts", async () => {
    mocks.login.mockResolvedValue({
      code: "OTP_LOCKED",
      message: "Too many wrong codes",
      retryAfterSeconds: 840,
      email: "ada@example.com",
    });

    render(<LoginForm />);
    await fillAndSubmit("ada@example.com", "correct-horse");

    expect(
      await screen.findByText(/Try again in 14 minutes/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Reset your password" }),
    ).toHaveAttribute("href", "/forgot-password");
  });

  it("shows RATE_LIMITED copy", async () => {
    mocks.login.mockResolvedValue({
      code: "RATE_LIMITED",
      message: "Too many attempts",
      email: "ada@example.com",
    });

    render(<LoginForm />);
    await fillAndSubmit("ada@example.com", "correct-horse");

    expect(await screen.findByText("Too many attempts")).toBeInTheDocument();
    expect(
      screen.getByText("Please wait a bit and try again."),
    ).toBeInTheDocument();
  });

  it("keeps the password and says Try again when the code email fails", async () => {
    mocks.login.mockResolvedValue({
      code: "EMAIL_SEND_FAILED",
      message: "Could not send email",
      email: "ada@example.com",
      password: "correct-horse",
    });

    render(<LoginForm />);
    await fillAndSubmit("ada@example.com", "correct-horse");

    expect(
      await screen.findByText("We couldn't send your code"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Try again" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveValue("correct-horse");
  });

  it("offers to resend the verification email when unverified", async () => {
    const user = userEvent.setup();

    mocks.login.mockResolvedValue({
      code: "EMAIL_NOT_VERIFIED",
      message: "Email not verified",
      email: "ada@example.com",
    });
    mocks.resendVerification.mockResolvedValue({
      message:
        "If that account exists and is unverified, a new verification link has been sent.",
    });

    render(<LoginForm />);
    await fillAndSubmit("ada@example.com", "correct-horse");

    expect(
      await screen.findByText("Verify your email first"),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Resend verification email" }),
    );

    expect(
      await screen.findByText(
        "If that account exists and is unverified, a new verification link has been sent.",
      ),
    ).toBeInTheDocument();
    expect(mocks.resendVerification).toHaveBeenCalledTimes(1);
  });

  it("shows the rate limited message inside the resend verification form", async () => {
    const user = userEvent.setup();

    mocks.login.mockResolvedValue({
      code: "EMAIL_NOT_VERIFIED",
      message: "Email not verified",
      email: "ada@example.com",
    });
    mocks.resendVerification.mockResolvedValue({
      code: "RATE_LIMITED",
      message: "Too many attempts. Please wait.",
    });

    render(<LoginForm />);
    await fillAndSubmit("ada@example.com", "correct-horse");

    await screen.findByText("Verify your email first");
    await user.click(
      screen.getByRole("button", { name: "Resend verification email" }),
    );

    expect(
      await screen.findByText("Too many attempts. Please wait."),
    ).toBeInTheDocument();
  });

  it("shows the waking up alert after 5 seconds of pending", () => {
    vi.useFakeTimers();
    mocks.login.mockImplementation(() => {
      return new Promise(() => {
        return undefined;
      });
    });

    const { container } = render(<LoginForm />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ada@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "correct-horse" },
    });

    const form = container.querySelector("form");

    if (!form) {
      throw new Error("form missing");
    }

    fireEvent.submit(form);

    expect(screen.queryByText("Waking the server up")).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.getByText("Waking the server up")).toBeInTheDocument();
    expect(
      screen.getByText(/first request after a quiet spell/),
    ).toBeInTheDocument();
  });
});
