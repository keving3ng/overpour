import { builtInRecipes } from './recipes.js';

/** @typedef {import('./types.js').Recipe} Recipe */

export const RECIPE_PATH_PREFIX = '/r/';
export const SITE_ORIGIN = 'https://overpour.cafe';
export const PREVIEW_IMAGE_URL = `${SITE_ORIGIN}/og-image.png`;
const PREVIEW_IMAGE_WIDTH = 1200;
const PREVIEW_IMAGE_HEIGHT = 630;

/** @type {Record<string, string>} */
const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** @param {string} text @returns {string} */
function escapeHtml(text) {
  return text.replace(/[&<>"']/g, char => HTML_ESCAPES[char] ?? char);
}

/** @param {string} id @returns {string} */
export function recipePath(id) {
  return `${RECIPE_PATH_PREFIX}${encodeURIComponent(id)}`;
}

/**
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

/** @param {string} id @returns {boolean} */
export function isShareable(id) {
  return builtInRecipes.some(recipe => recipe.id === id);
}

/** @param {Recipe} recipe @returns {string} */
export function shareTitle(recipe) {
  return `${recipe.name} · Overpour`;
}

/** @param {Recipe} recipe @returns {string} */
export function shareDescription(recipe) {
  return `${recipe.brewer} · ${recipe.coffee}g coffee · ${recipe.water}g water · ${recipe.time}. Brew it step by step with a pour timer.`;
}

/**
 * @param {string} shellHtml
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
    `<meta property="og:url" content="${SITE_ORIGIN}${escapeHtml(recipePath(recipe.id))}" />`,
    `<meta property="og:image" content="${PREVIEW_IMAGE_URL}" />`,
    `<meta property="og:image:width" content="${PREVIEW_IMAGE_WIDTH}" />`,
    `<meta property="og:image:height" content="${PREVIEW_IMAGE_HEIGHT}" />`,
    `<meta property="og:image:alt" content="Overpour" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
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
