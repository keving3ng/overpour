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
  if (!appState.notice) return '';
  return `<div class="notice"><p role="status">${esc(appState.notice)}</p><button class="notice-close" aria-label="Dismiss notice">×</button></div>`;
}

export function wireNoticeClose() {
  const close = optionalElement('.notice-close');
  if (close) close.onclick = () => optionalElement('.notice')?.remove();
}

/** @param {string} message */
export function showNotice(message) {
  setNotice(message);
  optionalElement('.notice')?.remove();
  requireElement('#app main').insertAdjacentHTML('beforeend', noticeMarkup());
  wireNoticeClose();
  setNotice('');
}

/** @param {string} selector @param {boolean} on */
export function showSwitch(selector, on) {
  requireElement(selector).setAttribute('aria-checked', String(on));
  const label = optionalElement(`${selector} b`);
  if (label) label.textContent = on ? 'On' : 'Off';
}

/** @param {string} selector @returns {boolean} */
export function isSwitchOn(selector) {
  return requireElement(selector).getAttribute('aria-checked') === 'true';
}
