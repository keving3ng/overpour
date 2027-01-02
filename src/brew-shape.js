import { itemAt } from './item-at.js';
import { fmt, parseTime } from './format.js';

/** @typedef {import('./types.js').Recipe} Recipe */
/** @typedef {import('./types.js').Step} Step */

const GRAMS_PER_SECOND = 7;
const LONGEST_POUR_SHARE = 0.6;

/** @param {Recipe} recipe @param {number} index @returns {number} */
export function waterToAdd(recipe, index) {
  const before = index > 0 ? itemAt(recipe.steps, index - 1).target : 0;
  return Math.max(0, itemAt(recipe.steps, index).target - before);
}

/** @param {Recipe} recipe @param {number} index @returns {number} */
export function stepEnd(recipe, index) {
  return recipe.steps[index + 1]?.at ?? parseTime(recipe.time);
}

/** @param {number} share @returns {number} */
function clampShare(share) {
  return Math.min(1, Math.max(0, share));
}

/** @param {Recipe} recipe @param {number} index @param {number} elapsed @returns {number} */
export function stepProgress(recipe, index, elapsed) {
  const { at } = itemAt(recipe.steps, index);
  return clampShare((elapsed - at) / (stepEnd(recipe, index) - at));
}

/** @param {Step} step @returns {string} */
export function stepNote(step) {
  return [step.until ? `Finish this pour by ${fmt(step.until)}.` : '', step.note].filter(Boolean).join(' ');
}

/**
 * @typedef {object} Pour
 * @property {number} at
 * @property {number} grams
 * @property {number} pouredBy
 * @property {number} drainedBy
 */

/** @param {Recipe} recipe @returns {Pour[]} */
function poursOf(recipe) {
  const wet = recipe.steps.map((step, index) => ({ at: step.at, until: step.until, grams: waterToAdd(recipe, index) })).filter(pour => pour.grams > 0);
  return wet.map((pour, index) => {
    const nextPour = wet[index + 1]?.at ?? parseTime(recipe.time);
    const pourSeconds = Math.min(pour.grams / GRAMS_PER_SECOND, (nextPour - pour.at) * LONGEST_POUR_SHARE);
    const pouredBy = pour.until ?? pour.at + pourSeconds;
    const drainedBy = pouredBy < nextPour ? nextPour : pouredBy + pouredBy - pour.at;
    return { at: pour.at, grams: pour.grams, pouredBy, drainedBy };
  });
}

/**
 * @param {Recipe} recipe
 * @param {number} elapsed
 * @returns {{ cone: number, cup: number, isPouring: boolean }}
 */
export function brewLevels(recipe, elapsed) {
  const pours = poursOf(recipe);
  const largest = Math.max(...pours.map(pour => pour.grams));
  let inCone = 0;
  let inCup = 0;
  for (const { at, grams, pouredBy, drainedBy } of pours) {
    const drained = grams * clampShare((elapsed - at) / (drainedBy - at));
    inCone += grams * clampShare((elapsed - at) / (pouredBy - at)) - drained;
    inCup += drained;
  }
  return {
    cone: Math.sqrt(Math.max(0, inCone) / largest),
    cup: inCup / recipe.water,
    isPouring: pours.some(pour => elapsed >= pour.at && elapsed < pour.pouredBy),
  };
}
