import { appState, setNotice } from '../app-state.js';
import { clearBrew } from '../brew-session.js';
import { fmt, MAX_STEPS, validateRecipeForm } from '../recipe-validation.js';
import { persistRecipes, preferredRecipeId, savePreferredRecipeId } from '../recipe-store.js';
import { DEFAULT_RECIPE_COLOR, DEFAULT_RECIPE_ID, RECIPE_COLORS } from '../recipes.js';
import { esc, noticeMarkup, queryAll, requireElement, setFormError } from './dom.js';
import { ADD_STEP_MS, slideUpIn } from './motion.js';
import { routes } from './routes.js';
import { shell } from './shell.js';
import { protectFirstRecipe } from './storage-protection.js';

/** @typedef {import('../types.js').EditorStepDraft} EditorStepDraft */
/** @typedef {import('../types.js').Recipe} Recipe */
/** @typedef {import('../types.js').RecipeDraft} RecipeDraft */
/** @typedef {import('../types.js').Step} Step */

const ADD_STEP_SLIDE_PX = 8;
const RANDOM_ID_RADIX = 36;
const DECIMAL_POINT_PREFIX_LENGTH = 2;
/** @type {RecipeDraft} */
const NEW_RECIPE_DEFAULTS = {
  name: '',
  brewer: '',
  coffee: '',
  water: '',
  time: '3:00',
  description: '',
  prep: [],
  steps: [{ title: 'Bloom', at: 45, note: '', target: '' }, { title: 'Finish', at: 180, note: '', target: '' }],
};

/** @param {Step | EditorStepDraft} [step] @param {number} [index] @returns {string} */
function editorStep(step = { title: '', at: 0, note: '', target: '' }, index = 0) {
  const atValue = typeof step.at === 'number' ? fmt(step.at) : '';
  return [
    `<fieldset class="editor-step" data-step="${index}"><legend>Step ${index + 1}</legend>`,
    `<button class="remove-step" type="button" aria-label="Remove step ${index + 1}" ${index === 0 ? 'disabled' : ''}>Remove</button>`,
    `<label>Step name<input name="stepTitle" maxlength="40" required value="${esc(step.title)}" placeholder="Bloom"></label>`,
    `<div class="field-pair"><label>At elapsed time<input name="stepAt" required inputmode="numeric" pattern="\\d{1,2}:[0-5]\\d"`,
    ` value="${atValue}" placeholder="0:45" aria-describedby="time-help"></label>`,
    `<label>Target water (g)<input name="stepTarget" type="number" min="1" step="1" required value="${esc(step.target)}" placeholder="60"></label></div>`,
    `<label>What to do<textarea name="stepNote" maxlength="220" rows="2" required`,
    ` placeholder="Describe the pour and what to look for.">${esc(step.note)}</textarea></label>`,
    `</fieldset>`,
  ].join('');
}

/** @param {Recipe | RecipeDraft} initial @param {boolean} editing @returns {string} */
function editorFormMarkup(initial, editing) {
  return [
    `<form id="recipe-form" novalidate>`,
    `<section class="form-card"><label>Recipe name<input name="name" maxlength="50" required value="${esc(initial.name)}" placeholder="Sunday V60"></label>`,
    `<label>Brewer<input name="brewer" maxlength="40" required value="${esc(initial.brewer)}" placeholder="V60 02"></label>`,
    `<div class="field-pair"><label>Coffee (g)<input name="coffee" type="number" min="1" max="100" step="0.1" required`,
    ` value="${esc(initial.coffee)}" placeholder="18"></label>`,
    `<label>Water (g)<input name="water" type="number" min="1" max="2000" step="1" required value="${esc(initial.water)}" placeholder="300"></label></div>`,
    `<label>Total brew time<input name="time" required inputmode="numeric" pattern="\\d{1,2}:[0-5]\\d" value="${esc(initial.time)}"`,
    ` placeholder="2:45" aria-describedby="time-help"></label>`,
    `<p class="field-help" id="time-help">Use minutes and seconds, like 2:45.</p></section>`,
    `<section class="form-card"><label>Flavor and method notes (optional)`,
    `<textarea name="description" rows="3" maxlength="260" placeholder="What does this method aim to highlight?">`,
    `${esc(initial.description || '')}</textarea></label></section>`,
    `<section class="form-card prep-editor"><label>Prep notes (optional)`,
    `<textarea name="prep" rows="3" maxlength="400">${esc((initial.prep || []).join('\n'))}</textarea></label></section>`,
    `<section class="steps-editor"><div class="section-heading"><div><h2>Steps</h2></div><span>Set time and water target</span></div>`,
    `<div id="step-list">${initial.steps.map(editorStep).join('')}</div>`,
    `<button class="secondary-button add-step" id="add-step" type="button">＋ Add a step</button></section>`,
    `<p class="form-error" id="form-error" role="alert"></p>`,
    `<button class="primary-button save-recipe" type="submit">${editing ? 'Save changes' : 'Save recipe'}</button>`,
    `${editing ? '<button class="delete-recipe" id="delete-recipe" type="button">Delete this recipe</button>' : ''}`,
    `</form>`,
  ].join('');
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

function addEditorStep() {
  const list = requireElement('#step-list');
  if (list.children.length >= MAX_STEPS) {
    setFormError(`A recipe can have up to ${MAX_STEPS} steps.`);
    return;
  }
  list.insertAdjacentHTML('beforeend', editorStep({ title: '', at: '', note: '', target: '' }, list.children.length));
  renumberEditorSteps();
  slideUpIn(list.lastElementChild, { fromOpacity: 0, offsetPx: ADD_STEP_SLIDE_PX, durationMs: ADD_STEP_MS });
}

/** @param {Event} event */
function removeEditorStep(event) {
  const target = event.target;
  const button = target instanceof Element ? target.closest('.remove-step') : null;
  if (!button || queryAll('.editor-step').length <= 1) return;
  button.closest('.editor-step')?.remove();
  renumberEditorSteps();
}

/**
 * Shows the recipe editor. Built-in recipes, and `duplicate`, open as a new copy; your own recipes open for editing.
 * @param {string | null} [id]
 * @param {boolean} [duplicate]
 */
export function renderEditor(id = null, duplicate = false) {
  // A copy starts from the recipe as shown, so doses scaled on the detail screen carry over.
  const shown = appState.currentRecipe.id === id ? appState.currentRecipe : undefined;
  const found = duplicate && shown ? shown : appState.recipes.find(item => item.id === id);
  /** @type {Recipe | RecipeDraft} */
  const source = found || NEW_RECIPE_DEFAULTS;
  const editing = Boolean(found && !found.builtIn && !duplicate);
  /** @type {Recipe | RecipeDraft} */
  const initial = found?.builtIn || duplicate ? { ...source, id: '', name: `${source.name} copy` } : source;
  setNotice('');
  shell([
    `<header class="page-header"><button class="icon-button" id="cancel" aria-label="Cancel">×</button>`,
    `<div><h1>${editing ? 'Edit recipe' : 'New recipe'}</h1></div><span></span></header>`,
    `<p class="page-intro">Add recipe details and steps.</p>`,
    `${editorFormMarkup(initial, editing)}${noticeMarkup()}`,
  ].join(''), 'editor');
  requireElement('#cancel').onclick = () => found && !found.builtIn ? routes().selectRecipe(found.id) : routes().library();
  requireElement('#add-step').onclick = addEditorStep;
  requireElement('#step-list').addEventListener('click', removeEditorStep);
  const editedId = editing && found ? found.id : null;
  requireElement('#recipe-form').addEventListener('submit', event => saveRecipe(event, editedId));
  document.querySelector('#delete-recipe')?.addEventListener('click', () => { if (editedId) deleteRecipe(editedId); });
}

/** @param {FormData} data @returns {import('../recipe-validation.js').RecipeFormInput} */
function readRecipeForm(data) {
  const text = (/** @type {string} */ key) => String(data.get(key) || '').trim();
  return {
    name: text('name'),
    brewer: text('brewer'),
    coffee: Number(data.get('coffee')),
    water: Number(data.get('water')),
    time: text('time'),
    description: text('description'),
    prep: text('prep').split('\n').map(note => note.trim()).filter(Boolean),
    stepTitles: data.getAll('stepTitle').map(value => String(value).trim()),
    stepTimes: data.getAll('stepAt').map(value => String(value).trim()),
    stepTargets: data.getAll('stepTarget').map(Number),
    stepNotes: data.getAll('stepNote').map(value => String(value).trim()),
  };
}

/** @returns {string} */
function newRecipeId() {
  const unique = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(RANDOM_ID_RADIX).slice(DECIMAL_POINT_PREFIX_LENGTH)}`;
  return `custom-${unique}`;
}

/** @param {string | null} id @returns {string} */
function recipeColor(id) {
  if (id) return appState.recipes.find(item => item.id === id)?.color || DEFAULT_RECIPE_COLOR;
  return RECIPE_COLORS[appState.customRecipes.length % RECIPE_COLORS.length] ?? DEFAULT_RECIPE_COLOR;
}

/** @param {Event} event @param {string | null} id */
function saveRecipe(event, id) {
  event.preventDefault();
  const form = /** @type {HTMLFormElement} */ (event.currentTarget);
  const result = validateRecipeForm(readRecipeForm(new FormData(form)));
  if (!result.ok) {
    setFormError(result.message);
    return;
  }
  const recipe = { id: id || newRecipeId(), color: recipeColor(id), ...result.value };
  const previous = appState.customRecipes;
  appState.customRecipes = id ? previous.map(item => item.id === id ? recipe : item) : [...previous, recipe];
  if (!persistRecipes()) {
    appState.customRecipes = previous;
    setFormError('Could not save recipes on this device. Check available storage and try again.');
    return;
  }
  if (!id && previous.length === 0) protectFirstRecipe();
  if (appState.currentRecipe.id === recipe.id) clearBrew();
  appState.currentRecipe = appState.recipes.find(item => item.id === recipe.id) ?? appState.currentRecipe;
  setNotice('Recipe saved on this device.');
  routes().detail();
}

/** @param {string} id */
function deleteRecipe(id) {
  const recipe = appState.recipes.find(item => item.id === id);
  if (!recipe || recipe.builtIn) return;
  if (!window.confirm(`Delete “${recipe.name}” from this device?`)) return;
  const previous = appState.customRecipes;
  appState.customRecipes = previous.filter(item => item.id !== id);
  if (!persistRecipes()) {
    appState.customRecipes = previous;
    setNotice('Could not save changes on this device. Check available storage and try again.');
    routes().library();
    return;
  }
  if (preferredRecipeId() === id) savePreferredRecipeId(DEFAULT_RECIPE_ID);
  if (appState.currentRecipe.id === id) clearBrew();
  setNotice(`${recipe.name} deleted.`);
  routes().library();
}
