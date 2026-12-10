// Small entrance animations. All of them are skipped when the user prefers reduced motion.

export const FILTER_RESULTS_MS = 160;
export const ADD_STEP_MS = 200;
export const COUNTDOWN_NUMBER_MS = 220;
export const BREW_STEP_MS = 240;
export const BREW_STEP_STAGGER_MS = 35;
const EASE_OUT = 'cubic-bezier(.22,1,.36,1)';
const SETTLED = { opacity: 1, transform: 'translateY(0)' };

/** @returns {boolean} */
export function prefersReducedMotion() {
  return Boolean(globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/**
 * Fades an element in while it slides up from `offsetPx` below its place.
 * @param {Element | null | undefined} element
 * @param {{ fromOpacity: number, offsetPx: number, durationMs: number, delayMs?: number }} options
 */
export function slideUpIn(element, { fromOpacity, offsetPx, durationMs, delayMs = 0 }) {
  if (prefersReducedMotion()) return;
  const start = { opacity: fromOpacity, transform: `translateY(${offsetPx}px)` };
  element?.animate?.([start, SETTLED], { duration: durationMs, delay: delayMs, easing: EASE_OUT });
}

/** Scales an element up into place, as the countdown number does. @param {Element | null | undefined} element @param {number} durationMs */
export function popIn(element, durationMs) {
  if (prefersReducedMotion()) return;
  element?.animate?.(
    [{ opacity: 0.72, transform: 'scale(0.9)' }, { opacity: 1, transform: 'scale(1)' }],
    { duration: durationMs, easing: EASE_OUT },
  );
}
