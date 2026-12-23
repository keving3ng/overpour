import { appState, setNotice } from '../app-state.js';

/** @type {Record<string, string>} */
const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/**
 * @template {HTMLElement} T
 * @param {string} selector
 * @returns {T}
 */
export function requireElement(selector) {
  const found = document.querySelector(selector);
  if (!found) throw new Error(`Missing element: ${selector}`);
  return /** @type {T} */ (found);
}

/**
 * @param {string} selector
 * @returns {HTMLElement | null}
 */
export function optionalElement(selector) {
  return /** @type {HTMLElement | null} */ (document.querySelector(selector));
}

/**
 * @param {string} selector
 * @returns {HTMLElement[]}
 */
export function queryAll(selector) {
  return /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll(selector)));
}

/** @param {unknown} value @returns {string} */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => HTML_ESCAPES[char] ?? char);
}

/** @returns {string} */
export function noticeMarkup() {
  return appState.notice ? `<p class="notice" role="status">${esc(appState.notice)}</p>` : '';
}

/** @param {string} message */
export function showNotice(message) {
  setNotice(message);
  optionalElement('.notice')?.remove();
  requireElement('#app main').insertAdjacentHTML('beforeend', noticeMarkup());
  setNotice('');
}

/** @param {string} selector @param {boolean} on */
export function showSwitch(selector, on) {
  requireElement(selector).setAttribute('aria-checked', String(on));
  requireElement(`${selector} b`).textContent = on ? 'On' : 'Off';
}

/** @param {string} selector @returns {boolean} */
export function isSwitchOn(selector) {
  return requireElement(selector).getAttribute('aria-checked') === 'true';
}
