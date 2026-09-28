import './style.css';

const STORAGE_KEY = 'overpour.recipes.v1';
const BREW_KEY = 'overpour.brew.v1';
const PREFERRED_KEY = 'overpour.preferred.v1';
const builtInRecipes = [
  { id: 'daily', name: 'Daily V60', brewer: 'V60 · CAFEC T90', coffee: 18, water: 300, time: '3:46', color: 'terracotta', builtIn: true, prep: ['Water: 96°C', 'Grind: coarse · DF54 at 90', 'Tetsu Kasuya 4:6 · 70/50 split', 'Pour when the bed drains'], steps: [
    { title: 'Pour 1 · Bloom', at: 0, note: 'Pour to 70g for a brighter cup.', target: 70 },
    { title: 'Pour 2', at: 45, note: 'When the bed drains, pour to 120g (50g more).', target: 120 },
    { title: 'Pour 3', at: 80, note: 'When the bed drains, pour to 180g.', target: 180 },
    { title: 'Pour 4', at: 120, note: 'When the bed drains, pour to 240g.', target: 240 },
    { title: 'Pour 5', at: 170, note: 'When the bed drains, pour to 300g.', target: 300 },
    { title: 'Drawdown', at: 226, note: 'Finish when the bed drains.', target: 300 }
  ] },
  { id: 'clean', name: 'Clean & Sweet', brewer: 'Kalita Wave', coffee: 20, water: 320, time: '3:15', color: 'gold', builtIn: true, steps: [
    { title: 'Bloom', at: 40, note: 'Pour 60g of water and stir to wet the grounds.', target: 60 },
    { title: 'First pour', at: 80, note: 'Pour to 160g, keeping the bed level.', target: 160 },
    { title: 'Second pour', at: 120, note: 'Pour to 240g in small circles.', target: 240 },
    { title: 'Finish', at: 195, note: 'Pour the remaining water to 320g. Let it draw down.', target: 320 }
  ] },
  { id: 'bright', name: 'Bright Morning', brewer: 'Origami', coffee: 15, water: 250, time: '2:30', color: 'sage', builtIn: true, steps: [
    { title: 'Bloom', at: 30, note: 'Pour 45g of water over the grounds.', target: 45 },
    { title: 'Pour', at: 80, note: 'Pour steadily to 150g. Keep the water below the rim.', target: 150 },
    { title: 'Finish', at: 150, note: 'Add the final 100g then allow the coffee to draw down.', target: 250 }
  ] },
  { id: 'v60-20-300', name: 'V60 20:300', brewer: 'V60', coffee: 20, water: 300, time: '3:45', color: 'gold', builtIn: true, steps: [
    { title: 'Pour 1', at: 0, note: 'Pour to 70g. A larger first pour brings out acidity.', target: 70 },
    { title: 'Pour 2', at: 45, note: 'Pour to 120g. This first 40% sets sweetness and brightness.', target: 120 },
    { title: 'Pour 3', at: 90, note: 'Pour to 210g. Large, steady pours build body and strength.', target: 210 },
    { title: 'Pour 4', at: 135, note: 'Pour to 300g in two large pours for a tea-like cup.', target: 300 },
    { title: 'Drawdown', at: 225, note: 'Let the coffee drain.', target: 300 }
  ] },
  { id: 'v60-15-250', name: 'V60 15:250', brewer: 'V60', coffee: 15, water: 250, time: '2:30', color: 'sage', builtIn: true, prep: ['Grind: medium-fine', 'Use very hot water, especially for light roasts', 'Rinse filter with just-boiled water to remove paper taste and preheat the cone', 'Make a small well in the grounds'], steps: [
    { title: 'Bloom', at: 0, note: 'Pour to 30g, then swirl until evenly mixed.', target: 30 },
    { title: 'Pour 2', at: 45, note: 'Pour to 150g over about 30 seconds.', target: 150 },
    { title: 'Pour 3', at: 75, note: 'Pour to 250g over 30 seconds, a little slower.', target: 250 },
    { title: 'Stir', at: 105, note: 'Stir clockwise, then anticlockwise. Swirl during drawdown to level the bed.', target: 250 },
    { title: 'Drawdown', at: 150, note: 'Let the coffee drain.', target: 250 }
  ] }
];

const app = document.querySelector('#app');
const parseTime = value => {
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(String(value).trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
};
const fmt = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const ratio = recipe => `1:${(Number(recipe.water) / Number(recipe.coffee)).toFixed(1).replace(/\.0$/, '')}`;
const readJson = (key, fallback) => {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
  catch { return fallback; }
};
let customRecipes = readJson(STORAGE_KEY, []);
if (!Array.isArray(customRecipes)) customRecipes = [];
customRecipes = customRecipes.filter(isValidStoredRecipe);
let recipes = [...builtInRecipes, ...customRecipes.filter(isValidStoredRecipe).map(recipe => ({ ...recipe, builtIn: false }))];
let currentRecipe = recipes[0];
let activeStep = 0;
let elapsed = 0;
let running = false;
let timerId;
let timerStartedAt = 0;
let timerBase = 0;
let notice = '';
let previewUntil = null;

function isValidStoredRecipe(recipe) {
  return recipe && typeof recipe.id === 'string' && typeof recipe.name === 'string' && typeof recipe.brewer === 'string' &&
    Number.isFinite(Number(recipe.coffee)) && Number(recipe.coffee) > 0 && Number.isFinite(Number(recipe.water)) && Number(recipe.water) > 0 &&
    Number.isFinite(parseTime(recipe.time)) && Array.isArray(recipe.steps) && recipe.steps.length > 0 &&
    (recipe.prep === undefined || Array.isArray(recipe.prep) && recipe.prep.every(note => typeof note === 'string')) &&
    recipe.steps.every(step => step && typeof step.title === 'string' && typeof step.note === 'string' && Number.isFinite(Number(step.at)) && Number.isFinite(Number(step.target)));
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

function setNotice(message) { notice = message; }
function noticeMarkup() { return notice ? `<p class="notice" role="status">${esc(notice)}</p>` : ''; }
function shell(content, page = 'home') {
  app.innerHTML = `<main class="phone ${page}">${content}</main>`;
}

function nav(active) {
  return `<nav class="bottom-nav" aria-label="Main navigation">
    <button class="${active === 'home' ? 'nav-active' : ''}" data-nav="home" aria-current="${active === 'home' ? 'page' : 'false'}"><span aria-hidden="true">⌂</span>Home</button>
    <button class="${active === 'library' ? 'nav-active' : ''}" data-nav="library" aria-current="${active === 'library' ? 'page' : 'false'}"><span aria-hidden="true">▱</span>Library</button>
  </nav>`;
}

function wireNav() {
  document.querySelectorAll('[data-nav="home"]').forEach(button => button.addEventListener('click', () => { setNotice(''); home(); }));
  document.querySelectorAll('[data-nav="library"]').forEach(button => button.addEventListener('click', () => { setNotice(''); library(); }));
}

function home() {
  const preferredId = readJson(PREFERRED_KEY, 'daily');
  const featured = recipes.find(item => item.id === preferredId) || recipes[0];
  const savedBrew = readJson(BREW_KEY, null);
  const canResume = savedBrew && recipes.some(item => item.id === savedBrew.recipeId);
  shell(`
    <header class="home-header"><div class="wordmark"><span class="drop" aria-hidden="true">●</span> overpour</div><span class="offline-label"><i></i> Offline ready</span></header>
    <section class="hero"><h1>Choose a<br><em>recipe.</em></h1></section>
    ${canResume ? `<button class="resume-card" id="resume"><span><small>BREW IN PROGRESS</small><strong>${esc(recipes.find(item => item.id === savedBrew.recipeId).name)}</strong></span><b>Resume ${fmt(Math.max(0, savedBrew.elapsed || 0))} <span aria-hidden="true">→</span></b></button>` : ''}
    <button class="featured card" data-open="${esc(featured.id)}" aria-label="Open ${esc(featured.name)} recipe"><span class="featured-copy"><span class="eyebrow">FEATURED</span><strong class="featured-title">${esc(featured.name)}</strong><span>${esc(featured.coffee)}g coffee · ${esc(featured.water)}g water · ${esc(featured.time)}</span><span class="start-pill">View recipe <b aria-hidden="true">→</b></span></span><span class="coffee-orb ${esc(featured.color || 'terracotta')}" aria-hidden="true">☕</span></button>
    <section class="library-heading"><div><h2>Recipes</h2></div><button class="text-button" id="see-all">All recipes <span aria-hidden="true">›</span></button></section>
    <section class="recipe-list" aria-label="Recipes">${recipes.slice(0, 4).map(recipeRow).join('')}</section>
    ${recipes.length > 4 ? `<button class="text-button more-recipes" id="more">See all ${recipes.length} recipes →</button>` : ''}
    ${noticeMarkup()}${nav('home')}`, 'home');
  document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => selectRecipe(button.dataset.open)));
  document.querySelector('#see-all').onclick = library;
  document.querySelector('#more')?.addEventListener('click', library);
  document.querySelector('#resume')?.addEventListener('click', resumeBrew);
  wireNav();
}

function recipeRow(recipe, index = recipes.indexOf(recipe)) {
  return `<button class="recipe-row" data-open="${esc(recipe.id)}"><span class="number">${String(index + 1).padStart(2, '0')}</span><span class="row-main"><strong>${esc(recipe.name)}</strong><small>${esc(recipe.brewer)} · ${ratio(recipe)}${recipe.builtIn ? '' : ' · CUSTOM'}</small></span><span class="row-time">${esc(recipe.time)}</span><span class="chev" aria-hidden="true">›</span></button>`;
}

function library() {
  shell(`<header class="page-header"><button class="icon-button" id="back" aria-label="Back">←</button><div><h1>Library</h1></div><span></span></header>
    <p class="page-intro">Recipes save on this device and work offline.</p>
    <button class="primary-button create-recipe" id="create">＋ Create a recipe</button>
    <section class="library-group"><p class="eyebrow">ALL RECIPES · ${recipes.length}</p><div class="recipe-list">${recipes.map(recipeRow).join('')}</div></section>
    ${noticeMarkup()}${nav('library')}`, 'library');
  document.querySelector('#back').onclick = home;
  document.querySelector('#create').onclick = () => recipeEditor();
  document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => selectRecipe(button.dataset.open)));
  wireNav();
}

function selectRecipe(id) {
  setNotice('');
  const selected = recipes.find(item => item.id === id);
  if (!selected) return library();
  currentRecipe = selected;
  const saved = readJson(BREW_KEY, null);
  if (!saved || saved.recipeId !== currentRecipe.id) clearBrew();
  detail();
}

function detail() {
  const saved = readJson(BREW_KEY, null);
  const hasCurrentBrew = saved?.recipeId === currentRecipe.id;
  shell(`<header class="detail-header"><button class="icon-button back" aria-label="Back">←</button><span>RECIPE</span>${currentRecipe.builtIn ? '<button class="text-button edit-recipe" id="duplicate">Make a copy</button>' : '<button class="text-button edit-recipe" id="edit">Edit recipe</button>'}</header>
    <section class="detail-hero"><div class="coffee-orb large ${esc(currentRecipe.color || 'terracotta')}" aria-hidden="true">☕</div><p class="eyebrow">${esc(currentRecipe.brewer).toUpperCase()}</p><h1>${esc(currentRecipe.name)}</h1></section>
    <section class="metrics" aria-label="Recipe measurements"><div><strong>${esc(currentRecipe.coffee)}g</strong><span>COFFEE</span></div><div><strong>${esc(currentRecipe.water)}g</strong><span>WATER</span></div><div><strong>${ratio(currentRecipe)}</strong><span>RATIO</span></div><div><strong>${esc(currentRecipe.time)}</strong><span>TIME</span></div></section>
    ${currentRecipe.prep?.length ? `<section class="recipe-prep"><p class="eyebrow">PREP</p><ul>${currentRecipe.prep.map(note => `<li>${esc(note)}</li>`).join('')}</ul></section>` : ''}
    <section class="method"><p class="eyebrow">METHOD</p>${currentRecipe.steps.map((step, i) => `<div class="method-step"><span>${String(i + 1).padStart(2, '0')}</span><div><strong>${esc(step.title)}</strong><p>${esc(step.note)}</p></div><small>${fmt(step.at)}</small></div>`).join('')}</section>
    <div class="sticky-action"><button class="primary-button" id="begin">${hasCurrentBrew ? 'Continue brewing' : 'Brew this recipe'} <span aria-hidden="true">→</span></button><button class="favorite-button" id="favorite">${readJson(PREFERRED_KEY, 'daily') === currentRecipe.id ? '★ Default recipe' : '☆ Set as default'}</button></div>
    ${noticeMarkup()}`, 'detail');
  document.querySelector('.back').onclick = library;
  document.querySelector('#begin').onclick = beginBrew;
  document.querySelector('#duplicate')?.addEventListener('click', () => recipeEditor(currentRecipe.id, true));
  document.querySelector('#edit')?.addEventListener('click', () => recipeEditor(currentRecipe.id));
  document.querySelector('#favorite').onclick = () => {
    try { localStorage.setItem(PREFERRED_KEY, JSON.stringify(currentRecipe.id)); detail(); }
    catch { setNotice('Could not save default recipe.'); detail(); }
  };
}

function editorStep(step = { title: '', at: 0, note: '', target: '' }, index = 0) {
  return `<fieldset class="editor-step" data-step="${index}"><legend>Step ${index + 1}</legend><button class="remove-step" type="button" aria-label="Remove step ${index + 1}" ${index === 0 ? 'disabled' : ''}>Remove</button>
    <label>Step name<input name="stepTitle" maxlength="40" required value="${esc(step.title)}" placeholder="Bloom"></label>
    <div class="field-pair"><label>At elapsed time<input name="stepAt" required inputmode="numeric" pattern="\\d{1,2}:[0-5]\\d" value="${step.at === '' || step.at == null ? '' : fmt(step.at)}" placeholder="0:45" aria-describedby="time-help"></label><label>Target water (g)<input name="stepTarget" type="number" min="1" step="1" required value="${esc(step.target)}" placeholder="60"></label></div>
    <label>What to do<textarea name="stepNote" maxlength="220" rows="2" required placeholder="Describe the pour and what to look for.">${esc(step.note)}</textarea></label>
  </fieldset>`;
}

function recipeEditor(id = null, duplicate = false) {
  const found = recipes.find(item => item.id === id);
  const source = found || { name: '', brewer: '', coffee: '', water: '', time: '3:00', prep: [], steps: [{ title: 'Bloom', at: 45, note: '', target: '' }, { title: 'Finish', at: 180, note: '', target: '' }] };
  const editing = Boolean(found && !found.builtIn && !duplicate);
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
      <section class="form-card prep-editor"><label>Prep notes (optional)<textarea name="prep" rows="3" maxlength="400">${esc((initial.prep || []).join('\n'))}</textarea></label></section>
      <section class="steps-editor"><div class="section-heading"><div><h2>Steps</h2></div><span>Set time and water target</span></div><div id="step-list">${initial.steps.map(editorStep).join('')}</div><button class="secondary-button add-step" id="add-step" type="button">＋ Add a step</button></section>
      <p class="form-error" id="form-error" role="alert"></p>
      <button class="primary-button save-recipe" type="submit">${editing ? 'Save changes' : 'Save recipe'}</button>
      ${editing ? '<button class="delete-recipe" id="delete-recipe" type="button">Delete this recipe</button>' : ''}
    </form>${noticeMarkup()}`, 'editor');
  document.querySelector('#cancel').onclick = () => found && !found.builtIn ? selectRecipe(found.id) : library();
  document.querySelector('#add-step').onclick = () => {
    const list = document.querySelector('#step-list');
    if (list.children.length >= 8) { setFormError('A recipe can have up to 8 steps.'); return; }
    list.insertAdjacentHTML('beforeend', editorStep({ title: '', at: '', note: '', target: '' }, list.children.length));
    renumberEditorSteps();
  };
  document.querySelector('#step-list').addEventListener('click', event => {
    const button = event.target.closest('.remove-step');
    if (button && document.querySelectorAll('.editor-step').length > 1) { button.closest('.editor-step').remove(); renumberEditorSteps(); }
  });
  document.querySelector('#recipe-form').addEventListener('submit', event => saveRecipe(event, editing ? found.id : null));
  document.querySelector('#delete-recipe')?.addEventListener('click', () => deleteRecipe(found.id));
}

function renumberEditorSteps() {
  document.querySelectorAll('.editor-step').forEach((step, index) => {
    step.dataset.step = index;
    step.querySelector('legend').textContent = `Step ${index + 1}`;
    step.querySelector('.remove-step').setAttribute('aria-label', `Remove step ${index + 1}`);
    step.querySelector('.remove-step').disabled = index === 0;
  });
}

function setFormError(message) { const element = document.querySelector('#form-error'); if (element) element.textContent = message; }

function saveRecipe(event, id) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const name = String(data.get('name') || '').trim();
  const brewer = String(data.get('brewer') || '').trim();
  const coffee = Number(data.get('coffee'));
  const water = Number(data.get('water'));
  const time = String(data.get('time') || '').trim();
  const prep = String(data.get('prep') || '').split('\n').map(note => note.trim()).filter(Boolean);
  const totalSeconds = parseTime(time);
  const titles = data.getAll('stepTitle').map(value => String(value).trim());
  const times = data.getAll('stepAt').map(value => String(value).trim());
  const targets = data.getAll('stepTarget').map(Number);
  const notes = data.getAll('stepNote').map(value => String(value).trim());
  if (!name || !brewer || !Number.isFinite(coffee) || coffee <= 0 || !Number.isFinite(water) || water <= 0 || !Number.isFinite(totalSeconds) || totalSeconds < 30) {
    setFormError('Add a name, brewer, positive coffee and water amounts, and a valid total time of at least 0:30.'); return;
  }
  if (titles.length < 1 || titles.length > 8 || titles.some((title, i) => !title || !notes[i] || !Number.isFinite(targets[i]) || targets[i] <= 0 || targets[i] > water || !Number.isFinite(parseTime(times[i])))) {
    setFormError('Complete each step with a name, instruction, time, and water target no greater than the recipe water amount.'); return;
  }
  const stepTimes = times.map(parseTime);
  if (stepTimes.some((value, index) => (index ? value <= stepTimes[index - 1] : value < 0) || value > totalSeconds)) {
    setFormError('Step times must increase and stay within the total brew time.'); return;
  }
  if (targets.some((value, index) => value < (index ? targets[index - 1] : 0)) || targets.at(-1) !== water) {
    setFormError('Water targets must rise through the recipe and the last step must reach the full water amount.'); return;
  }
  const newId = globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const recipe = { id: id || `custom-${newId}`, name, brewer, coffee, water, time, prep, color: id ? recipes.find(item => item.id === id)?.color || 'terracotta' : ['terracotta', 'gold', 'sage'][customRecipes.length % 3], steps: titles.map((title, index) => ({ title, at: stepTimes[index], note: notes[index], target: targets[index] })) };
  const previous = customRecipes;
  customRecipes = id ? customRecipes.map(item => item.id === id ? recipe : item) : [...customRecipes, recipe];
  if (!persistRecipes()) { customRecipes = previous; setFormError('Could not save recipes on this device. Check available storage and try again.'); return; }
  if (readJson(BREW_KEY, null)?.recipeId === recipe.id) clearBrew();
  currentRecipe = recipes.find(item => item.id === recipe.id);
  setNotice('Recipe saved on this device.');
  detail();
}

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
  if (readJson(BREW_KEY, null)?.recipeId === id) clearBrew();
  setNotice(`${recipe.name} deleted.`);
  library();
}

function beginBrew() {
  const saved = readJson(BREW_KEY, null);
  if (saved?.recipeId !== currentRecipe.id) {
    activeStep = 0; elapsed = 0; running = false;
    persistBrew();
  }
  renderBrew();
}

function resumeBrew() {
  const saved = readJson(BREW_KEY, null);
  const recipe = recipes.find(item => item.id === saved?.recipeId);
  if (!recipe) return home();
  currentRecipe = recipe;
  activeStep = Math.min(saved.activeStep || 0, recipe.steps.length - 1);
  elapsed = Math.min(saved.elapsed || 0, parseTime(recipe.time));
  activeStep = Math.max(activeStep, stepIndexAtElapsed(recipe, elapsed));
  running = false;
  renderBrew();
}

function currentElapsed() {
  return running ? Math.min(parseTime(currentRecipe.time), timerBase + Math.floor((Date.now() - timerStartedAt) / 1000)) : elapsed;
}

function stepIndexAtElapsed(recipe, seconds) {
  let index = 0;
  while (index + 1 < recipe.steps.length && recipe.steps[index + 1].at <= seconds) index++;
  return index;
}

const PHASE_PREVIEW_SECONDS = 10;
function visibleStepIndex() {
  const timedIndex = stepIndexAtElapsed(currentRecipe, elapsed);
  const nextIndex = timedIndex + 1;
  if (running && nextIndex < currentRecipe.steps.length && currentRecipe.steps[nextIndex].at - elapsed <= PHASE_PREVIEW_SECONDS) return nextIndex;
  return activeStep;
}

function persistBrew() {
  const savedElapsed = currentElapsed();
  const payload = { recipeId: currentRecipe.id, activeStep, elapsed: savedElapsed, running, savedAt: Date.now() };
  try { localStorage.setItem(BREW_KEY, JSON.stringify(payload)); } catch { /* Brewing can continue if storage is full. */ }
}

function clearBrew() {
  stopTimer(); elapsed = 0; activeStep = 0; running = false; previewUntil = null;
  try { localStorage.removeItem(BREW_KEY); } catch { /* Ignore unavailable storage. */ }
}

function stopTimer() {
  if (timerId) clearInterval(timerId);
  timerId = undefined;
}

function toggleTimer() {
  let stepChanged = false;
  if (running) {
    elapsed = currentElapsed(); running = false; stopTimer(); persistBrew();
  } else {
    const timedStep = stepIndexAtElapsed(currentRecipe, elapsed);
    if (timedStep > activeStep) { activeStep = timedStep; stepChanged = true; }
    previewUntil = null;
    timerBase = elapsed; timerStartedAt = Date.now(); running = true;
  }
  renderBrew(stepChanged);
}

function tickBrew() {
  elapsed = currentElapsed();
  const duration = parseTime(currentRecipe.time);
  if (elapsed >= duration) { elapsed = duration; running = false; stopTimer(); previewUntil = null; }
  let stepChanged = false;
  if (previewUntil === null || elapsed >= previewUntil) {
    previewUntil = null;
    const timedStep = stepIndexAtElapsed(currentRecipe, elapsed);
    if (timedStep > activeStep) { activeStep = timedStep; stepChanged = true; }
  }
  const shownStep = document.querySelector('.step-card')?.dataset.step;
  if (shownStep !== String(visibleStepIndex())) { persistBrew(); renderBrew(true); return; }
  const timeLabel = document.querySelector('#elapsed');
  const ring = document.querySelector('.progress-ring');
  if (timeLabel) timeLabel.textContent = fmt(elapsed);
  if (ring) ring.style.setProperty('--progress', `${(elapsed / duration) * 100}%`);
  const phaseCountdown = document.querySelector('#phase-countdown');
  const countdownIndex = visibleStepIndex();
  if (phaseCountdown && countdownIndex > activeStep) phaseCountdown.textContent = fmt(Math.max(0, currentRecipe.steps[countdownIndex].at - elapsed));
  persistBrew();
  if (stepChanged || !running) renderBrew(stepChanged);
}

function renderBrew(animateStep = false) {
  stopTimer();
  const displayIndex = visibleStepIndex();
  const displayStep = currentRecipe.steps[displayIndex];
  const previousTarget = displayIndex > 0 ? Number(currentRecipe.steps[displayIndex - 1].target) : 0;
  const phaseAmount = Math.max(0, Number(displayStep.target) - previousTarget);
  const isUpcoming = displayIndex > activeStep;
  const complete = activeStep === currentRecipe.steps.length - 1;
  const duration = parseTime(currentRecipe.time);
  shell(`<header class="brew-header"><button class="icon-button" id="exit-brew" aria-label="Pause and return to recipe">×</button><div><span>BREWING</span><strong>${esc(currentRecipe.name)}</strong></div><button class="icon-button reset" id="reset" aria-label="Restart brew">↻</button></header>
    <section class="timer-stage"><div class="progress-ring" style="--progress:${duration ? (elapsed / duration) * 100 : 0}%" role="timer" aria-label="${fmt(elapsed)} elapsed of ${esc(currentRecipe.time)}">${currentRecipe.steps.map((phase, i) => `<i class="phase-marker ${i <= activeStep ? 'phase-done' : ''} ${i === displayIndex ? 'phase-current' : ''}" style="--angle:${duration ? (phase.at / duration) * 360 : 0}deg" aria-hidden="true"></i>`).join('')}<div class="timer-inner"><span>ELAPSED</span><strong id="elapsed">${fmt(elapsed)}</strong><small>of ${esc(currentRecipe.time)}</small></div></div></section>
    <section class="step-card ${isUpcoming ? 'step-upcoming' : ''}" data-step="${displayIndex}" aria-live="polite"><div class="step-count">${isUpcoming ? 'UP NEXT' : 'CURRENT PHASE'} <span>· ${String(displayIndex + 1).padStart(2, '0')} / ${String(currentRecipe.steps.length).padStart(2, '0')}</span></div><h1>${esc(displayStep.title)}</h1><div class="water-target"><span>${phaseAmount ? (isUpcoming ? 'GET READY · ADD' : 'ADD THIS PHASE') : 'NO POUR · LET IT DRAIN'}</span><strong>${phaseAmount ? `+${phaseAmount}<small>g</small>` : '—'}</strong><b>POUR TO ${esc(displayStep.target)}g TOTAL</b></div><div class="step-meta"><span>${isUpcoming ? `STARTS IN <span id="phase-countdown">${fmt(Math.max(0, displayStep.at - elapsed))}</span>` : `STARTED ${fmt(displayStep.at)}`}</span><b>AT ${fmt(displayStep.at)}</b></div><p>${esc(displayStep.note)}</p></section>
    <section class="step-dots" aria-label="Step ${displayIndex + 1} of ${currentRecipe.steps.length}">${currentRecipe.steps.map((_, i) => `<i class="${i === displayIndex ? 'active' : i < activeStep ? 'done' : ''}" aria-hidden="true"></i>`).join('')}</section>
    <p class="timer-hint">${isUpcoming ? 'Next pour is coming up. Get your kettle ready.' : 'Steps advance automatically.'}</p>
    <div class="brew-controls"><button class="secondary-button" id="prev" ${activeStep === 0 ? 'disabled' : ''}>Back</button><button class="timer-button" id="timer" aria-label="${running ? 'Pause timer' : 'Start timer'}">${running ? 'Ⅱ' : '▶'}</button><button class="secondary-button" id="next" aria-label="${complete ? 'Finish brew' : 'Skip step'}">${complete ? 'Finish' : 'Skip'}</button></div>`, 'brew');
  if (animateStep && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.step-card, .step-dots').forEach((element, index) => element.animate(
      [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 240, delay: index * 35, easing: 'cubic-bezier(.2,.8,.2,1)' }
    ));
  }
  document.querySelector('#exit-brew').onclick = () => { if (running) { elapsed = currentElapsed(); running = false; } stopTimer(); persistBrew(); detail(); };
  document.querySelector('#reset').onclick = () => { elapsed = 0; activeStep = 0; running = false; previewUntil = null; stopTimer(); persistBrew(); renderBrew(); };
  document.querySelector('#timer').onclick = toggleTimer;
  document.querySelector('#prev').onclick = () => {
    if (activeStep > 0) {
      if (running) {
        const timedStep = stepIndexAtElapsed(currentRecipe, elapsed);
        previewUntil = currentRecipe.steps.find((step, index) => index > timedStep && step.at > elapsed)?.at ?? parseTime(currentRecipe.time);
      }
      activeStep--; persistBrew(); renderBrew(true);
    }
  };
  document.querySelector('#next').onclick = () => {
    if (complete) finish();
    else { activeStep++; previewUntil = null; persistBrew(); renderBrew(true); }
  };
  if (running) {
    timerBase = elapsed; timerStartedAt = Date.now();
    timerId = setInterval(tickBrew, 1000);
  }
}

function finish() {
  elapsed = currentElapsed(); running = false; stopTimer();
  try { localStorage.removeItem(BREW_KEY); } catch { /* Ignore unavailable storage. */ }
  shell(`<section class="finish"><div class="finish-cup" aria-hidden="true">☕</div><h1>Enjoy your<br><em>coffee.</em></h1><button class="primary-button" id="home">Back to recipes</button></section>`, 'finish');
  document.querySelector('#home').onclick = home;
}

function restoreBrew() {
  const saved = readJson(BREW_KEY, null);
  if (!saved) return;
  const recipe = recipes.find(item => item.id === saved.recipeId);
  if (!recipe) { clearBrew(); return; }
  const elapsedBeforePause = Math.max(0, Number(saved.elapsed) || 0);
  const interruption = saved.running ? Math.floor(Math.max(0, Date.now() - (Number(saved.savedAt) || Date.now())) / 1000) : 0;
  currentRecipe = recipe;
  activeStep = Math.min(Math.max(0, Number(saved.activeStep) || 0), recipe.steps.length - 1);
  elapsed = Math.min(parseTime(recipe.time), elapsedBeforePause + interruption);
  activeStep = Math.max(activeStep, stepIndexAtElapsed(recipe, elapsed));
  running = false;
  persistBrew();
}

restoreBrew();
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
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
