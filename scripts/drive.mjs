import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { PREVIEW_IMAGE_URL, SITE_ORIGIN } from '../src/recipe-links.js';
import { builtInRecipes } from '../src/recipes.js';

const PREVIEW_PORT = 4173;
const ARTIFACT_DIR = 'artifacts';
const ACTION_TIMEOUT_MS = 5000;
const VIEWPORTS = [
  { name: '390x844', width: 390, height: 844 },
  { name: '1280x800', width: 1280, height: 800 },
];

const TOUCH_MAX_WIDTH = 600;
const SIDEWAYS_PHONES = [{ width: 568, height: 320 }, { width: 667, height: 325 }, { width: 844, height: 390 }];
const READABLE_CONTRAST = 4.5;
const MIN_TAP_PX = 44;
const NARROW_PHONES = [{ width: 320, height: 640 }, { width: 375, height: 812 }];
const SMALL_PORTRAIT_PHONES = [{ width: 320, height: 568 }, { width: 320, height: 640 }, { width: 375, height: 667 }];
const MIN_ART_PX = 70;
const SMALL_WINDOWS = [{ width: 840, height: 700 }, { width: 1024, height: 600 }, { width: 1280, height: 600 }, { width: 1280, height: 505 }];
const ZOOMED_WINDOW = { width: 320, height: 200 };

const COUNTDOWN_SETTLE_MS = 2200;
const AUDIO_BACK_AT_SECONDS = 40;
const COMPLETE_BEEPS = 2;
const HALF_COUNTDOWN_MS = 1500;
const RUNNING_SAMPLE_MS = 5000;
const STEP_TWO_MS = 45_000;
const STEP_PREVIEW_MS = 32_000;
const DOUBLE_TAP_MS = 120;
const SLOW_DRAW_MS = 1500;
const SECONDS_TO_MS = 1000;
const CLOCK_START_MS = 60_000;
const CLOCK_JUMP_MS = 600_000;
const BREW_SECONDS = 210;
const LAST_SECONDS = 5;
const HOFFMANN_DRY_PREVIEW_SECONDS = 145;
const SUMMARY_SCENE_COUNT = 3;
const SCENE_PICK_CENTRE = 0.5;

const HOFFMANN_RECIPE = 'James Hoffmann V60';
const HOFFMANN_ID = 'v60-30-500';
const TEN_POUR_RECIPE = 'Tetsu Kasuya 10-Pour';
const UFO_ID = 'ufo-switch-15-200';
const EVERY_STEP_PHONES = [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 568, height: 320 }];
const DEFAULT_RECIPE = 'Tetsu Kasuya 4:6';
const DEFAULT_RECIPE_ID = 'daily';
const CLEAN_RECIPE_ID = 'clean';
const OTHER_TAB_MS = 3000;
const TOO_MANY_REQUESTS = 429;
const SERVICE_WORKER_FLOWS = new Set(['offline-shell', 'offline-line']);
const OFFLINE_LINE = 'Offline ready';
const USED_BY_OLD_VERSION_FILTERS = '{"water":500,"coffee":30}';
const FILTERS_KEY = 'overpour.filters.v1';

/** @param {import('@playwright/test').Page} page */
async function openApp(page) {
  await page.goto(process.env.BASE_URL ?? `http://127.0.0.1:${PREVIEW_PORT}/`);
  await page.getByRole('heading', { name: 'Overpour' }).waitFor();
}

/** @param {import('@playwright/test').Page} page */
function brewButton(page) {
  return page.getByRole('button', { name: 'Brew', exact: true });
}

/** @param {import('@playwright/test').Page} page @param {string} recipeName */
function recipeRow(page, recipeName) {
  return page.locator('#recipe-list').getByRole('button', { name: new RegExp(recipeName) });
}

/** @param {import('@playwright/test').Page} page @param {string} recipeName */
async function openRecipe(page, recipeName) {
  await recipeRow(page, recipeName).click();
  await brewButton(page).waitFor();
}

/** @param {import('@playwright/test').Page} page */
async function startBrewScreen(page) {
  await openRecipe(page, DEFAULT_RECIPE);
  await brewButton(page).click();
  await page.getByRole('button', { name: 'Start brew timer' }).waitFor();
  assert.equal(await focusedId(page), 'timer-start', 'the brew screen opens with focus on Start (POUR-88)');
}

/** @param {import('@playwright/test').Page} page @param {number} skipMs */
async function skipTimeWithoutTicks(page, skipMs) {
  await page.evaluate(ms => {
    const readClock = globalThis.performance.now.bind(globalThis.performance);
    globalThis.performance.now = () => readClock() + ms;
  }, skipMs);
}

/** @param {import('@playwright/test').Page} page @param {string} buttonId */
async function clickAsTheBrewEnds(page, buttonId) {
  await page.evaluate(({ brewMs, id }) => {
    const readClock = globalThis.performance.now;
    const endsAt = readClock.call(globalThis.performance) + brewMs;
    const readings = [endsAt - 1000];
    globalThis.performance.now = () => readings.pop() ?? endsAt;
    globalThis.document.getElementById(id)?.click();
    globalThis.performance.now = readClock;
  }, { brewMs: BREW_SECONDS * SECONDS_TO_MS, id: buttonId });
}

/** @param {import('@playwright/test').Page} page @param {string} selector */
async function assertReadableText(page, selector) {
  const contrast = await page.locator(selector).evaluate(element => {
    const luminance = (/** @type {string} */ color) => {
      const [red = 0, green = 0, blue = 0] = (color.match(/[\d.]+/g) ?? []).map(channel => {
        const share = Number(channel) / 255;
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    };
    const { color, backgroundColor } = globalThis.getComputedStyle(element);
    const [darker = 0, lighter = 0] = [luminance(color), luminance(backgroundColor)].sort((first, second) => first - second);
    return (lighter + 0.05) / (darker + 0.05);
  });
  assert.ok(contrast >= READABLE_CONTRAST, `${selector} text is readable on its background (POUR-88): ${contrast.toFixed(2)}`);
}

/** @param {import('@playwright/test').Page} page */
async function assertKeyboardFocusIsNeverCovered(page) {
  const controls = await page.locator('#app').locator('button, a[href]').count();
  await page.locator('#app h1').focus();
  for (let press = 0; press < controls; press++) {
    await page.keyboard.press('Tab');
    const covered = await page.evaluate(() => {
      const focused = globalThis.document.activeElement;
      if (!focused) return 'nothing is focused';
      const { left, top, width, height } = focused.getBoundingClientRect();
      const onTop = globalThis.document.elementFromPoint(left + width / 2, top + height / 2);
      return focused.contains(onTop) ? '' : focused.textContent;
    });
    assert.equal(covered, '', 'the focused item is not hidden behind the bottom bar (POUR-88)');
  }
}

/** @param {import('@playwright/test').Page} page */
async function assertBrewControlsAreTheTimerControls(page) {
  await page.getByRole('button', { name: 'Start brew timer' }).waitFor();
  assert.equal(await page.getByRole('button', { name: /^(Back|Skip|Previous|Next)/ }).count(), 0, 'no Back or Skip control on the brew screen');
  assert.equal(await page.locator('#pause').count(), 0, 'no pause or resume control before the brew starts (POUR-74)');
  assert.equal(await page.getByRole('button', { name: 'Restart brew' }).count(), 0, 'nothing to restart before the brew starts');
}

/** @param {import('@playwright/test').Page} page @returns {Promise<string[]>} */
function sectionHeadings(page) {
  return page.locator('#app').getByRole('heading', { level: 2 }).allTextContents();
}

/** @param {import('@playwright/test').Page} page */
function timerRuns(page) {
  return page.getByRole('button', { name: 'Pause timer' }).waitFor();
}

/** @param {import('@playwright/test').Page} page */
function timerIsPaused(page) {
  return page.getByRole('button', { name: 'Resume timer' }).waitFor();
}

/** @param {import('@playwright/test').Page} page */
function brewIsFinished(page) {
  return page.getByRole('button', { name: 'Done' }).waitFor();
}

/** @param {import('@playwright/test').Page} page @param {string} text */
function screenText(page, text) {
  return page.locator('#app').getByText(text);
}

/** @param {import('@playwright/test').Page} page */
async function assertTapTargetsFit(page) {
  if ((page.viewportSize()?.width ?? TOUCH_MAX_WIDTH) >= TOUCH_MAX_WIDTH) return;
  const small = await page.locator('#app').locator('button, a[href]').evaluateAll((targets, minPx) => targets
    .filter(target => target.getClientRects().length > 0)
    .map(target => ({ name: target.getAttribute('aria-label') ?? target.textContent?.trim(), height: target.getBoundingClientRect().height }))
    .filter(target => target.height < minPx)
    .map(target => `${target.name} ${target.height}px`), MIN_TAP_PX);
  assert.deepEqual(small, [], `every tap target on a phone is at least ${MIN_TAP_PX}px tall (POUR-103)`);
}

/** @param {import('@playwright/test').Page} page @param {string} name @param {(tab: import('@playwright/test').Page) => Promise<void>} open */
async function assertSwitchFollowsOtherTab(page, name, open) {
  const other = await page.context().newPage();
  await open(other);
  const [shown, changed] = [page, other].map(tab => tab.getByRole('switch', { name: new RegExp(name) }));
  for (const on of ['false', 'true']) {
    await changed?.click();
    await page.waitForFunction(({ id, value }) => globalThis.document.getElementById(id)?.getAttribute('aria-checked') === value,
      { id: await shown?.getAttribute('id') ?? '', value: on }, { timeout: OTHER_TAB_MS });
    assert.equal(await changed?.getAttribute('aria-checked'), on, `${name} follows a change made in another tab (POUR-99)`);
  }
  await other.close();
}
/** @param {string} id @returns {string} */
function recipeUrl(id) {
  return new URL(`/r/${id}`, process.env.BASE_URL ?? `http://127.0.0.1:${PREVIEW_PORT}/`).href;
}

/** @param {import('@playwright/test').Page} page @param {string} id */
async function setDefaultIn(page, id) {
  await page.goto(recipeUrl(id));
  await page.getByRole('button', { name: 'Set as default' }).click();
  await page.getByRole('button', { name: 'Default recipe' }).waitFor();
}

/** @param {import('@playwright/test').Page} page @param {string} id */
async function setDefaultFromOtherTab(page, id) {
  const other = await page.context().newPage();
  await setDefaultIn(other, id);
  await other.close();
}

/** @param {import('@playwright/test').Page} page */
async function assertDefaultFollowsOtherTab(page) {
  await setDefaultIn(page, DEFAULT_RECIPE_ID);
  await page.locator('#favorite').focus();
  const other = await page.context().newPage();
  await setDefaultIn(other, CLEAN_RECIPE_ID);
  const favorite = page.locator('#favorite');
  await page.getByRole('button', { name: 'Set as default' }).waitFor({ timeout: OTHER_TAB_MS });
  assert.equal(await favorite.getAttribute('aria-label'), 'Set as default', 'a tab stops calling its recipe the default once another tab picks a new one (POUR-105)');
  assert.equal(await focusedId(page), 'favorite', 'and keeps keyboard focus where it was (POUR-105)');
  await setDefaultIn(other, DEFAULT_RECIPE_ID);
  await page.getByRole('button', { name: 'Default recipe' }).waitFor({ timeout: OTHER_TAB_MS });
  assert.equal(await focusedId(page), 'favorite', 'focus stays when the default comes back to this recipe (POUR-105)');
  await other.close();
}

/** @param {import('@playwright/test').Page} page */
async function assertOpensOfflineAfterOneVisit(page) {
  await page.context().setOffline(true);
  await page.reload();
  const opened = await page.getByRole('heading', { name: 'Overpour' }).waitFor().then(() => true, () => false);
  assert.ok(opened, 'the app opens offline after one visit, also when files were served with Vary: Origin (POUR-90)');
  await page.context().setOffline(false);
}

/** @param {import('@playwright/test').Page} page */
async function assertHistoryJumpOpensTheRecipe(page) {
  await page.goto(recipeUrl(DEFAULT_RECIPE_ID));
  await page.getByRole('button', { name: 'Back' }).click();
  await recipeRow(page, HOFFMANN_RECIPE).click();
  await page.getByRole('heading', { name: HOFFMANN_RECIPE }).waitFor();
  await page.evaluate(() => globalThis.history.go(-2));
  const heading = page.getByRole('heading', { name: DEFAULT_RECIPE });
  await heading.waitFor();
  assert.equal(await page.title(), `${DEFAULT_RECIPE} · Overpour`, 'a jump from one recipe to another changes the title (POUR-90)');
  assert.ok(await heading.evaluate(element => element === globalThis.document.activeElement), 'and moves focus to its heading (POUR-90)');
}
/** @param {import('@playwright/test').Page} page */
async function assertListKeepsItsPlace(page) {
  const scrollY = () => page.evaluate(() => globalThis.scrollY);
  const atHome = () => page.getByRole('heading', { name: 'Overpour' }).waitFor();
  await openApp(page);
  assert.equal(await page.title(), 'Overpour — Pour-over coffee');
  await recipeRow(page, TEN_POUR_RECIPE).scrollIntoViewIfNeeded();
  await page.evaluate(() => globalThis.scrollBy(0, 1));
  const listPosition = await scrollY();
  assert.ok(listPosition > 0, 'the recipe list is long enough to scroll');
  await openRecipe(page, TEN_POUR_RECIPE);
  assert.equal(await scrollY(), 0, 'a recipe opens at the top (POUR-81)');
  assert.equal(await page.title(), `${TEN_POUR_RECIPE} · Overpour`, 'each screen has its own title (POUR-83)');
  assert.equal(await page.evaluate(() => globalThis.document.activeElement?.textContent), TEN_POUR_RECIPE, 'focus moves to the new heading (POUR-83)');
  await page.goBack();
  await atHome();
  assert.equal(await scrollY(), listPosition, 'Back returns to the same place in the list (POUR-81)');
  await page.goForward();
  await brewButton(page).waitFor();
  await page.getByRole('button', { name: 'Back' }).click();
  await atHome();
  assert.equal(await scrollY(), listPosition, 'the Back button keeps the place too, also after Forward (POUR-97, POUR-132)');
  await page.goForward();
  await brewButton(page).waitFor();
  await page.evaluate(() => new Promise(scrolled => {
    globalThis.addEventListener('scrollend', scrolled, { once: true });
    globalThis.scrollTo(0, Math.floor(globalThis.document.documentElement.scrollHeight));
  }));
  const leftPosition = await scrollY();
  assert.ok(leftPosition > 0, 'the recipe is long enough to scroll');
  await page.goBack();
  await atHome();
  await page.goForward();
  await brewButton(page).waitFor();
  assert.equal(await scrollY(), leftPosition, 'Forward returns to the place a screen was left with Back (POUR-121)');
}
/** @param {import('@playwright/test').Page} page @returns {Promise<string>} */
function focusedId(page) {
  return page.evaluate(() => globalThis.document.activeElement?.id ?? '');
}

/** @param {import('@playwright/test').Page} page @param {{ width: number, height: number }} phone */
async function resizeTo(page, phone) {
  await page.setViewportSize(phone);
  await page.waitForFunction(height => {
    const screen = globalThis.document.querySelector('.screen');
    return screen !== null && globalThis.innerHeight === height && Math.round(screen.getBoundingClientRect().height) >= height;
  }, phone.height);
}

/** @param {import('@playwright/test').Page} page */
async function assertNothingIsCutOffOnNarrowPhones(page) {
  const original = page.viewportSize();
  if (!original || original.width >= TOUCH_MAX_WIDTH) return;
  for (const phone of NARROW_PHONES) {
    await resizeTo(page, phone);
    const tooWide = await page.locator('#app').locator('button, h1, strong, small, p').evaluateAll(items => items
      .filter(item => item.getBoundingClientRect().right > globalThis.innerWidth || item.scrollWidth > item.clientWidth + 1 && item.clientWidth > 0)
      .map(item => item.textContent));
    assert.deepEqual(tooWide, [], `text runs off a ${phone.width} wide phone (POUR-115)`);
  }
  await page.setViewportSize(original);
}
/** @param {import('@playwright/test').Page} page @param {{ width: number, height: number }[]} phones */
async function assertBrewFits(page, phones) {
  const original = page.viewportSize();
  for (const phone of phones) {
    await resizeTo(page, phone);
    const problems = await page.evaluate(minArt => {
      const box = selector => globalThis.document.querySelector(selector).getBoundingClientRect();
      const range = globalThis.document.createRange();
      range.selectNodeContents(globalThis.document.querySelector('.brew-step h1 strong') ?? globalThis.document.body);
      const goal = range.getBoundingClientRect();
      const [bar, step, clock, controls, art, note] = ['.top-bar', '.brew-step', '.brew-clock', '.brew-controls', '.brew-art', '.brew-note'].map(box);
      const beside = art.right <= step.left + 1;
      return [
        controls.bottom > globalThis.innerHeight ? 'the controls run off the bottom' : '',
        step.top < bar.bottom - 1 ? 'the step runs under the top bar' : '',
        goal.right > clock.left ? 'the goal runs into the time' : '',
        note.bottom > controls.top ? 'the note runs into the controls' : '',
        !beside && art.bottom > step.top + 1 ? 'the drawing runs into the step' : '',
        art.height < minArt ? `the drawing is only ${art.height}px tall` : '',
        globalThis.document.documentElement.scrollWidth > globalThis.innerWidth ? 'the page scrolls sideways' : '',
      ].filter(Boolean);
    }, MIN_ART_PX);
    const step = await page.locator('.brew-step h1').textContent();
    assert.deepEqual(problems, [], `the brew screen fits a ${phone.width}x${phone.height} phone at ${step} (POUR-80, POUR-88, POUR-116, POUR-132)`);
  }
  if (original) await page.setViewportSize(original);
}
/** @param {import('@playwright/test').Page} page */
async function assertKeyboardPauseKeepsFocus(page) {
  await page.locator('#pause').focus();
  await page.keyboard.press('Enter');
  await timerRuns(page);
  assert.equal(await focusedId(page), 'pause', 'focus stays on the control after Resume with the keyboard (POUR-58)');
  await page.keyboard.press('Enter');
  await timerIsPaused(page);
  assert.equal(await focusedId(page), 'pause', 'focus stays on the control after Pause with the keyboard (POUR-58)');
}

/** @param {import('@playwright/test').Page} page @param {Snap} snap */
async function assertStepChangeAnnouncedOnce(page, snap) {
  const liveRegions = page.locator('[aria-live], [role="status"]');
  assert.equal(await liveRegions.count(), 1, 'the brew screen has a single live region (POUR-58)');
  await liveRegions.evaluate(region => region.setAttribute('data-original', 'yes'));
  await page.keyboard.press('Enter');
  await timerRuns(page);
  const targetTop = (await page.locator('.brew-step h1').boundingBox())?.y;
  await page.clock.runFor(STEP_PREVIEW_MS);
  await page.getByText('Get ready: 120 g').waitFor();
  assert.equal(await page.locator('.brew-step h1 strong').textContent(), '50g', 'POUR-127 the current target stays large while the next step is previewed');
  assert.equal((await page.locator('.brew-step h1').boundingBox())?.y, targetTop, 'POUR-127 the target does not move when the preview appears');
  await snap('next-step-preview');
  assert.match((await liveRegions.textContent()) ?? '', /^Up next in \d+ seconds\. Step 2 of 5: Pour 2\. Pour to 120 grams\./, 'the preview says how soon the step is (POUR-96)');
  const secondsLeft = async () => Number((await page.locator('#next-countdown').textContent())?.split(':')[1]);
  const before = await secondsLeft();
  await page.clock.runFor(SECONDS_TO_MS);
  assert.equal(await secondsLeft(), before - 1, 'the time to the next step counts down (POUR-88)');
  await page.clock.runFor(STEP_TWO_MS - STEP_PREVIEW_MS - SECONDS_TO_MS);
  await page.locator('.brew-step[data-step="1"]').waitFor();
  assert.equal(await page.locator('.brew-step h1 span').textContent(), 'Pour 2 · add 70 g', 'the water to add is the step total less the one before (POUR-88)');
  assert.equal(await liveRegions.count(), 1, 'step changes add no live region (POUR-58)');
  assert.equal(await liveRegions.getAttribute('data-original'), 'yes', 'the live region is not recreated by renders (POUR-58)');
  assert.match((await liveRegions.textContent()) ?? '', /^Now\. Step 2 of 5: Pour 2/, 'the step is announced when it starts (POUR-58, POUR-96)');
  await page.clock.runFor(RUNNING_SAMPLE_MS);
  assert.equal(await liveRegions.getAttribute('data-original'), 'yes', 'timer ticks keep the same live region (POUR-58)');
  assert.equal(await focusedId(page), 'pause', 'step changes keep focus on the control (POUR-58)');
}

/** @param {import('@playwright/test').Page} page @returns {Promise<(number | undefined)[]>} */
async function sidewaysTargetTops(page) {
  const tops = [];
  for (const phone of SIDEWAYS_PHONES) {
    await resizeTo(page, phone);
    tops.push((await page.locator('.brew-step h1').boundingBox())?.y);
  }
  return tops;
}

/** @param {import('@playwright/test').Page} page */
async function assertSummaryFits(page) {
  for (const phone of [...SIDEWAYS_PHONES, ...SMALL_PORTRAIT_PHONES]) {
    await resizeTo(page, phone);
    const bottoms = await page.locator('.summary-copy > *').evaluateAll(lines => lines.map(line => line.getBoundingClientRect().bottom));
    assert.ok(bottoms.every(bottom => bottom <= phone.height), `POUR-91 the closing line and both buttons show on a ${phone.width}x${phone.height} phone: ${bottoms}`);
  }
}
/** @param {import('@playwright/test').Page} page @param {number} scene */
async function showSummaryScene(page, scene) {
  await page.evaluate(pick => { globalThis.Math.random = () => pick; }, (scene + SCENE_PICK_CENTRE) / SUMMARY_SCENE_COUNT);
  await page.goBack();
  await brewButton(page).waitFor();
  await page.goForward();
  await page.getByRole('button', { name: 'Brew again' }).waitFor();
}

/** @param {import('@playwright/test').Page} page */
async function assertSummaryScenesFillSideways(page) {
  const scenes = new Set();
  for (let scene = 0; scene < SUMMARY_SCENE_COUNT; scene++) {
    await showSummaryScene(page, scene);
    scenes.add(await page.locator('.summary-art').innerHTML());
    for (const phone of SIDEWAYS_PHONES) {
      await resizeTo(page, phone);
      const { layers, gaps } = await page.locator('.summary-art').evaluate(art => {
        const frame = art.getBoundingClientRect();
        const backgrounds = [...art.querySelectorAll('svg > rect[x^="-"]')].map(layer => layer.getBoundingClientRect());
        return {
          layers: backgrounds.length,
          gaps: backgrounds.filter(layer => layer.left > frame.left || layer.right < frame.right)
            .map(layer => `${layer.left}..${layer.right} inside ${frame.left}..${frame.right}`),
        };
      });
      assert.ok(layers > 0, `summary scene ${scene} has a background wider than its drawing`);
      assert.deepEqual(gaps, [], `POUR-91 summary scene ${scene} fills the picture side to side on a ${phone.width}x${phone.height} phone`);
    }
  }
  assert.equal(scenes.size, SUMMARY_SCENE_COUNT, 'every summary scene was checked sideways');
}

/** @param {import('@playwright/test').Page} page @param {Snap} snap @param {string} unknownLink */
async function assertNoticeDismissableSideways(page, snap, unknownLink) {
  const original = page.viewportSize();
  await snap('unknown-link');
  for (const phone of SIDEWAYS_PHONES) {
    await page.setViewportSize(phone);
    await page.goto(unknownLink);
    await page.getByText('That recipe link is not in Overpour').waitFor();
    await snap(`unknown-link-${phone.width}x${phone.height}`);
    await page.getByRole('button', { name: 'Dismiss notice' }).click();
    assert.equal(await page.locator('.notice').count(), 0, 'Dismiss notice removes the notice');
    const blocked = await page.locator('.chip').evaluateAll(fields => fields.filter(field => {
      const box = field.getBoundingClientRect();
      return globalThis.document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) !== field;
    }).map(field => field.textContent));
    assert.deepEqual(blocked, [], `POUR-117 the unknown link notice can be closed so it no longer blocks the filters on a ${phone.width}x${phone.height} phone`);
    await snap(`dismissed-${phone.width}x${phone.height}`);
  }
  if (original) await page.setViewportSize(original);
}

/** @param {import('@playwright/test').Page} page */
async function countWakeLocks(page) {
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
}

/** @param {import('@playwright/test').Page} page @returns {Promise<number>} */
function heldWakeLocks(page) {
  return page.evaluate(() => Reflect.get(globalThis, 'heldWakeLocks'));
}

/** @param {import('@playwright/test').Page} page @param {import('@playwright/test').Locator} control */
async function assertNoticeLeavesFree(page, control) {
  const notice = await page.locator('.notice').boundingBox();
  const button = await control.boundingBox();
  assert.ok(notice && button && (notice.y + notice.height <= button.y || notice.x + notice.width <= button.x), 'POUR-132 the notice does not cover the main button');
}

/** @param {import('@playwright/test').Page} page */
async function assertHomeFitsWindows(page) {
  await setDefaultIn(page, UFO_ID);
  await openApp(page);
  for (const size of SMALL_WINDOWS) {
    await page.setViewportSize(size);
    const button = await brewButton(page).boundingBox();
    assert.ok(button && button.y + button.height <= size.height, `POUR-132 Brew is whole at ${size.width}x${size.height}`);
    const width = await page.evaluate(() => globalThis.document.documentElement.scrollWidth);
    assert.ok(width <= size.width, `POUR-132 no sideways scroll at ${size.width}x${size.height}`);
  }
}

/** @typedef {(label: string) => Promise<void>} Snap */
/** @type {Record<string, (page: import('@playwright/test').Page, snap: Snap) => Promise<void>>} */
const FLOWS = {
  async home(page, snap) {
    await openApp(page);
    await page.getByRole('button', { name: 'Open Tetsu Kasuya 4:6 recipe' }).waitFor();
    await screenText(page, 'Your usual').waitFor();
    await brewButton(page).waitFor();
    await screenText(page, 'Not yet available offline').waitFor();
    assert.equal(await screenText(page, OFFLINE_LINE).count(), 0, 'no offline claim when service worker registration fails (POUR-64)');
    await assertTapTargetsFit(page);
    await assertNothingIsCutOffOnNarrowPhones(page);
    await assertKeyboardFocusIsNeverCovered(page);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.evaluate(() => globalThis.scrollTo(0, 0));
    await snap('sideways');
    await assertHomeFitsWindows(page);
  },

  async 'usual-brew'(page, snap) {
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    await brewButton(page).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS + RUNNING_SAMPLE_MS);
    await timerRuns(page);
    await page.getByRole('button', { name: 'Leave brew' }).click();
    await screenText(page, 'Paused brew').waitFor();
    await snap('paused-brew');
    await page.getByRole('button', { name: /Return to brew · 0:0\d/ }).click();
    await timerIsPaused(page);
    await page.getByRole('button', { name: 'Resume timer' }).click();
    await page.clock.runFor(BREW_SECONDS * SECONDS_TO_MS);
    await brewIsFinished(page);
    const entries = await page.evaluate(() => globalThis.history.length);
    await page.getByRole('button', { name: 'Done' }).click();
    await screenText(page, 'Your usual').waitFor();
    assert.equal(await page.evaluate(() => globalThis.history.length), entries, 'POUR-132 Done goes back to the start screen instead of stacking another one');
  },

  async 'brew-every-step'(page, snap) {
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    for (const recipe of builtInRecipes) {
      await openRecipe(page, recipe.name.replace(/[()]/g, '.'));
      await brewButton(page).click();
      await page.getByRole('button', { name: 'Start brew timer' }).click();
      await page.clock.runFor(COUNTDOWN_SETTLE_MS);
      for (const [index, step] of recipe.steps.entries()) {
        await page.locator(`.brew-step[data-step="${index}"]`).waitFor();
        const goal = await page.locator('.brew-step h1 strong').textContent();
        const adds = step.target > (recipe.steps[index - 1]?.target ?? 0);
        assert.equal(goal, adds ? `${step.target}g` : step.title, `${recipe.id} shows the goal of step ${index + 1}`);
        assert.equal(await page.locator('html').getAttribute('data-tone'), adds ? 'pour' : 'still', 'orange means pour, green means no water (POUR-132)');
        await assertBrewFits(page, EVERY_STEP_PHONES);
        const next = recipe.steps[index + 1];
        if (next) await page.clock.runFor((next.at - step.at) * SECONDS_TO_MS);
      }
      if (recipe.id === UFO_ID) await snap('last-step');
      await page.getByRole('button', { name: 'Leave brew' }).click();
      await brewButton(page).or(page.getByRole('button', { name: /Return to brew/ })).waitFor();
      await page.getByRole('button', { name: 'Back' }).click();
      await page.getByRole('heading', { name: 'Overpour' }).waitFor();
    }
  },

  async 'recipe-filter'(page, snap) {
    await page.addInitScript(({ key, value }) => {
      if (globalThis.localStorage.getItem(key) === null) globalThis.localStorage.setItem(key, value);
    }, { key: FILTERS_KEY, value: USED_BY_OLD_VERSION_FILTERS });
    await openApp(page);
    const rows = page.locator('#recipe-list .recipe-row');
    const chip = name => page.getByRole('group', { name: 'Coffee dose' }).getByRole('button', { name, exact: true });
    const pressed = () => page.locator('.chip[aria-pressed="true"]').allTextContents();
    assert.deepEqual(await pressed(), ['30 g'], 'a coffee filter saved by the old Library is kept');
    assert.equal(await rows.count(), 1);
    assert.match((await rows.textContent()) ?? '', /James Hoffmann V60.*Hario V60 · 30 g to 500 g.*3:30/);
    await snap('filtered');
    await chip('20 g').click();
    assert.equal(await rows.count(), 3);
    assert.equal(await page.locator('#recipe-count').textContent(), '3 recipes', 'filter results are announced (POUR-88)');
    await recipeRow(page, DEFAULT_RECIPE).click();
    await page.getByRole('button', { name: 'Back' }).click();
    await rows.first().waitFor();
    assert.deepEqual(await pressed(), ['20 g']);
    await page.reload();
    await rows.first().waitFor();
    assert.deepEqual(await pressed(), ['20 g'], 'the filter is remembered');
    await chip('All').click();
    assert.equal(await rows.count(), builtInRecipes.length);
    await page.reload();
    await rows.first().waitFor();
    assert.deepEqual(await pressed(), ['All'], 'choosing All clears the saved filter');
  },

  async 'offline-line'(page, snap) {
    await page.context().route('**/sw.js', route => route.abort());
    await openApp(page);
    await screenText(page, 'Not yet available offline').waitFor();
    await page.context().unrouteAll();
    /** @type {() => void} */
    let releaseWorker = () => {};
    const workerHeld = new Promise(resolve => { releaseWorker = () => resolve(undefined); });
    await page.context().route('**/sw.js', async route => { await workerHeld; await route.continue(); });
    await page.reload();
    await page.getByRole('heading', { name: 'Overpour' }).waitFor();
    assert.equal(await page.locator('#offline-line').textContent(), '', 'no offline claim while the service worker is still installing (POUR-104)');
    await page.locator('#recipe-list').evaluate(list => list.setAttribute('data-drawn-before-ready', ''));
    releaseWorker();
    await screenText(page, OFFLINE_LINE).waitFor();
    assert.equal(await page.locator('#recipe-list[data-drawn-before-ready]').count(), 1, 'the line appears without redrawing the screen');
    await page.locator('#offline-line').scrollIntoViewIfNeeded();
    await snap('ready');
  },

  async detail(page, snap) {
    await openApp(page);
    await openRecipe(page, HOFFMANN_RECIPE);
    await page.getByRole('heading', { name: HOFFMANN_RECIPE }).waitFor();
    await page.getByRole('region', { name: 'Recipe measurements' }).waitFor();
    assert.deepEqual(await page.locator('.steps b').allTextContents(), ['60 g', '300 g', '500 g'], 'only steps with water show a total');
    await snap('recipe');
    await page.getByRole('button', { name: 'Set as default' }).click();
    await page.getByRole('button', { name: 'Default recipe' }).waitFor();
    await page.getByText(`${HOFFMANN_RECIPE} is now your usual.`).waitFor();
    const viewport = page.viewportSize();
    await page.setViewportSize({ width: 568, height: 320 });
    await assertNoticeLeavesFree(page, brewButton(page));
    if (viewport) await page.setViewportSize(viewport);
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: `Open ${HOFFMANN_RECIPE} recipe` }).click();
    await page.getByRole('heading', { name: HOFFMANN_RECIPE }).waitFor();
    await page.goto(recipeUrl('v60-chad-wong'));
    const credit = page.getByRole('link', { name: '@dailycafeclub' });
    assert.equal(await credit.getAttribute('href'), 'https://www.instagram.com/p/Dgpa6FTMmjD/');
    await page.getByText('Posted by').waitFor();
    await assertTapTargetsFit(page);
    await assertKeyboardFocusIsNeverCovered(page);
    await page.goto(recipeUrl(UFO_ID));
    await brewButton(page).waitFor();
    await assertNothingIsCutOffOnNarrowPhones(page);
    await page.goto(recipeUrl(CLEAN_RECIPE_ID));
    await brewButton(page).waitFor();
    assert.equal(await page.getByText('Posted by').count(), 0, 'recipes without a source show no credit');
    await assertDefaultFollowsOtherTab(page);
    await snap('default-from-other-tab');
    await page.goto(recipeUrl(DEFAULT_RECIPE_ID));
    await page.getByRole('link', { name: 'Hario UK' }).waitFor();
    assert.deepEqual(await sectionHeadings(page), ['Prep', 'Steps', 'About'], 'screen readers can jump to each recipe section (POUR-106)');
  },

  async 'share-link'(page, snap) {
    await page.addInitScript(() => {
      Object.assign(globalThis, { shared: [], copied: [] });
      Object.defineProperty(globalThis.navigator, 'share', { configurable: true, value: async data => Reflect.get(globalThis, 'shared').push(data) });
      Object.defineProperty(globalThis.navigator, 'clipboard', { value: { writeText: async text => Reflect.get(globalThis, 'copied').push(text) } });
    });
    const base = process.env.BASE_URL ?? `http://127.0.0.1:${PREVIEW_PORT}/`;
    const preview = await (await page.request.get(new URL(`/r/${HOFFMANN_ID}`, base).href)).text();
    assert.match(preview, new RegExp(`<meta property="og:title" content="${HOFFMANN_RECIPE}`), 'the recipe page previews with the recipe name');
    assert.ok(preview.includes(`<meta property="og:url" content="${SITE_ORIGIN}/r/${HOFFMANN_ID}" />`), 'the recipe page has an absolute og:url');
    assert.ok(preview.includes(`<meta property="og:image" content="${PREVIEW_IMAGE_URL}" />`), 'the recipe page has an absolute og:image');
    await page.goto(new URL(`/r/${HOFFMANN_ID}`, base).href);
    await page.getByRole('heading', { name: HOFFMANN_RECIPE }).waitFor();
    await snap('opened');
    await page.getByRole('button', { name: 'Share recipe' }).click();
    const shared = await page.evaluate(() => Reflect.get(globalThis, 'shared'));
    assert.equal(shared.length, 1);
    assert.equal(new URL(shared[0].url).pathname, `/r/${HOFFMANN_ID}`);
    assert.match(shared[0].title, new RegExp(HOFFMANN_RECIPE));
    await page.evaluate(() => Object.defineProperty(globalThis.navigator, 'share', { value: undefined }));
    await page.getByRole('button', { name: 'Share recipe' }).click();
    await page.getByText('Link copied').waitFor();
    assert.equal(new URL((await page.evaluate(() => Reflect.get(globalThis, 'copied')))[0]).pathname, `/r/${HOFFMANN_ID}`);
    await snap('copied');
    await page.goto(new URL('/r/no-such-recipe', base).href);
    await page.getByRole('heading', { name: 'Overpour' }).waitFor();
    await page.getByText('That recipe link is not in Overpour').waitFor();
    await openRecipe(page, DEFAULT_RECIPE);
    assert.equal(await page.locator('.notice').count(), 0, 'the notice does not follow to the next screen (POUR-89)');
    const unknownLink = new URL('/r/no-such-recipe', base).href;
    await page.goto(unknownLink);
    await page.getByText('That recipe link is not in Overpour').waitFor();
    await assertTapTargetsFit(page);
    await assertNoticeDismissableSideways(page, snap, unknownLink);
  },

  async 'settings-not-saved'(page, snap) {
    await page.addInitScript(() => {
      const save = globalThis.Storage.prototype.setItem;
      Object.assign(globalThis, { storageFull: true });
      globalThis.Storage.prototype.setItem = function setItem(key, value) {
        if (Reflect.get(globalThis, 'storageFull')) throw new DOMException('Storage is full', 'QuotaExceededError');
        save.call(this, key, value);
      };
    });
    await openApp(page);
    await page.getByRole('button', { name: '30 g', exact: true }).click();
    await page.getByText('Could not save the filter.').waitFor();
    for (const [name, message] of /** @type {[RegExp, string][]} */ ([
      [/Count my brews/, 'Could not save the brew counting setting.'],
      [/Sound cues/, 'Could not save the sound setting.'],
    ])) {
      if (message.includes('sound')) await brewButton(page).click();
      const control = page.getByRole('switch', { name });
      const before = await control.getAttribute('aria-checked');
      await control.click();
      await page.getByText(message).waitFor();
      assert.equal(await page.locator('.notice').count(), 1, 'one notice at a time (POUR-89)');
      assert.equal(await control.getAttribute('aria-checked'), before, 'the switch still shows the real setting (POUR-89)');
    }
    await snap('notice');
    await page.evaluate(() => Object.assign(globalThis, { storageFull: false }));
    await page.getByRole('switch', { name: /Sound cues/ }).click();
    assert.equal(await page.locator('.notice').count(), 0, 'the notice goes once a choice is saved (POUR-89)');
    await page.evaluate(() => Object.assign(globalThis, { storageFull: true }));
    await page.getByRole('switch', { name: /Sound cues/ }).click();
    await page.getByRole('button', { name: 'Leave brew' }).click();
    await page.getByRole('heading', { name: 'Overpour' }).waitFor();
    assert.equal(await page.locator('.notice').count(), 0, 'the notice stays with the screen it is about (POUR-89)');
    await openRecipe(page, HOFFMANN_RECIPE);
    await page.getByRole('button', { name: 'Set as default' }).click();
    await page.getByText('Could not save default recipe.').waitFor();
    await page.getByRole('button', { name: 'Set as default' }).waitFor();
    assert.equal(await focusedId(page), 'favorite', 'keyboard focus stays on the button that was pressed (POUR-89)');
  },

  async 'sound-cues'(page, snap) {
    await page.addInitScript(() => {
      Object.assign(globalThis, { beeps: 0, beepStarts: [], audioAway: false, resumeWaiters: [] });
      const countBeep = () => Object.assign(globalThis, { beeps: Reflect.get(globalThis, 'beeps') + 1 });
      class StubAudioContext {
        currentTime = 0;
        state = 'suspended';
        destination = {};
        constructor() { Object.assign(globalThis, { audio: this }); }
        resume() {
          if (Reflect.get(globalThis, 'audioAway')) return new Promise(resolve => Reflect.get(globalThis, 'resumeWaiters').push(resolve));
          this.state = 'running';
          return Promise.resolve();
        }
        createGain() { return { gain: {}, connect: () => ({}) }; }
        createOscillator() {
          const start = at => {
            Reflect.get(globalThis, 'beepStarts').push(at);
            if (this.state === 'running') countBeep();
          };
          return { frequency: {}, connect: node => node, start, stop() {} };
        }
      }
      Object.assign(globalThis, { AudioContext: StubAudioContext });
    });
    const beeps = () => page.evaluate(() => Reflect.get(globalThis, 'beeps'));
    await openApp(page);
    const openBrew = async tab => {
      await tab.goto(recipeUrl(DEFAULT_RECIPE_ID));
      await brewButton(tab).click();
      await tab.getByRole('button', { name: 'Start brew timer' }).waitFor();
    };
    await openBrew(page);
    const soundSwitch = page.getByRole('switch', { name: /Sound cues/ });
    assert.equal(await soundSwitch.getAttribute('aria-checked'), 'false', 'sound cues are off by default');
    await soundSwitch.click();
    assert.equal(await soundSwitch.getAttribute('aria-checked'), 'true');
    await assertSwitchFollowsOtherTab(page, 'Sound cues', openBrew);
    assert.equal(await beeps(), 1, 'turning sound on plays one confirmation beep');
    await snap('on');
    await page.reload();
    await page.getByRole('heading', { name: DEFAULT_RECIPE }).waitFor();
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(CLOCK_START_MS);
    await brewButton(page).click();
    assert.equal(await page.getByRole('switch', { name: /Sound cues/ }).getAttribute('aria-checked'), 'true', 'the switch is remembered');
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    assert.equal(await page.evaluate(() => Reflect.get(globalThis, 'audio')?.state), 'running', 'the Start tap turns the sound on (POUR-88)');
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await page.evaluate(() => Object.assign(Reflect.get(globalThis, 'audio'), { state: 'interrupted' }));
    await page.clock.runFor((BREW_SECONDS + 1) * SECONDS_TO_MS);
    await brewIsFinished(page);
    assert.equal(await beeps(), 6, 'a beep per new step and a double beep at the end');
    await page.evaluate(() => Object.assign(globalThis, { audioAway: true, beepStarts: [] }, { audio: Object.assign(Reflect.get(globalThis, 'audio'), { state: 'suspended' }) }));
    await page.getByRole('button', { name: 'Brew again' }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await page.clock.runFor((BREW_SECONDS + 1) * SECONDS_TO_MS);
    await brewIsFinished(page);
    assert.deepEqual(await page.evaluate(() => Reflect.get(globalThis, 'beepStarts')), [], 'no beep is queued while the audio is suspended (POUR-111)');
    await page.evaluate(backAt => {
      const audio = Reflect.get(globalThis, 'audio');
      Object.assign(audio, { state: 'running', currentTime: backAt });
      Object.assign(globalThis, { audioAway: false });
      for (const resolve of Reflect.get(globalThis, 'resumeWaiters')) resolve();
    }, AUDIO_BACK_AT_SECONDS);
    const startsOnReturn = await page.evaluate(() => Reflect.get(globalThis, 'beepStarts'));
    assert.equal(startsOnReturn.length, COMPLETE_BEEPS, 'missed beeps do not pile up when the audio resumes, only the latest cue plays (POUR-111)');
    assert.equal(startsOnReturn[0], AUDIO_BACK_AT_SECONDS, 'and it starts when the audio resumes (POUR-111)');
    await page.getByRole('button', { name: 'Brew again' }).click();
    await page.getByRole('switch', { name: /Sound cues/ }).click();
    assert.equal(await page.getByRole('switch', { name: /Sound cues/ }).getAttribute('aria-checked'), 'false');
  },

  async 'pour-counter'(page, snap) {
    /** @type {{ method: string, url: string, body: string | null, cookie: string | undefined }[]} */
    const requests = [];
    let todayAnswer = Promise.resolve();
    await page.route('**/api/**', async route => {
      const request = route.request();
      requests.push({ method: request.method(), url: request.url(), body: request.postData(), cookie: request.headers().cookie });
      if (request.method() === 'GET') await todayAnswer;
      if (request.method() === 'GET') return route.fulfill({ json: { day: '2026-12-13', methods: { v60: 128, kalita: 3 } } });
      return route.fulfill({ status: TOO_MANY_REQUESTS });
    });
    const brewToTheEnd = async () => {
      await page.clock.install({ time: 0 });
      await page.clock.pauseAt(CLOCK_START_MS);
      await brewButton(page).click();
      await page.getByRole('button', { name: 'Start brew timer' }).click();
      await page.clock.runFor(COUNTDOWN_SETTLE_MS);
      await page.clock.runFor((BREW_SECONDS + 1) * SECONDS_TO_MS);
      await brewIsFinished(page);
    };
    await openApp(page);
    const countSwitch = page.getByRole('switch', { name: /Count my brews/ });
    assert.equal(await countSwitch.getAttribute('aria-checked'), 'true', 'counting is on by default');
    await page.getByText('128 V60s brewed today').waitFor();
    await countSwitch.scrollIntoViewIfNeeded();
    await snap('today');
    await assertSwitchFollowsOtherTab(page, 'Count my brews', openApp);
    await page.getByText('128 V60s brewed today').waitFor();
    await setDefaultFromOtherTab(page, CLEAN_RECIPE_ID);
    await page.getByText('3 Kalita Waves brewed today').waitFor();
    await setDefaultFromOtherTab(page, DEFAULT_RECIPE_ID);
    await page.getByText('128 V60s brewed today').waitFor();
    await countSwitch.click();
    let answerToday = () => {};
    todayAnswer = new Promise(resolve => { answerToday = () => resolve(undefined); });
    await countSwitch.click();
    await countSwitch.click();
    const lateAnswer = page.waitForResponse('**/api/pours/today');
    answerToday();
    await (await lateAnswer).finished();
    assert.equal(await page.locator('#pours-today').isVisible(), false, 'a late answer does not show the count once it is off (POUR-88)');
    await countSwitch.click();
    await page.getByText('128 V60s brewed today').waitFor();
    const refusalWarned = page.waitForEvent('console', {
      predicate: message => message.type() === 'warning' && message.text() === `Brew not counted: HTTP ${TOO_MANY_REQUESTS}`,
      timeout: ACTION_TIMEOUT_MS,
    }).catch(() => assert.fail('a count the server refuses is warned about, not lost silently (POUR-100)'));
    await brewToTheEnd();
    const posts = requests.filter(request => request.method === 'POST');
    assert.equal(posts.length, 1, 'one count per finished brew');
    assert.deepEqual(JSON.parse(posts[0]?.body ?? ''), { method: 'v60', recipeId: 'daily' });
    assert.ok(requests.every(request => request.cookie === undefined), 'no cookie is sent');
    await refusalWarned;
    await page.getByRole('button', { name: 'Done' }).click();
    await page.getByRole('switch', { name: /Count my brews/ }).click();
    assert.equal(await page.getByRole('switch', { name: /Count my brews/ }).getAttribute('aria-checked'), 'false');
    requests.length = 0;
    await page.reload();
    await page.getByRole('heading', { name: 'Overpour' }).waitFor();
    assert.equal(await page.locator('#pours-today').isVisible(), false, 'no count is shown when switched off');
    await brewToTheEnd();
    await snap('opted-out');
    assert.deepEqual(requests, [], 'opted out, nothing is sent');
  },

  async 'brew-start-pause-reset'(page, snap) {
    await countWakeLocks(page);
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    await startBrewScreen(page);
    await assertBrewControlsAreTheTimerControls(page);
    await assertTapTargetsFit(page);
    await screenText(page, 'at 0:45').waitFor();
    await snap('unstarted');
    await assertReadableText(page, '#timer-start');
    await page.keyboard.press('Enter');
    await screenText(page, 'Get ready: ').waitFor();
    assert.equal(await page.locator('#pause').count(), 0, 'no pause or resume control during the start countdown (POUR-74)');
    await snap('countdown');
    await assertBrewFits(page, SMALL_PORTRAIT_PHONES);
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await timerRuns(page);
    assert.equal(await focusedId(page), 'pause', 'focus moves from Start to Pause once the timer runs (POUR-76)');
    await page.clock.runFor(RUNNING_SAMPLE_MS);
    assert.match((await page.locator('#elapsed').textContent()) ?? '', /^0:0[4-6]$/);
    assert.match((await page.getByRole('timer').getAttribute('aria-label')) ?? '', /^0:0[4-6] elapsed of 3:30$/, 'the spoken time keeps up (POUR-88)');
    await snap('running');
    await assertTapTargetsFit(page);
    assert.equal(await heldWakeLocks(page), 1, 'the screen is held awake while the timer runs (POUR-35)');
    await page.getByRole('button', { name: 'Pause timer' }).click();
    await timerIsPaused(page);
    assert.equal(await heldWakeLocks(page), 0, 'the screen wake lock is released on pause (POUR-35)');
    await page.getByRole('button', { name: 'Resume timer' }).waitFor();
    await snap('paused');
    await assertTapTargetsFit(page);
    await assertReadableText(page, '#pause');
    await assertKeyboardPauseKeepsFocus(page);
    await assertStepChangeAnnouncedOnce(page, snap);
    await page.getByRole('button', { name: 'Pause timer' }).click();
    await page.getByRole('button', { name: 'Restart brew' }).press('Enter');
    await page.getByRole('button', { name: 'Start brew timer' }).waitFor();
    assert.equal(await focusedId(page), 'timer-start', 'Restart hands focus to Start');
    await page.getByRole('button', { name: 'Leave brew' }).click();
    await brewButton(page).focus();
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await page.getByRole('button', { name: 'Start brew timer' }).waitFor();
    await page.getByRole('button', { name: 'Leave brew' }).dblclick({ delay: DOUBLE_TAP_MS });
    await brewButton(page).waitFor();
    assert.equal(await page.getByRole('heading', { name: DEFAULT_RECIPE }).count(), 1, 'a double tap leaves only one screen (POUR-88)');
  },

  async 'brew-exit-during-countdown'(page, snap) {
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    await startBrewScreen(page);
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await screenText(page, 'Get ready: ').waitFor();
    await page.getByRole('button', { name: 'Leave brew' }).click();
    await brewButton(page).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await screenText(page, 'Get ready: ').waitFor();
    await page.clock.runFor(HALF_COUNTDOWN_MS);
    await snap('countdown-still-running');
    assert.equal(await page.locator('#pause').count(), 0, 'an abandoned countdown is still ticking');
    await screenText(page, 'Get ready: ').waitFor();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await timerRuns(page);
  },

  async 'brew-sideways'(page, snap) {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    await startBrewScreen(page);
    await snap('unstarted');
    await page.setViewportSize(ZOOMED_WINDOW);
    await page.getByRole('button', { name: 'Start brew timer' }).scrollIntoViewIfNeeded();
    const start = await page.getByRole('button', { name: 'Start brew timer' }).boundingBox();
    assert.ok(start && start.y + start.height <= ZOOMED_WINDOW.height && await page.evaluate(() => globalThis.document.documentElement.scrollTop > 0), 'POUR-132 zoomed in, the page scrolls to Start');
    await page.setViewportSize({ width: 844, height: 390 });
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await page.getByRole('button', { name: 'Pause timer' }).waitFor();
    await assertBrewFits(page, SIDEWAYS_PHONES);
    const targetTops = await sidewaysTargetTops(page);
    await page.clock.runFor(STEP_PREVIEW_MS + RUNNING_SAMPLE_MS);
    await page.getByText('Get ready: 120 g').waitFor();
    assert.deepEqual(await sidewaysTargetTops(page), targetTops, 'POUR-127 the target does not move sideways when the preview appears');
    await assertBrewFits(page, SIDEWAYS_PHONES);
    await page.clock.runFor((BREW_SECONDS + 1) * SECONDS_TO_MS);
    await brewIsFinished(page);
    await assertSummaryFits(page);
    await assertSummaryScenesFillSideways(page);
    await page.setViewportSize({ width: 844, height: 390 });
    await snap('summary');
  },

  async 'brew-press-during-change'(page) {
    await page.clock.install({ time: CLOCK_START_MS });
    await openApp(page);
    await startBrewScreen(page);
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.getByRole('button', { name: 'Leave brew' }).hover();
    await page.mouse.down();
    await page.clock.runFor(HALF_COUNTDOWN_MS);
    await page.mouse.up();
    await brewButton(page).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await timerRuns(page);
    await page.getByRole('button', { name: 'Pause timer' }).hover();
    await page.mouse.down();
    await page.clock.runFor(STEP_TWO_MS);
    await screenText(page, 'Pour 2').waitFor();
    await page.mouse.up();
    await timerIsPaused(page);
  },

  async 'brew-slow-screen'(page) {
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    await startBrewScreen(page);
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await page.evaluate(slowDrawMs => {
      const readClock = globalThis.performance.now.bind(globalThis.performance);
      let spentDrawing = 0;
      globalThis.performance.now = () => readClock() + spentDrawing;
      const draw = Object.getOwnPropertyDescriptor(globalThis.Element.prototype, 'innerHTML')?.set;
      Object.defineProperty(globalThis.Element.prototype, 'innerHTML', { set(html) { spentDrawing += slowDrawMs; draw?.call(this, html); } });
    }, SLOW_DRAW_MS);
    await page.clock.runFor(STEP_TWO_MS);
    assert.match((await page.locator('#elapsed').textContent()) ?? '', /^0:4[78]$/, 'time spent drawing two step changes still counts (POUR-89)');
  },

  async 'brew-clock-jump'(page) {
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    await startBrewScreen(page);
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS + RUNNING_SAMPLE_MS);
    const elapsed = async () => (await page.locator('#elapsed').textContent()) ?? '';
    assert.equal(await elapsed(), '0:05');
    const now = await page.evaluate(() => Date.now());
    await page.clock.setSystemTime(now + CLOCK_JUMP_MS);
    await page.clock.runFor(SECONDS_TO_MS);
    await timerRuns(page);
    assert.equal(await elapsed(), '0:06', 'POUR-92 a clock change mid-brew does not change the brew time');
    await page.getByRole('button', { name: 'Pause timer' }).click();
    await page.clock.runFor(RUNNING_SAMPLE_MS);
    assert.equal(await elapsed(), '0:06', 'POUR-92 pause still holds the time after a clock change');
    await page.getByRole('button', { name: 'Resume timer' }).click();
    await page.clock.runFor(RUNNING_SAMPLE_MS);
    assert.equal(await elapsed(), '0:11', 'POUR-92 resume still counts on after a clock change');
  },

  async 'brew-lock-in-countdown'(page) {
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    await startBrewScreen(page);
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    /** @param {string} state */
    const setVisibility = state => page.evaluate(value => {
      Object.defineProperty(globalThis.document, 'visibilityState', { value, configurable: true });
      globalThis.document.dispatchEvent(new Event('visibilitychange'));
    }, state);
    await setVisibility('hidden');
    const lockedAt = await page.evaluate(() => Date.now());
    await page.clock.setSystemTime(lockedAt + CLOCK_JUMP_MS);
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await setVisibility('visible');
    await page.clock.runFor(SECONDS_TO_MS);
    assert.match((await page.locator('#elapsed').textContent()) ?? '', /^0:0[12]$/, 'sleep during 3-2-1 is not brew time (POUR-99)');
  },

  async 'brew-cue-on-pause'(page) {
    await page.addInitScript(() => {
      Object.assign(globalThis, { buzzes: [] });
      Object.defineProperty(globalThis.navigator, 'vibrate', { value: duration => Reflect.get(globalThis, 'buzzes').push(duration) });
    });
    let counted = 0;
    await page.route('**/api/pours', route => { counted++; return route.fulfill({ status: 204 }); });
    const buzzes = () => page.evaluate(() => Reflect.get(globalThis, 'buzzes'));
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    await startBrewScreen(page);
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await skipTimeWithoutTicks(page, STEP_TWO_MS);
    await page.getByRole('button', { name: 'Pause timer' }).click();
    await timerIsPaused(page);
    assert.equal(await page.locator('.brew-step').getAttribute('data-step'), '1', 'pausing as a step starts shows that step (POUR-88)');
    assert.deepEqual(await buzzes(), [200], 'and still gives its cue (POUR-88)');
    await page.getByRole('button', { name: 'Resume timer' }).click();
    await skipTimeWithoutTicks(page, BREW_SECONDS * SECONDS_TO_MS);
    await page.getByRole('button', { name: 'Pause timer' }).click();
    await brewIsFinished(page);
    assert.deepEqual(await buzzes(), [200, 700], 'pausing as the brew ends still gives the final cue (POUR-88)');
    assert.equal(counted, 1, 'and still counts the brew (POUR-88)');
    await page.getByRole('button', { name: 'Brew again' }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await clickAsTheBrewEnds(page, 'pause');
    await page.getByRole('button', { name: 'Resume timer' }).click();
    await page.clock.runFor(2 * SECONDS_TO_MS);
    await brewIsFinished(page);
    assert.equal(counted, 2, 'a brew that ends while Pause is being handled is still counted (POUR-89)');
    await page.getByRole('button', { name: 'Brew again' }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await clickAsTheBrewEnds(page, 'exit-brew');
    await page.getByRole('button', { name: /Return to brew · 3:/ }).waitFor();
    await page.goForward();
    await page.getByRole('button', { name: 'Resume timer' }).waitFor();
  },

  async 'back-navigation'(page, snap) {
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    const historyLength = () => page.evaluate(() => globalThis.history.length);
    const homeEntries = await historyLength();
    await page.getByRole('button', { name: `Open ${DEFAULT_RECIPE} recipe` }).click();
    await brewButton(page).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS + RUNNING_SAMPLE_MS);
    await timerRuns(page);
    assert.equal(await historyLength(), homeEntries + 2, 'home, recipe and brew are three history entries');
    await page.goBack();
    await page.getByRole('heading', { name: DEFAULT_RECIPE }).waitFor();
    await page.getByRole('button', { name: /Return to brew · 0:0\d/ }).waitFor();
    assert.equal(await page.locator('#brew-announcer').textContent(), '', 'nothing about the brew is left to read on the recipe (POUR-96)');
    assert.equal(new URL(page.url()).pathname, `/r/${DEFAULT_RECIPE_ID}`, 'Back from the brew stays on the site, on the recipe');
    await snap('back-from-brew');
    await page.goForward();
    await timerIsPaused(page);
    await page.clock.runFor(RUNNING_SAMPLE_MS);
    await timerIsPaused(page);
    await page.goBack();
    const pausedAt = await page.locator('#begin').textContent();
    await page.getByRole('button', { name: /Return to brew/ }).click();
    await timerIsPaused(page);
    assert.ok(pausedAt?.includes((await page.locator('#elapsed').textContent()) ?? '-'), `the paused brew is kept (POUR-95): ${pausedAt}`);
    await page.goBack();
    await page.getByRole('button', { name: /Return to brew/ }).waitFor();
    await page.reload();
    await brewButton(page).waitFor();
    await page.getByRole('heading', { name: DEFAULT_RECIPE }).waitFor();
    await page.goBack();
    await page.getByRole('heading', { name: 'Overpour' }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/');
    await snap('back-to-home');
    await assertHistoryJumpOpensTheRecipe(page);
    await assertListKeepsItsPlace(page);
  },

  async 'offline-shell'(page, snap) {
    await openApp(page);
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await screenText(page, OFFLINE_LINE).waitFor();
    assert.ok(await page.evaluate(() => globalThis.document.fonts.check('700 24px Gabarito')), 'the bundled font is in use');
    await snap('home-ready');
    await assertOpensOfflineAfterOneVisit(page);
    await page.reload();
    await page.getByRole('heading', { name: 'Overpour' }).waitFor();
    await page.evaluate(async () => { await Promise.allSettled([fetch('/version.json'), fetch('/api/pours/today')]); });
    const cachedPaths = await page.evaluate(async () => {
      const names = await globalThis.caches.keys();
      const stores = await Promise.all(names.map(name => globalThis.caches.open(name)));
      const requests = (await Promise.all(stores.map(store => store.keys()))).flat();
      return requests.map(request => new URL(request.url).pathname);
    });
    assert.ok(cachedPaths.some(pathname => /^\/assets\/index-.*\.js$/.test(pathname)), 'hashed assets are precached');
    assert.ok(cachedPaths.some(pathname => pathname.endsWith('.woff2')), 'the font is precached, so the app looks the same offline (POUR-132)');
    assert.deepEqual(cachedPaths.filter(pathname => pathname.startsWith('/api/') || pathname === '/version.json'), [], 'no /api/ or /version.json in the cache');
    await page.context().setOffline(true);
    await page.reload();
    await page.getByRole('heading', { name: 'Overpour' }).waitFor();
    await openRecipe(page, DEFAULT_RECIPE);
    await snap('offline-recipe');
    await page.context().setOffline(false);
  },

  async 'brew-finish'(page, snap) {
    await countWakeLocks(page);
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
    await page.clock.runFor((BREW_SECONDS - LAST_SECONDS) * SECONDS_TO_MS);
    await screenText(page, 'Done').waitFor();
    assert.match((await page.locator('#next-countdown').textContent()) ?? '', /^0:0[4-6]$/, 'the last step counts down to the end of the brew');
    await snap('last-pour');
    await page.clock.runFor((LAST_SECONDS + 1) * SECONDS_TO_MS);
    await page.getByRole('heading', { name: /brewing|enjoy|next time|good morning/ }).waitFor();
    assert.deepEqual(await page.evaluate(() => Reflect.get(globalThis, 'buzzes')), [200, 200, 200, 200, 700], 'a buzz per new step, a long one at the end (POUR-37)');
    assert.equal(await page.evaluate(() => globalThis.document.activeElement?.tagName), 'H1', 'the finish is read out: focus moves to its heading (POUR-88)');
    await page.getByRole('heading', { name: /^Brew complete\./ }).waitFor();
    assert.equal(await heldWakeLocks(page), 0, 'POUR-132 the finish screen lets the phone sleep');
    await screenText(page, `${DEFAULT_RECIPE} · 3:30`).waitFor();
    await snap('summary');
    await assertTapTargetsFit(page);
    await page.getByRole('button', { name: 'Brew again' }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).waitFor();
    assert.equal(await page.locator('#pause').count(), 0, 'Brew again resets to an unstarted brew (POUR-75)');
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS + (BREW_SECONDS + 1) * SECONDS_TO_MS);
    await brewIsFinished(page);
    await page.goBack();
    await page.getByRole('heading', { name: DEFAULT_RECIPE }).waitFor();
    await page.goForward();
    assert.equal(await page.getByRole('button', { name: 'Brew again' }).count(), 1, 'POUR-91 Forward after leaving the summary shows the summary again');
    await page.getByRole('button', { name: 'Done' }).click();
    await page.getByRole('heading', { name: 'Overpour' }).waitFor();
    await assertNoKettleBeforeADryStep(page, snap);
  },
};

/** @param {import('@playwright/test').Page} page @param {(name: string) => Promise<void>} snap */
async function assertNoKettleBeforeADryStep(page, snap) {
  await openRecipe(page, HOFFMANN_RECIPE);
  await brewButton(page).click();
  await page.getByRole('button', { name: 'Start brew timer' }).click();
  await page.clock.runFor(COUNTDOWN_SETTLE_MS);
  await page.clock.runFor(HOFFMANN_DRY_PREVIEW_SECONDS * SECONDS_TO_MS);
  await screenText(page, 'Get ready: Drawdown').waitFor();
  await snap('dry-step-preview');
  assert.match((await page.locator('#brew-announcer').textContent()) ?? '', /Drawdown\. No water to add\./, 'a step without water says so (POUR-96)');
}

/** @param {string} flowName @param {{ name: string, width: number, height: number }} viewport @param {import('@playwright/test').Browser} browser */
async function runFlow(flowName, viewport, browser) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    hasTouch: viewport.width < TOUCH_MAX_WIDTH,
    reducedMotion: 'reduce',
    serviceWorkers: SERVICE_WORKER_FLOWS.has(flowName) ? 'allow' : 'block',
  });
  context.setDefaultTimeout(ACTION_TIMEOUT_MS);
  if (process.env.BASE_URL) await context.route('**/api/pours', route => route.fulfill({ status: 204 }));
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
