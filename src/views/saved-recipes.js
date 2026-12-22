import { savedRecipes } from '../recipe-store.js';
import { SAVED_RECIPES_FILE_NAME, savedRecipesText } from '../saved-recipes.js';

/** @returns {string} */
export function savedRecipesMarkup() {
  const count = savedRecipes().length;
  if (count === 0) return '';
  const one = count === 1;
  return [
    `<section class="saved-recipes" aria-label="Your own recipes"><p>Overpour no longer opens recipes you made yourself. `,
    `Your ${one ? 'recipe is' : `${count} recipes are`} still saved on this device, and you can keep a copy.</p>`,
    `<button class="secondary-button" id="save-copy" type="button">Save a copy</button></section>`,
  ].join('');
}

function downloadSavedRecipes() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([savedRecipesText(savedRecipes())], { type: 'text/plain' }));
  link.download = SAVED_RECIPES_FILE_NAME;
  link.click();
}

export function wireSavedRecipes() {
  document.querySelector('#save-copy')?.addEventListener('click', downloadSavedRecipes);
}
