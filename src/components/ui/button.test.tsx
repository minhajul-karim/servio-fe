import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "@/components/ui/button";

describe("Button", () => {
  it("calls onClick when clicked", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();

    render(<Button onClick={onClick}>Log in</Button>);
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
