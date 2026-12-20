import { appState } from '../app-state.js';
import { filterRecipes, sortedPositiveUnique } from '../recipe-filter.js';
import { esc, noticeMarkup, queryAll, requireElement } from './dom.js';
import { FILTER_RESULTS_MS, slideUpIn } from './motion.js';
import { nav, wireNav } from './nav.js';
import { recipeRow } from './recipe-row.js';
import { routes } from './routes.js';
import { shell } from './shell.js';
import { backupMarkup, wireBackup } from './backup.js';
import { saveLibraryFilterChoice, savedLibraryFilters } from '../settings-store.js';

const FILTER_FADE_FROM_OPACITY = 0.45;
const FILTER_SLIDE_PX = 4;

/** @param {string} id @param {string} label @param {string} unit @param {number[]} values @returns {string} */
function filterField(id, label, unit, values) {
  const options = values.map(value => `<option value="${value}">${value} ${unit}</option>`).join('');
  return `<div class="filter-field"><label for="${id}">${label}</label><select id="${id}"><option value="all">Any amount</option>${options}</select></div>`;
}

function wireRecipeButtons() {
  queryAll('#library-results [data-open]').forEach(button => button.addEventListener('click', () => routes().selectRecipe(button.dataset.open ?? '')));
}

/** @param {HTMLSelectElement} select @returns {number | null} */
function selectedAmount(select) {
  return select.value === 'all' ? null : Number(select.value);
}

/** @returns {{ portionSelect: HTMLSelectElement, coffeeSelect: HTMLSelectElement }} */
function filterSelects() {
  return { portionSelect: requireElement('#portion-filter'), coffeeSelect: requireElement('#coffee-filter') };
}

/** @param {HTMLSelectElement} select @param {number | null} amount */
function restoreSelection(select, amount) {
  if (amount === null) return;
  const option = Array.from(select.options).find(candidate => Number(candidate.value) === amount);
  if (option) select.value = option.value;
}

function restoreFilters() {
  const saved = savedLibraryFilters();
  const { portionSelect, coffeeSelect } = filterSelects();
  restoreSelection(portionSelect, saved.water);
  restoreSelection(coffeeSelect, saved.coffee);
  if (portionSelect.value !== 'all' || coffeeSelect.value !== 'all') applyFilters();
}

function onFilterChange() {
  applyFilters();
  const { portionSelect, coffeeSelect } = filterSelects();
  saveLibraryFilterChoice({ water: selectedAmount(portionSelect), coffee: selectedAmount(coffeeSelect) });
}

function applyFilters() {
  const { portionSelect, coffeeSelect } = filterSelects();
  const size = selectedAmount(portionSelect);
  const dose = selectedAmount(coffeeSelect);
  const matching = filterRecipes(appState.recipes, size, dose);
  const results = requireElement('#library-results');
  const activeLabels = [size === null ? '' : `${size} ML`, dose === null ? '' : `${dose} G`].filter(Boolean);
  requireElement('#library-count').textContent = `${activeLabels.length ? activeLabels.join(' · ') : 'ALL RECIPES'} · ${matching.length}`;
  results.innerHTML = matching.map(recipeRow).join('');
  requireElement('#empty-filter').hidden = matching.length > 0;
  wireRecipeButtons();
  slideUpIn(results, { fromOpacity: FILTER_FADE_FROM_OPACITY, offsetPx: FILTER_SLIDE_PX, durationMs: FILTER_RESULTS_MS });
}

/** @returns {string} */
function setAsideMarkup() {
  const count = appState.setAsideRecipes;
  if (count === 0) return '';
  const one = count === 1;
  const text = `${count} saved ${one ? 'recipe' : 'recipes'} could not be read and ${one ? 'was' : 'were'} set aside. Export recipes keeps a copy.`;
  return `<p class="set-aside" id="set-aside" role="note">${esc(text)}</p>`;
}

export function renderLibrary() {
  const { recipes } = appState;
  const portionSizes = sortedPositiveUnique(recipes.map(recipe => recipe.water));
  const coffeeDoses = sortedPositiveUnique(recipes.map(recipe => recipe.coffee));
  shell([
    `<header class="page-header"><button class="icon-button" id="back" aria-label="Back">←</button><div><h1>Library</h1></div><span></span></header>`,
    `<p class="page-intro">Recipes save on this device and work offline.</p>`,
    setAsideMarkup(),
    `<button class="primary-button create-recipe" id="create">＋ Create a recipe</button>`,
    `<section class="library-filters" aria-label="Filter recipes">`,
    filterField('portion-filter', 'PORTION SIZE', 'ml', portionSizes),
    filterField('coffee-filter', 'COFFEE WEIGHT', 'g', coffeeDoses),
    `</section>`,
    `<section class="library-group"><p class="eyebrow" id="library-count">ALL RECIPES · ${recipes.length}</p>`,
    `<div class="recipe-list" id="library-results">${recipes.map(recipeRow).join('')}</div>`,
    `<p class="empty-filter" id="empty-filter" hidden>No recipes match these filters.</p></section>`,
    backupMarkup(),
    `${noticeMarkup()}${nav('library')}`,
  ].join(''), 'library');
  requireElement('#back').onclick = routes().home;
  requireElement('#create').onclick = () => routes().editor();
  requireElement('#portion-filter').addEventListener('change', onFilterChange);
  requireElement('#coffee-filter').addEventListener('change', onFilterChange);
  wireRecipeButtons();
  restoreFilters();
  wireBackup();
  wireNav();
}
