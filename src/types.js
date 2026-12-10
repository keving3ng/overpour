// Shared JSDoc types. Import them with `@typedef {import('./types.js').Recipe} Recipe`.

/**
 * @typedef {object} Step
 * @property {string} title
 * @property {number} at Seconds from the start of the brew.
 * @property {string} note
 * @property {number} target Cumulative water in grams.
 */
/**
 * @typedef {object} RecipeSource
 * @property {string} author
 * @property {string} url
 */
/**
 * @typedef {object} Recipe
 * @property {string} id
 * @property {string} name
 * @property {string} brewer
 * @property {number} coffee Grams of coffee.
 * @property {number} water Grams of water.
 * @property {string} time Total brew time as m:ss.
 * @property {string} [color]
 * @property {boolean} [builtIn]
 * @property {string} [description]
 * @property {string[]} [prep]
 * @property {RecipeSource} [source] Who published the recipe and where.
 * @property {Step[]} steps
 */
/**
 * @typedef {object} EditorStepDraft
 * @property {string} title
 * @property {number | ''} at
 * @property {string} note
 * @property {number | ''} target
 */
/**
 * @typedef {object} RecipeDraft
 * @property {string} name
 * @property {string} brewer
 * @property {number | ''} coffee
 * @property {number | ''} water
 * @property {string} time
 * @property {string} description
 * @property {string[]} prep
 * @property {Array<Step | EditorStepDraft>} steps
 * @property {string} [id]
 */
/**
 * @typedef {object} BrewState
 * @property {number} activeStep Index of the step the brew has reached.
 * @property {number} elapsed Seconds already brewed as of the last pause, tick or screen change.
 * @property {boolean} running
 * @property {number | null} startCountdown Seconds left in the 3-2-1 start countdown, or null.
 * @property {number} runBase Elapsed seconds when the current run last started or was re-based.
 * @property {number} runStartedAt Clock time in milliseconds when the current run last started or was re-based.
 */

export {};
