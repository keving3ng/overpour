import { appState } from '../app-state.js';
import { padTwoDigits } from '../format.js';
import { ratio } from '../recipe-validation.js';
import { esc } from './dom.js';

/** @typedef {import('../types.js').Recipe} Recipe */

/** @param {Recipe} recipe @param {number} [index] @returns {string} */
export function recipeRow(recipe, index = appState.recipes.indexOf(recipe)) {
  return [
    `<button class="recipe-row" data-open="${esc(recipe.id)}">`,
    `<span class="number">${padTwoDigits(index + 1)}</span>`,
    `<span class="row-main"><strong>${esc(recipe.name)}</strong>`,
    `<small>${esc(recipe.brewer)} · ${esc(recipe.coffee)}g : ${esc(recipe.water)}g · ${ratio(recipe)}${recipe.builtIn ? '' : ' · CUSTOM'}</small></span>`,
    `<span class="row-time">${esc(recipe.time)}</span><span class="chev" aria-hidden="true">›</span></button>`,
  ].join('');
}
