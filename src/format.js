const TWO_DIGITS = 2;

/** Zero-pads a count to two digits for display, such as step 03. @param {number} value @returns {string} */
export function padTwoDigits(value) {
  return String(value).padStart(TWO_DIGITS, '0');
}
