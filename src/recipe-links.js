// Shareable links to built-in recipes (POUR-46): /r/<id> opens that recipe's detail screen, on a cold load and offline.
// The build also writes one static page per built-in recipe at /r/<id> carrying its own Open Graph tags, so pasted links preview with the recipe name.
import { builtInRecipes } from './recipes.js';

/** @typedef {import('./types.js').Recipe} Recipe */

export const RECIPE_PATH_PREFIX = '/r/';

/** @type {Record<string, string>} */
const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** @param {string} text @returns {string} */
function escapeHtml(text) {
  return text.replace(/[&<>"']/g, char => HTML_ESCAPES[char] ?? char);
}

/** The path that opens a recipe. @param {string} id @returns {string} */
export function recipePath(id) {
  return `${RECIPE_PATH_PREFIX}${encodeURIComponent(id)}`;
}

/**
 * The recipe id a path links to, or null when the path is not a recipe link.
 * Tolerates a trailing slash and a `.html` suffix, so `/r/daily/` and `/r/daily.html` open the same recipe as `/r/daily`.
 * @param {string} pathname
 * @returns {string | null}
 */
export function recipeIdFromPath(pathname) {
  if (!pathname.startsWith(RECIPE_PATH_PREFIX)) return null;
  const raw = pathname.slice(RECIPE_PATH_PREFIX.length).replace(/\/$/, '').replace(/\.html$/, '');
  try {
    return decodeURIComponent(raw);
  } catch (error) {
    console.warn(`Malformed recipe link ${pathname}`, error);
    return raw;
  }
}

/** Built-in recipes, the only ones a link can open in someone else's browser. @param {string} id @returns {boolean} */
export function isShareable(id) {
  return builtInRecipes.some(recipe => recipe.id === id);
}

/** @param {Recipe} recipe @returns {string} */
export function shareTitle(recipe) {
  return `${recipe.name} · Overpour`;
}

/** One line for link previews: the amounts, time and brewer. @param {Recipe} recipe @returns {string} */
export function shareDescription(recipe) {
  return `${recipe.brewer} · ${recipe.coffee}g coffee · ${recipe.water}g water · ${recipe.time}. Brew it step by step with a pour timer.`;
}

/**
 * The app shell rewritten as a recipe's own page: its title, description and Open Graph tags replace the generic ones.
 * @param {string} shellHtml The built index.html.
 * @param {Recipe} recipe
 * @returns {string}
 */
export function recipePageHtml(shellHtml, recipe) {
  const title = escapeHtml(shareTitle(recipe));
  const description = escapeHtml(shareDescription(recipe));
  const tags = [
    `<meta name="description" content="${description}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Overpour" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="/icon.png" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<title>${title}</title>`,
  ].join('\n    ');
  const page = shellHtml
    .replace(/\s*<meta name="description"[^>]*>/, '')
    .replace(/\s*<meta property="og:[^>]*>/g, '')
    .replace(/\s*<meta name="twitter:[^>]*>/g, '')
    .replace(/<title>[^<]*<\/title>/, tags);
  if (!page.includes(`<title>${title}</title>`)) throw new Error('The app shell has no <title> to replace');
  return page;
}
