const TWO_DIGITS = 2;

/** @param {number} value @returns {string} */
export function padTwoDigits(value) {
  return String(value).padStart(TWO_DIGITS, '0');
}
