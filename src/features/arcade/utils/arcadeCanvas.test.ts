import { afterEach, describe, expect, it, vi } from "vitest";
import { getArcadePixelRatio, observeReducedMotion } from "./arcadeCanvas";

describe("arcadeCanvas utilities", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("caps DPR to 1.25 on mobile/coarse-pointer viewports even on 3x screens", () => {
    vi.stubGlobal("window", {
      devicePixelRatio: 3,
      innerWidth: 375,
      matchMedia: (query: string) => ({
        matches: query === "(pointer: coarse)",
      }),
    });

    expect(getArcadePixelRatio()).toBe(1.25);
  });

  it("preserves DPR=1 on 1x devices and caps desktop DPR at 1.5", () => {
    vi.stubGlobal("window", {
      devicePixelRatio: 1,
      innerWidth: 360,
      matchMedia: () => ({ matches: true }),
    });
    expect(getArcadePixelRatio()).toBe(1);

    vi.stubGlobal("window", {
      devicePixelRatio: 2,
      innerWidth: 1440,
      matchMedia: () => ({ matches: false }),
    });
    expect(getArcadePixelRatio()).toBe(1.5);
  });

  it("observes prefers-reduced-motion changes and cleans up listener", () => {
    const addEventListener = vi.fn<
      (event: string, fn: (event: MediaQueryListEvent) => void) => void
    >();
    const removeEventListener = vi.fn();

    vi.stubGlobal("window", {
      matchMedia: () => ({
        matches: false,
        addEventListener,
        removeEventListener,
      }),
    });

    const values: boolean[] = [];
    const cleanup = observeReducedMotion((reduced) => values.push(reduced));

    expect(values).toEqual([false]);
    expect(addEventListener).toHaveBeenCalledTimes(1);
    const registeredListener = addEventListener.mock.calls[0]?.[1];
    registeredListener?.({ matches: true } as MediaQueryListEvent);
    expect(values).toEqual([false, true]);

    cleanup();
    expect(removeEventListener).toHaveBeenCalledTimes(1);
  });
});
