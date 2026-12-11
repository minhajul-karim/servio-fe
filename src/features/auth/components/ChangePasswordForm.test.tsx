import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  return { changePassword: vi.fn() };
});

vi.mock("@/features/auth/actions", () => {
  return { changePassword: mocks.changePassword };
});

const { ChangePasswordForm } =
  await import("@/features/auth/components/ChangePasswordForm");

async function fillAndSubmit() {
  const user = userEvent.setup();

  await user.type(
    screen.getByLabelText("Current password"),
    "correct-horse-battery",
  );
  await user.type(
    screen.getByLabelText("New password"),
    "new-horse-battery-staple",
  );
  await user.click(screen.getByRole("button", { name: "Update password" }));
}

describe("ChangePasswordForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.changePassword.mockResolvedValue({});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the heading, subtext, password fields and submit button", () => {
    render(<ChangePasswordForm />);

    expect(
      screen.getByRole("heading", { name: "Change password" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "You'll stay logged in here. Every other device will be logged out.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Current password")).toBeInTheDocument();
    expect(screen.getByLabelText("New password")).toBeInTheDocument();
    expect(screen.getByText("8 to 64 characters.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Update password" }),
    ).toBeInTheDocument();
  });

  it("shows the current password field error", async () => {
    mocks.changePassword.mockResolvedValue({
      fieldErrors: { currentPassword: "That's not your current password." },
    });

    render(<ChangePasswordForm />);
    await fillAndSubmit();

    expect(
      await screen.findByText("That's not your current password."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Current password")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("shows the new password field error", async () => {
    mocks.changePassword.mockResolvedValue({
      fieldErrors: {
        newPassword: "Pick a password different from your current one.",
      },
    });

    render(<ChangePasswordForm />);
    await fillAndSubmit();

    expect(
      await screen.findByText(
        "Pick a password different from your current one.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("New password")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("shows the done alert and keeps the form visible on success", async () => {
    mocks.changePassword.mockResolvedValue({ done: true });

    render(<ChangePasswordForm />);
    await fillAndSubmit();

    expect(await screen.findByText("Password updated")).toBeInTheDocument();
    expect(
      screen.getByText("Every other device has been logged out."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Current password")).toBeInTheDocument();
    expect(screen.getByLabelText("New password")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Update password" }),
    ).toBeInTheDocument();
  });

  it("shows the waking up alert after 5 seconds of pending", () => {
    vi.useFakeTimers();
    mocks.changePassword.mockImplementation(() => {
      return new Promise(() => {
        return undefined;
      });
    });

    const { container } = render(<ChangePasswordForm />);

    fireEvent.change(screen.getByLabelText("Current password"), {
      target: { value: "correct-horse-battery" },
    });
    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "new-horse-battery-staple" },
    });

    const form = container.querySelector("form");

    if (!form) {
      throw new Error("form missing");
    }

    fireEvent.submit(form);

    expect(screen.queryByText("Waking the server up")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Updating password/ }),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.getByText("Waking the server up")).toBeInTheDocument();
    expect(
      screen.getByText(/first request after a quiet spell/),
    ).toBeInTheDocument();
  });
});
