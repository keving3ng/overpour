// The Share action on a built-in recipe (POUR-46): the system share sheet where there is one, otherwise the link is copied.
import { recipePath, shareDescription, shareTitle } from '../recipe-links.js';
import { builtInRecipes } from '../recipes.js';
import { requireElement } from './dom.js';

/** @param {string} message */
function showShareStatus(message) {
  const status = requireElement('#share-status');
  status.textContent = message;
  status.hidden = false;
}

/**
 * Opens the system share sheet. Closing the sheet counts as done; any other failure returns false so the caller copies the link instead.
 * @param {ShareData} data
 * @returns {Promise<boolean>}
 */
async function openShareSheet(data) {
  try {
    await navigator.share(data);
    return true;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return true;
    console.warn('Share sheet failed; copying the link instead', error);
    return false;
  }
}

/** Shares the recipe as published, not a dose typed on this screen, since the link opens the published amounts. @param {string} id */
export async function shareRecipe(id) {
  const recipe = builtInRecipes.find(item => item.id === id);
  if (!recipe) return;
  const url = new URL(recipePath(recipe.id), window.location.origin).href;
  if (typeof navigator.share === 'function' && await openShareSheet({ title: shareTitle(recipe), text: shareDescription(recipe), url })) return;
  try {
    await navigator.clipboard.writeText(url);
    showShareStatus(`Link copied: ${url}`);
  } catch (error) {
    console.warn('Could not copy the recipe link', error);
    showShareStatus(`Copy this link: ${url}`);
  }
}
