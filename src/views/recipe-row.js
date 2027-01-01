import { esc } from './dom.js';

/** @typedef {import('../types.js').Recipe} Recipe */

/** @param {Recipe} recipe @returns {string} */
export function recipeRow(recipe) {
  return [
    `<button class="recipe-row" type="button" data-open="${esc(recipe.id)}">`,
    `<span class="row-main"><strong>${esc(recipe.name)}</strong>`,
    `<small>${esc(recipe.brewer)} · ${recipe.coffee} g to ${recipe.water} g</small></span>`,
    `<span class="row-time">${esc(recipe.time)}</span></button>`,
  ].join('');
}
