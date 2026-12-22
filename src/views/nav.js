import homeIcon from '../art/home.svg?raw';
import libraryIcon from '../art/library.svg?raw';
import { setNotice } from '../app-state.js';
import { queryAll } from './dom.js';
import { routes } from './routes.js';

/**
 * @param {string} active
 * @param {string} page
 * @param {string} icon
 * @param {string} label
 * @returns {string}
 */
function navButton(active, page, icon, label) {
  const isActive = active === page;
  return `<button class="${isActive ? 'nav-active' : ''}" data-nav="${page}" aria-current="${isActive ? 'page' : 'false'}">` +
    `<span aria-hidden="true">${icon}</span>${label}</button>`;
}

/** @param {string} active @returns {string} */
export function nav(active) {
  return `<nav class="bottom-nav" aria-label="Main navigation">
    ${navButton(active, 'home', homeIcon, 'Home')}
    ${navButton(active, 'library', libraryIcon, 'Library')}
  </nav>`;
}

export function wireNav() {
  queryAll('[data-nav="home"]').forEach(button => button.addEventListener('click', () => { setNotice(''); routes().home(); }));
  queryAll('[data-nav="library"]').forEach(button => button.addEventListener('click', () => { setNotice(''); routes().library(); }));
}
