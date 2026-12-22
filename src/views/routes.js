/**
 * @typedef {object} Routes
 * @property {() => void} home
 * @property {() => void} library
 * @property {() => void} detail
 * @property {(id: string) => void} selectRecipe
 * @property {(id?: string | null) => void} editor
 * @property {() => void} beginBrew
 * @property {() => void} leaveBrew
 * @property {() => void} resumeBrew
 * @property {() => void} summary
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
