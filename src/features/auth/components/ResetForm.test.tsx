import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  return { resetPassword: vi.fn() };
});

vi.mock("@/features/auth/actions", () => {
  return { resetPassword: mocks.resetPassword };
});

const { ResetForm } = await import("@/features/auth/components/ResetForm");

async function fillAndSubmit(password: string) {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText("New password"), password);
  await user.click(screen.getByRole("button", { name: "Save password" }));
}

describe("ResetForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.resetPassword.mockResolvedValue({});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the heading, hidden token, password field and submit button", () => {
    const { container } = render(<ResetForm token="token-1" />);

    expect(
      screen.getByRole("heading", { name: "Choose a new password" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "This logs you out on every device. You can log in again straight after.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("New password")).toBeInTheDocument();
    expect(screen.getByText("8 to 64 characters.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Save password" }),
    ).toBeInTheDocument();

    const tokenInput = container.querySelector<HTMLInputElement>(
      'input[name="token"]',
    );

    expect(tokenInput?.value).toBe("token-1");
  });

  it("shows the done screen on success", async () => {
    mocks.resetPassword.mockResolvedValue({ done: true });

    render(<ResetForm token="token-1" />);
    await fillAndSubmit("correct-horse-battery");

    expect(
      await screen.findByRole("heading", { name: "Password updated" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "You've been logged out everywhere. Log in with your new password.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
  });

  it("shows the invalid link screen", async () => {
    mocks.resetPassword.mockResolvedValue({
      code: "INVALID_LINK",
      message: "Reset link is invalid or expired",
    });

    render(<ResetForm token="token-1" />);
    await fillAndSubmit("correct-horse-battery");

    expect(
      await screen.findByRole("heading", {
        name: "This reset link doesn't work",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "It may have expired or been used already. Request a new one and use the latest email.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Request a new link" }),
    ).toHaveAttribute("href", "/forgot-password");
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
  });

  it("shows the password field error", async () => {
    mocks.resetPassword.mockResolvedValue({
      fieldErrors: { password: "Password is too long" },
    });

    render(<ResetForm token="token-1" />);
    await fillAndSubmit("correct-horse-battery");

    expect(await screen.findByText("Password is too long")).toBeInTheDocument();
    expect(screen.getByLabelText("New password")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("shows the rate limited alert", async () => {
    mocks.resetPassword.mockResolvedValue({
      code: "RATE_LIMITED",
      message: "Too many attempts",
    });

    render(<ResetForm token="token-1" />);
    await fillAndSubmit("correct-horse-battery");

    expect(await screen.findByText("Too many attempts")).toBeInTheDocument();
    expect(
      screen.getByText("Please wait a bit and try again."),
    ).toBeInTheDocument();
  });

  it("shows a generic error message", async () => {
    mocks.resetPassword.mockResolvedValue({
      code: "INTERNAL_ERROR",
      message: "Something went wrong. Please try again.",
    });

    render(<ResetForm token="token-1" />);
    await fillAndSubmit("correct-horse-battery");

    expect(
      await screen.findByText("Something went wrong. Please try again."),
    ).toBeInTheDocument();
  });

  it("shows the waking up alert after 5 seconds of pending", () => {
    vi.useFakeTimers();
    mocks.resetPassword.mockImplementation(() => {
      return new Promise(() => {
        return undefined;
      });
    });

    const { container } = render(<ResetForm token="token-1" />);

    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "correct-horse-battery" },
    });

    const form = container.querySelector("form");

    if (!form) {
      throw new Error("form missing");
    }

    fireEvent.submit(form);

    expect(screen.queryByText("Waking the server up")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Saving/ })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.getByText("Waking the server up")).toBeInTheDocument();
    expect(
      screen.getByText(/first request after a quiet spell/),
    ).toBeInTheDocument();
  });
});
