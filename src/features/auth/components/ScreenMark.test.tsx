import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ScreenMark } from "@/features/auth/components/ScreenMark";

describe("ScreenMark", () => {
  it("renders the check mark for ok", () => {
    const { container } = render(<ScreenMark kind="ok" />);

    expect(container.firstChild).toHaveClass("bg-[#DDEEDF]");
    expect(container.firstChild).toHaveClass("text-[#2E6B3F]");
    expect(container.querySelector("path")).toHaveAttribute(
      "d",
      "M5 12.5l4.5 4.5L19 7.5",
    );
  });

  it("renders the mail icon for mail", () => {
    const { container } = render(<ScreenMark kind="mail" />);

    expect(container.firstChild).toHaveClass("bg-[#FDF1D6]");
    expect(container.firstChild).toHaveClass("text-[#8A5A00]");
    expect(container.querySelector("rect")).toBeInTheDocument();
  });

  it("renders the alert icon for error", () => {
    const { container } = render(<ScreenMark kind="error" />);

    expect(container.firstChild).toHaveClass("bg-[#FBE3E0]");
    expect(container.firstChild).toHaveClass("text-[#B42318]");
    expect(container.querySelector("circle")).toBeInTheDocument();
  });
});
