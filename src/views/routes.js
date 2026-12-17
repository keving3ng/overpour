// Screens reach each other through this table, so no screen module imports another. main.js installs it once at startup.

/**
 * @typedef {object} Routes
 * @property {() => void} home
 * @property {() => void} library
 * @property {() => void} detail Shows the current recipe.
 * @property {(id: string) => void} selectRecipe Makes a recipe current and shows it, or shows the library if it is gone.
 * @property {(id?: string | null) => void} editor Edits your own recipe `id`; any other id, or none, opens a new recipe.
 * @property {() => void} beginBrew
 * @property {() => void} leaveBrew Pauses the brew and stops its timers, as the brew screen's exit button does; shows nothing.
 * @property {() => void} resumeBrew Shows the brew screen with the brew as it was left (Forward after Back).
 */

/** @type {Routes | null} */
let installed = null;

/** @param {Routes} routes */
export function installRoutes(routes) {
  installed = routes;
}

/** @returns {Routes} */
export function routes() {
  if (!installed) throw new Error('Routes are not installed; call installRoutes at startup.');
  return installed;
}
