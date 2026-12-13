// The anonymous "brewed today" counter (POUR-47): what a finished brew reports, how the Worker validates it, and the line the app shows.
// Shared by the app and worker/index.js, so both accept exactly the same methods and recipe ids. Nothing here identifies a person.
import { builtInRecipes } from './recipes.js';

export const POURS_PATH = '/api/pours';
export const TODAY_PATH = '/api/pours/today';
/** Recorded instead of the id of a recipe the user made, which never leaves the device. */
export const CUSTOM_RECIPE_ID = 'custom';
const ISO_DAY_LENGTH = 10;

/** @typedef {{ id: string, singular: string, plural: string, pattern: RegExp }} Method */
/** @type {Method[]} Matched in order against a recipe's brewer; the last one, "other", matches anything. */
export const METHODS = [
  { id: 'v60', singular: 'V60', plural: 'V60s', pattern: /\bV60\b/i },
  { id: 'kalita', singular: 'Kalita Wave', plural: 'Kalita Waves', pattern: /\bKalita\b/i },
  { id: 'origami', singular: 'Origami', plural: 'Origamis', pattern: /\bOrigami\b/i },
  { id: 'chemex', singular: 'Chemex', plural: 'Chemexes', pattern: /\bChemex\b/i },
];
/** @type {Method} Any brewer not listed above, such as a Clever Dripper on a custom recipe. */
const OTHER = { id: 'other', singular: 'other pour-over', plural: 'other pour-overs', pattern: /(?:)/ };
METHODS.push(OTHER);
const BUILT_IN_IDS = new Set(builtInRecipes.map(recipe => recipe.id));

/** @param {{ brewer?: string }} recipe @returns {Method} */
function methodOf(recipe) {
  return METHODS.find(method => method.pattern.test(recipe.brewer ?? '')) ?? OTHER;
}

/** @param {{ id: string, brewer?: string }} recipe @returns {{ method: string, recipeId: string }} The whole body a finished brew sends. */
export function pourFor(recipe) {
  return { method: methodOf(recipe).id, recipeId: BUILT_IN_IDS.has(recipe.id) ? recipe.id : CUSTOM_RECIPE_ID };
}

/**
 * Validates a POST body; recipeId is optional and defaults to "custom".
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

/** @param {Date} date @returns {string} The UTC day, for example 2026-12-13. */
export function utcDay(date) {
  return date.toISOString().slice(0, ISO_DAY_LENGTH);
}

/**
 * @param {unknown} today The GET /api/pours/today body: { day, methods: { v60: 128, ... } }.
 * @param {{ brewer?: string }} recipe
 * @returns {string | null} For example "128 V60s brewed today"; null when the body is not a count.
 */
export function todayLine(today, recipe) {
  const methods = /** @type {{ methods?: Record<string, unknown> } | null} */ (today)?.methods;
  if (typeof methods !== 'object' || methods === null) return null;
  const method = methodOf(recipe);
  const count = Number(methods[method.id] ?? 0);
  if (!Number.isInteger(count) || count < 0) return null;
  return `${count} ${count === 1 ? method.singular : method.plural} brewed today`;
}
