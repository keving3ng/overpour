import { pourBars } from '../brew-shape.js';

/** @typedef {import('../types.js').Recipe} Recipe */

const PERCENT = 100;

/** @param {Recipe} recipe @param {number} [activeStep] @returns {string} */
export function pourBarsMarkup(recipe, activeStep = recipe.steps.length) {
  const bars = pourBars(recipe).map(({ seconds, height }, index) => {
    const state = index < activeStep ? 'is-done' : index === activeStep ? 'is-now' : '';
    return `<i class="${state}" style="flex-grow:${seconds};height:${Math.round(height * PERCENT)}%"></i>`;
  });
  return `<span class="pour-bars" aria-hidden="true">${bars.join('')}</span>`;
}
