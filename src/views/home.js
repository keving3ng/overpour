import cupArt from '../art/cup.svg?raw';
import { appState } from '../app-state.js';
import { itemAt } from '../item-at.js';
import { preferredRecipeId } from '../recipe-store.js';
import { esc, noticeMarkup, queryAll, requireElement } from './dom.js';
import { nav, wireNav } from './nav.js';
import { offlineLabelContent } from './offline-status.js';
import { recipeRow } from './recipe-row.js';
import { routes } from './routes.js';
import { shell } from './shell.js';

const HOME_RECIPE_COUNT = 4;

export function renderHome() {
  const { recipes } = appState;
  const preferredId = preferredRecipeId();
  const featured = recipes.find(item => item.id === preferredId) || itemAt(recipes, 0);
  const moreRecipes = recipes.length > HOME_RECIPE_COUNT
    ? `<button class="text-button more-recipes" id="more">See all ${recipes.length} recipes →</button>`
    : '';
  shell([
    `<header class="home-header"><div class="wordmark"><span class="drop" aria-hidden="true">●</span> overpour</div>`,
    `<span class="offline-label">${offlineLabelContent()}</span></header>`,
    `<section class="hero"><h1>Choose a<br><em>recipe.</em></h1></section>`,
    `<button class="featured card" data-open="${esc(featured.id)}" aria-label="Open ${esc(featured.name)} recipe">`,
    `<span class="featured-copy"><span class="eyebrow">FEATURED</span><strong class="featured-title">${esc(featured.name)}</strong>`,
    `<span>${esc(featured.coffee)}g coffee · ${esc(featured.water)}g water · ${esc(featured.time)}</span>`,
    `<span class="start-pill">View recipe <b aria-hidden="true">→</b></span></span>`,
    `<span class="coffee-orb ${esc(featured.color || 'terracotta')}" aria-hidden="true">${cupArt}</span></button>`,
    `<section class="library-heading"><div><h2>Recipes</h2></div>`,
    `<button class="text-button" id="see-all">All recipes <span aria-hidden="true">›</span></button></section>`,
    `<section class="recipe-list" aria-label="Recipes">${recipes.slice(0, HOME_RECIPE_COUNT).map(recipeRow).join('')}</section>`,
    `${moreRecipes}${noticeMarkup()}${nav('home')}`,
  ].join(''), 'home');
  queryAll('[data-open]').forEach(button => button.addEventListener('click', () => routes().selectRecipe(button.dataset.open ?? '')));
  requireElement('#see-all').onclick = routes().library;
  document.querySelector('#more')?.addEventListener('click', routes().library);
  wireNav();
}
