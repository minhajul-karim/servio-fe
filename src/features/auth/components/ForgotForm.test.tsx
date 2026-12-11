import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  return { forgotPassword: vi.fn() };
});

vi.mock("@/features/auth/actions", () => {
  return { forgotPassword: mocks.forgotPassword };
});

const { ForgotForm } = await import("@/features/auth/components/ForgotForm");

async function fillAndSubmit(email: string) {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText("Email"), email);
  await user.click(screen.getByRole("button", { name: "Send reset link" }));
}

describe("ForgotForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.forgotPassword.mockResolvedValue({});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the heading, email field, submit button and footer", () => {
    render(<ForgotForm />);

    expect(
      screen.getByRole("heading", { name: "Reset your password" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Enter your account email and we'll send you a reset link.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Send reset link" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("shows the sent screen with the email on success", async () => {
    mocks.forgotPassword.mockResolvedValue({
      sent: true,
      email: "ada@example.com",
    });

    render(<ForgotForm />);
    await fillAndSubmit("ada@example.com");

    expect(
      await screen.findByRole("heading", { name: "Check your inbox" }),
    ).toBeInTheDocument();
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    expect(
      screen.getByText(/we've sent a link to reset the password/),
    ).toBeInTheDocument();
    expect(screen.getByText(/It may land in spam/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to log in" }),
    ).toHaveAttribute("href", "/login");
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();
  });

  it("shows the rate limited alert", async () => {
    mocks.forgotPassword.mockResolvedValue({
      code: "RATE_LIMITED",
      message: "Too many attempts",
      email: "ada@example.com",
    });

    render(<ForgotForm />);
    await fillAndSubmit("ada@example.com");

    expect(await screen.findByText("Too many attempts")).toBeInTheDocument();
    expect(
      screen.getByText("Please wait a bit and try again."),
    ).toBeInTheDocument();
  });

  it("shows the email field error", async () => {
    mocks.forgotPassword.mockResolvedValue({
      email: "nope",
      fieldErrors: { email: "Enter a valid email address" },
    });

    render(<ForgotForm />);
    await fillAndSubmit("ada@example.com");

    expect(
      await screen.findByText("Enter a valid email address"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("shows the waking up alert after 5 seconds of pending", () => {
    vi.useFakeTimers();
    mocks.forgotPassword.mockImplementation(() => {
      return new Promise(() => {
        return undefined;
      });
    });

    const { container } = render(<ForgotForm />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ada@example.com" },
    });

    const form = container.querySelector("form");

    if (!form) {
      throw new Error("form missing");
    }

    fireEvent.submit(form);

    expect(screen.queryByText("Waking the server up")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sending/ })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.getByText("Waking the server up")).toBeInTheDocument();
    expect(
      screen.getByText(/first request after a quiet spell/),
    ).toBeInTheDocument();
  });
});
