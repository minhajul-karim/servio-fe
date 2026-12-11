import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  return { register: vi.fn() };
});

vi.mock("@/features/auth/actions", () => {
  return { register: mocks.register };
});

const { RegisterForm } =
  await import("@/features/auth/components/RegisterForm");

async function fillAndSubmit(name: string, email: string, password: string) {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText("Name"), name);
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Create account" }));
}

describe("RegisterForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.register.mockResolvedValue({});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the name, email and password fields and the footer", () => {
    render(<RegisterForm />);

    expect(screen.getByLabelText("Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByText("8 to 64 characters.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create account" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("shows the email already in use alert with a log in link", async () => {
    mocks.register.mockResolvedValue({
      code: "EMAIL_IN_USE",
      message: "Email already in use",
      name: "Ada Lovelace",
      email: "ada@example.com",
    });

    render(<RegisterForm />);
    await fillAndSubmit("Ada Lovelace", "ada@example.com", "correct-horse");

    expect(
      await screen.findByText("That email already has an account"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Log in instead, or use a different email."),
    ).toBeInTheDocument();
    const loginLinks = screen.getAllByRole("link", { name: "Log in" });

    expect(loginLinks.length).toBeGreaterThan(1);
    expect(loginLinks[0]).toHaveAttribute("href", "/login");
  });

  it("shows the password field error returned by the action", async () => {
    mocks.register.mockResolvedValue({
      name: "Ada Lovelace",
      email: "ada@example.com",
      fieldErrors: { password: "Password is too long" },
    });

    render(<RegisterForm />);
    await fillAndSubmit("Ada Lovelace", "ada@example.com", "x");

    expect(await screen.findByText("Password is too long")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("shows rate limited copy", async () => {
    mocks.register.mockResolvedValue({
      code: "RATE_LIMITED",
      message: "Too many attempts",
      name: "Ada Lovelace",
      email: "ada@example.com",
    });

    render(<RegisterForm />);
    await fillAndSubmit("Ada Lovelace", "ada@example.com", "correct-horse");

    expect(await screen.findByText("Too many attempts")).toBeInTheDocument();
    expect(
      screen.getByText("Please wait a bit and try again."),
    ).toBeInTheDocument();
  });

  it("shows a generic error message", async () => {
    mocks.register.mockResolvedValue({
      code: "INTERNAL_ERROR",
      message: "Something went wrong. Please try again.",
      name: "Ada Lovelace",
      email: "ada@example.com",
    });

    render(<RegisterForm />);
    await fillAndSubmit("Ada Lovelace", "ada@example.com", "correct-horse");

    expect(
      await screen.findByText("Something went wrong. Please try again."),
    ).toBeInTheDocument();
  });

  it("disables the submit button while pending", async () => {
    mocks.register.mockImplementation(() => {
      return new Promise(() => {
        return undefined;
      });
    });

    render(<RegisterForm />);
    await fillAndSubmit("Ada Lovelace", "ada@example.com", "correct-horse");

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Creating account/ }),
      ).toBeDisabled();
    });
  });

  it("shows the waking up alert after 5 seconds of pending", () => {
    vi.useFakeTimers();
    mocks.register.mockImplementation(() => {
      return new Promise(() => {
        return undefined;
      });
    });

    const { container } = render(<RegisterForm />);

    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Ada Lovelace" },
    });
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
