// Scales a recipe to a different coffee dose, keeping its ratio. The original recipe is never changed.

/** @typedef {import('./types.js').Recipe} Recipe */

export const MIN_DOSE_GRAMS = 1;
export const MAX_DOSE_GRAMS = 500;

/**
 * The dose typed into the dose field as a number, or null when it is empty, not a number or out of range.
 * @param {string} text
 * @returns {number | null}
 */
export function parseDose(text) {
  if (text.trim() === '') return null;
  const dose = Number(text);
  return Number.isFinite(dose) && dose >= MIN_DOSE_GRAMS && dose <= MAX_DOSE_GRAMS ? dose : null;
}

/**
 * A copy of `recipe` with coffee set to `coffee` and water and every step target scaled in proportion, rounded to whole grams.
 * The last step always reaches the full scaled water, as recipe validation requires.
 * @param {Recipe} recipe
 * @param {number} coffee
 * @returns {Recipe}
 */
export function scaleRecipe(recipe, coffee) {
  const factor = coffee / Number(recipe.coffee);
  const water = Math.round(Number(recipe.water) * factor);
  const lastIndex = recipe.steps.length - 1;
  const steps = recipe.steps.map((step, index) => ({
    ...step,
    target: index === lastIndex ? water : Math.min(water, Math.round(Number(step.target) * factor)),
  }));
  return { ...recipe, coffee, water, steps };
}

const DOSE_STEP = 10;

/**
 * The coffee dose, to 0.1 g at the recipe's own ratio, that uses the water typed into the water field; null when it is empty, not a number or out of range.
 * @param {Recipe} recipe
 * @param {string} waterText
 * @returns {number | null}
 */
export function doseForWater(recipe, waterText) {
  if (waterText.trim() === '') return null;
  const water = Number(waterText);
  if (!Number.isFinite(water) || water <= 0) return null;
  const dose = Math.round((water * Number(recipe.coffee) / Number(recipe.water)) * DOSE_STEP) / DOSE_STEP;
  return parseDose(String(dose));
}
