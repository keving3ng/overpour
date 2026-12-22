import { appState, setNotice } from '../app-state.js';
import { clearBrew } from '../brew-session.js';
import { fmt, FORM_ERROR_TOO_MANY_STEPS, MAX_STEPS, parseTime, validateRecipeForm } from '../recipe-validation.js';
import { persistRecipes, preferredRecipeId, savePreferredRecipeId } from '../recipe-store.js';
import { DEFAULT_RECIPE_COLOR, DEFAULT_RECIPE_ID, RECIPE_COLORS } from '../recipes.js';
import { esc, noticeMarkup, queryAll, requireElement, setFormError } from './dom.js';
import { ADD_STEP_MS, slideUpIn } from './motion.js';
import { routes } from './routes.js';
import { shell } from './shell.js';
import { mayLeaveEditor, watchForUnsavedChanges } from './unsaved-changes.js';
import { protectFirstRecipe } from './storage-protection.js';

/** @typedef {import('../types.js').EditorStepDraft} EditorStepDraft */
/** @typedef {import('../types.js').Recipe} Recipe */
/** @typedef {import('../types.js').RecipeDraft} RecipeDraft */
/** @typedef {import('../types.js').Step} Step */

const ADD_STEP_SLIDE_PX = 8;
const RANDOM_ID_RADIX = 36;
const DECIMAL_POINT_PREFIX_LENGTH = 2;
const FIELD_ERROR_ID = 'field-error';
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

/** @param {Step | EditorStepDraft} step @returns {{ title: string, facts: string }} */
function stepSummaryText(step) {
  const time = typeof step.at === 'number' ? fmt(step.at) : '–:––';
  const target = step.target === '' ? '–' : `${step.target} g`;
  return { title: step.title || 'New step', facts: `${time} · ${target}` };
}

/** @param {Step | EditorStepDraft} [step] @param {number} [index] @returns {string} */
function editorStep(step = { title: '', at: '', note: '', target: '' }, index = 0) {
  const atValue = typeof step.at === 'number' ? fmt(step.at) : '';
  const summary = stepSummaryText(step);
  return [
    `<details class="editor-step" name="editor-step" data-step="${index}">`,
    `<summary><span class="step-number"><span class="visually-hidden">Step </span>${index + 1}</span>`,
    `<span class="step-summary-title">${esc(summary.title)}</span><span class="step-summary-facts">${esc(summary.facts)}</span></summary>`,
    `<div class="step-fields">`,
    `<label>Step name<input name="stepTitle" maxlength="40" required value="${esc(step.title)}" placeholder="Bloom"></label>`,
    `<div class="field-pair"><label>Starts at<input name="stepAt" required inputmode="numeric" pattern="\\d{1,2}:[0-5]\\d"`,
    ` value="${atValue}" placeholder="0:45" aria-describedby="time-help"></label>`,
    `<label>Pour to (g)<input name="stepTarget" type="number" min="1" step="1" required value="${esc(step.target)}" placeholder="60"></label></div>`,
    `<label>What to do<textarea name="stepNote" maxlength="220" rows="2" required`,
    ` placeholder="Describe the pour and what to look for.">${esc(step.note)}</textarea></label>`,
    `<button class="remove-step" type="button" aria-label="Remove step ${index + 1}" ${index === 0 ? 'disabled' : ''}>Remove step</button>`,
    `</div></details>`,
  ].join('');
}

/** @param {Recipe | RecipeDraft} initial @returns {string} */
function notesMarkup(initial) {
  const prep = (initial.prep || []).join('\n');
  const hasNotes = Boolean(initial.description || prep);
  return [
    `<details class="form-card editor-notes"${hasNotes ? ' open' : ''}><summary>Notes <span>optional</span></summary>`,
    `<div class="notes-fields"><label>Flavor notes<textarea name="description" rows="3" maxlength="260"`,
    ` placeholder="What does this method aim to highlight?">${esc(initial.description || '')}</textarea></label>`,
    `<label>Prep notes<textarea name="prep" rows="3" maxlength="400" aria-describedby="prep-help">${esc(prep)}</textarea></label>`,
    `<p class="field-help" id="prep-help">One note per line.</p></div></details>`,
  ].join('');
}

/** @param {Recipe | RecipeDraft} initial @param {boolean} editing @returns {string} */
function editorFormMarkup(initial, editing) {
  return [
    `<form id="recipe-form" novalidate>`,
    `<section class="form-card editor-basics">`,
    `<label>Name<input name="name" maxlength="50" required value="${esc(initial.name)}" placeholder="Sunday V60"></label>`,
    `<div class="field-trio"><label>Coffee (g)<input name="coffee" type="number" min="1" max="100" step="0.1" required`,
    ` value="${esc(initial.coffee)}" placeholder="18"></label>`,
    `<label>Water (g)<input name="water" type="number" min="1" max="2000" step="1" required value="${esc(initial.water)}" placeholder="300"></label>`,
    `<label>Total time<input name="time" required inputmode="numeric" pattern="\\d{1,2}:[0-5]\\d" value="${esc(initial.time)}"`,
    ` placeholder="2:45" aria-describedby="time-help"></label></div>`,
    `<label class="inline-field">Brewer<input name="brewer" maxlength="40" required value="${esc(initial.brewer)}" placeholder="V60 02"></label>`,
    `<p class="field-help" id="time-help">Times are minutes:seconds. Total time runs to the end of the drawdown.</p></section>`,
    notesMarkup(initial),
    `<section class="steps-editor" aria-labelledby="steps-heading"><h2 id="steps-heading">Steps</h2>`,
    `<div id="step-list">${initial.steps.map(editorStep).join('')}</div>`,
    `<button class="secondary-button add-step" id="add-step" type="button">＋ Add a step</button></section>`,
    `<p class="form-error" id="form-error" role="alert"></p>`,
    `<button class="primary-button save-recipe" type="submit">${editing ? 'Save changes' : 'Save recipe'}</button>`,
    `${editing ? '<button class="delete-recipe" id="delete-recipe" type="button">Delete this recipe</button>' : ''}`,
    `</form>`,
  ].join('');
}

/** @param {HTMLDetailsElement} opened */
function closeOtherSteps(opened) {
  queryAll('.editor-step').forEach(step => {
    if (step !== opened && step instanceof HTMLDetailsElement) step.open = false;
  });
}

/** @param {HTMLElement} step */
function refreshStepSummary(step) {
  const field = (/** @type {string} */ name) => /** @type {HTMLInputElement | null} */ (step.querySelector(`[name="${name}"]`))?.value.trim() ?? '';
  const seconds = parseTime(field('stepAt'));
  const target = Number(field('stepTarget'));
  const summary = stepSummaryText({
    title: field('stepTitle'),
    at: Number.isFinite(seconds) ? seconds : '',
    note: '',
    target: field('stepTarget') && Number.isFinite(target) ? target : '',
  });
  const title = step.querySelector('.step-summary-title');
  const facts = step.querySelector('.step-summary-facts');
  if (title) title.textContent = summary.title;
  if (facts) facts.textContent = summary.facts;
}

function renumberEditorSteps() {
  queryAll('.editor-step').forEach((step, index) => {
    step.dataset.step = String(index);
    const number = step.querySelector('.step-number');
    if (number) number.innerHTML = `<span class="visually-hidden">Step </span>${index + 1}`;
    const removeButton = /** @type {HTMLButtonElement | null} */ (step.querySelector('.remove-step'));
    if (!removeButton) return;
    removeButton.setAttribute('aria-label', `Remove step ${index + 1}`);
    removeButton.disabled = index === 0;
  });
}

function addEditorStep() {
  const list = requireElement('#step-list');
  if (list.children.length >= MAX_STEPS) {
    setFormError(FORM_ERROR_TOO_MANY_STEPS);
    return;
  }
  list.insertAdjacentHTML('beforeend', editorStep({ title: '', at: '', note: '', target: '' }, list.children.length));
  renumberEditorSteps();
  const added = /** @type {HTMLDetailsElement} */ (list.lastElementChild);
  added.open = true;
  closeOtherSteps(added);
  /** @type {HTMLInputElement | null} */ (added.querySelector('[name="stepTitle"]'))?.focus();
  slideUpIn(added, { fromOpacity: 0, offsetPx: ADD_STEP_SLIDE_PX, durationMs: ADD_STEP_MS });
}

/** @param {Event} event */
function removeEditorStep(event) {
  const target = event.target;
  const button = target instanceof Element ? target.closest('.remove-step') : null;
  if (!button || queryAll('.editor-step').length <= 1) return;
  const step = button.closest('.editor-step');
  const neighbour = step?.previousElementSibling;
  step?.remove();
  renumberEditorSteps();
  /** @type {HTMLElement | null | undefined} */ (neighbour?.querySelector('summary'))?.focus();
}

/** @param {HTMLFormElement} form */
function wireStepList(form) {
  const list = requireElement('#step-list');
  list.addEventListener('click', removeEditorStep);
  list.addEventListener('input', event => {
    const step = event.target instanceof Element ? event.target.closest('.editor-step') : null;
    if (step instanceof HTMLElement) refreshStepSummary(step);
  });
  list.addEventListener('toggle', event => {
    if (event.target instanceof HTMLDetailsElement && event.target.open) closeOtherSteps(event.target);
  }, true);
  form.addEventListener('input', event => {
    if (event.target instanceof Element && event.target.hasAttribute('aria-invalid')) clearFieldError(form);
  });
}

/** @param {HTMLFormElement} form */
function clearFieldError(form) {
  form.querySelector(`#${FIELD_ERROR_ID}`)?.remove();
  form.querySelectorAll('[aria-invalid]').forEach(field => {
    field.removeAttribute('aria-invalid');
    const describedBy = (field.getAttribute('aria-describedby') ?? '').split(' ').filter(id => id && id !== FIELD_ERROR_ID);
    if (describedBy.length) field.setAttribute('aria-describedby', describedBy.join(' '));
    else field.removeAttribute('aria-describedby');
  });
}

/**
 * @param {HTMLFormElement} form
 * @param {import('../recipe-validation.js').FormFieldLocation} location
 * @param {string} message
 * @returns {boolean}
 */
function showInvalidField(form, location, message) {
  const field = /** @type {HTMLElement | undefined} */ (Array.from(form.querySelectorAll(`[name="${location.name}"]`))[location.index]);
  const besideField = field?.closest('.field-pair, .field-trio') ?? field?.closest('label');
  if (!field || !besideField) return false;
  const holder = field.closest('details');
  if (holder) {
    holder.open = true;
    if (holder.classList.contains('editor-step')) closeOtherSteps(holder);
  }
  const error = document.createElement('p');
  error.className = 'field-error';
  error.id = FIELD_ERROR_ID;
  error.textContent = message;
  besideField.after(error);
  field.setAttribute('aria-invalid', 'true');
  field.setAttribute('aria-describedby', [FIELD_ERROR_ID, field.getAttribute('aria-describedby')].filter(Boolean).join(' '));
  field.focus();
  error.scrollIntoView({ block: 'nearest' });
  return true;
}

/**
 * @param {string | null} [id]
 */
export function renderEditor(id = null) {
  const found = appState.recipes.find(item => item.id === id && !item.builtIn);
  /** @type {Recipe | RecipeDraft} */
  const initial = found || NEW_RECIPE_DEFAULTS;
  const editing = Boolean(found);
  setNotice('');
  shell([
    `<header class="page-header"><button class="icon-button" id="cancel" aria-label="Cancel">×</button>`,
    `<div><h1>${editing ? 'Edit recipe' : 'New recipe'}</h1></div><span></span></header>`,
    `${editorFormMarkup(initial, editing)}${noticeMarkup()}`,
  ].join(''), 'editor', { recipeId: id });
  requireElement('#cancel').onclick = () => {
    if (!mayLeaveEditor()) return;
    if (found) routes().selectRecipe(found.id);
    else routes().library();
  };
  requireElement('#add-step').onclick = addEditorStep;
  const form = requireElement('#recipe-form');
  wireStepList(/** @type {HTMLFormElement} */ (form));
  watchForUnsavedChanges(/** @type {HTMLFormElement} */ (form));
  const editedId = found ? found.id : null;
  form.addEventListener('submit', event => saveRecipe(event, editedId));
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
  clearFieldError(form);
  setFormError('');
  if (!result.ok) {
    if (!result.field || !showInvalidField(form, result.field, result.message)) setFormError(result.message);
    return;
  }
  const recipe = { id: id || newRecipeId(), color: recipeColor(id), ...result.value };
  const previous = appState.customRecipes;
  appState.customRecipes = previous.some(item => item.id === recipe.id)
    ? previous.map(item => item.id === recipe.id ? recipe : item)
    : [...previous, recipe];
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
