/** @typedef {import('./types.js').Recipe} Recipe */

/** @param {Array<number | string>} values @returns {number[]} */
export function sortedPositiveUnique(values) {
  return [...new Set(values.map(Number).filter(value => Number.isFinite(value) && value > 0))].sort((a, b) => a - b);
}

/**
 * @param {Recipe[]} list
 * @param {number | null} water
 * @param {number | null} coffee
 * @returns {Recipe[]}
 */
export function filterRecipes(list, water, coffee) {
  return list.filter(recipe => (water === null || Number(recipe.water) === water) && (coffee === null || Number(recipe.coffee) === coffee));
}

/**
 * @typedef {object} LibraryFilters
 * @property {number | null} water
 * @property {number | null} coffee
 */

/** @param {unknown} value @returns {number | null} */
function positiveAmountOrNull(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * @param {unknown} stored
 * @returns {LibraryFilters}
 */
export function parseStoredFilters(stored) {
  const fields = typeof stored === 'object' && stored !== null ? /** @type {Record<string, unknown>} */ (stored) : {};
  return { water: positiveAmountOrNull(fields.water), coffee: positiveAmountOrNull(fields.coffee) };
}
