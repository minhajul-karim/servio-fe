import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  return {
    logout: vi.fn(),
  };
});

vi.mock("@/features/auth/actions", () => {
  return {
    logout: mocks.logout,
  };
});

const { UserTopBar } = await import("@/features/auth/components/UserTopBar");

describe("UserTopBar", () => {
  it("shows the user name, initials avatar and a Log out button", () => {
    render(<UserTopBar user={{ name: "Ada Lovelace" }} />);

    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("AL")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /servio/ })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("uses a single initial for a one-word name", () => {
    render(<UserTopBar user={{ name: "Ada" }} />);

    expect(screen.getByText("A")).toBeInTheDocument();
  });
});
