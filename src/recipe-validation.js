import { padTwoDigits } from './format.js';

/** @typedef {import('./types.js').Recipe} Recipe */
/** @typedef {import('./types.js').Step} Step */

export const MAX_STEPS = 8;
export const MIN_BREW_SECONDS = 30;
export const SECONDS_PER_MINUTE = 60;
const RATIO_DECIMALS = 1;
const MINUTES_AND_SECONDS = /^(\d{1,2}):([0-5]\d)$/;

export const FORM_ERROR_NO_STEPS = 'Add at least one step.';
export const FORM_ERROR_TOO_MANY_STEPS = `A recipe can have up to ${MAX_STEPS} steps.`;

export const FIELD_LABELS = Object.freeze({
  name: 'Name',
  brewer: 'Brewer',
  coffee: 'Coffee (g)',
  water: 'Water (g)',
  time: 'Total time',
  stepTitle: 'Step name',
  stepAt: 'Starts at',
  stepTarget: 'Pour to (g)',
  stepNote: 'What to do',
});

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
 * @param {Record<string, unknown>[]} steps
 * @param {unknown} time
 * @returns {boolean}
 */
function stepsRunInOrder(steps, time) {
  return mistimedStep(steps.map(step => Number(step.at)), parseTime(time)) === null;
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
    steps.every(isValidStoredStep) && stepsRunInOrder(steps, recipe.time);
}

/**
 * @typedef {object} RecipeFormInput
 * @property {string} name
 * @property {string} brewer
 * @property {number} coffee
 * @property {number} water
 * @property {string} time
 * @property {string} description
 * @property {string[]} prep
 * @property {string[]} stepTitles
 * @property {string[]} stepTimes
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
/** @typedef {{ name: FormFieldName, index: number }} FormFieldLocation */
/** @typedef {{ ok: true, value: ValidRecipeFields } | { ok: false, message: string, field?: FormFieldLocation }} RecipeFormResult */

/** @typedef {keyof typeof FIELD_LABELS} FormFieldName */
/** @typedef {[FormFieldName, boolean, string]} FieldCheck */

/**
 * @param {FormFieldName} name
 * @param {number} index
 * @param {string} problem
 * @returns {RecipeFormResult}
 */
function stepFieldError(name, index, problem) {
  return { ok: false, message: `Step ${index + 1}, ${FIELD_LABELS[name]}: ${problem}`, field: { name, index } };
}

/**
 * @param {FieldCheck[]} checks
 * @returns {FieldCheck | undefined}
 */
function firstFailedCheck(checks) {
  return checks.find(([, valid]) => !valid);
}

/**
 * @param {RecipeFormInput} input
 * @returns {RecipeFormResult | null}
 */
function invalidRecipeField(input) {
  const totalSeconds = parseTime(input.time);
  const failed = firstFailedCheck([
    ['name', Boolean(input.name), 'add a name for the recipe.'],
    ['brewer', Boolean(input.brewer), 'add the brewer you use.'],
    ['coffee', Number.isFinite(input.coffee) && input.coffee > 0, 'enter more than 0 g.'],
    ['water', Number.isFinite(input.water) && input.water > 0, 'enter more than 0 g.'],
    ['time', Number.isFinite(totalSeconds) && totalSeconds >= MIN_BREW_SECONDS, `enter at least ${fmt(MIN_BREW_SECONDS)} as minutes:seconds.`],
  ]);
  if (!failed) return null;
  const [name, , problem] = failed;
  return { ok: false, message: `${FIELD_LABELS[name]}: ${problem}`, field: { name, index: 0 } };
}

/**
 * @param {RecipeFormInput} input
 * @returns {RecipeFormResult | null}
 */
function incompleteStepField(input) {
  const { stepTitles, stepTimes, stepTargets, stepNotes, water } = input;
  for (const [index, title] of stepTitles.entries()) {
    const target = stepTargets[index] ?? NaN;
    const failed = firstFailedCheck([
      ['stepTitle', Boolean(title), 'add a name for this step.'],
      ['stepAt', Number.isFinite(parseTime(stepTimes[index])), 'enter minutes:seconds, like 0:45.'],
      ['stepTarget', Number.isFinite(target) && target > 0 && target <= water, `enter more than 0 g and no more than the ${water} g of water.`],
      ['stepNote', Boolean(stepNotes[index]), 'say how to pour in this step.'],
    ]);
    if (failed) return stepFieldError(failed[0], index, failed[2]);
  }
  return null;
}

/**
 * @param {number[]} stepSeconds
 * @param {number} totalSeconds
 * @returns {RecipeFormResult | null}
 */
function mistimedStep(stepSeconds, totalSeconds) {
  for (const [index, value] of stepSeconds.entries()) {
    const previous = stepSeconds[index - 1] ?? NaN;
    const increases = index === 0 ? value >= 0 : value > previous;
    if (!increases) return stepFieldError('stepAt', index, `start after step ${index} at ${fmt(previous)}.`);
    if (value > totalSeconds) return stepFieldError('stepAt', index, `start by the total time, ${fmt(totalSeconds)}.`);
  }
  return null;
}

/**
 * @param {number[]} targets
 * @param {number} water
 * @returns {RecipeFormResult | null}
 */
function wrongWaterTarget(targets, water) {
  const falling = targets.findIndex((value, index) => index > 0 && value < (targets[index - 1] ?? NaN));
  if (falling !== -1) return stepFieldError('stepTarget', falling, `pour to at least step ${falling}'s ${targets[falling - 1]} g.`);
  const last = targets.length - 1;
  return targets[last] === water ? null : stepFieldError('stepTarget', last, `the last step pours to the full ${water} g of water.`);
}

/**
 * @param {RecipeFormInput} input
 * @returns {RecipeFormResult}
 */
export function validateRecipeForm(input) {
  const recipeError = invalidRecipeField(input);
  if (recipeError) return recipeError;
  if (input.stepTitles.length < 1) return { ok: false, message: FORM_ERROR_NO_STEPS };
  if (input.stepTitles.length > MAX_STEPS) return { ok: false, message: FORM_ERROR_TOO_MANY_STEPS };
  const stepSeconds = input.stepTimes.map(parseTime);
  const stepError = incompleteStepField(input) ?? mistimedStep(stepSeconds, parseTime(input.time)) ??
    wrongWaterTarget(input.stepTargets, input.water);
  if (stepError) return stepError;
  const { name, brewer, coffee, water, time, description, prep } = input;
  const steps = input.stepTitles.map((title, index) => ({
    title,
    at: stepSeconds[index] ?? 0,
    note: input.stepNotes[index] ?? '',
    target: input.stepTargets[index] ?? 0,
  }));
  return { ok: true, value: { name, brewer, coffee, water, time, description, prep, steps } };
}
