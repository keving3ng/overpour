import { fmt, parseTime } from './format.js';

/** @typedef {import('./types.js').Recipe} Recipe */

const JSON_INDENT = 2;

export const SAVED_RECIPES_FILE_NAME = 'my-overpour-recipes.txt';

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isRecord(value) {
  return typeof value === 'object' && value !== null;
}

/** @param {unknown} value @returns {boolean} */
function isAmount(value) {
  return Number.isFinite(Number(value)) && Number(value) > 0;
}

/** @param {unknown} step @returns {boolean} */
function isReadableStep(step) {
  return isRecord(step) && typeof step.title === 'string' && typeof step.note === 'string' &&
    Number.isFinite(Number(step.at)) && Number.isFinite(Number(step.target));
}

/**
 * @param {unknown} recipe
 * @returns {recipe is Recipe}
 */
export function isReadableRecipe(recipe) {
  if (!isRecord(recipe)) return false;
  const { steps, prep, description } = recipe;
  return typeof recipe.name === 'string' && typeof recipe.brewer === 'string' &&
    isAmount(recipe.coffee) && isAmount(recipe.water) && Number.isFinite(parseTime(recipe.time)) &&
    Array.isArray(steps) && steps.length > 0 && steps.every(isReadableStep) &&
    (description === undefined || typeof description === 'string') &&
    (prep === undefined || Array.isArray(prep) && prep.every(note => typeof note === 'string'));
}

/** @param {unknown} recipe @returns {string} */
function recipeText(recipe) {
  if (!isReadableRecipe(recipe)) return JSON.stringify(recipe, null, JSON_INDENT);
  return [
    recipe.name,
    `${recipe.brewer} · ${recipe.coffee}g coffee · ${recipe.water}g water · ${recipe.time}`,
    ...(recipe.description ? [recipe.description] : []),
    ...(recipe.prep ?? []).map(note => `- ${note}`),
    ...recipe.steps.map(step => `${fmt(Number(step.at))} ${step.title}, pour to ${step.target}g. ${step.note}`),
  ].join('\n');
}

/** @param {unknown[]} recipes @returns {string} */
export function savedRecipesText(recipes) {
  return `${recipes.map(recipeText).join('\n\n')}\n`;
}
