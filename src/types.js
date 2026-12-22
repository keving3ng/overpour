/**
 * @typedef {object} Step
 * @property {string} title
 * @property {number} at
 * @property {string} note
 * @property {number} target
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
 * @property {number} coffee
 * @property {number} water
 * @property {string} time
 * @property {string} [color]
 * @property {string} [description]
 * @property {string[]} [prep]
 * @property {RecipeSource} [source]
 * @property {Step[]} steps
 */
/**
 * @typedef {object} BrewState
 * @property {number} activeStep
 * @property {number} elapsed
 * @property {boolean} running
 * @property {number | null} startCountdown
 * @property {number} runBase
 * @property {number} runStartedAt
 */

export {};
