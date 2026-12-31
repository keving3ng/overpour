import { POURS_PATH, TODAY_PATH, pourFor, todayLine } from '../pour-counter.js';
import { brewCountingEnabled, saveBrewCounting } from '../settings-store.js';
import { isSwitchOn, requireElement, showNotice, showSwitch } from './dom.js';

/** @typedef {import('../types.js').Recipe} Recipe */

/** @param {Recipe} recipe */
export function reportPour(recipe) {
  if (!brewCountingEnabled()) return;
  const request = { method: 'POST', credentials: /** @type {const} */ ('omit'), keepalive: true, headers: { 'content-type': 'application/json' } };
  fetch(POURS_PATH, { ...request, body: JSON.stringify(pourFor(recipe)) })
    .then(response => { if (!response.ok) console.warn(`Brew not counted: HTTP ${response.status}`); })
    .catch(error => console.warn(`Brew not counted: ${error}`));
}

/** @returns {string} */
export function countBrewsMarkup() {
  const on = brewCountingEnabled();
  return [
    `<button class="switch" id="count-toggle" type="button" role="switch" aria-checked="${on}">`,
    `<span>Count my brews</span><b>${on ? 'On' : 'Off'}</b></button>`,
    `<p class="pours-today" id="pours-today" role="status" hidden></p>`,
    `<p>Each finished brew adds one to an anonymous count by method; no account, cookie or id is sent.</p>`,
  ].join('');
}

/** @param {Recipe} recipe */
async function showToday(recipe) {
  const line = requireElement('#pours-today');
  line.hidden = true;
  line.dataset.recipe = recipe.id;
  if (!brewCountingEnabled()) return;
  try {
    const response = await fetch(TODAY_PATH, { credentials: 'omit' });
    const text = response.ok ? todayLine(await response.json(), recipe) : null;
    if (text === null || !line.isConnected || line.dataset.recipe !== recipe.id || !brewCountingEnabled()) return;
    line.textContent = text;
    line.hidden = false;
  } catch (error) {
    console.warn(`Today's brew count unavailable: ${error}`);
  }
}

/** @param {Recipe} recipe */
export function refreshCountBrews(recipe) {
  const on = brewCountingEnabled();
  if (isSwitchOn('#count-toggle') === on && requireElement('#pours-today').dataset.recipe === recipe.id) return;
  showSwitch('#count-toggle', on);
  showToday(recipe);
}

/** @param {() => Recipe} shownRecipe */
export function wireCountBrews(shownRecipe) {
  requireElement('#count-toggle').addEventListener('click', () => {
    showNotice(saveBrewCounting(!isSwitchOn('#count-toggle')) ? '' : 'Could not save the brew counting setting.');
    showSwitch('#count-toggle', brewCountingEnabled());
    showToday(shownRecipe());
  });
  showToday(shownRecipe());
}
