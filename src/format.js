const TWO_DIGITS = 2;
const GRAM_DECIMALS = 1;

/** @param {number} value @returns {string} */
export function padTwoDigits(value) {
  return String(value).padStart(TWO_DIGITS, '0');
}

/** @param {number} total @param {number} previousTotal @returns {number} */
export function gramsToAdd(total, previousTotal) {
  return Math.max(0, Number((total - previousTotal).toFixed(GRAM_DECIMALS)));
}
