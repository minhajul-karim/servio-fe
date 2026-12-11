import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  return { resendVerification: vi.fn() };
});

vi.mock("@/features/auth/actions", () => {
  return { resendVerification: mocks.resendVerification };
});

const { ResendVerificationForm } =
  await import("@/features/auth/components/ResendVerificationForm");

describe("ResendVerificationForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.resendVerification.mockResolvedValue({});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the resend button and the hidden email field", () => {
    const { container } = render(
      <ResendVerificationForm email="ada@example.com" />,
    );

    expect(
      screen.getByRole("button", { name: "Resend verification email" }),
    ).toBeEnabled();
    expect(container.querySelector('input[name="email"]')).toHaveValue(
      "ada@example.com",
    );
  });

  it("shows the success message and starts the countdown after a resend", async () => {
    const user = userEvent.setup();

    mocks.resendVerification.mockResolvedValue({
      message: "A new verification link has been sent.",
      resendAfterSeconds: 60,
    });

    render(<ResendVerificationForm email="ada@example.com" />);

    await user.click(
      screen.getByRole("button", { name: "Resend verification email" }),
    );

    expect(
      await screen.findByText("A new verification link has been sent."),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("button", {
        name: /Resend in 0:5\d|Resend in 1:00/,
      }),
    ).toBeDisabled();
    expect(mocks.resendVerification).toHaveBeenCalledTimes(1);
  });

  it("shows an error alert when resending is rate limited", async () => {
    const user = userEvent.setup();

    mocks.resendVerification.mockResolvedValue({
      code: "RATE_LIMITED",
      message: "Too many attempts. Please wait.",
    });

    render(<ResendVerificationForm email="ada@example.com" />);

    await user.click(
      screen.getByRole("button", { name: "Resend verification email" }),
    );

    expect(
      await screen.findByText("Too many attempts. Please wait."),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("seeds the countdown from resendAt and enables the button afterwards", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

    render(
      <ResendVerificationForm
        email="ada@example.com"
        resendAt={Date.now() + 60000}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Resend in 1:00" }),
    ).toBeDisabled();

    act(() => {
      vi.advanceTimersByTime(30000);
    });

    expect(
      screen.getByRole("button", { name: "Resend in 0:30" }),
    ).toBeDisabled();

    act(() => {
      vi.advanceTimersByTime(30000);
    });

    expect(
      screen.getByRole("button", { name: "Resend verification email" }),
    ).toBeEnabled();
  });
});
