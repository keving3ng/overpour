// Drives the built app in a real browser through named flows and saves a screenshot of each flow at two viewport sizes.
// Usage: `npm run e2e` (builds, serves `vite preview`, runs every flow) or `BASE_URL=https://overpour.cafe npm run drive`.
// Screen and control names are listed in docs/feature-map.md; tests/feature-map.test.js keeps the two in step.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const PREVIEW_PORT = 4173;
const ARTIFACT_DIR = 'artifacts';
const ACTION_TIMEOUT_MS = 5000;
const VIEWPORTS = [
  { name: '390x844', width: 390, height: 844 },
  { name: '1280x800', width: 1280, height: 800 },
];

// Fake-clock timings, in milliseconds. The start countdown ticks every 700 ms and starts the timer on its third tick.
const COUNTDOWN_SETTLE_MS = 2200;
const HALF_COUNTDOWN_MS = 1500;
const RUNNING_SAMPLE_MS = 5000;
const SECONDS_TO_MS = 1000;
const CLOCK_START_MS = 60_000;
const BREW_SECONDS = 210;

const PORTION_FILTER = 'PORTION SIZE';
const COFFEE_FILTER = 'COFFEE WEIGHT';
const HOFFMANN_RECIPE = 'James Hoffmann V60';
const HOFFMANN_ID = 'v60-30-500';
const DEFAULT_RECIPE = 'Tetsu Kasuya 4:6';
const DEFAULT_RECIPE_ID = 'daily';
// Flows that run with the service worker on; every other flow blocks it so a stale cache can't hide a change.
const SERVICE_WORKER_FLOWS = new Set(['offline-shell']);

/** @param {import('@playwright/test').Page} page */
async function openApp(page) {
  await page.goto(process.env.BASE_URL ?? `http://127.0.0.1:${PREVIEW_PORT}/`);
  await page.getByRole('heading', { name: 'Choose a recipe.' }).waitFor();
}

/** @param {import('@playwright/test').Page} page @param {string} recipeName */
async function openRecipeFromLibrary(page, recipeName) {
  await page.getByRole('button', { name: 'Library' }).click();
  await page.getByRole('button', { name: new RegExp(recipeName) }).click();
  await page.getByRole('button', { name: /Brew this recipe/ }).waitFor();
}

/** Creates and saves a two-step recipe of your own from the Library, leaving its recipe screen showing. @param {import('@playwright/test').Page} page @param {string} name */
async function createRecipe(page, name) {
  await page.getByRole('button', { name: 'Library' }).click();
  await page.getByRole('button', { name: /Create a recipe/ }).click();
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.getByLabel('Brewer').fill('V60');
  await page.getByLabel('Coffee (g)', { exact: true }).fill('15');
  await page.getByLabel('Water (g)', { exact: true }).fill('250');
  const steps = page.locator('.editor-step');
  for (const [index, [target, note]] of [['50', 'Wet all the grounds.'], ['250', 'Pour to 250g.']].entries()) {
    await steps.nth(index).locator('summary').click();
    await steps.nth(index).getByLabel('Pour to (g)').fill(target);
    await steps.nth(index).getByLabel('What to do').fill(note);
  }
  await page.getByRole('button', { name: 'Save recipe' }).click();
  await page.getByRole('heading', { name }).waitFor();
}

/** @param {import('@playwright/test').Page} page */
async function startBrewScreen(page) {
  await openRecipeFromLibrary(page, DEFAULT_RECIPE);
  await page.getByRole('button', { name: /Brew this recipe/ }).click();
  await page.getByRole('button', { name: 'Start brew timer' }).waitFor();
}

/** @param {import('@playwright/test').Page} page */
async function assertBrewControlsAreTheTimerControls(page) {
  // POUR-3: a Start button over the ring and a Pause control; the old Back and Skip buttons are gone.
  await page.getByRole('button', { name: 'Start brew timer' }).waitFor();
  assert.equal(await page.locator('#prev').count(), 0, 'the old Back button (#prev) must not exist');
  assert.equal(await page.getByRole('button', { name: /^(Back|Skip|Previous|Next)/ }).count(), 0, 'no Back or Skip control on the brew screen');
  assert.equal(await page.getByRole('button', { name: 'Resume timer' }).isDisabled(), true, 'the pause control is disabled before the brew starts');
  assert.equal(await page.getByText('Tap Start to begin').count(), 1);
}

/** Saves an extra screenshot of the current screen, named after the flow, a label and the viewport. @typedef {(label: string) => Promise<void>} Snap */
/** @type {Record<string, (page: import('@playwright/test').Page, snap: Snap) => Promise<void>>} */
const FLOWS = {
  async home(page) {
    await openApp(page);
    await page.getByRole('button', { name: 'Open Tetsu Kasuya 4:6 recipe' }).waitFor();
    await page.getByRole('button', { name: /All recipes/ }).waitFor();
    await page.getByRole('button', { name: 'Home' }).waitFor();
    await page.getByRole('button', { name: 'Library' }).waitFor();
    assert.equal(await page.getByRole('navigation', { name: 'Main navigation' }).count(), 1);
  },

  async 'library-filter'(page, snap) {
    await openApp(page);
    await page.getByRole('button', { name: 'Library' }).click();
    await page.getByRole('heading', { name: 'Library' }).waitFor();
    assert.equal(await page.getByLabel(PORTION_FILTER).locator('option', { hasText: 'Any amount' }).count(), 1);
    assert.equal(await page.getByLabel(COFFEE_FILTER).locator('option', { hasText: 'Any amount' }).count(), 1);
    assert.equal(await page.getByLabel(COFFEE_FILTER).locator('option', { hasText: '30 g' }).count(), 1);
    await page.getByLabel(PORTION_FILTER).selectOption('500');
    assert.equal(await page.getByRole('button', { name: new RegExp(HOFFMANN_RECIPE) }).count(), 1);
    assert.equal(await page.locator('#library-results .recipe-row').count(), 1);
    // POUR-40: each row shows its coffee and water amounts.
    assert.match((await page.locator('#library-results .recipe-row').textContent()) ?? '', /30g : 500g/);
    assert.match((await page.locator('#library-count').textContent()) ?? '', /500 ML · 1/);
    // Combining filters: 500 ml with 15 g of coffee matches nothing.
    await page.getByLabel(COFFEE_FILTER).selectOption('15');
    await page.getByText('No recipes match these filters.').waitFor();
    await page.getByLabel(COFFEE_FILTER).selectOption('30');
    assert.equal(await page.locator('#library-results .recipe-row').count(), 1);
    // POUR-42: the filters survive opening a recipe and coming back, and a reload.
    await snap('filtered');
    await page.getByRole('button', { name: new RegExp(HOFFMANN_RECIPE) }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('heading', { name: 'Library' }).waitFor();
    assert.equal(await page.getByLabel(PORTION_FILTER).inputValue(), '500');
    assert.equal(await page.getByLabel(COFFEE_FILTER).inputValue(), '30');
    assert.equal(await page.locator('#library-results .recipe-row').count(), 1);
    await page.reload();
    await page.getByRole('button', { name: 'Library' }).click();
    assert.equal(await page.getByLabel(PORTION_FILTER).inputValue(), '500');
    assert.equal(await page.locator('#library-results .recipe-row').count(), 1);
    await page.getByLabel(PORTION_FILTER).selectOption('all');
    await page.getByLabel(COFFEE_FILTER).selectOption('all');
    assert.ok((await page.locator('#library-results .recipe-row').count()) > 1);
    await page.reload();
    await page.getByRole('button', { name: 'Library' }).click();
    assert.equal(await page.getByLabel(PORTION_FILTER).inputValue(), 'all', 'choosing Any amount clears the saved filter');
  },

  async detail(page) {
    await openApp(page);
    await openRecipeFromLibrary(page, HOFFMANN_RECIPE);
    await page.getByRole('heading', { name: HOFFMANN_RECIPE }).waitFor();
    await page.getByRole('region', { name: 'Recipe measurements' }).waitFor();
    // POUR-69: built-in recipes have no edit or copy button.
    assert.equal(await page.locator('.detail-header button').count(), 1, 'the header holds only Back on a built-in recipe');
    await page.getByRole('button', { name: '☆ Set as default' }).click();
    await page.getByRole('button', { name: '★ Default recipe' }).waitFor();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('heading', { name: 'Library' }).waitFor();
    // POUR-25: a recipe published by someone else credits and links its source.
    await page.getByRole('button', { name: /Chad Wong V60/ }).click();
    const credit = page.getByRole('link', { name: '@dailycafeclub' });
    assert.equal(await credit.getAttribute('href'), 'https://www.instagram.com/p/Dgpa6FTMmjD/');
    await page.getByText('Posted by').waitFor();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: new RegExp(DEFAULT_RECIPE) }).click();
    await page.getByRole('button', { name: /Brew this recipe/ }).waitFor();
    assert.equal(await page.getByRole('link', { name: '@dailycafeclub' }).count(), 0, 'recipes without a source show no credit');
  },

  async 'share-link'(page, snap) {
    // POUR-46: /r/<id> opens that recipe in a fresh browser, its page previews with the recipe name, Share uses the share sheet or copies the link,
    // and an unknown id falls back to the library with a notice.
    await page.addInitScript(() => {
      Object.assign(globalThis, { shared: [], copied: [] });
      Object.defineProperty(globalThis.navigator, 'share', { configurable: true, value: async data => Reflect.get(globalThis, 'shared').push(data) });
      Object.defineProperty(globalThis.navigator, 'clipboard', { value: { writeText: async text => Reflect.get(globalThis, 'copied').push(text) } });
    });
    const base = process.env.BASE_URL ?? `http://127.0.0.1:${PREVIEW_PORT}/`;
    const preview = await (await page.request.get(new URL(`/r/${HOFFMANN_ID}`, base).href)).text();
    assert.match(preview, new RegExp(`<meta property="og:title" content="${HOFFMANN_RECIPE}`), 'the recipe page previews with the recipe name');
    await page.goto(new URL(`/r/${HOFFMANN_ID}`, base).href);
    await page.getByRole('heading', { name: HOFFMANN_RECIPE }).waitFor();
    await snap('opened');
    await page.getByRole('button', { name: 'Share recipe' }).click();
    const shared = await page.evaluate(() => Reflect.get(globalThis, 'shared'));
    assert.equal(shared.length, 1);
    assert.equal(new URL(shared[0].url).pathname, `/r/${HOFFMANN_ID}`);
    assert.match(shared[0].title, new RegExp(HOFFMANN_RECIPE));
    // Without a share sheet (most desktop browsers) the link is copied instead.
    await page.evaluate(() => Object.defineProperty(globalThis.navigator, 'share', { value: undefined }));
    await page.getByRole('button', { name: 'Share recipe' }).click();
    await page.getByText('Link copied').waitFor();
    assert.equal(new URL((await page.evaluate(() => Reflect.get(globalThis, 'copied')))[0]).pathname, `/r/${HOFFMANN_ID}`);
    await snap('copied');
    await page.goto(new URL('/r/no-such-recipe', base).href);
    await page.getByRole('heading', { name: 'Library' }).waitFor();
    await page.getByText('That recipe link is not in Overpour').waitFor();
  },

  async 'editor-create-validate-save-delete'(page, snap) {
    await openApp(page);
    await page.getByRole('button', { name: 'Library' }).click();
    await page.getByRole('button', { name: /Create a recipe/ }).click();
    await page.getByRole('heading', { name: 'New recipe' }).waitFor();
    // Validation: saving an empty form shows the form error and creates nothing.
    await page.getByRole('button', { name: 'Save recipe' }).click();
    await page.getByRole('alert').filter({ hasText: 'Add a name, brewer' }).waitFor();
    await snap('validation-error');
    // POUR-68: the first error goes to its field.
    assert.equal(await page.getByLabel('Name', { exact: true }).evaluate(field => field === field.ownerDocument.activeElement), true, 'focus moves to the blank name');
    await page.getByLabel('Name', { exact: true }).fill('Driver V60');
    await page.getByLabel('Brewer').fill('V60');
    await page.getByLabel('Coffee (g)', { exact: true }).fill('15');
    await page.getByLabel('Water (g)', { exact: true }).fill('250');
    await page.getByLabel('Total time').fill('2:30');
    // POUR-68: steps start as one closed line each, and the Notes row is closed while it is empty.
    const steps = page.locator('.editor-step');
    const notes = page.locator('.editor-notes');
    assert.equal(await notes.getAttribute('open'), null, 'empty Notes start closed');
    assert.equal(await page.locator('.editor-step[open]').count(), 0, 'every step starts closed');
    await notes.locator('summary').filter({ hasText: 'Notes' }).click();
    await page.getByLabel('Flavor notes').fill('Sweet and round.');
    await page.getByLabel('Prep notes').fill('Rinse the filter.\nHeat water to 94C.');
    /** @param {number} index @param {string[]} values */
    const fillStep = async (index, [name, at, target, note]) => {
      const step = steps.nth(index);
      await step.getByLabel('Step name').fill(name ?? '');
      await step.getByLabel('Starts at').fill(at ?? '');
      await step.getByLabel('Pour to (g)').fill(target ?? '');
      await step.getByLabel('What to do').fill(note ?? '');
    };
    // Open step 1 with the keyboard: Enter on its line.
    await steps.nth(0).locator('summary').focus();
    await page.keyboard.press('Enter');
    await fillStep(0, ['Bloom', '0:00', '50', 'Wet all the grounds.']);
    await steps.nth(1).locator('summary').click();
    assert.equal(await steps.nth(0).getAttribute('open'), null, 'opening a step closes the one before');
    await fillStep(1, ['Finish', '1:00', '250', '']);
    await steps.nth(1).locator('summary').click();
    assert.match(await steps.nth(1).locator('summary').innerText(), /Finish\s*1:00 · 250 g/, 'the closed line shows name, time and water');
    // An invalid value in a closed step opens that step and focuses the field.
    await page.getByRole('button', { name: 'Save recipe' }).click();
    await page.getByRole('alert').filter({ hasText: 'Complete each step' }).waitFor();
    assert.notEqual(await steps.nth(1).getAttribute('open'), null, 'the step with the blank instruction opens');
    const blankNote = steps.nth(1).getByLabel('What to do');
    assert.equal(await blankNote.evaluate(field => field === field.ownerDocument.activeElement && field.getAttribute('aria-invalid') === 'true'), true);
    await snap('step-error');
    await blankNote.fill('Pour to 250g and let it drain.');
    await page.getByRole('button', { name: /Add a step/ }).click();
    assert.equal(await steps.count(), 3);
    assert.notEqual(await steps.nth(2).getAttribute('open'), null, 'a new step opens by itself');
    assert.equal(await steps.nth(2).getByLabel('Step name').evaluate(field => field === field.ownerDocument.activeElement), true, 'focus moves to the new step');
    assert.equal(await page.locator('.editor-step[open]').count(), 1, 'only one step is open');
    await page.getByRole('button', { name: 'Remove step 3' }).click();
    assert.equal(await steps.count(), 2);
    await page.getByRole('button', { name: 'Save recipe' }).click();
    await page.getByRole('heading', { name: 'Driver V60' }).waitFor();
    await page.getByText('Recipe saved on this device.').waitFor();
    assert.equal(await page.getByRole('button', { name: 'Share recipe' }).count(), 0, 'POUR-46: a recipe saved on this device has no link to share');
    await snap('saved');
    // Edit it, then delete it.
    // POUR-68: opening a saved recipe and saving it untouched stores exactly the same recipe; its notes open because they have text.
    const storedRecipes = () => page.evaluate(() => localStorage.getItem('overpour.recipes.v1'));
    const savedOnce = await storedRecipes();
    await page.getByRole('button', { name: 'Edit recipe' }).click();
    await page.getByRole('heading', { name: 'Edit recipe' }).waitFor();
    assert.notEqual(await page.locator('.editor-notes').getAttribute('open'), null, 'Notes with text start open');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await page.getByText('Recipe saved on this device.').waitFor();
    assert.equal(await storedRecipes(), savedOnce, 'saving untouched changes nothing');
    await page.getByRole('button', { name: 'Edit recipe' }).click();
    await page.getByRole('heading', { name: 'Edit recipe' }).waitFor();
    await page.getByLabel('Brewer').fill('V60 02');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await page.getByText('V60 02').first().waitFor();
    await page.getByRole('button', { name: 'Edit recipe' }).click();
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Delete this recipe' }).click();
    await page.getByText('Driver V60 deleted.').waitFor();
    assert.equal(await page.getByRole('button', { name: /Driver V60/ }).count(), 0);
  },

  async 'backup-export-import'(page, snap) {
    // POUR-45: a stub StorageManager grants persistent storage, so the Library can say so.
    await page.addInitScript(() => {
      Object.defineProperty(globalThis.navigator, 'storage', { value: { persisted: async () => false, persist: async () => true } });
    });
    const recipeName = 'Backup V60';
    await openApp(page);
    await createRecipe(page, recipeName);
    // The first recipe of your own brings the one-time hint.
    const hint = page.getByRole('complementary', { name: 'Keep your recipes' });
    await hint.getByText('Add to Home Screen').waitFor();
    await page.evaluate(() => globalThis.scrollTo(0, 0));
    await snap('install-hint');
    await hint.getByRole('button', { name: 'Dismiss' }).click();
    assert.equal(await hint.count(), 0, 'Dismiss removes the hint');
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('heading', { name: 'Library' }).waitFor();
    await page.getByText('This browser has agreed to keep your recipes.').waitFor();
    await page.getByRole('button', { name: /Create a recipe/ }).click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: new RegExp(recipeName) }).click();
    assert.equal(await hint.count(), 0, 'the hint shows only once');
    await page.getByRole('button', { name: 'Set as default' }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    // Export, clear site data, import: the recipe and the default come back.
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export recipes' }).click();
    const file = path.join(ARTIFACT_DIR, 'overpour-backup.json');
    await (await download).saveAs(file);
    await page.getByText('Exported 1 recipe and your settings').waitFor();
    await snap('exported');
    await page.evaluate(() => localStorage.clear());
    await openApp(page);
    assert.equal(await page.getByRole('button', { name: new RegExp(recipeName) }).count(), 0, 'clearing site data removes the recipe');
    await page.getByRole('button', { name: 'Library' }).click();
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Import recipes' }).click();
    await (await chooser).setFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('{"hello": 1}') });
    await page.getByText('This file cannot be imported: it is not an Overpour backup.').waitFor();
    await snap('rejected');
    // A second picker from the button does not open in headless Chromium, so the backup goes straight to the hidden file input.
    await page.getByLabel('Backup file').setInputFiles(file);
    await page.getByText('Imported 1 recipe and your settings.').waitFor();
    await page.getByRole('button', { name: new RegExp(recipeName) }).waitFor();
    await page.getByRole('button', { name: 'Home' }).click();
    await page.getByRole('button', { name: `Open ${recipeName} recipe` }).waitFor();
    await snap('imported');
  },

  async 'detail-scale-dose'(page, snap) {
    // POUR-36: typing a coffee dose scales water and targets, survives a brew, and resets on reopening the recipe.
    await openApp(page);
    await openRecipeFromLibrary(page, HOFFMANN_RECIPE);
    const measurements = page.getByRole('region', { name: 'Recipe measurements' });
    const dose = page.getByLabel('Coffee dose (g)');
    assert.equal(await dose.inputValue(), '30');
    await dose.fill('15');
    await measurements.getByText('250g').waitFor();
    assert.match((await measurements.textContent()) ?? '', /15g.*250g.*1:16\.7/);
    await snap('scaled');
    await page.getByRole('button', { name: /Brew this recipe/ }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).waitFor();
    await page.getByRole('button', { name: 'Return to recipe' }).click();
    await page.getByRole('button', { name: /Brew this recipe/ }).waitFor();
    assert.equal(await dose.inputValue(), '15');
    // POUR-38: typing water sets the dose at the recipe ratio, and typing a dose rewrites the water field.
    const water = page.getByLabel('Water (g)');
    assert.equal(await water.inputValue(), '250');
    await water.fill('350');
    await measurements.getByText('21g').waitFor();
    assert.equal(await dose.inputValue(), '21');
    await snap('scaled-by-water');
    await dose.fill('10');
    await measurements.getByText('167g').waitFor();
    assert.equal(await water.inputValue(), '167');
    await dose.fill('');
    await measurements.getByText('500g').waitFor();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: new RegExp(HOFFMANN_RECIPE) }).click();
    assert.equal(await page.getByLabel('Coffee dose (g)').inputValue(), '30');
  },

  async 'sound-cues'(page, snap) {
    // POUR-41: a stub AudioContext counts the beeps. Sound is off by default, the switch is remembered, and cues play only when it is on.
    await page.addInitScript(() => {
      Object.assign(globalThis, { beeps: 0 });
      const countBeep = () => Object.assign(globalThis, { beeps: Reflect.get(globalThis, 'beeps') + 1 });
      class StubAudioContext {
        currentTime = 0;
        state = 'running';
        destination = {};
        resume() { return Promise.resolve(); }
        createGain() { return { gain: {}, connect: () => ({}) }; }
        createOscillator() { return { frequency: {}, connect: node => node, start: countBeep, stop() {} }; }
      }
      Object.assign(globalThis, { AudioContext: StubAudioContext });
    });
    const beeps = () => page.evaluate(() => Reflect.get(globalThis, 'beeps'));
    await openApp(page);
    await openRecipeFromLibrary(page, DEFAULT_RECIPE);
    const soundSwitch = page.getByRole('switch', { name: /Sound cues/ });
    assert.equal(await soundSwitch.getAttribute('aria-checked'), 'false', 'sound cues are off by default');
    await soundSwitch.click();
    assert.equal(await soundSwitch.getAttribute('aria-checked'), 'true');
    assert.equal(await beeps(), 1, 'turning sound on plays one confirmation beep');
    await snap('on');
    // POUR-57: a reload on the recipe screen reopens the recipe.
    await page.reload();
    await page.getByRole('heading', { name: DEFAULT_RECIPE }).waitFor();
    assert.equal(await page.getByRole('switch', { name: /Sound cues/ }).getAttribute('aria-checked'), 'true', 'the switch is remembered');
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(CLOCK_START_MS);
    await page.getByRole('button', { name: /Brew this recipe/ }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await page.clock.runFor((BREW_SECONDS + 1) * SECONDS_TO_MS);
    await page.getByText('Brew complete').waitFor();
    // Four new steps (one beep each) and the finish (two beeps), after the page reload reset the count.
    assert.equal(await beeps(), 6, 'a beep per new step and a double beep at the end');
    await page.getByRole('button', { name: 'Return to recipe' }).click();
    await page.getByRole('switch', { name: /Sound cues/ }).click();
    assert.equal(await page.getByRole('switch', { name: /Sound cues/ }).getAttribute('aria-checked'), 'false');
  },

  async 'pour-counter'(page, snap) {
    // POUR-47: a finished brew posts one anonymous count; switched off, the app sends nothing to /api at all (the network test).
    /** @type {{ method: string, url: string, body: string | null, cookie: string | undefined }[]} */
    const requests = [];
    await page.route('**/api/**', route => {
      const request = route.request();
      requests.push({ method: request.method(), url: request.url(), body: request.postData(), cookie: request.headers().cookie });
      if (request.method() === 'GET') return route.fulfill({ json: { day: '2026-12-13', methods: { v60: 128 } } });
      return route.fulfill({ status: 204 });
    });
    const brewToTheEnd = async () => {
      await page.clock.install({ time: 0 });
      await page.clock.pauseAt(CLOCK_START_MS);
      await page.getByRole('button', { name: /Brew this recipe/ }).click();
      await page.getByRole('button', { name: 'Start brew timer' }).click();
      await page.clock.runFor(COUNTDOWN_SETTLE_MS);
      await page.clock.runFor((BREW_SECONDS + 1) * SECONDS_TO_MS);
      await page.getByText('Brew complete').waitFor();
    };
    await openApp(page);
    await openRecipeFromLibrary(page, DEFAULT_RECIPE);
    const countSwitch = page.getByRole('switch', { name: /Count my brews/ });
    assert.equal(await countSwitch.getAttribute('aria-checked'), 'true', 'counting is on by default');
    await page.getByText('128 V60s brewed today').waitFor();
    await snap('today');
    await brewToTheEnd();
    const posts = requests.filter(request => request.method === 'POST');
    assert.equal(posts.length, 1, 'one count per finished brew');
    assert.deepEqual(JSON.parse(posts[0]?.body ?? ''), { method: 'v60', recipeId: 'daily' });
    assert.ok(requests.every(request => request.cookie === undefined), 'no cookie is sent');
    await page.getByRole('button', { name: 'Return to recipe' }).click();
    await page.getByRole('switch', { name: /Count my brews/ }).click();
    assert.equal(await page.getByRole('switch', { name: /Count my brews/ }).getAttribute('aria-checked'), 'false');
    requests.length = 0;
    await page.reload();
    await page.getByRole('heading', { name: DEFAULT_RECIPE }).waitFor();
    assert.equal(await page.getByText('brewed today').count(), 0, 'no count is shown when switched off');
    await brewToTheEnd();
    await snap('opted-out');
    assert.deepEqual(requests, [], 'opted out, nothing is sent');
  },

  async 'brew-start-pause-reset'(page, snap) {
    // POUR-35: a stub Screen Wake Lock counts how many locks are held.
    await page.addInitScript(() => {
      Object.assign(globalThis, { heldWakeLocks: 0 });
      Object.defineProperty(globalThis.navigator, 'wakeLock', {
        value: {
          request: async () => {
            Object.assign(globalThis, { heldWakeLocks: Reflect.get(globalThis, 'heldWakeLocks') + 1 });
            return {
              addEventListener() {},
              release: async () => { Object.assign(globalThis, { heldWakeLocks: Reflect.get(globalThis, 'heldWakeLocks') - 1 }); },
            };
          },
        },
      });
    });
    const heldWakeLocks = () => page.evaluate(() => Reflect.get(globalThis, 'heldWakeLocks'));
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    await startBrewScreen(page);
    await assertBrewControlsAreTheTimerControls(page);
    await snap('unstarted');
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.getByText('GET READY').waitFor();
    await snap('countdown');
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await page.getByText('Timer running').waitFor();
    await page.clock.runFor(RUNNING_SAMPLE_MS);
    assert.match((await page.locator('#elapsed').textContent()) ?? '', /^0:0[4-6]$/);
    await snap('running');
    assert.equal(await heldWakeLocks(), 1, 'the screen is held awake while the timer runs (POUR-35)');
    await page.getByRole('button', { name: 'Pause timer' }).click();
    await page.getByText('Timer paused').waitFor();
    assert.equal(await heldWakeLocks(), 0, 'the screen wake lock is released on pause (POUR-35)');
    await page.getByRole('button', { name: 'Resume timer' }).waitFor();
    await snap('paused');
    await page.getByRole('button', { name: 'Restart brew' }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).waitFor();
    await page.getByText('Tap Start to begin').waitFor();
    await page.getByRole('button', { name: 'Return to recipe' }).click();
    await page.getByRole('button', { name: /Brew this recipe/ }).waitFor();
  },

  async 'brew-exit-during-countdown'(page, snap) {
    // POUR-3: an abandoned 3-2-1 countdown must not keep counting. Leave during the countdown, come straight back and start again:
    // a leaked countdown would tick alongside the new one and start the timer after about half the time.
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    await startBrewScreen(page);
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.getByText('GET READY').waitFor();
    await page.getByRole('button', { name: 'Return to recipe' }).click();
    await page.getByRole('button', { name: /Brew this recipe/ }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.getByText('GET READY').waitFor();
    await page.clock.runFor(HALF_COUNTDOWN_MS);
    await snap('countdown-still-running');
    assert.equal(await page.getByText('Timer running').count(), 0, 'an abandoned countdown is still ticking');
    await page.getByText('GET READY').waitFor();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await page.getByText('Timer running').waitFor();
  },

  async 'back-navigation'(page, snap) {
    // POUR-57: each screen is one browser history entry. Back during a brew does what `Return to recipe` does (the brew pauses, the site stays),
    // and a reload on the recipe's address reopens the recipe.
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    const historyLength = () => page.evaluate(() => globalThis.history.length);
    const homeEntries = await historyLength();
    await page.getByRole('button', { name: `Open ${DEFAULT_RECIPE} recipe` }).click();
    await page.getByRole('button', { name: /Brew this recipe/ }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS + RUNNING_SAMPLE_MS);
    await page.getByText('Timer running').waitFor();
    assert.equal(await historyLength(), homeEntries + 2, 'home, recipe and brew are three history entries');
    await page.goBack();
    await page.getByRole('heading', { name: DEFAULT_RECIPE }).waitFor();
    await page.getByRole('button', { name: /Brew this recipe/ }).waitFor();
    assert.equal(new URL(page.url()).pathname, `/r/${DEFAULT_RECIPE_ID}`, 'Back from the brew stays on the site, on the recipe');
    await snap('back-from-brew');
    // Like the exit button, Back paused the brew rather than dropping it: Forward shows it paused where it was left.
    await page.goForward();
    await page.getByText('Timer paused').waitFor();
    await page.clock.runFor(RUNNING_SAMPLE_MS);
    await page.getByText('Timer paused').waitFor();
    await page.goBack();
    await page.getByRole('button', { name: /Brew this recipe/ }).waitFor();
    await page.reload();
    await page.getByRole('heading', { name: DEFAULT_RECIPE }).waitFor();
    await page.goBack();
    await page.getByRole('heading', { name: 'Choose a recipe.' }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/');
    await snap('back-to-home');
  },

  async 'offline-shell'(page, snap) {
    // POUR-56: with the network off, the cached shell and hashed /assets/ still load, and the service worker never stores /api/ or /version.json.
    await openApp(page);
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.reload();
    await page.getByRole('heading', { name: 'Choose a recipe.' }).waitFor();
    await page.evaluate(async () => { await Promise.allSettled([fetch('/version.json'), fetch('/api/pours/today')]); });
    const cachedPaths = await page.evaluate(async () => {
      const names = await globalThis.caches.keys();
      const stores = await Promise.all(names.map(name => globalThis.caches.open(name)));
      const requests = (await Promise.all(stores.map(store => store.keys()))).flat();
      return requests.map(request => new URL(request.url).pathname);
    });
    assert.ok(cachedPaths.some(pathname => pathname.startsWith('/assets/')), 'hashed assets are precached');
    assert.deepEqual(cachedPaths.filter(pathname => pathname.startsWith('/api/') || pathname === '/version.json'), [], 'no /api/ or /version.json in the cache');
    await page.context().setOffline(true);
    await page.reload();
    await page.getByRole('heading', { name: 'Choose a recipe.' }).waitFor();
    await openRecipeFromLibrary(page, DEFAULT_RECIPE);
    await snap('offline-recipe');
    await page.context().setOffline(false);
  },

  async 'brew-finish'(page, snap) {
    // POUR-37: a stub navigator.vibrate records each buzz.
    await page.addInitScript(() => {
      Object.assign(globalThis, { buzzes: [] });
      Object.defineProperty(globalThis.navigator, 'vibrate', { value: duration => Reflect.get(globalThis, 'buzzes').push(duration) });
    });
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    await startBrewScreen(page);
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await page.clock.runFor((BREW_SECONDS + 1) * SECONDS_TO_MS);
    await page.getByText('Brew complete').waitFor();
    assert.equal((await page.locator('#elapsed').textContent()) ?? '', '3:30');
    // Tetsu Kasuya 4:6 starts new steps at 0:45, 1:30, 2:10 and 2:40, then finishes at 3:30.
    assert.deepEqual(await page.evaluate(() => Reflect.get(globalThis, 'buzzes')), [200, 200, 200, 200, 700], 'a buzz per new step, a long one at the end (POUR-37)');
    await snap('complete');
    await page.getByRole('button', { name: 'Return to recipe' }).click();
    await page.getByRole('button', { name: /Brew this recipe/ }).waitFor();
  },
};

/** @param {string} flowName @param {{ name: string, width: number, height: number }} viewport @param {import('@playwright/test').Browser} browser */
async function runFlow(flowName, viewport, browser) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    reducedMotion: 'reduce',
    serviceWorkers: SERVICE_WORKER_FLOWS.has(flowName) ? 'allow' : 'block',
  });
  context.setDefaultTimeout(ACTION_TIMEOUT_MS);
  const page = await context.newPage();
  try {
    const flow = FLOWS[flowName];
    assert.ok(flow, `Unknown flow ${flowName}`);
    /** @type {Snap} */
    const snap = async label => {
      await page.screenshot({ path: path.join(ARTIFACT_DIR, `${flowName}-${label}-${viewport.name}.png`) });
    };
    await flow(page, snap);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, `${flowName}-${viewport.name}.png`) });
  } finally {
    await context.close();
  }
}

/** @returns {Promise<{ close: () => Promise<void> } | null>} */
async function startPreviewUnlessBaseUrlIsSet() {
  if (process.env.BASE_URL) return null;
  return preview({ preview: { port: PREVIEW_PORT, strictPort: true, host: '127.0.0.1' } });
}

async function main() {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  const requested = process.argv.slice(2);
  const flowNames = requested.length > 0 ? requested : Object.keys(FLOWS);
  const server = await startPreviewUnlessBaseUrlIsSet();
  const browser = await chromium.launch();
  const failures = [];
  try {
    for (const flowName of flowNames) {
      for (const viewport of VIEWPORTS) {
        try {
          await runFlow(flowName, viewport, browser);
          console.log(`PASS ${flowName} ${viewport.name}`);
        } catch (error) {
          failures.push(`${flowName} ${viewport.name}`);
          console.error(`FAIL ${flowName} ${viewport.name}\n${error instanceof Error ? error.message : String(error)}`);
        }
      }
    }
  } finally {
    await browser.close();
    if (server) await server.close();
  }
  if (failures.length > 0) {
    console.error(`${failures.length} flow run(s) failed: ${failures.join(', ')}`);
    process.exitCode = 1;
  }
}

await main();
