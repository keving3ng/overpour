import { appState, setNotice } from '../app-state.js';
import { backupFileName, createBackup, MAX_BACKUP_BYTES, parseBackup, restoreBackup } from '../backup.js';
import { esc, requireElement } from './dom.js';
import { routes } from './routes.js';
import { requestPersistentStorage } from './storage-protection.js';

const JSON_INDENT = 2;

/** @param {number} count @returns {string} */
const recipeCount = count => `${count} ${count === 1 ? 'recipe' : 'recipes'}`;

/** @type {Record<import('../app-state.js').StoragePersistence, string>} */
const PERSISTENCE_TEXT = {
  'not-requested': 'Recipes you create are saved only in this browser. Export a backup file to keep a copy.',
  persistent: 'This browser has agreed to keep your recipes. Export a backup file to move them or keep a copy.',
  'best-effort': 'This browser may clear saved recipes when space runs low or after a long time unused. Export a backup file to keep a copy.',
  unsupported: 'This browser may clear saved recipes when space runs low or after a long time unused. Export a backup file to keep a copy.',
};

/** @returns {string} */
export function backupMarkup() {
  return [
    `<section class="backup" aria-label="Your data"><p class="eyebrow">YOUR DATA</p>`,
    `<p class="backup-status" id="storage-status">${esc(PERSISTENCE_TEXT[appState.storagePersistence])}</p>`,
    `<div class="backup-actions"><button class="secondary-button" id="export" type="button">Export recipes</button>`,
    `<button class="secondary-button" id="import" type="button">Import recipes</button></div>`,
    `<input id="import-file" type="file" accept="application/json,.json" hidden aria-label="Backup file"></section>`,
  ].join('');
}

function exportBackup() {
  const now = new Date();
  const backup = createBackup(now);
  if (!backup.ok) {
    console.warn(backup.message);
    setNotice('Could not read your recipes on this device, so nothing was exported.');
    routes().library();
    return;
  }
  const blob = new Blob([JSON.stringify(backup.value, null, JSON_INDENT)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = backupFileName(now);
  link.click();
  URL.revokeObjectURL(link.href);
  const setAside = backup.value.setAside.length;
  const setAsideText = setAside > 0 ? ` (plus ${setAside} set aside)` : '';
  setNotice(`Exported ${recipeCount(backup.value.recipes.length)}${setAsideText} and your settings to ${link.download}.`);
  routes().library();
}

/** @param {File} file @returns {Promise<string>} */
async function importFile(file) {
  if (file.size > MAX_BACKUP_BYTES) return 'This file cannot be imported: it is too large to be an Overpour backup.';
  const parsed = parseBackup(await file.text());
  if (!parsed.ok) return parsed.message;
  const restored = restoreBackup(parsed.value);
  if (!restored.ok) {
    console.warn(restored.message);
    return 'Could not save the imported recipes on this device. Check available storage and try again.';
  }
  if (appState.customRecipes.length > 0) requestPersistentStorage();
  return `Imported ${recipeCount(restored.value.imported)} and your settings.`;
}

/** @param {Event} event */
async function onFileChosen(event) {
  const input = /** @type {HTMLInputElement} */ (event.currentTarget);
  const file = input.files?.[0];
  if (!file) return;
  try {
    setNotice(await importFile(file));
  } catch (error) {
    console.warn('Could not read the backup file', error);
    setNotice('Could not read that file.');
  }
  routes().library();
}

export function wireBackup() {
  requireElement('#export').addEventListener('click', exportBackup);
  requireElement('#import').addEventListener('click', () => requireElement('#import-file').click());
  requireElement('#import-file').addEventListener('change', onFileChosen);
}
