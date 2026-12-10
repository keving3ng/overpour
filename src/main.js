import './style.css';

/**
 * @typedef {object} Step
 * @property {string} title
 * @property {number} at Seconds from the start of the brew.
 * @property {string} note
 * @property {number} target Cumulative water in grams.
 */
/**
 * @typedef {object} Recipe
 * @property {string} id
 * @property {string} name
 * @property {string} brewer
 * @property {number} coffee Grams of coffee.
 * @property {number} water Grams of water.
 * @property {string} time Total brew time as m:ss.
 * @property {string} [color]
 * @property {boolean} [builtIn]
 * @property {string} [description]
 * @property {string[]} [prep]
 * @property {RecipeSource} [source] Who published the recipe and where.
 * @property {Step[]} steps
 */
/**
 * @typedef {object} RecipeSource
 * @property {string} author
 * @property {string} url
 */
/**
 * @typedef {object} EditorStepDraft
 * @property {string} title
 * @property {number | ''} at
 * @property {string} note
 * @property {number | ''} target
 */
/**
 * @typedef {object} RecipeDraft
 * @property {string} name
 * @property {string} brewer
 * @property {number | ''} coffee
 * @property {number | ''} water
 * @property {string} time
 * @property {string} description
 * @property {string[]} prep
 * @property {Array<Step | EditorStepDraft>} steps
 * @property {string} [id]
 */
/**
 * @typedef {object} BrewState
 * @property {number} activeStep
 * @property {number} elapsed Seconds already brewed when not running.
 * @property {boolean} running
 * @property {number | null} startCountdown Seconds left in the 3-2-1 start countdown, or null.
 * @property {number | null} previewUntil Elapsed second until which the next step is previewed, or null.
 */

const STORAGE_KEY = 'overpour.recipes.v1';
const BREW_KEY = 'overpour.brew.v1';
const PREFERRED_KEY = 'overpour.preferred.v1';
/** @type {Recipe[]} */
const builtInRecipes = [
  { id: 'daily', name: 'Tetsu Kasuya 4:6', brewer: 'HARIO V60 · Tetsu Kasuya', coffee: 20, water: 300, time: '3:30', color: 'terracotta', builtIn: true, description: 'The 2016 World Brewers Cup champion’s 4:6 method. A smaller first pour than second is the sweeter-leaning starting point; reversing them shifts the balance toward acidity. Coarse grounds and five pours divide the rest for strength.', prep: ['Water: 92°C', 'Grind: coarse', 'Use a V60; let the bed drain between pours'], steps: [
    { title: 'Pour 1 · Bloom', at: 0, note: 'Pour to 50g. This smaller first pour is the sweeter-leaning 4:6 balance.', target: 50 },
    { title: 'Pour 2', at: 45, note: 'Pour to 120g, completing the first 40% of the water.', target: 120 },
    { title: 'Pour 3', at: 90, note: 'Pour to 180g. The remaining 60% is split into three equal pours.', target: 180 },
    { title: 'Pour 4', at: 130, note: 'Pour to 240g.', target: 240 },
    { title: 'Pour 5', at: 160, note: 'Pour to 300g, then let the bed drain.', target: 300 },
    { title: 'Drawdown', at: 210, note: 'Remove the dripper when the brew finishes draining, around 3:30.', target: 300 }
  ] },
  { id: 'clean', name: 'Clean & Sweet', brewer: 'Kalita Wave', coffee: 20, water: 320, time: '3:15', color: 'gold', builtIn: true, description: 'A steady, four-pour 1:16 recipe for a balanced, easy-drinking cup. The flat-bottom Wave and level bed make this a forgiving everyday brew; the flavor will still depend on the coffee and grind.', prep: ['Grind: medium'], steps: [
    { title: 'Bloom', at: 0, note: 'Pour to 60g and gently stir to wet all the grounds.', target: 60 },
    { title: 'First pour', at: 40, note: 'Pour to 160g, keeping the bed level.', target: 160 },
    { title: 'Second pour', at: 80, note: 'Pour to 240g in small circles.', target: 240 },
    { title: 'Finish', at: 120, note: 'Pour the remaining water to 320g, then let it draw down.', target: 320 },
    { title: 'Drawdown', at: 195, note: 'Let the bed drain. A total brew around 3:15 is a starting point.', target: 320 }
  ] },
  { id: 'bright', name: 'Bright Morning', brewer: 'Origami dripper', coffee: 15, water: 250, time: '2:30', color: 'sage', builtIn: true, description: 'A compact 1:16.7 recipe with a small bloom and two pours. Try it with a light, washed coffee when you want its brighter fruit and acidity to stand out.', prep: ['Grind: medium-fine', 'Rinse the filter and preheat the dripper'], steps: [
    { title: 'Bloom', at: 0, note: 'Pour to 45g and wet all the grounds.', target: 45 },
    { title: 'Main pour', at: 45, note: 'Pour steadily to 150g, keeping the water below the rim.', target: 150 },
    { title: 'Finish', at: 75, note: 'Pour the remaining water to 250g, then allow the coffee to draw down.', target: 250 },
    { title: 'Drawdown', at: 150, note: 'Let the bed drain. Adjust grind to reach a similar total time.', target: 250 }
  ] },
  { id: 'v60-30-500', name: 'James Hoffmann V60', brewer: 'HARIO V60 · James Hoffmann', coffee: 30, water: 500, time: '3:30', color: 'gold', builtIn: true, description: 'James Hoffmann’s HARIO-published V60 recipe uses a bloom swirl, two main pours, then a gentle stir and final swirl to level the bed for an even finish. A clear, balanced baseline for a two-cup brew.', prep: ['Water: 97°C (especially useful for light roasts)', 'Grind: fine-medium', 'Rinse filter; make a shallow well in the coffee'], steps: [
    { title: 'Bloom', at: 0, note: 'Pour to 60g, then swirl the brewer to evenly saturate the coffee. Bloom for up to 45 seconds.', target: 60 },
    { title: 'First pour', at: 45, note: 'Pour to 300g by 1:15, with gentle agitation.', target: 300 },
    { title: 'Finish pour', at: 75, note: 'Pour gently to 500g by 1:45, keeping the cone topped up.', target: 500 },
    { title: 'Stir', at: 105, note: 'Stir once in each direction to release grounds from the filter wall.', target: 500 },
    { title: 'Final swirl', at: 120, note: 'Give the dripper a gentle swirl to level the bed.', target: 500 },
    { title: 'Drawdown', at: 150, note: 'Let it finish draining; around 3:30 is a useful reference, not a hard rule.', target: 500 }
  ] },
  { id: 'v60-15-250', name: 'Small-batch V60', brewer: 'HARIO V60', coffee: 15, water: 250, time: '2:30', color: 'sage', builtIn: true, description: 'A smaller, simple pulse-pour V60 for one cup. The short sequence and medium-fine grind give you a quick starting point; grind finer or coarser to suit the coffee and your drawdown.', prep: ['Grind: medium-fine', 'Use hot water, especially for light roasts', 'Rinse the filter and preheat the cone', 'Make a small well in the grounds'], steps: [
    { title: 'Bloom', at: 0, note: 'Pour to 30g, then swirl until evenly mixed.', target: 30 },
    { title: 'Pour 2', at: 45, note: 'Pour to 150g over about 30 seconds.', target: 150 },
    { title: 'Pour 3', at: 75, note: 'Pour to 250g over about 30 seconds, a little slower.', target: 250 },
    { title: 'Stir', at: 105, note: 'Stir clockwise, then anticlockwise. Swirl during drawdown to level the bed.', target: 250 },
    { title: 'Drawdown', at: 150, note: 'Let the coffee drain.', target: 250 }
  ] },
  { id: 'chemex-45-750', name: 'Chemex · 2–3 servings', brewer: 'Chemex · Counter Culture Coffee', coffee: 45, water: 750, time: '5:00', color: 'terracotta', builtIn: true, description: 'Counter Culture Coffee’s 1:17 Chemex recipe, sized for a small group (their guide calls it two 12 oz cups). Medium-coarse grounds and a 30-second bloom; repeated pours keep the bed evenly wet. The thick Chemex filter makes a particularly clear, light-bodied cup.', prep: ['Water: 200°F / 93°C', 'Grind: medium-coarse', 'Rinse the filter thoroughly and discard rinse water', 'Use a 6-cup Chemex or larger'], steps: [
    { title: 'Bloom', at: 0, note: 'Pour to 100g, wetting all the grounds.', target: 100 },
    { title: 'Pour 2', at: 30, note: 'Pour in circles to 200g.', target: 200 },
    { title: 'Pour 3', at: 60, note: 'Pour to 300g; try to keep the water level steady.', target: 300 },
    { title: 'Pour 4', at: 90, note: 'Pour to 450g.', target: 450 },
    { title: 'Pour 5', at: 120, note: 'Pour to 600g.', target: 600 },
    { title: 'Finish pour', at: 150, note: 'Pour to 750g, then let the bed drain.', target: 750 },
    { title: 'Drawdown', at: 180, note: 'Aim for a total brew time around 4–5 minutes; adjust grind if it runs much faster or slower.', target: 750 }
  ] },
  { id: 'chemex-60-1000', name: 'Chemex · 4 servings', brewer: 'Chemex · Counter Culture ratio, scaled', coffee: 60, water: 1000, time: '5:30', color: 'gold', builtIn: true, description: 'A one-litre group batch scaled from Counter Culture Coffee’s 1:17 Chemex recipe. The pour pattern is adapted for a larger bed, with a coarse grind as a practical starting point. Expect a clean, light-bodied cup from the thick Chemex filter; this larger dose may drain more slowly.', prep: ['Water: 200°F / 93°C', 'Grind: medium-coarse to coarse', 'Rinse the filter thoroughly and discard rinse water', 'Use an 8-cup Chemex or larger'], steps: [
    { title: 'Bloom', at: 0, note: 'Pour to 130g, wetting all the grounds.', target: 130 },
    { title: 'Pour 2', at: 30, note: 'Pour to 260g.', target: 260 },
    { title: 'Pour 3', at: 60, note: 'Pour to 400g; keep the water level controlled.', target: 400 },
    { title: 'Pour 4', at: 90, note: 'Pour to 600g.', target: 600 },
    { title: 'Pour 5', at: 120, note: 'Pour to 800g.', target: 800 },
    { title: 'Finish pour', at: 150, note: 'Pour to 1000g, then let the bed drain.', target: 1000 },
    { title: 'Drawdown', at: 210, note: 'A larger bed can take longer to drain. Use taste and flow to adjust grind on the next brew.', target: 1000 }
  ] },
  { id: 'v60-chad-wong', name: 'Chad Wong V60', brewer: 'HARIO V60 · Chad Wong', coffee: 15, water: 250, time: '2:15', color: 'sage', builtIn: true, description: 'Chad Wong’s 2017 World Brewers Cup–winning V60 recipe: a 30g spiral bloom, then a single centre pour to 250g.', prep: ['Water: 93°C', 'Equipment: glass V60 (Hario), gooseneck kettle (Fellow), filter press (Codale Workshop), grinder (Comandante)'], source: { author: '@dailycafeclub', url: 'https://www.instagram.com/p/Dgpa6FTMmjD/' }, steps: [
    { title: 'Bloom', at: 0, note: 'Spiral pour to 30g.', target: 30 },
    { title: 'Centre pour', at: 30, note: 'Pour to 250g in the centre, then let it drain. Target drawdown time: 2:00–2:15.', target: 250 }
  ] }
];

/**
 * @template T
 * @param {T[]} items
 * @param {number} index
 * @returns {T}
 */
function itemAt(items, index) {
  const item = items[index];
  if (item === undefined) throw new Error(`No item at index ${index}`);
  return item;
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isRecord(value) {
  return typeof value === 'object' && value !== null;
}

/**
 * @template {HTMLElement} [T=HTMLElement]
 * @param {string} selector
 * @returns {T}
 */
function requireElement(selector) {
  const found = document.querySelector(selector);
  if (!found) throw new Error(`Missing element: ${selector}`);
  return /** @type {T} */ (found);
}

/**
 * @param {string} selector
 * @returns {HTMLElement | null}
 */
function optionalElement(selector) {
  return /** @type {HTMLElement | null} */ (document.querySelector(selector));
}

/**
 * @param {string} selector
 * @returns {HTMLElement[]}
 */
function queryAll(selector) {
  return /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll(selector)));
}

const app = requireElement('#app');
/** @param {unknown} value @returns {number} */
const parseTime = value => {
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(String(value).trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
};
/** @param {number} seconds @returns {string} */
const fmt = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
/** @type {Record<string, string>} */
const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** @param {unknown} value @returns {string} */
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => HTML_ESCAPES[char] ?? char);
/** @param {Recipe} recipe @returns {string} */
const ratio = recipe => `1:${(Number(recipe.water) / Number(recipe.coffee)).toFixed(1).replace(/\.0$/, '')}`;
/**
 * @param {string} key
 * @param {unknown} fallback
 * @returns {unknown}
 */
const readJson = (key, fallback) => {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
  catch { return fallback; }
};
const storedRecipes = readJson(STORAGE_KEY, []);
/** @type {Recipe[]} */
let customRecipes = Array.isArray(storedRecipes) ? storedRecipes.filter(isValidStoredRecipe) : [];
/** @type {Recipe[]} */
let recipes = [...builtInRecipes, ...customRecipes.filter(isValidStoredRecipe).map(recipe => ({ ...recipe, builtIn: false }))];
/** @type {Recipe} */
let currentRecipe = itemAt(builtInRecipes, 0);
let activeStep = 0;
let elapsed = 0;
let running = false;
/** @type {ReturnType<typeof setInterval> | undefined} */
let timerId;
let timerStartedAt = 0;
let timerBase = 0;
/** @type {number | null} */
let startCountdown = null;
/** @type {ReturnType<typeof setInterval> | undefined} */
let startCountdownId;
let notice = '';
/** @type {number | null} */
let previewUntil = null;
let currentPage = '';
const prefersReducedMotion = () => Boolean(globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

// A brew is intentionally scoped to the current page session. Old versions
// persisted it for recovery; discard that state when a new session starts.
try { localStorage.removeItem(BREW_KEY); } catch { /* Ignore unavailable storage. */ }

/**
 * @param {unknown} recipe
 * @returns {recipe is Recipe}
 */
function isValidStoredRecipe(recipe) {
  if (!isRecord(recipe)) return false;
  const { steps, prep, description } = recipe;
  return typeof recipe.id === 'string' && typeof recipe.name === 'string' && typeof recipe.brewer === 'string' &&
    Number.isFinite(Number(recipe.coffee)) && Number(recipe.coffee) > 0 && Number.isFinite(Number(recipe.water)) && Number(recipe.water) > 0 &&
    Number.isFinite(parseTime(recipe.time)) && Array.isArray(steps) && steps.length > 0 &&
    (description === undefined || typeof description === 'string') &&
    (prep === undefined || Array.isArray(prep) && prep.every(note => typeof note === 'string')) &&
    steps.every(step => isRecord(step) && typeof step.title === 'string' && typeof step.note === 'string' &&
      Number.isFinite(Number(step.at)) && Number.isFinite(Number(step.target)));
}

function persistRecipes() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customRecipes));
    recipes = [...builtInRecipes, ...customRecipes.map(recipe => ({ ...recipe, builtIn: false }))];
    return true;
  } catch {
    return false;
  }
}

/** @param {string} message */
function setNotice(message) { notice = message; }
function noticeMarkup() { return notice ? `<p class="notice" role="status">${esc(notice)}</p>` : ''; }
/** @param {string} content @param {string} [page] */
function shell(content, page = 'home') {
  if (page !== 'brew') {
    cancelCountdown();
    stopTimer();
  }
  const enterClass = page !== currentPage ? ' page-enter' : '';
  currentPage = page;
  app.innerHTML = `<main class="phone ${page}${enterClass}">${content}</main>`;
}

/** @param {string} active @returns {string} */
function nav(active) {
  return `<nav class="bottom-nav" aria-label="Main navigation">
    <button class="${active === 'home' ? 'nav-active' : ''}" data-nav="home" aria-current="${active === 'home' ? 'page' : 'false'}"><span aria-hidden="true">⌂</span>Home</button>
    <button class="${active === 'library' ? 'nav-active' : ''}" data-nav="library" aria-current="${active === 'library' ? 'page' : 'false'}"><span aria-hidden="true">▱</span>Library</button>
  </nav>`;
}

function wireNav() {
  queryAll('[data-nav="home"]').forEach(button => button.addEventListener('click', () => { setNotice(''); home(); }));
  queryAll('[data-nav="library"]').forEach(button => button.addEventListener('click', () => { setNotice(''); library(); }));
}

function home() {
  const preferredId = readJson(PREFERRED_KEY, 'daily');
  const featured = recipes.find(item => item.id === preferredId) || itemAt(recipes, 0);
  shell(`
    <header class="home-header"><div class="wordmark"><span class="drop" aria-hidden="true">●</span> overpour</div><span class="offline-label"><i></i> Offline ready</span></header>
    <section class="hero"><h1>Choose a<br><em>recipe.</em></h1></section>
    <button class="featured card" data-open="${esc(featured.id)}" aria-label="Open ${esc(featured.name)} recipe"><span class="featured-copy"><span class="eyebrow">FEATURED</span><strong class="featured-title">${esc(featured.name)}</strong><span>${esc(featured.coffee)}g coffee · ${esc(featured.water)}g water · ${esc(featured.time)}</span><span class="start-pill">View recipe <b aria-hidden="true">→</b></span></span><span class="coffee-orb ${esc(featured.color || 'terracotta')}" aria-hidden="true">☕</span></button>
    <section class="library-heading"><div><h2>Recipes</h2></div><button class="text-button" id="see-all">All recipes <span aria-hidden="true">›</span></button></section>
    <section class="recipe-list" aria-label="Recipes">${recipes.slice(0, 4).map(recipeRow).join('')}</section>
    ${recipes.length > 4 ? `<button class="text-button more-recipes" id="more">See all ${recipes.length} recipes →</button>` : ''}
    ${noticeMarkup()}${nav('home')}`, 'home');
  queryAll('[data-open]').forEach(button => button.addEventListener('click', () => selectRecipe(button.dataset.open ?? '')));
  requireElement('#see-all').onclick = library;
  document.querySelector('#more')?.addEventListener('click', library);
  wireNav();
}

/** @param {Recipe} recipe @param {number} [index] @returns {string} */
function recipeRow(recipe, index = recipes.indexOf(recipe)) {
  return `<button class="recipe-row" data-open="${esc(recipe.id)}"><span class="number">${String(index + 1).padStart(2, '0')}</span><span class="row-main"><strong>${esc(recipe.name)}</strong><small>${esc(recipe.brewer)} · ${ratio(recipe)}${recipe.builtIn ? '' : ' · CUSTOM'}</small></span><span class="row-time">${esc(recipe.time)}</span><span class="chev" aria-hidden="true">›</span></button>`;
}

/** @param {Array<number | string>} values @returns {number[]} */
function sortedPositiveUnique(values) {
  return [...new Set(values.map(Number).filter(value => Number.isFinite(value) && value > 0))].sort((a, b) => a - b);
}

/** @param {Recipe[]} list @param {number | null} water @param {number | null} coffee @returns {Recipe[]} */
function filterRecipes(list, water, coffee) {
  return list.filter(recipe => (water === null || Number(recipe.water) === water) && (coffee === null || Number(recipe.coffee) === coffee));
}

function library() {
  const portionSizes = sortedPositiveUnique(recipes.map(recipe => recipe.water));
  const coffeeDoses = sortedPositiveUnique(recipes.map(recipe => recipe.coffee));
  shell(`<header class="page-header"><button class="icon-button" id="back" aria-label="Back">←</button><div><h1>Library</h1></div><span></span></header>
    <p class="page-intro">Recipes save on this device and work offline.</p>
    <button class="primary-button create-recipe" id="create">＋ Create a recipe</button>
    <section class="library-filters" aria-label="Filter recipes"><div class="filter-field"><label for="portion-filter">PORTION SIZE</label><select id="portion-filter"><option value="all">Any amount</option>${portionSizes.map(size => `<option value="${size}">${size} ml</option>`).join('')}</select></div><div class="filter-field"><label for="coffee-filter">COFFEE WEIGHT</label><select id="coffee-filter"><option value="all">Any amount</option>${coffeeDoses.map(dose => `<option value="${dose}">${dose} g</option>`).join('')}</select></div></section>
    <section class="library-group"><p class="eyebrow" id="library-count">ALL RECIPES · ${recipes.length}</p><div class="recipe-list" id="library-results">${recipes.map(recipeRow).join('')}</div><p class="empty-filter" id="empty-filter" hidden>No recipes match these filters.</p></section>
    ${noticeMarkup()}${nav('library')}`, 'library');
  requireElement('#back').onclick = home;
  requireElement('#create').onclick = () => recipeEditor();
  /** @type {HTMLSelectElement} */
  const filter = requireElement('#portion-filter');
  /** @type {HTMLSelectElement} */
  const coffeeFilter = requireElement('#coffee-filter');
  const applyFilter = () => {
    const size = filter.value === 'all' ? null : Number(filter.value);
    const dose = coffeeFilter.value === 'all' ? null : Number(coffeeFilter.value);
    const matching = filterRecipes(recipes, size, dose);
    const results = requireElement('#library-results');
    const activeLabels = [size === null ? '' : `${size} ML`, dose === null ? '' : `${dose} G`].filter(Boolean);
    requireElement('#library-count').textContent = `${activeLabels.length ? activeLabels.join(' · ') : 'ALL RECIPES'} · ${matching.length}`;
    results.innerHTML = matching.map(recipeRow).join('');
    requireElement('#empty-filter').hidden = matching.length > 0;
    queryAll('#library-results [data-open]').forEach(button => button.addEventListener('click', () => selectRecipe(button.dataset.open ?? '')));
    if (!prefersReducedMotion()) {
      results.animate?.([{ opacity: 0.45, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 160, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
  };
  filter.addEventListener('change', applyFilter);
  coffeeFilter.addEventListener('change', applyFilter);
  queryAll('#library-results [data-open]').forEach(button => button.addEventListener('click', () => selectRecipe(button.dataset.open ?? '')));
  wireNav();
}

/** @returns {unknown} */
function savedBrewRecipeId() {
  const saved = readJson(BREW_KEY, null);
  return isRecord(saved) ? saved.recipeId : undefined;
}

/** @param {string} id */
function selectRecipe(id) {
  setNotice('');
  const selected = recipes.find(item => item.id === id);
  if (!selected) return library();
  currentRecipe = selected;
  if (savedBrewRecipeId() !== currentRecipe.id) clearBrew();
  detail();
}

function detail() {
  shell(`<header class="detail-header"><button class="icon-button back" aria-label="Back">←</button><span>RECIPE</span>${currentRecipe.builtIn ? '<button class="text-button edit-recipe" id="duplicate">Make a copy</button>' : '<button class="text-button edit-recipe" id="edit">Edit recipe</button>'}</header>
    <section class="detail-hero"><div class="coffee-orb large ${esc(currentRecipe.color || 'terracotta')}" aria-hidden="true">☕</div><p class="eyebrow">${esc(currentRecipe.brewer).toUpperCase()}</p><h1>${esc(currentRecipe.name)}</h1>${currentRecipe.description ? `<p class="recipe-description">${esc(currentRecipe.description)}</p>` : ''}</section>
    <section class="metrics" aria-label="Recipe measurements"><div><strong>${esc(currentRecipe.coffee)}g</strong><span>COFFEE</span></div><div><strong>${esc(currentRecipe.water)}g</strong><span>WATER</span></div><div><strong>${ratio(currentRecipe)}</strong><span>RATIO</span></div><div><strong>${esc(currentRecipe.time)}</strong><span>TIME</span></div></section>
    ${currentRecipe.prep?.length ? `<section class="recipe-prep"><p class="eyebrow">PREP</p><ul>${currentRecipe.prep.map(note => `<li>${esc(note)}</li>`).join('')}</ul></section>` : ''}
    ${currentRecipe.source ? `<section class="recipe-prep recipe-source"><p class="eyebrow">SOURCE</p><ul><li>Posted by <a href="${esc(currentRecipe.source.url)}" target="_blank" rel="noopener noreferrer">${esc(currentRecipe.source.author)}</a></li></ul></section>` : ''}
    <section class="method"><p class="eyebrow">METHOD</p>${currentRecipe.steps.map((step, i) => `<div class="method-step"><span>${String(i + 1).padStart(2, '0')}</span><div><strong>${esc(step.title)}</strong><p>${esc(step.note)}</p></div><small>${fmt(step.at)}</small></div>`).join('')}</section>
    <div class="sticky-action"><button class="primary-button" id="begin">Brew this recipe <span aria-hidden="true">→</span></button><button class="favorite-button" id="favorite">${readJson(PREFERRED_KEY, 'daily') === currentRecipe.id ? '★ Default recipe' : '☆ Set as default'}</button></div>
    ${noticeMarkup()}`, 'detail');
  requireElement('.back').onclick = library;
  requireElement('#begin').onclick = beginBrew;
  document.querySelector('#duplicate')?.addEventListener('click', () => recipeEditor(currentRecipe.id, true));
  document.querySelector('#edit')?.addEventListener('click', () => recipeEditor(currentRecipe.id));
  requireElement('#favorite').onclick = () => {
    try { localStorage.setItem(PREFERRED_KEY, JSON.stringify(currentRecipe.id)); detail(); }
    catch { setNotice('Could not save default recipe.'); detail(); }
  };
}

/** @param {Step | EditorStepDraft} [step] @param {number} [index] @returns {string} */
function editorStep(step = { title: '', at: 0, note: '', target: '' }, index = 0) {
  return `<fieldset class="editor-step" data-step="${index}"><legend>Step ${index + 1}</legend><button class="remove-step" type="button" aria-label="Remove step ${index + 1}" ${index === 0 ? 'disabled' : ''}>Remove</button>
    <label>Step name<input name="stepTitle" maxlength="40" required value="${esc(step.title)}" placeholder="Bloom"></label>
    <div class="field-pair"><label>At elapsed time<input name="stepAt" required inputmode="numeric" pattern="\\d{1,2}:[0-5]\\d" value="${step.at === '' || step.at == null ? '' : fmt(step.at)}" placeholder="0:45" aria-describedby="time-help"></label><label>Target water (g)<input name="stepTarget" type="number" min="1" step="1" required value="${esc(step.target)}" placeholder="60"></label></div>
    <label>What to do<textarea name="stepNote" maxlength="220" rows="2" required placeholder="Describe the pour and what to look for.">${esc(step.note)}</textarea></label>
  </fieldset>`;
}

/** @param {string | null} [id] @param {boolean} [duplicate] */
function recipeEditor(id = null, duplicate = false) {
  const found = recipes.find(item => item.id === id);
  /** @type {Recipe | RecipeDraft} */
  const source = found || { name: '', brewer: '', coffee: '', water: '', time: '3:00', description: '', prep: [], steps: [{ title: 'Bloom', at: 45, note: '', target: '' }, { title: 'Finish', at: 180, note: '', target: '' }] };
  const editing = Boolean(found && !found.builtIn && !duplicate);
  /** @type {Recipe | RecipeDraft} */
  const initial = found?.builtIn || duplicate ? { ...source, id: '', name: `${source.name} copy` } : source;
  setNotice('');
  shell(`<header class="page-header"><button class="icon-button" id="cancel" aria-label="Cancel">×</button><div><h1>${editing ? 'Edit recipe' : 'New recipe'}</h1></div><span></span></header>
    <p class="page-intro">Add recipe details and steps.</p>
    <form id="recipe-form" novalidate>
      <section class="form-card"><label>Recipe name<input name="name" maxlength="50" required value="${esc(initial.name)}" placeholder="Sunday V60"></label>
      <label>Brewer<input name="brewer" maxlength="40" required value="${esc(initial.brewer)}" placeholder="V60 02"></label>
      <div class="field-pair"><label>Coffee (g)<input name="coffee" type="number" min="1" max="100" step="0.1" required value="${esc(initial.coffee)}" placeholder="18"></label><label>Water (g)<input name="water" type="number" min="1" max="2000" step="1" required value="${esc(initial.water)}" placeholder="300"></label></div>
      <label>Total brew time<input name="time" required inputmode="numeric" pattern="\\d{1,2}:[0-5]\\d" value="${esc(initial.time)}" placeholder="2:45" aria-describedby="time-help"></label>
      <p class="field-help" id="time-help">Use minutes and seconds, like 2:45.</p></section>
      <section class="form-card"><label>Flavor and method notes (optional)<textarea name="description" rows="3" maxlength="260" placeholder="What does this method aim to highlight?">${esc(initial.description || '')}</textarea></label></section>
      <section class="form-card prep-editor"><label>Prep notes (optional)<textarea name="prep" rows="3" maxlength="400">${esc((initial.prep || []).join('\n'))}</textarea></label></section>
      <section class="steps-editor"><div class="section-heading"><div><h2>Steps</h2></div><span>Set time and water target</span></div><div id="step-list">${initial.steps.map(editorStep).join('')}</div><button class="secondary-button add-step" id="add-step" type="button">＋ Add a step</button></section>
      <p class="form-error" id="form-error" role="alert"></p>
      <button class="primary-button save-recipe" type="submit">${editing ? 'Save changes' : 'Save recipe'}</button>
      ${editing ? '<button class="delete-recipe" id="delete-recipe" type="button">Delete this recipe</button>' : ''}
    </form>${noticeMarkup()}`, 'editor');
  requireElement('#cancel').onclick = () => found && !found.builtIn ? selectRecipe(found.id) : library();
  requireElement('#add-step').onclick = () => {
    const list = requireElement('#step-list');
    if (list.children.length >= 8) { setFormError('A recipe can have up to 8 steps.'); return; }
    list.insertAdjacentHTML('beforeend', editorStep({ title: '', at: '', note: '', target: '' }, list.children.length));
    renumberEditorSteps();
    if (!prefersReducedMotion()) {
      list.lastElementChild?.animate?.([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 200, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
  };
  requireElement('#step-list').addEventListener('click', event => {
    const target = event.target;
    const button = target instanceof Element ? target.closest('.remove-step') : null;
    if (button && queryAll('.editor-step').length > 1) { button.closest('.editor-step')?.remove(); renumberEditorSteps(); }
  });
  const editedId = editing && found ? found.id : null;
  requireElement('#recipe-form').addEventListener('submit', event => saveRecipe(event, editedId));
  document.querySelector('#delete-recipe')?.addEventListener('click', () => { if (editedId) deleteRecipe(editedId); });
}

function renumberEditorSteps() {
  queryAll('.editor-step').forEach((step, index) => {
    step.dataset.step = String(index);
    const legend = step.querySelector('legend');
    if (legend) legend.textContent = `Step ${index + 1}`;
    const removeButton = /** @type {HTMLButtonElement | null} */ (step.querySelector('.remove-step'));
    if (!removeButton) return;
    removeButton.setAttribute('aria-label', `Remove step ${index + 1}`);
    removeButton.disabled = index === 0;
  });
}

/** @param {string} message */
function setFormError(message) { const element = document.querySelector('#form-error'); if (element) element.textContent = message; }

/** @param {Event} event @param {string | null} id */
function saveRecipe(event, id) {
  event.preventDefault();
  const form = /** @type {HTMLFormElement} */ (event.currentTarget);
  const data = new FormData(form);
  const name = String(data.get('name') || '').trim();
  const brewer = String(data.get('brewer') || '').trim();
  const coffee = Number(data.get('coffee'));
  const water = Number(data.get('water'));
  const time = String(data.get('time') || '').trim();
  const description = String(data.get('description') || '').trim();
  const prep = String(data.get('prep') || '').split('\n').map(note => note.trim()).filter(Boolean);
  const totalSeconds = parseTime(time);
  const titles = data.getAll('stepTitle').map(value => String(value).trim());
  const times = data.getAll('stepAt').map(value => String(value).trim());
  const targets = data.getAll('stepTarget').map(Number);
  const notes = data.getAll('stepNote').map(value => String(value).trim());
  if (!name || !brewer || !Number.isFinite(coffee) || coffee <= 0 || !Number.isFinite(water) || water <= 0 || !Number.isFinite(totalSeconds) || totalSeconds < 30) {
    setFormError('Add a name, brewer, positive coffee and water amounts, and a valid total time of at least 0:30.'); return;
  }
  if (titles.length < 1 || titles.length > 8 || titles.some((title, i) => {
    const target = targets[i] ?? NaN;
    return !title || !notes[i] || !Number.isFinite(target) || target <= 0 || target > water || !Number.isFinite(parseTime(times[i]));
  })) {
    setFormError('Complete each step with a name, instruction, time, and water target no greater than the recipe water amount.'); return;
  }
  const stepTimes = times.map(parseTime);
  if (stepTimes.some((value, index) => (index ? value <= (stepTimes[index - 1] ?? NaN) : value < 0) || value > totalSeconds)) {
    setFormError('Step times must increase and stay within the total brew time.'); return;
  }
  if (targets.some((value, index) => value < (index ? targets[index - 1] ?? NaN : 0)) || targets.at(-1) !== water) {
    setFormError('Water targets must rise through the recipe and the last step must reach the full water amount.'); return;
  }
  const newId = globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const recipe = { id: id || `custom-${newId}`, name, brewer, coffee, water, time, description, prep, color: id ? recipes.find(item => item.id === id)?.color || 'terracotta' : ['terracotta', 'gold', 'sage'][customRecipes.length % 3] ?? 'terracotta', steps: titles.map((title, index) => ({ title, at: stepTimes[index] ?? 0, note: notes[index] ?? '', target: targets[index] ?? 0 })) };
  const previous = customRecipes;
  customRecipes = id ? customRecipes.map(item => item.id === id ? recipe : item) : [...customRecipes, recipe];
  if (!persistRecipes()) { customRecipes = previous; setFormError('Could not save recipes on this device. Check available storage and try again.'); return; }
  if (savedBrewRecipeId() === recipe.id) clearBrew();
  currentRecipe = recipes.find(item => item.id === recipe.id) ?? currentRecipe;
  setNotice('Recipe saved on this device.');
  detail();
}

/** @param {string} id */
function deleteRecipe(id) {
  const recipe = recipes.find(item => item.id === id);
  if (!recipe || recipe.builtIn) return;
  if (!window.confirm(`Delete “${recipe.name}” from this device?`)) return;
  const previous = customRecipes;
  customRecipes = customRecipes.filter(item => item.id !== id);
  if (!persistRecipes()) { customRecipes = previous; setNotice('Could not save changes on this device. Check available storage and try again.'); library(); return; }
  if (readJson(PREFERRED_KEY, 'daily') === id) {
    try { localStorage.setItem(PREFERRED_KEY, JSON.stringify('daily')); } catch { /* The built-in default remains the fallback. */ }
  }
  if (savedBrewRecipeId() === id) clearBrew();
  setNotice(`${recipe.name} deleted.`);
  library();
}

function beginBrew() {
  cancelCountdown(); stopTimer();
  activeStep = 0; elapsed = 0; running = false; previewUntil = null;
  persistBrew();
  renderBrew();
}

function currentElapsed() {
  return running ? Math.min(parseTime(currentRecipe.time), timerBase + (Date.now() - timerStartedAt) / 1000) : elapsed;
}

/** @param {Recipe} recipe @param {number} seconds @returns {number} */
function stepIndexAtElapsed(recipe, seconds) {
  let index = 0;
  while (index + 1 < recipe.steps.length && itemAt(recipe.steps, index + 1).at <= seconds) index++;
  return index;
}

const PHASE_PREVIEW_SECONDS = 10;
function visibleStepIndex() {
  const timedIndex = stepIndexAtElapsed(currentRecipe, elapsed);
  const nextIndex = timedIndex + 1;
  if (running && nextIndex < currentRecipe.steps.length && itemAt(currentRecipe.steps, nextIndex).at - elapsed <= PHASE_PREVIEW_SECONDS) return nextIndex;
  return activeStep;
}

function persistBrew() {
  const savedElapsed = Math.floor(currentElapsed());
  const payload = { recipeId: currentRecipe.id, activeStep, elapsed: savedElapsed, running, savedAt: Date.now() };
  try { localStorage.setItem(BREW_KEY, JSON.stringify(payload)); } catch { /* Brewing can continue if storage is full. */ }
}

function clearBrew() {
  cancelCountdown(); stopTimer();
  elapsed = 0; activeStep = 0; running = false; previewUntil = null;
  try { localStorage.removeItem(BREW_KEY); } catch { /* Ignore unavailable storage. */ }
}

function cancelCountdown() {
  if (startCountdownId) clearInterval(startCountdownId);
  startCountdownId = undefined;
  startCountdown = null;
}

function stopTimer() {
  if (timerId) clearInterval(timerId);
  timerId = undefined;
}

function toggleTimer() {
  cancelCountdown();
  let stepChanged = false;
  if (running) {
    elapsed = currentElapsed(); running = false; stopTimer(); persistBrew();
  } else {
    const timedStep = stepIndexAtElapsed(currentRecipe, elapsed);
    if (timedStep > activeStep) { activeStep = timedStep; stepChanged = true; }
    previewUntil = null;
    timerBase = elapsed; timerStartedAt = Date.now(); running = true;
    persistBrew();
  }
  renderBrew(stepChanged);
}

function startWithCountdown() {
  if (running || startCountdown !== null || elapsed > 0) return;
  startCountdown = 3;
  renderBrew();
  startCountdownId = setInterval(() => {
    if (currentPage !== 'brew' || startCountdown === null) {
      cancelCountdown();
      return;
    }
    if (startCountdown > 1) { startCountdown--; renderBrew(); return; }
    cancelCountdown();
    toggleTimer();
  }, 700);
}

function exitBrew() {
  cancelCountdown();
  if (running) { elapsed = currentElapsed(); running = false; }
  stopTimer();
  persistBrew();
  detail();
}

function resetBrew() {
  cancelCountdown();
  elapsed = 0; activeStep = 0; running = false; previewUntil = null;
  stopTimer();
  persistBrew();
  renderBrew();
}

function tickBrew() {
  const previousElapsed = elapsed;
  elapsed = currentElapsed();
  const duration = parseTime(currentRecipe.time);
  if (elapsed >= duration) { elapsed = duration; running = false; stopTimer(); previewUntil = null; }
  let stepChanged = false;
  if (previewUntil === null || elapsed >= previewUntil) {
    previewUntil = null;
    const timedStep = stepIndexAtElapsed(currentRecipe, elapsed);
    if (timedStep > activeStep) { activeStep = timedStep; stepChanged = true; }
  }
  const shownStep = optionalElement('.step-card')?.dataset.step;
  if (shownStep !== String(visibleStepIndex())) { persistBrew(); renderBrew(true); return; }
  const timeLabel = document.querySelector('#elapsed');
  const ring = optionalElement('.progress-ring');
  if (timeLabel) timeLabel.textContent = fmt(Math.floor(elapsed));
  if (ring) ring.style.setProperty('--progress', `${(elapsed / duration) * 100}%`);
  const phaseCountdown = document.querySelector('#phase-countdown');
  const countdownIndex = visibleStepIndex();
  if (phaseCountdown && countdownIndex > activeStep) phaseCountdown.textContent = fmt(Math.max(0, Math.floor(itemAt(currentRecipe.steps, countdownIndex).at - elapsed)));
  if (Math.floor(elapsed) !== Math.floor(previousElapsed) || stepChanged) persistBrew();
  if (stepChanged || !running) renderBrew(stepChanged);
}

function renderBrew(animateStep = false) {
  stopTimer();
  const displayIndex = visibleStepIndex();
  const displayStep = itemAt(currentRecipe.steps, displayIndex);
  const previousTarget = displayIndex > 0 ? Number(itemAt(currentRecipe.steps, displayIndex - 1).target) : 0;
  const phaseAmount = Math.max(0, Number(displayStep.target) - previousTarget);
  const isUpcoming = displayIndex > activeStep;
  const duration = parseTime(currentRecipe.time);
  const isUnstarted = !running && startCountdown === null && elapsed === 0;
  const isCountingDown = startCountdown !== null;
  const isPaused = !running && startCountdown === null && elapsed > 0 && elapsed < duration;
  const isComplete = !running && startCountdown === null && duration > 0 && elapsed >= duration;
  shell(`<header class="brew-header"><button class="icon-button" id="exit-brew" type="button" aria-label="Return to recipe">×</button><div><span>BREWING</span><strong>${esc(currentRecipe.name)}</strong></div><button class="icon-button reset" id="reset" type="button" aria-label="Restart brew">↻</button></header>
    <section class="timer-stage"><div class="progress-ring ${isUnstarted ? 'is-unstarted' : ''} ${isCountingDown ? 'is-counting' : ''} ${running ? 'is-running' : ''} ${isPaused ? 'is-paused' : ''}" style="--progress:${duration ? (elapsed / duration) * 100 : 0}%" role="timer" aria-label="${fmt(Math.floor(elapsed))} elapsed of ${esc(currentRecipe.time)}">${currentRecipe.steps.map((phase, i) => `<i class="phase-marker ${i <= activeStep ? 'phase-done' : ''} ${i === displayIndex ? 'phase-current' : ''}" style="--angle:${duration ? (phase.at / duration) * 360 : 0}deg" aria-hidden="true"></i>`).join('')}${isUnstarted ? '<button class="timer-start" id="timer-start" type="button" aria-label="Start brew timer">Start</button>' : ''}<div class="timer-inner ${isCountingDown ? 'is-counting' : ''}"><span>${running ? 'ELAPSED' : isCountingDown ? 'GET READY' : isComplete ? 'COMPLETE' : isPaused ? 'PAUSED' : 'BREW TIMER'}</span><strong id="elapsed">${isCountingDown ? startCountdown : fmt(Math.floor(elapsed))}</strong><small>${isCountingDown ? 'starting shortly' : `of ${esc(currentRecipe.time)}`}</small></div></div></section>
    <section class="step-card ${isUpcoming ? 'step-upcoming' : ''}" data-step="${displayIndex}" aria-live="polite"><div class="step-count">${isUpcoming ? 'UP NEXT' : 'CURRENT PHASE'} <span>· ${String(displayIndex + 1).padStart(2, '0')} / ${String(currentRecipe.steps.length).padStart(2, '0')}</span></div><h1>${esc(displayStep.title)}</h1><div class="water-target"><span>GOAL TOTAL</span><strong>${esc(displayStep.target)}<small>g</small></strong><b>${phaseAmount ? `+${phaseAmount}g TO ADD THIS PHASE` : 'NO ADDITIONAL POUR'}</b></div><div class="step-meta"><span>${isUpcoming ? `STARTS IN <span id="phase-countdown">${fmt(Math.max(0, Math.floor(displayStep.at - elapsed)))}</span>` : `STARTED ${fmt(displayStep.at)}`}</span><b>AT ${fmt(displayStep.at)}</b></div><p>${esc(displayStep.note)}</p></section>
    <section class="step-dots" aria-label="Step ${displayIndex + 1} of ${currentRecipe.steps.length}">${currentRecipe.steps.map((_, i) => `<i class="${i === displayIndex ? 'active' : i < activeStep ? 'done' : ''}" aria-hidden="true"></i>`).join('')}</section>
    <p class="timer-hint">${isUpcoming ? 'Next pour is coming up. Get your kettle ready.' : 'Steps advance automatically.'}</p>
    <div class="brew-controls"><span class="timer-status" role="status" aria-live="polite">${running ? 'Timer running' : isCountingDown ? `Starting in ${startCountdown}…` : isComplete ? 'Brew complete' : isPaused ? 'Timer paused' : 'Tap Start to begin'}</span><button class="pause-button ${running ? 'is-running' : ''} ${isPaused ? 'is-paused' : ''}" id="pause" type="button" aria-label="${running ? 'Pause timer' : 'Resume timer'}" ${!running && !isPaused ? 'disabled' : ''}><span class="pause-icon" aria-hidden="true">${running ? 'Ⅱ' : '▶'}</span><span>${running ? 'Pause' : 'Resume'}</span></button></div>`, 'brew');
  if (!prefersReducedMotion()) {
    if (animateStep) {
      document.querySelectorAll('.step-card, .step-dots').forEach((element, index) => element.animate?.(
        [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 240, delay: index * 35, easing: 'cubic-bezier(.22,1,.36,1)' }
      ));
    }
    if (isCountingDown) {
      document.querySelector('#elapsed')?.animate?.(
        [{ opacity: 0.72, transform: 'scale(0.9)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' }
      );
    }
  }
  requireElement('#exit-brew').onclick = exitBrew;
  requireElement('#reset').onclick = resetBrew;
  document.querySelector('#timer-start')?.addEventListener('click', startWithCountdown);
  requireElement('#pause').onclick = () => { if (running || isPaused) toggleTimer(); };
  if (running) {
    timerBase = elapsed; timerStartedAt = Date.now();
    timerId = setInterval(tickBrew, 50);
  }
}

home();

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && running) {
    elapsed = currentElapsed();
    timerBase = elapsed;
    timerStartedAt = Date.now();
    persistBrew();
  }
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {}));
}

export {
  builtInRecipes,
  parseTime,
  fmt,
  ratio,
  isValidStoredRecipe,
  stepIndexAtElapsed,
  PHASE_PREVIEW_SECONDS,
};
