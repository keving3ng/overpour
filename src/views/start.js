import { setNotice } from '../app-state.js';
import { recipeIdFromPath } from '../recipe-links.js';
import { routes } from './routes.js';

export const UNKNOWN_LINK_NOTICE = 'That recipe link is not in Overpour. Here are all the recipes instead.';

/**
 * @param {import('../types.js').Recipe[]} recipes
 */
export function showStartScreen(recipes) {
  const id = recipeIdFromPath(window.location.pathname);
  if (id === null) return routes().home();
  if (recipes.some(recipe => recipe.id === id)) return routes().selectRecipe(id);
  setNotice(UNKNOWN_LINK_NOTICE);
  routes().home();
}
