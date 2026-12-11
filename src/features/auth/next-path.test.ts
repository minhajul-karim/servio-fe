import { describe, expect, it } from "vitest";

import { isSafeNext } from "@/features/auth/next-path";

describe("isSafeNext", () => {
  it("accepts same-site paths", () => {
    expect(isSafeNext("/menu")).toBe(true);
    expect(isSafeNext("/")).toBe(true);
    expect(isSafeNext("/orders/123?tab=done")).toBe(true);
  });

  it("rejects protocol-relative and absolute URLs", () => {
    expect(isSafeNext("//evil.com")).toBe(false);
    expect(isSafeNext("https://evil.com")).toBe(false);
    expect(isSafeNext("http://evil.com/menu")).toBe(false);
  });

  it("rejects empty and non-string values", () => {
    expect(isSafeNext("")).toBe(false);
    expect(isSafeNext(undefined)).toBe(false);
    expect(isSafeNext(null)).toBe(false);
    expect(isSafeNext(123)).toBe(false);
    expect(isSafeNext({})).toBe(false);
  });

  it("rejects backslashes and relative paths", () => {
    expect(isSafeNext("/\\evil")).toBe(false);
    expect(isSafeNext("/menu\\evil")).toBe(false);
    expect(isSafeNext("menu")).toBe(false);
    expect(isSafeNext("\\evil.com")).toBe(false);
  });
});
