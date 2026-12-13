// The app side of the anonymous brewed-today counter (POUR-47). Requests carry no cookie and no id, and a failure is dropped:
// the app works the same offline, with no retry queue. When the user has switched counting off, nothing is sent at all.
import { POURS_PATH, TODAY_PATH, pourFor, todayLine } from '../pour-counter.js';
import { brewCountingEnabled, saveBrewCounting } from '../settings-store.js';
import { setNotice } from '../app-state.js';
import { requireElement } from './dom.js';

/** @typedef {import('../types.js').Recipe} Recipe */

/** Adds one finished brew of this recipe's method to today's count. @param {Recipe} recipe */
export function reportPour(recipe) {
  if (!brewCountingEnabled()) return;
  const request = { method: 'POST', credentials: /** @type {const} */ ('omit'), keepalive: true, headers: { 'content-type': 'application/json' } };
  fetch(POURS_PATH, { ...request, body: JSON.stringify(pourFor(recipe)) }).catch(error => console.warn(`Brew not counted: ${error}`));
}

/** @returns {string} */
export function countBrewsMarkup() {
  const on = brewCountingEnabled();
  return [
    `<button class="sound-toggle" id="count-toggle" type="button" role="switch" aria-checked="${on}">`,
    `<span>Count my brews</span><b>${on ? 'On' : 'Off'}</b></button>`,
    `<p class="sound-help">Each finished brew adds one to an anonymous count by method; no account, cookie or id is sent.</p>`,
    `<p class="sound-help pours-today" id="pours-today" role="status" hidden></p>`,
  ].join('');
}

/** Shows today's count for the recipe's method, when counting is on and the server answers. @param {Recipe} recipe */
async function showToday(recipe) {
  const line = requireElement('#pours-today');
  line.hidden = true;
  if (!brewCountingEnabled()) return;
  try {
    const response = await fetch(TODAY_PATH, { credentials: 'omit' });
    const text = response.ok ? todayLine(await response.json(), recipe) : null;
    if (text === null || !line.isConnected) return;
    line.textContent = text;
    line.hidden = false;
  } catch (error) {
    // Offline or no API on this host: show nothing.
    console.warn(`Today's brew count unavailable: ${error}`);
  }
}

/** @param {Recipe} recipe */
export function wireCountBrews(recipe) {
  const button = requireElement('#count-toggle');
  button.addEventListener('click', () => {
    const turnOn = button.getAttribute('aria-checked') !== 'true';
    if (!saveBrewCounting(turnOn)) setNotice('Could not save the brew counting setting.');
    const on = brewCountingEnabled();
    button.setAttribute('aria-checked', String(on));
    requireElement('#count-toggle b').textContent = on ? 'On' : 'Off';
    showToday(recipe);
  });
  showToday(recipe);
}
