import { builtInRecipes } from './recipes.js';

export const POURS_PATH = '/api/pours';
export const TODAY_PATH = '/api/pours/today';
export const CUSTOM_RECIPE_ID = 'custom';
const ISO_DAY_LENGTH = 10;

/** @typedef {{ id: string, singular: string, plural: string, pattern: RegExp }} Method */
/** @type {Method[]} */
export const METHODS = [
  { id: 'v60', singular: 'V60', plural: 'V60s', pattern: /\bV60\b/i },
  { id: 'kalita', singular: 'Kalita Wave', plural: 'Kalita Waves', pattern: /\bKalita\b/i },
  { id: 'origami', singular: 'Origami', plural: 'Origamis', pattern: /\bOrigami\b/i },
  { id: 'chemex', singular: 'Chemex', plural: 'Chemexes', pattern: /\bChemex\b/i },
];
/** @type {Method} */
const OTHER = { id: 'other', singular: 'other pour-over', plural: 'other pour-overs', pattern: /(?:)/ };
METHODS.push(OTHER);
const BUILT_IN_IDS = new Set(builtInRecipes.map(recipe => recipe.id));

/** @param {{ brewer?: string }} recipe @returns {Method} */
function methodOf(recipe) {
  return METHODS.find(method => method.pattern.test(recipe.brewer ?? '')) ?? OTHER;
}

/** @param {{ id: string, brewer?: string }} recipe @returns {{ method: string, recipeId: string }} */
export function pourFor(recipe) {
  return { method: methodOf(recipe).id, recipeId: BUILT_IN_IDS.has(recipe.id) ? recipe.id : CUSTOM_RECIPE_ID };
}

/**
 * @param {unknown} body
 * @returns {{ ok: true, value: { method: string, recipeId: string } } | { ok: false, message: string }}
 */
export function validatePour(body) {
  if (typeof body !== 'object' || body === null) return { ok: false, message: 'Expected a JSON object' };
  const { method, recipeId = CUSTOM_RECIPE_ID } = /** @type {Record<string, unknown>} */ (body);
  if (!METHODS.some(known => known.id === method)) return { ok: false, message: 'Unknown method' };
  if (recipeId !== CUSTOM_RECIPE_ID && !BUILT_IN_IDS.has(String(recipeId))) return { ok: false, message: 'Unknown recipe id' };
  return { ok: true, value: { method: String(method), recipeId: String(recipeId) } };
}

/** @param {Date} date @returns {string} */
export function utcDay(date) {
  return date.toISOString().slice(0, ISO_DAY_LENGTH);
}

/**
 * @param {unknown} today
 * @param {{ brewer?: string }} recipe
 * @returns {string | null}
 */
export function todayLine(today, recipe) {
  const methods = /** @type {{ methods?: Record<string, unknown> } | null} */ (today)?.methods;
  if (typeof methods !== 'object' || methods === null) return null;
  const method = methodOf(recipe);
  const count = Number(methods[method.id] ?? 0);
  if (!Number.isInteger(count) || count < 0) return null;
  return `${count} ${count === 1 ? method.singular : method.plural} brewed today`;
}
