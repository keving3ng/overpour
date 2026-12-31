export const COUNTDOWN_NUMBER_MS = 220;
export const BREW_STEP_MS = 240;
const EASE_OUT = 'cubic-bezier(.22,1,.36,1)';
const SETTLED = { opacity: 1, transform: 'translateY(0)' };

/** @returns {boolean} */
export function prefersReducedMotion() {
  return Boolean(globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/**
 * @param {Element | null | undefined} element
 * @param {{ fromOpacity: number, offsetPx: number, durationMs: number }} options
 */
export function slideUpIn(element, { fromOpacity, offsetPx, durationMs }) {
  if (prefersReducedMotion()) return;
  const start = { opacity: fromOpacity, transform: `translateY(${offsetPx}px)` };
  element?.animate?.([start, SETTLED], { duration: durationMs, easing: EASE_OUT });
}

/** @param {Element | null | undefined} element @param {number} durationMs */
export function popIn(element, durationMs) {
  if (prefersReducedMotion()) return;
  element?.animate?.(
    [{ opacity: 0.72, transform: 'scale(0.9)' }, { opacity: 1, transform: 'scale(1)' }],
    { duration: durationMs, easing: EASE_OUT },
  );
}
