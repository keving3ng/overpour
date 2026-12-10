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
/** @typedef {{ ok: true, value: ValidRecipeFields } | { ok: false, message: string }} RecipeFormResult */

/**
 * @param {RecipeFormInput} input
 * @returns {boolean}
 */
function hasValidRecipeFields(input) {
  const totalSeconds = parseTime(input.time);
  return Boolean(input.name) && Boolean(input.brewer) &&
    Number.isFinite(input.coffee) && input.coffee > 0 &&
    Number.isFinite(input.water) && input.water > 0 &&
    Number.isFinite(totalSeconds) && totalSeconds >= MIN_BREW_SECONDS;
}

/**
 * @param {RecipeFormInput} input
 * @returns {boolean}
 */
function hasValidStepFields(input) {
  const { stepTitles, stepTimes, stepTargets, stepNotes, water } = input;
  if (stepTitles.length < 1 || stepTitles.length > MAX_STEPS) return false;
  return stepTitles.every((title, index) => {
    const target = stepTargets[index] ?? NaN;
    return Boolean(title) && Boolean(stepNotes[index]) && Number.isFinite(target) && target > 0 && target <= water &&
      Number.isFinite(parseTime(stepTimes[index]));
  });
}

/**
 * @param {number[]} stepSeconds
 * @param {number} totalSeconds
 * @returns {boolean}
 */
function stepTimesIncreaseWithinTotal(stepSeconds, totalSeconds) {
  return stepSeconds.every((value, index) => {
    const increases = index === 0 ? value >= 0 : value > (stepSeconds[index - 1] ?? NaN);
    return increases && value <= totalSeconds;
  });
}

/**
 * @param {number[]} targets
 * @param {number} water
 * @returns {boolean}
 */
function waterTargetsRiseToFullAmount(targets, water) {
  const rises = targets.every((value, index) => value >= (index === 0 ? 0 : targets[index - 1] ?? NaN));
  return rises && targets.at(-1) === water;
}

/**
 * Validates the recipe form. Pure: returns the cleaned fields or the message to show the user.
 * @param {RecipeFormInput} input
 * @returns {RecipeFormResult}
 */
export function validateRecipeForm(input) {
  if (!hasValidRecipeFields(input)) return { ok: false, message: FORM_ERROR_RECIPE_FIELDS };
  if (!hasValidStepFields(input)) return { ok: false, message: FORM_ERROR_STEP_FIELDS };
  const stepSeconds = input.stepTimes.map(parseTime);
  if (!stepTimesIncreaseWithinTotal(stepSeconds, parseTime(input.time))) return { ok: false, message: FORM_ERROR_STEP_TIMES };
  if (!waterTargetsRiseToFullAmount(input.stepTargets, input.water)) return { ok: false, message: FORM_ERROR_WATER_TARGETS };
  const { name, brewer, coffee, water, time, description, prep } = input;
  const steps = input.stepTitles.map((title, index) => ({
    title,
    at: stepSeconds[index] ?? 0,
    note: input.stepNotes[index] ?? '',
    target: input.stepTargets[index] ?? 0,
  }));
  return { ok: true, value: { name, brewer, coffee, water, time, description, prep, steps } };
}
