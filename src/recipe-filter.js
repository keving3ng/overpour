/** @typedef {import('./types.js').Recipe} Recipe */

/** @param {Recipe[]} list @returns {number[]} */
export function coffeeDoses(list) {
  return [...new Set(list.map(recipe => recipe.coffee))].sort((a, b) => a - b);
}

/** @param {Recipe[]} list @param {number | null} dose @returns {Recipe[]} */
export function recipesWithDose(list, dose) {
  return dose === null ? list : list.filter(recipe => recipe.coffee === dose);
}

/** @param {unknown} stored @param {number[]} doses @returns {number | null} */
export function parseStoredDose(stored, doses) {
  const { coffee } = /** @type {Record<string, unknown>} */ (typeof stored === 'object' && stored !== null ? stored : {});
  return typeof coffee === 'number' && doses.includes(coffee) ? coffee : null;
}
