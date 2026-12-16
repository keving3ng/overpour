import { padTwoDigits } from './format.js';

/** @typedef {import('./types.js').Recipe} Recipe */
/** @typedef {import('./types.js').Step} Step */

export const MAX_STEPS = 8;
export const MIN_BREW_SECONDS = 30;
export const SECONDS_PER_MINUTE = 60;
const RATIO_DECIMALS = 1;
const MINUTES_AND_SECONDS = /^(\d{1,2}):([0-5]\d)$/;

export const FORM_ERROR_RECIPE_FIELDS = 'Add a name, brewer, positive coffee and water amounts, and a valid total time of at least 0:30.';
export const FORM_ERROR_STEP_FIELDS =
  'Complete each step with a name, instruction, time, and water target no greater than the recipe water amount.';
export const FORM_ERROR_STEP_TIMES = 'Step times must increase and stay within the total brew time.';
export const FORM_ERROR_WATER_TARGETS = 'Water targets must rise through the recipe and the last step must reach the full water amount.';

/**
 * Parses m:ss into seconds; NaN when the text is not a valid time.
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

/** Water to coffee ratio such as 1:16.7. @param {{ coffee: number, water: number }} recipe @returns {string} */
export function ratio(recipe) {
  return `1:${(Number(recipe.water) / Number(recipe.coffee)).toFixed(RATIO_DECIMALS).replace(/\.0$/, '')}`;
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isRecord(value) {
  return typeof value === 'object' && value !== null;
}

/**
 * @param {unknown} step
 * @returns {boolean}
 */
function isValidStoredStep(step) {
  return isRecord(step) && typeof step.title === 'string' && typeof step.note === 'string' &&
    Number.isFinite(Number(step.at)) && Number.isFinite(Number(step.target));
}

/**
 * @param {unknown} recipe
 * @returns {recipe is Recipe}
 */
export function isValidStoredRecipe(recipe) {
  if (!isRecord(recipe)) return false;
  const { steps, prep, description } = recipe;
  return typeof recipe.id === 'string' && typeof recipe.name === 'string' && typeof recipe.brewer === 'string' &&
    Number.isFinite(Number(recipe.coffee)) && Number(recipe.coffee) > 0 &&
    Number.isFinite(Number(recipe.water)) && Number(recipe.water) > 0 &&
    Number.isFinite(parseTime(recipe.time)) && Array.isArray(steps) && steps.length > 0 &&
    (description === undefined || typeof description === 'string') &&
    (prep === undefined || Array.isArray(prep) && prep.every(note => typeof note === 'string')) &&
    steps.every(isValidStoredStep);
}

/**
 * What the recipe form contains once read from the page.
 * @typedef {object} RecipeFormInput
 * @property {string} name
 * @property {string} brewer
 * @property {number} coffee
 * @property {number} water
 * @property {string} time Total brew time as typed, m:ss.
 * @property {string} description
 * @property {string[]} prep
 * @property {string[]} stepTitles
 * @property {string[]} stepTimes Each step's start time as typed, m:ss.
 * @property {number[]} stepTargets
 * @property {string[]} stepNotes
 */
/**
 * @typedef {object} ValidRecipeFields
 * @property {string} name
 * @property {string} brewer
 * @property {number} coffee
 * @property {number} water
 * @property {string} time
 * @property {string} description
 * @property {string[]} prep
 * @property {Step[]} steps
 */
/**
 * Where a rejected form went wrong: the form field's name and, for step fields, which step (0-based).
 * @typedef {{ name: string, index: number }} FormFieldLocation
 */
/** @typedef {{ ok: true, value: ValidRecipeFields } | { ok: false, message: string, field?: FormFieldLocation }} RecipeFormResult */

/**
 * The first recipe-level field that is missing or out of range, or null when they are all fine.
 * @param {RecipeFormInput} input
 * @returns {string | null}
 */
function firstInvalidRecipeField(input) {
  const totalSeconds = parseTime(input.time);
  /** @type {Array<[string, boolean]>} */
  const checks = [
    ['name', Boolean(input.name)],
    ['brewer', Boolean(input.brewer)],
    ['coffee', Number.isFinite(input.coffee) && input.coffee > 0],
    ['water', Number.isFinite(input.water) && input.water > 0],
    ['time', Number.isFinite(totalSeconds) && totalSeconds >= MIN_BREW_SECONDS],
  ];
  return checks.find(([, valid]) => !valid)?.[0] ?? null;
}

/**
 * The first step field that is blank or out of range, or null when every step is complete.
 * @param {RecipeFormInput} input
 * @returns {FormFieldLocation | null}
 */
function firstIncompleteStepField(input) {
  const { stepTitles, stepTimes, stepTargets, stepNotes, water } = input;
  for (const [index, title] of stepTitles.entries()) {
    const target = stepTargets[index] ?? NaN;
    /** @type {Array<[string, boolean]>} */
    const checks = [
      ['stepTitle', Boolean(title)],
      ['stepAt', Number.isFinite(parseTime(stepTimes[index]))],
      ['stepTarget', Number.isFinite(target) && target > 0 && target <= water],
      ['stepNote', Boolean(stepNotes[index])],
    ];
    const name = checks.find(([, valid]) => !valid)?.[0];
    if (name) return { name, index };
  }
  return null;
}

/**
 * Index of the first step that starts no later than the one before it, or after the total time; -1 when none.
 * @param {number[]} stepSeconds
 * @param {number} totalSeconds
 * @returns {number}
 */
function firstMistimedStep(stepSeconds, totalSeconds) {
  return stepSeconds.findIndex((value, index) => {
    const increases = index === 0 ? value >= 0 : value > (stepSeconds[index - 1] ?? NaN);
    return !increases || value > totalSeconds;
  });
}

/**
 * Index of the first water target below the one before it, or of the last step when it stops short of the full water; -1 when fine.
 * @param {number[]} targets
 * @param {number} water
 * @returns {number}
 */
function firstWrongWaterTarget(targets, water) {
  const falling = targets.findIndex((value, index) => index > 0 && value < (targets[index - 1] ?? NaN));
  if (falling !== -1) return falling;
  return targets.at(-1) === water ? -1 : targets.length - 1;
}

/**
 * Validates the recipe form. Pure: returns the cleaned fields, or the message to show and the field to point at.
 * @param {RecipeFormInput} input
 * @returns {RecipeFormResult}
 */
export function validateRecipeForm(input) {
  const recipeField = firstInvalidRecipeField(input);
  if (recipeField) return { ok: false, message: FORM_ERROR_RECIPE_FIELDS, field: { name: recipeField, index: 0 } };
  if (input.stepTitles.length < 1 || input.stepTitles.length > MAX_STEPS) return { ok: false, message: FORM_ERROR_STEP_FIELDS };
  const stepField = firstIncompleteStepField(input);
  if (stepField) return { ok: false, message: FORM_ERROR_STEP_FIELDS, field: stepField };
  const stepSeconds = input.stepTimes.map(parseTime);
  const mistimed = firstMistimedStep(stepSeconds, parseTime(input.time));
  if (mistimed !== -1) return { ok: false, message: FORM_ERROR_STEP_TIMES, field: { name: 'stepAt', index: mistimed } };
  const wrongTarget = firstWrongWaterTarget(input.stepTargets, input.water);
  if (wrongTarget !== -1) return { ok: false, message: FORM_ERROR_WATER_TARGETS, field: { name: 'stepTarget', index: wrongTarget } };
  const { name, brewer, coffee, water, time, description, prep } = input;
  const steps = input.stepTitles.map((title, index) => ({
    title,
    at: stepSeconds[index] ?? 0,
    note: input.stepNotes[index] ?? '',
    target: input.stepTargets[index] ?? 0,
  }));
  return { ok: true, value: { name, brewer, coffee, water, time, description, prep, steps } };
}
