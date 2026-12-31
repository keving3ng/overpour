import './style.css';
import { appState } from './app-state.js';
import { forgetLegacyBrew } from './recipe-store.js';
import { beginBrew, handleVisibilityChange, leaveBrewScreen, resumeBrew, showSoundFromOtherTab } from './views/brew.js';
import { renderDetail, selectRecipe, showDefaultFromOtherTab } from './views/detail.js';
import { installDoubleTapGuard } from './views/double-tap.js';
import { installBackNavigation } from './views/history.js';
import { renderHome, showHomeSettingsFromOtherTab } from './views/home.js';
import { watchOfflineStatus } from './views/offline-status.js';
import { installRoutes } from './views/routes.js';
import { showStartScreen } from './views/start.js';
import { renderSummary } from './views/summary.js';

installRoutes({ home: renderHome, detail: renderDetail, selectRecipe, beginBrew,
  leaveBrew: leaveBrewScreen, resumeBrew, summary: renderSummary });
installBackNavigation();
installDoubleTapGuard();
watchOfflineStatus();
forgetLegacyBrew();
showStartScreen(appState.recipes);

document.addEventListener('visibilitychange', handleVisibilityChange);
globalThis.addEventListener('storage', () => {
  showHomeSettingsFromOtherTab();
  showDefaultFromOtherTab();
  showSoundFromOtherTab();
});
