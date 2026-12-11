import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDelayedFlag } from "@/features/auth/useDelayedFlag";

describe("useDelayedFlag", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("is false before the delay and true after it", () => {
    const { result, rerender } = renderHook(
      ({ active, delayMs }) => {
        return useDelayedFlag(active, delayMs);
      },
      { initialProps: { active: true, delayMs: 5000 } },
    );

    expect(result.current).toBe(false);

    act(() => {
      vi.advanceTimersByTime(4999);
    });

    expect(result.current).toBe(false);

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(result.current).toBe(true);

    rerender({ active: true, delayMs: 5000 });

    expect(result.current).toBe(true);
  });

  it("resets when active becomes false and needs the full delay again", () => {
    const { result, rerender } = renderHook(
      ({ active }) => {
        return useDelayedFlag(active, 5000);
      },
      { initialProps: { active: true } },
    );

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(result.current).toBe(true);

    rerender({ active: false });

    expect(result.current).toBe(false);

    rerender({ active: true });

    expect(result.current).toBe(false);

    act(() => {
      vi.advanceTimersByTime(4999);
    });

    expect(result.current).toBe(false);

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(result.current).toBe(true);
  });

  it("stays false when active is false from the start", () => {
    const { result } = renderHook(() => {
      return useDelayedFlag(false, 5000);
    });

    act(() => {
      vi.advanceTimersByTime(10000);
    });

    expect(result.current).toBe(false);
  });

  it("clears the timer on toggle and on unmount", () => {
    const clearSpy = vi.spyOn(globalThis, "clearTimeout");

    const { result, rerender, unmount } = renderHook(
      ({ active }) => {
        return useDelayedFlag(active, 5000);
      },
      { initialProps: { active: true } },
    );

    rerender({ active: false });

    expect(clearSpy).toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(10000);
    });

    expect(result.current).toBe(false);

    rerender({ active: true });

    clearSpy.mockClear();
    unmount();

    expect(clearSpy).toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(10000);
    });
  });

  it("uses the given delay", () => {
    const { result } = renderHook(() => {
      return useDelayedFlag(true, 1000);
    });

    act(() => {
      vi.advanceTimersByTime(999);
    });

    expect(result.current).toBe(false);

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(result.current).toBe(true);
  });
});
