const TWO_DIGITS = 2;
const RATIO_DECIMALS = 1;
const SECONDS_PER_MINUTE = 60;
const MINUTES_AND_SECONDS = /^(\d{1,2}):([0-5]\d)$/;

/** @param {number} value @returns {string} */
export function padTwoDigits(value) {
  return String(value).padStart(TWO_DIGITS, '0');
}

/**
 * @param {unknown} value
 * @returns {number}
 */
export function parseTime(value) {
  const match = MINUTES_AND_SECONDS.exec(String(value).trim());
  return match ? Number(match[1]) * SECONDS_PER_MINUTE + Number(match[2]) : NaN;
}

/** @param {number} seconds @returns {string} */
export function fmt(seconds) {
  return `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${padTwoDigits(seconds % SECONDS_PER_MINUTE)}`;
}

/** @param {{ coffee: number, water: number }} recipe @returns {string} */
export function ratio(recipe) {
  return `1:${(Number(recipe.water) / Number(recipe.coffee)).toFixed(RATIO_DECIMALS).replace(/\.0$/, '')}`;
}
