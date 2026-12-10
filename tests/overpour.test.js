import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MAIN_JS_PATH = path.resolve(__dirname, '../src/main.js');
const STORAGE_JS_PATH = path.resolve(__dirname, '../src/storage.js');
const LEGACY_BREW_KEY = 'overpour.brew.v1';

function createHarness({ storedRecipes = [], preferred = 'daily', now = 1_000_000, legacyBrew = null, storageFails = false } = {}) {
  let currentNow = now;
  let storageUnavailable = storageFails;
  const intervals = new Map();
  let nextIntervalId = 1;

  const storage = new Map();
  if (storedRecipes !== null) {
    storage.set('overpour.recipes.v1', JSON.stringify(storedRecipes));
  }
  if (preferred !== null) {
    storage.set('overpour.preferred.v1', JSON.stringify(preferred));
  }

  if (legacyBrew !== null) {
    storage.set(LEGACY_BREW_KEY, JSON.stringify(legacyBrew));
  }

  let appHtml = '';
  const listeners = new Map();
  const fieldValues = new Map();

  function parseElement(selector) {
    if (selector === '#app') {
      return {
        get innerHTML() {
          return appHtml;
        },
        set innerHTML(html) {
          appHtml = String(html);
          listeners.clear();
          fieldValues.clear();
          const selectMatch = /<select id="portion-filter">([\s\S]*?)<\/select>/.exec(appHtml);
          if (selectMatch) {
            const firstOpt = /<option value="([^"]+)"/.exec(selectMatch[1]);
            fieldValues.set('#portion-filter', firstOpt ? firstOpt[1] : 'all');
          }
        },
      };
    }

    if (selector === '.step-card') {
      const m = /<section class="step-card[^"]*" data-step="(\d+)"/.exec(appHtml);
      return m ? { dataset: { step: m[1] } } : null;
    }

    if (selector === '.progress-ring') {
      return appHtml.includes('class="progress-ring"')
        ? { style: { setProperty() {} } }
        : null;
    }

    const idMatch = /^#([a-zA-Z0-9_-]+)$/.exec(selector);
    if (idMatch) {
      const id = idMatch[1];
      const tagRe = new RegExp(`<([a-z0-9]+)[^>]*\\bid="${id}"[^>]*>`, 'i');
      const m = tagRe.exec(appHtml);
      if (!m) return null;
      return {
        id,
        get value() {
          return fieldValues.get(selector) ?? 'all';
        },
        set value(v) {
          fieldValues.set(selector, String(v));
        },
        get hidden() {
          const currentTag = new RegExp(`<([a-z0-9]+)[^>]*\\bid="${id}"[^>]*>`, 'i').exec(appHtml);
          return Boolean(currentTag && /\bhidden\b/.test(currentTag[0]));
        },
        set hidden(flag) {
          fieldValues.set(`${selector}:hidden`, Boolean(flag));
        },
        get textContent() {
          if (fieldValues.has(`${selector}:text`)) return fieldValues.get(`${selector}:text`);
          const contentRe = new RegExp(`<([a-z0-9]+)[^>]*\\bid="${id}"[^>]*>([\\s\\S]*?)<\\/\\1>`, 'i');
          const cm = contentRe.exec(appHtml);
          return cm ? cm[2] : '';
        },
        set textContent(v) {
          fieldValues.set(`${selector}:text`, String(v));
        },
        get innerHTML() {
          return fieldValues.get(`${selector}:html`) ?? '';
        },
        set innerHTML(v) {
          fieldValues.set(`${selector}:html`, String(v));
        },
        addEventListener(type, fn) {
          listeners.set(`${selector}:${type}`, fn);
        },
        set onclick(fn) {
          listeners.set(`${selector}:click`, fn);
        },
        get onclick() {
          return listeners.get(`${selector}:click`);
        },
      };
    }

    if (selector === '.back') {
      return appHtml.includes('class="icon-button back"')
        ? {
            set onclick(fn) {
              listeners.set('.back:click', fn);
            },
            get onclick() {
              return listeners.get('.back:click');
            },
          }
        : null;
    }

    return null;
  }

  function querySelectorAll(selector) {
    if (selector === '[data-open]' || selector === '#library-results [data-open]') {
      const source =
        selector.startsWith('#library-results') && fieldValues.has('#library-results:html')
          ? fieldValues.get('#library-results:html')
          : appHtml;
      const results = [];
      const re = /data-open="([^"]+)"/g;
      let m;
      while ((m = re.exec(source)) !== null) {
        const openId = m[1];
        results.push({
          dataset: { open: openId },
          addEventListener(type, fn) {
            listeners.set(`[data-open="${openId}"]:${type}`, fn);
          },
        });
      }
      return results;
    }
    return [];
  }

  const sandbox = {
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
    Map,
    Math,
    JSON,
    RegExp,
    Error,
    Date: { now: () => currentNow },
    globalThis: { crypto: { randomUUID: () => 'test-uuid-1' } },
    localStorage: {
      getItem: key => {
        if (storageUnavailable) throw new Error('storage unavailable');
        return storage.has(key) ? storage.get(key) : null;
      },
      setItem: (key, val) => {
        if (storageUnavailable) throw new Error('storage unavailable');
        storage.set(key, String(val));
      },
      removeItem: key => {
        if (storageUnavailable) throw new Error('storage unavailable');
        storage.delete(key);
      },
    },
    setInterval: fn => {
      const id = nextIntervalId++;
      intervals.set(id, fn);
      return id;
    },
    clearInterval: id => {
      intervals.delete(id);
    },
    window: {
      confirm: () => true,
      matchMedia: () => ({ matches: true }),
      addEventListener() {},
    },
    navigator: {},
    document: {
      visibilityState: 'visible',
      querySelector: parseElement,
      querySelectorAll,
      addEventListener() {},
    },
    FormData: class {
      constructor(form) {
        this.map = form.data;
      }
      get(key) {
        const val = this.map[key];
        return Array.isArray(val) ? val[0] : val;
      }
      getAll(key) {
        const val = this.map[key];
        return Array.isArray(val) ? val : val !== undefined ? [val] : [];
      }
    },
  };

  // The sandbox runs one classic script, so the storage module is inlined ahead of main.js with its import and export keywords removed.
  const storageCode = fs.readFileSync(STORAGE_JS_PATH, 'utf8').replace(/^export\s+/gm, '');
  const rawCode = fs.readFileSync(MAIN_JS_PATH, 'utf8');
  const transformed = rawCode
    .replace(/^import\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^import\s*\{[^}]*\}\s*from\s*['"]\.\/storage\.js['"];?\s*$/gm, '')
    .replace(/export\s*\{[\s\S]*?\};?\s*$/, '');

  const instrumented = `${storageCode}
${transformed}
globalThis.__exports = {
  builtInRecipes,
  parseTime,
  fmt,
  ratio,
  isValidStoredRecipe,
  stepIndexAtElapsed,
  visibleStepIndex,
  PHASE_PREVIEW_SECONDS,
  getState: () => ({
    recipes,
    customRecipes,
    currentRecipe,
    activeStep,
    elapsed,
    running,
    previewUntil,
    notice,
  }),
  actions: {
    home,
    library,
    selectRecipe,
    detail,
    beginBrew,
    toggleTimer,
    tickBrew,
    renderBrew,
    clearBrew,
    saveRecipe,
    deleteRecipe,
  },
};`;

  vm.createContext(sandbox);
  vm.runInContext(instrumented, sandbox);

  return {
    ...sandbox.globalThis.__exports,
    storage,
    intervals,
    getHtml: () => appHtml,
    getFieldValue: key => fieldValues.get(key),
    setSelectValue: (selector, value) => {
      fieldValues.set(selector, String(value));
      const fn = listeners.get(`${selector}:change`);
      if (fn) fn();
    },
    click: selector => {
      const fn = listeners.get(`${selector}:click`);
      assert.ok(fn, `Expected click handler on ${selector}`);
      fn();
    },
    advanceTime: seconds => {
      currentNow += seconds * 1000;
    },
    setStorageUnavailable: flag => {
      storageUnavailable = flag;
    },
  };
}

test('built-in recipes and coffee/water ratio calculations maintain valid invariants', () => {
  const h = createHarness();
  assert.equal(h.builtInRecipes.length, 8);

  for (const recipe of h.builtInRecipes) {
    assert.equal(h.isValidStoredRecipe(recipe), true, `Invalid built-in recipe: ${recipe.id}`);
    const totalSeconds = h.parseTime(recipe.time);
    assert.ok(totalSeconds >= 30, `Recipe ${recipe.id} total time < 30s`);

    for (let i = 0; i < recipe.steps.length; i++) {
      const step = recipe.steps[i];
      if (i > 0) {
        assert.ok(step.at > recipe.steps[i - 1].at, `${recipe.id} step ${i} time must increase`);
        assert.ok(step.target >= recipe.steps[i - 1].target, `${recipe.id} step ${i} target must not decrease`);
      } else {
        assert.equal(step.at, 0, `${recipe.id} first step should start at 0s`);
      }
      assert.ok(step.at <= totalSeconds, `${recipe.id} step ${i} exceeds total time`);
    }
    assert.equal(recipe.steps.at(-1).target, recipe.water, `${recipe.id} final step must reach full water target`);
  }

  assert.equal(h.ratio({ coffee: 20, water: 300 }), '1:15');
  assert.equal(h.ratio({ coffee: 20, water: 320 }), '1:16');
  assert.equal(h.ratio({ coffee: 15, water: 250 }), '1:16.7');
  assert.equal(h.ratio({ coffee: 45, water: 750 }), '1:16.7');
  assert.equal(h.parseTime('3:30'), 210);
  assert.equal(h.parseTime('0:45'), 45);
  assert.ok(Number.isNaN(h.parseTime('3:65')));
  assert.ok(Number.isNaN(h.parseTime('invalid')));
  assert.equal(h.fmt(210), '3:30');
  assert.equal(h.fmt(45), '0:45');
});

test('custom recipe validation and editor save enforce rising water targets and increasing step times', () => {
  const h = createHarness();

  const submitForm = data => {
    let prevented = false;
    h.actions.saveRecipe(
      {
        preventDefault() {
          prevented = true;
        },
        currentTarget: { data },
      },
      null
    );
    assert.equal(prevented, true);
  };

  // Reject non-increasing step times
  submitForm({
    name: 'Test V60',
    brewer: 'V60',
    coffee: '18',
    water: '300',
    time: '3:00',
    description: '',
    prep: '',
    stepTitle: ['Bloom', 'Pour 2'],
    stepAt: ['0:45', '0:30'],
    stepTarget: ['60', '300'],
    stepNote: ['Wet grounds', 'Finish pour'],
  });
  assert.equal(h.getState().customRecipes.length, 0);

  // Reject final target not matching recipe water
  submitForm({
    name: 'Test V60',
    brewer: 'V60',
    coffee: '18',
    water: '300',
    time: '3:00',
    description: '',
    prep: '',
    stepTitle: ['Bloom', 'Pour 2'],
    stepAt: ['0:00', '1:00'],
    stepTarget: ['60', '250'],
    stepNote: ['Wet grounds', 'Short pour'],
  });
  assert.equal(h.getState().customRecipes.length, 0);

  // Accept valid custom recipe and persist to localStorage
  submitForm({
    name: 'Test V60',
    brewer: 'V60',
    coffee: '18',
    water: '300',
    time: '3:00',
    description: 'Sweet and clean',
    prep: 'Rinse filter\n93C water',
    stepTitle: ['Bloom', 'Main Pour', 'Drawdown'],
    stepAt: ['0:00', '0:45', '1:45'],
    stepTarget: ['50', '300', '300'],
    stepNote: ['Swirl gently', 'Pour in circles', 'Let drain'],
  });
  assert.equal(h.getState().customRecipes.length, 1);
  const saved = h.getState().customRecipes[0];
  assert.equal(saved.name, 'Test V60');
  assert.equal(saved.coffee, 18);
  assert.equal(saved.water, 300);
  assert.deepEqual([...saved.prep], ['Rinse filter', '93C water']);
  assert.deepEqual(
    saved.steps.map(s => ({ at: s.at, target: s.target })),
    [
      { at: 0, target: 50 },
      { at: 45, target: 300 },
      { at: 105, target: 300 },
    ]
  );
});

test('brew timer state machine handles start countdown, 10s phase preview, automatic step advance, pause, resume, reset, and completion', () => {
  const h = createHarness();
  h.actions.selectRecipe('daily'); // Tetsu Kasuya 4:6: steps at 0 (50g), 45 (120g), 90 (180g), 130 (240g), 160 (300g), 210 (300g)
  h.actions.beginBrew();

  let state = h.getState();
  assert.equal(state.running, false);
  assert.equal(state.elapsed, 0);
  assert.equal(state.activeStep, 0);
  assert.match(h.getHtml(), /\+50g TO ADD THIS PHASE/);

  // Start overlay is shown and pause is disabled before the brew starts
  assert.match(h.getHtml(), /class="timer-start"/);
  assert.match(h.getHtml(), /class="pause-button[^"]*"[^>]*disabled/);

  // Tapping Start runs a 3-step countdown, then the timer begins
  h.click('#timer-start');
  assert.equal(h.getState().running, false);
  assert.match(h.getHtml(), /GET READY/);
  assert.equal(h.intervals.size, 1);
  for (let tick = 0; tick < 3; tick++) [...h.intervals.values()].forEach(fn => fn());
  state = h.getState();
  assert.equal(state.running, true);
  assert.doesNotMatch(h.getHtml(), /class="timer-start"/);
  assert.match(h.getHtml(), /Pause timer/);
  assert.equal(h.intervals.size, 1);

  // Advance to 36s: within 10s PHASE_PREVIEW_SECONDS window of step 1 (at 45s)
  h.advanceTime(36);
  h.actions.tickBrew();
  state = h.getState();
  assert.equal(state.activeStep, 0);
  assert.equal(h.visibleStepIndex(), 1);
  assert.match(h.getHtml(), /UP NEXT/);
  assert.match(h.getHtml(), /\+70g TO ADD THIS PHASE/); // 120g - 50g = +70g

  // Advance to 45s: step 1 becomes active
  h.advanceTime(9);
  h.actions.tickBrew();
  state = h.getState();
  assert.equal(state.activeStep, 1);
  assert.equal(h.visibleStepIndex(), 1);
  assert.match(h.getHtml(), /CURRENT PHASE/);

  // Pause timer at 50s
  h.advanceTime(5);
  h.click('#pause');
  state = h.getState();
  assert.equal(state.running, false);
  assert.equal(state.elapsed, 50);
  assert.equal(h.intervals.size, 0);

  assert.match(h.getHtml(), /Timer paused/);
  assert.match(h.getHtml(), /Resume timer/);

  // Resume timer and advance to total brew duration (210s)
  h.click('#pause');
  assert.equal(h.getState().running, true);
  h.advanceTime(165); // 50 + 165 = 215s, capped at 210s
  h.actions.tickBrew();
  state = h.getState();
  assert.equal(state.elapsed, 210);
  assert.equal(state.running, false);
  assert.equal(state.activeStep, 5); // Final Drawdown step (300g -> 300g, no additional pour)
  assert.match(h.getHtml(), /NO ADDITIONAL POUR/);
  assert.match(h.getHtml(), /Brew complete/);

  // Reset brew timer
  h.click('#reset');
  state = h.getState();
  assert.equal(state.elapsed, 0);
  assert.equal(state.activeStep, 0);
  assert.equal(state.running, false);
});

test('leaving the brew screen during the 3-2-1 countdown never starts the timer later', () => {
  const h = createHarness();
  h.actions.selectRecipe('daily');
  h.actions.beginBrew();

  h.click('#timer-start');
  assert.match(h.getHtml(), /GET READY/);
  assert.equal(h.intervals.size, 1);

  // One countdown tick, then the user leaves via the close button.
  [...h.intervals.values()].forEach(fn => fn());
  h.click('#exit-brew');

  // The countdown interval must be gone immediately, not merely harmless later.
  assert.equal(h.intervals.size, 0);

  // Even if a stale countdown callback were to fire, with time passing, the timer must not start.
  for (let tick = 0; tick < 5; tick++) {
    h.advanceTime(1);
    [...h.intervals.values()].forEach(fn => fn());
  }
  const state = h.getState();
  assert.equal(state.running, false);
  assert.equal(state.elapsed, 0);
  assert.equal(h.intervals.size, 0);
});

test('library portion filter derives sorted positive water amounts and filters recipe list', () => {
  const h = createHarness();
  h.actions.library();

  const portionSelect = /<select id="portion-filter">([\s\S]*?)<\/select>/.exec(h.getHtml());
  assert.ok(portionSelect, 'portion filter select is rendered');
  // Built-in water amounts: 250, 300, 320, 500, 750, 1000
  const options = [...portionSelect[1].matchAll(/<option value="([^"]+)">([^<]+)<\/option>/g)].map(m => ({
    value: m[1],
    label: m[2],
  }));
  assert.deepEqual(options, [
    { value: 'all', label: 'Any amount' },
    { value: '250', label: '250 ml' },
    { value: '300', label: '300 ml' },
    { value: '320', label: '320 ml' },
    { value: '500', label: '500 ml' },
    { value: '750', label: '750 ml' },
    { value: '1000', label: '1000 ml' },
  ]);

  // Filter to 250 ml (3 built-in recipes: bright, v60-15-250 & v60-chad-wong)
  h.setSelectValue('#portion-filter', '250');
  assert.equal(h.getFieldValue('#library-count:text'), '250 ML · 3');
  assert.equal(h.getFieldValue('#empty-filter:hidden'), true);

  // Filter to non-existent portion size shows empty state
  h.setSelectValue('#portion-filter', '999');
  assert.equal(h.getFieldValue('#library-count:text'), '999 ML · 0');
  assert.equal(h.getFieldValue('#empty-filter:hidden'), false);

  // Reset to all
  h.setSelectValue('#portion-filter', 'all');
  assert.equal(h.getFieldValue('#library-count:text'), 'ALL RECIPES · 8');
  assert.equal(h.getFieldValue('#empty-filter:hidden'), true);
});

test('POUR-11 library coffee weight filter lists doses, filters alone and combines with portion size', () => {
  const h = createHarness();
  h.actions.library();

  const coffeeSelect = /<select id="coffee-filter">([\s\S]*?)<\/select>/.exec(h.getHtml());
  assert.ok(coffeeSelect, 'coffee filter select is rendered');
  const options = [...coffeeSelect[1].matchAll(/<option value="([^"]+)">([^<]+)<\/option>/g)].map(m => [m[1], m[2]]);
  assert.deepEqual(options, [['all', 'Any amount'], ['15', '15 g'], ['20', '20 g'], ['30', '30 g'], ['45', '45 g'], ['60', '60 g']]);

  const cases = [
    { water: 'all', coffee: '20', count: '20 G · 2', emptyHidden: true },
    { water: '250', coffee: '15', count: '250 ML · 15 G · 3', emptyHidden: true },
    { water: '300', coffee: '15', count: '300 ML · 15 G · 0', emptyHidden: false },
    { water: 'all', coffee: 'all', count: 'ALL RECIPES · 8', emptyHidden: true },
  ];
  for (const { water, coffee, count, emptyHidden } of cases) {
    h.setSelectValue('#portion-filter', water);
    h.setSelectValue('#coffee-filter', coffee);
    assert.equal(h.getFieldValue('#library-count:text'), count);
    assert.equal(h.getFieldValue('#empty-filter:hidden'), emptyHidden);
  }
});

test('POUR-25 recipe detail credits and links its published source', () => {
  const h = createHarness();
  h.actions.selectRecipe('v60-chad-wong');
  assert.match(h.getHtml(), /<p class="eyebrow">SOURCE<\/p><ul><li>Posted by <a href="https:\/\/www\.instagram\.com\/p\/Dgpa6FTMmjD\/" target="_blank" rel="noopener noreferrer">@dailycafeclub<\/a>/);

  h.actions.selectRecipe('daily');
  assert.doesNotMatch(h.getHtml(), />SOURCE</);
});

test('POUR-17 brew progress is never written to storage and the legacy brew key is removed on load', () => {
  const h = createHarness({ legacyBrew: { recipeId: 'daily', activeStep: 2, elapsed: 90, running: false, savedAt: 1 } });
  assert.equal(h.storage.has(LEGACY_BREW_KEY), false);

  h.actions.selectRecipe('daily');
  h.actions.beginBrew();
  h.click('#timer-start');
  [...h.intervals.values()].forEach(fn => fn());
  [...h.intervals.values()].forEach(fn => fn());
  [...h.intervals.values()].forEach(fn => fn());
  h.advanceTime(5);
  h.actions.tickBrew();
  h.click('#pause');
  h.click('#reset');
  h.click('#exit-brew');

  assert.equal(h.storage.has(LEGACY_BREW_KEY), false);
  assert.deepEqual([...h.storage.keys()].sort(), ['overpour.preferred.v1', 'overpour.recipes.v1']);
});

test('POUR-17 unreadable storage on load tells the user and the built-in recipes still work', () => {
  const h = createHarness({ storageFails: true });
  assert.match(h.getHtml(), /role="status">Could not read saved recipes on this device/);
  assert.equal(h.getState().customRecipes.length, 0);
  assert.equal(h.getState().recipes.length, h.builtInRecipes.length);
});

test('POUR-17 a failed default-recipe save tells the user and keeps the old default', () => {
  const h = createHarness();
  h.actions.selectRecipe('clean');
  h.setStorageUnavailable(true);
  h.click('#favorite');
  assert.match(h.getHtml(), /role="status">Could not save default recipe\./);
  assert.equal(JSON.parse(h.storage.get('overpour.preferred.v1')), 'daily');
});

test('POUR-17 a failed recipe save keeps the previous list and shows the storage error', () => {
  const h = createHarness({ storedRecipes: [] });
  h.actions.library();
  h.click('#create');
  h.setStorageUnavailable(true);
  const form = {
    name: 'Fails V60', brewer: 'V60', coffee: '18', water: '300', time: '3:00', description: '', prep: '',
    stepTitle: ['Bloom', 'Pour'], stepAt: ['0:00', '0:45'], stepTarget: ['50', '300'], stepNote: ['Wet', 'Pour'],
  };
  h.actions.saveRecipe({ preventDefault() {}, currentTarget: { data: form } }, null);
  assert.equal(h.getState().customRecipes.length, 0);
  assert.equal(h.storage.get('overpour.recipes.v1'), '[]');
  assert.match(h.getFieldValue('#form-error:text'), /Could not save recipes on this device/);
});
