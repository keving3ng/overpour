import { parseTime } from '../format.js';
import { esc } from './dom.js';
import { pourBarsMarkup } from './pour-bars.js';

/** @typedef {import('../types.js').Recipe} Recipe */

const PERCENT = 100;

/** @param {Recipe} recipe @param {number} longestSeconds @returns {string} */
export function recipeRow(recipe, longestSeconds) {
  const width = Math.round((parseTime(recipe.time) / longestSeconds) * PERCENT);
  return [
    `<button class="recipe-row" type="button" data-open="${esc(recipe.id)}">`,
    `<span class="row-main"><strong>${esc(recipe.name)}</strong>`,
    `<small>${esc(recipe.brewer)} · ${recipe.coffee} g to ${recipe.water} g</small></span>`,
    `<span class="row-bars"><span style="width:${width}%">${pourBarsMarkup(recipe)}</span></span>`,
    `<span class="row-time">${esc(recipe.time)}</span></button>`,
  ].join('');
}
