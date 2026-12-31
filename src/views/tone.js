import { requireElement } from './dom.js';

/** @typedef {'paper' | 'pour' | 'still' | 'ink'} Tone */
/** @type {Record<Tone, string>} */
const BROWSER_BAR_COLORS = { paper: '#d8552f', pour: '#d8552f', still: '#28705b', ink: '#1f0c07' };

/** @param {Tone} tone */
export function setTone(tone) {
  document.documentElement.dataset.tone = tone;
  requireElement('meta[name="theme-color"]').setAttribute('content', BROWSER_BAR_COLORS[tone]);
}
