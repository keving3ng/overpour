import { setNotice } from '../app-state.js';
import { recipeIdFromPath } from '../recipe-links.js';
import { routes } from './routes.js';

export const UNKNOWN_LINK_NOTICE = 'That recipe link is not in Overpour. Here is the library instead.';

/**
 * Shows the first screen: the recipe a /r/<id> link names (POUR-46), the library with a notice when the id is unknown, otherwise home.
 * The recipe keeps its /r/<id> address, so a reload reopens it (POUR-57).
 * @param {import('../types.js').Recipe[]} recipes
 */
export function showStartScreen(recipes) {
  const id = recipeIdFromPath(window.location.pathname);
  if (id === null) return routes().home();
  if (recipes.some(recipe => recipe.id === id)) return routes().selectRecipe(id);
  setNotice(UNKNOWN_LINK_NOTICE);
  routes().library();
}
