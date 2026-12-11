import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  return {
    verifyOtp: vi.fn(),
    resendOtp: vi.fn(),
  };
});

vi.mock("@/features/auth/actions", () => {
  return {
    verifyOtp: mocks.verifyOtp,
    resendOtp: mocks.resendOtp,
  };
});

const { OtpForm } = await import("@/features/auth/components/OtpForm");

async function typeCode(code: string) {
  const user = userEvent.setup();

  await user.click(screen.getByLabelText("Digit 1"));
  await user.keyboard(code);
}

describe("OtpForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.verifyOtp.mockResolvedValue({});
    mocks.resendOtp.mockResolvedValue({});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the code boxes, remember me, verify and the email hidden field", () => {
    const { container } = render(
      <OtpForm
        email="ada@example.com"
        resendAt={Date.now() - 1000}
        nextPath="/menu"
      />,
    );

    expect(screen.getByLabelText("Digit 1")).toBeInTheDocument();
    expect(screen.getByLabelText("Digit 6")).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: /Keep me logged in/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Verify" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Use a different email" }),
    ).toHaveAttribute("href", "/login");
    expect(container.querySelector('input[name="email"]')).toHaveValue(
      "ada@example.com",
    );
    expect(container.querySelector('input[name="next"]')).toHaveValue("/menu");
    expect(screen.getByRole("button", { name: "Resend code" })).toBeEnabled();
  });

  it("does not nest the resend form inside the verify form", () => {
    const { container } = render(
      <OtpForm email="ada@example.com" resendAt={Date.now() - 1000} />,
    );

    const verifyButton = screen.getByRole("button", { name: "Verify" });
    const resendButton = screen.getByRole("button", { name: "Resend code" });
    const verifyForm = verifyButton.closest("form");
    const resendForm = resendButton.closest("form");

    expect(container.querySelectorAll("form form")).toHaveLength(0);
    expect(verifyForm).not.toBeNull();
    expect(resendForm).not.toBeNull();
    expect(verifyForm).not.toBe(resendForm);
    expect(verifyForm?.contains(resendButton)).toBe(false);
  });

  it("disables resend during the countdown and enables it afterwards", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

    render(<OtpForm email="ada@example.com" resendAt={Date.now() + 60000} />);

    expect(
      screen.getByRole("button", { name: "Resend code in 1:00" }),
    ).toBeDisabled();

    act(() => {
      vi.advanceTimersByTime(30000);
    });

    expect(
      screen.getByRole("button", { name: "Resend code in 0:30" }),
    ).toBeDisabled();

    act(() => {
      vi.advanceTimersByTime(30000);
    });

    expect(screen.getByRole("button", { name: "Resend code" })).toBeEnabled();
  });

  it("shows the wrong code message after a failed verify", async () => {
    mocks.verifyOtp.mockResolvedValue({
      code: "INVALID_CODE",
      message: "Invalid code",
    });

    render(<OtpForm email="ada@example.com" resendAt={Date.now() - 1000} />);
    await typeCode("123456");

    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Verify" }));

    expect(
      await screen.findByText(
        "That code isn't right. Check the email and try again.",
      ),
    ).toBeInTheDocument();
    expect(mocks.verifyOtp).toHaveBeenCalledTimes(1);
  });

  it("locks verify after 5 wrong codes", async () => {
    mocks.verifyOtp.mockResolvedValue({ message: "Invalid code" });

    render(<OtpForm email="ada@example.com" resendAt={Date.now() - 1000} />);
    await typeCode("123456");

    const user = userEvent.setup();

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await user.click(screen.getByRole("button", { name: "Verify" }));

      await waitFor(() => {
        expect(mocks.verifyOtp).toHaveBeenCalledTimes(attempt);
      });
    }

    expect(await screen.findByText("Too many wrong codes")).toBeInTheDocument();
    expect(
      screen.getByText(/logging in is paused for 15 minutes/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Verify" })).toBeDisabled();
  });

  it("starts a new countdown after a successful resend", async () => {
    mocks.resendOtp.mockResolvedValue({ resendAfterSeconds: 60 });

    render(<OtpForm email="ada@example.com" resendAt={Date.now() - 1000} />);

    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Resend code" }));

    await waitFor(() => {
      expect(mocks.resendOtp).toHaveBeenCalledTimes(1);
    });
    expect(
      await screen.findByRole("button", {
        name: /Resend code in 0:5\d|Resend code in 1:00/,
      }),
    ).toBeDisabled();
  });

  it("extends the countdown when resend is too soon", async () => {
    mocks.resendOtp.mockResolvedValue({
      code: "RESEND_TOO_SOON",
      message: "Please wait",
    });

    render(<OtpForm email="ada@example.com" resendAt={Date.now() - 1000} />);

    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Resend code" }));

    await waitFor(() => {
      expect(mocks.resendOtp).toHaveBeenCalledTimes(1);
    });
    expect(
      await screen.findByRole("button", { name: /Resend code in/ }),
    ).toBeDisabled();
  });
});
