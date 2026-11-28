import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

describe("cn", () => {
  it("merges conflicting Tailwind classes", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });

  it("drops falsy values", () => {
    const extra = (enabled: boolean) => enabled && "b";

    expect(cn("a", extra(false), undefined)).toBe("a");
  });
});
