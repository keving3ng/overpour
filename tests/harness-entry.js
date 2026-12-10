// Entry point for the vm test harness: boots the real app (main.js) and exposes the pieces the tests read.
import '../src/main.js';
import { appState } from '../src/app-state.js';
import { PHASE_PREVIEW_SECONDS, stepIndexAtElapsed, visibleStepIndex } from '../src/brew-timer.js';
import { builtInRecipes } from '../src/recipes.js';
import { fmt, isValidStoredRecipe, parseTime, ratio } from '../src/recipe-validation.js';
import { renderLibrary } from '../src/views/library.js';
import { beginBrew } from '../src/views/brew.js';
import { selectRecipe } from '../src/views/detail.js';

globalThis.__exports = {
  builtInRecipes,
  parseTime,
  fmt,
  ratio,
  isValidStoredRecipe,
  stepIndexAtElapsed,
  PHASE_PREVIEW_SECONDS,
  visibleStepIndex: () => visibleStepIndex(appState.brew, appState.currentRecipe),
  getState: () => ({
    recipes: appState.recipes,
    customRecipes: appState.customRecipes,
    currentRecipe: appState.currentRecipe,
    activeStep: appState.brew.activeStep,
    elapsed: appState.brew.elapsed,
    running: appState.brew.running,
    notice: appState.notice,
  }),
  actions: { library: renderLibrary, selectRecipe, beginBrew },
};
