/**
 * Shared Canvas 2D performance utilities for the 5 native Arcade games.
 * Keeps mobile fill-rate within a 2018-era GPU frame budget (< 8ms) and caches
 * media-query state outside 60fps requestAnimationFrame loops.
 */

export { observeReducedMotion } from "@/core/utils/responsive";

const MOBILE_MAX_DPR = 1.25;
const DESKTOP_MAX_DPR = 1.5;

/**
 * Returns true when running on a touch-primary or compact (< 1024px) viewport.
 */
export function isCoarseOrNarrowViewport(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  const isCoarse = Boolean(window.matchMedia?.("(pointer: coarse)").matches);
  const width = typeof window.innerWidth === "number" ? window.innerWidth : 1024;
  return isCoarse || width < 1024;
}

/**
 * Computes a device-aware Canvas backing-store pixel ratio.
 * Prevents 2x/3x mobile phones (4x–9x fill rate) from stalling mid-frame while
 * preserving crisp typography on desktop displays.
 */
export function getArcadePixelRatio(): number {
  if (typeof window === "undefined") {
    return 1;
  }
  const raw = typeof window.devicePixelRatio === "number" && window.devicePixelRatio > 0
    ? window.devicePixelRatio
    : 1;
  const cap = isCoarseOrNarrowViewport() ? MOBILE_MAX_DPR : DESKTOP_MAX_DPR;
  return Math.max(1, Math.min(raw, cap));
}

/**
 * Allocates an offscreen 2D canvas buffer for pre-rendered static layers or sprites.
 */
export function createOffscreenCanvas(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") {
    return null;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}
