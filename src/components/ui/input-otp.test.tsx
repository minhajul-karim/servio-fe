import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { OtpInput } from "@/components/ui/input-otp";

function OtpHarness() {
  const [value, setValue] = useState("");

  return <OtpInput value={value} onChange={setValue} name="otp" />;
}

describe("OtpInput", () => {
  it("advances focus as digits are typed", async () => {
    const user = userEvent.setup();
    const { container } = render(<OtpHarness />);

    await user.click(screen.getByLabelText("Digit 1"));
    await user.keyboard("12");

    expect(container.querySelector('input[name="otp"]')).toHaveValue("12");
    expect(screen.getByLabelText("Digit 3")).toHaveFocus();
  });

  it("moves back and clears the previous digit on Backspace", async () => {
    const user = userEvent.setup();
    const { container } = render(<OtpHarness />);

    await user.click(screen.getByLabelText("Digit 1"));
    await user.keyboard("12");
    await user.keyboard("{Backspace}");

    expect(container.querySelector('input[name="otp"]')).toHaveValue("1");
    expect(screen.getByLabelText("Digit 2")).toHaveFocus();
  });

  it("fills boxes from pasted digits", () => {
    const onChange = vi.fn();

    const { container } = render(
      <OtpInput value="" onChange={onChange} name="otp" />,
    );

    fireEvent.paste(screen.getByLabelText("Digit 1"), {
      clipboardData: { getData: () => "123456" },
    });

    expect(onChange).toHaveBeenCalledWith("123456");
    expect(container.querySelector('input[name="otp"]')).toHaveValue("");
  });

  it("shows each digit in its box and keeps the full value hidden", () => {
    const { container } = render(
      <OtpInput value="123" onChange={vi.fn()} name="otp" />,
    );

    expect(screen.getByLabelText("Digit 1")).toHaveValue("1");
    expect(screen.getByLabelText("Digit 2")).toHaveValue("2");
    expect(screen.getByLabelText("Digit 3")).toHaveValue("3");
    expect(container.querySelector('input[name="otp"]')).toHaveValue("123");
  });

  it("omits the hidden input when no name is given", () => {
    const { container } = render(<OtpInput value="123" onChange={vi.fn()} />);

    expect(container.querySelector('input[name="otp"]')).toBeNull();
  });
});
