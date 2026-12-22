import './style.css';
import { appState } from './app-state.js';
import { loadSavedRecipes } from './recipe-store.js';
import { beginBrew, handleVisibilityChange } from './views/brew.js';
import { renderDetail, selectRecipe } from './views/detail.js';
import { renderEditor } from './views/editor.js';
import { renderHome } from './views/home.js';
import { renderLibrary } from './views/library.js';
import { renderSummary } from './views/summary.js';
import { installRoutes } from './views/routes.js';
import { showStartScreen } from './views/start.js';
import { requestPersistentStorage } from './views/storage-protection.js';

installRoutes({ home: renderHome, library: renderLibrary, detail: renderDetail, selectRecipe, editor: renderEditor, beginBrew, summary: renderSummary });
loadSavedRecipes();
showStartScreen(appState.recipes);
if (appState.customRecipes.length > 0) requestPersistentStorage();

document.addEventListener('visibilitychange', handleVisibilityChange);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      .catch(error => console.warn('Service worker registration failed', error));
  });
}
