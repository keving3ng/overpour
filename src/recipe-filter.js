/** @typedef {import('./types.js').Recipe} Recipe */

/** Distinct positive amounts, smallest first, as used for the library filter options. @param {Array<number | string>} values @returns {number[]} */
export function sortedPositiveUnique(values) {
  return [...new Set(values.map(Number).filter(value => Number.isFinite(value) && value > 0))].sort((a, b) => a - b);
}

/**
 * Recipes matching an exact water amount and/or coffee dose; null means any.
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
 * @property {number | null} water Exact water amount to show, or null for any.
 * @property {number | null} coffee Exact coffee dose to show, or null for any.
 */

/** @param {unknown} value @returns {number | null} */
function positiveAmountOrNull(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Reads saved library filters, treating anything that is not a positive number as "any".
 * @param {unknown} stored
 * @returns {LibraryFilters}
 */
export function parseStoredFilters(stored) {
  const fields = typeof stored === 'object' && stored !== null ? /** @type {Record<string, unknown>} */ (stored) : {};
  return { water: positiveAmountOrNull(fields.water), coffee: positiveAmountOrNull(fields.coffee) };
}
