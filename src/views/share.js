import { recipePath, shareDescription, shareTitle } from '../recipe-links.js';
import { builtInRecipes } from '../recipes.js';
import { shareOrCopyLink } from '../share-link.js';
import { requireElement } from './dom.js';

/** @param {string} message */
function showShareStatus(message) {
  const status = requireElement('#share-status');
  status.textContent = message;
  status.hidden = false;
}

/** @param {string} id */
export async function shareRecipe(id) {
  const recipe = builtInRecipes.find(item => item.id === id);
  if (!recipe) return;
  const url = new URL(recipePath(recipe.id), window.location.origin).href;
  const outcome = await shareOrCopyLink({ title: shareTitle(recipe), text: shareDescription(recipe), url }, {
    share: typeof navigator.share === 'function' ? data => navigator.share(data) : undefined,
    copy: text => navigator.clipboard.writeText(text),
  });
  if (outcome === 'copied') showShareStatus(`Link copied: ${url}`);
  if (outcome === 'not-copied') showShareStatus(`Copy this link: ${url}`);
}
