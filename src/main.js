import './style.css';
import { appState } from './app-state.js';
import { loadSavedRecipes, reloadSavedRecipes } from './recipe-store.js';
import { mayChangeRecipes } from './storage.js';
import { beginBrew, handleVisibilityChange, leaveBrewScreen, resumeBrew } from './views/brew.js';
import { renderDetail, selectRecipe } from './views/detail.js';
import { renderEditor } from './views/editor.js';
import { installBackNavigation } from './views/history.js';
import { renderHome } from './views/home.js';
import { renderLibrary } from './views/library.js';
import { installRoutes } from './views/routes.js';
import { showStartScreen } from './views/start.js';
import { requestPersistentStorage } from './views/storage-protection.js';

installRoutes({ home: renderHome, library: renderLibrary, detail: renderDetail, selectRecipe, editor: renderEditor, beginBrew,
  leaveBrew: leaveBrewScreen, resumeBrew });
installBackNavigation();
loadSavedRecipes();
showStartScreen(appState.recipes);
if (appState.customRecipes.length > 0) requestPersistentStorage();

document.addEventListener('visibilitychange', handleVisibilityChange);
window.addEventListener('storage', event => { if (mayChangeRecipes(event.key)) reloadSavedRecipes(); });

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      .catch(error => console.warn('Service worker registration failed', error));
  });
}
