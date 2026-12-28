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
const NO_ZOOM_FONT_PX = 16;
const MIN_TAP_PX = 44;
const NARROW_PHONES = [{ width: 320, height: 640 }, { width: 375, height: 812 }];
const SMALL_PORTRAIT_PHONES = [{ width: 320, height: 568 }, { width: 320, height: 640 }, { width: 375, height: 667 }];
const RING_TRACK_PX = 8;
const RING_TEXT_CLEARANCE_PX = 1;
const FEATURED_PHONES = [{ width: 320, height: 640 }, { width: 340, height: 640 }];
const PREFERRED_KEY = 'overpour.preferred.v1';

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
const LAST_PREVIEW_SECONDS = 5;
const BRIGHT_FINISH_SECONDS = 80;
const HOFFMANN_DRY_PREVIEW_SECONDS = 145;
const SUMMARY_SCENE_COUNT = 3;
const SCENE_PICK_CENTRE = 0.5;

const PORTION_FILTER = 'PORTION SIZE';
const COFFEE_FILTER = 'COFFEE WEIGHT';
const HOFFMANN_RECIPE = 'James Hoffmann V60';
const HOFFMANN_ID = 'v60-30-500';
const DEFAULT_RECIPE = 'Tetsu Kasuya 4:6';
const DEFAULT_RECIPE_ID = 'daily';
const CLEAN_RECIPE_ID = 'clean';
const OTHER_TAB_MS = 3000;
const TOO_MANY_REQUESTS = 429;
const SERVICE_WORKER_FLOWS = new Set(['offline-shell', 'library-offline-line']);
const OFFLINE_LINE = 'Every recipe works offline.';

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

/** @param {import('@playwright/test').Page} page */
async function startBrewScreen(page) {
  await openRecipeFromLibrary(page, DEFAULT_RECIPE);
  await page.getByRole('button', { name: /Brew this recipe/ }).click();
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
  await page.getByRole('heading', { name: 'Library' }).focus();
  const rows = await page.locator('.recipe-row').count();
  for (let press = 0; press < rows + 2; press++) {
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
  assert.equal(await page.locator('#prev').count(), 0, 'the old Back button (#prev) must not exist');
  assert.equal(await page.getByRole('button', { name: /^(Back|Skip|Previous|Next)/ }).count(), 0, 'no Back or Skip control on the brew screen');
  assert.equal(await page.locator('#pause').count(), 0, 'no pause or resume control before the brew starts (POUR-74)');
  assert.equal(await screenText(page, 'Tap Start to begin').count(), 1);
}

/** @param {import('@playwright/test').Page} page @returns {Promise<string[]>} */
function sectionHeadings(page) {
  return page.locator('#app').getByRole('heading', { level: 2 }).allTextContents();
}

/** @param {import('@playwright/test').Page} page @param {string} text */
function screenText(page, text) {
  return page.locator('#app').getByText(text);
}

/** @param {import('@playwright/test').Page} page */
async function assertTapTargetsFit(page) {
  if ((page.viewportSize()?.width ?? TOUCH_MAX_WIDTH) >= TOUCH_MAX_WIDTH) return;
  const small = await page.locator('#app').locator('button, a[href], select').evaluateAll((targets, minPx) => targets
    .filter(target => target.getClientRects().length > 0)
    .map(target => ({ name: target.getAttribute('aria-label') ?? target.textContent?.trim(), height: target.getBoundingClientRect().height }))
    .filter(target => target.height < minPx)
    .map(target => `${target.name} ${target.height}px`), MIN_TAP_PX);
  assert.deepEqual(small, [], `every tap target on a phone is at least ${MIN_TAP_PX}px tall (POUR-103)`);
}

/** @param {import('@playwright/test').Page} page */
async function assertOtherTabFollows(page) {
  const other = await page.context().newPage();
  await other.goto(page.url());
  const switches = [page, other].map(tab => ['Sound cues', 'Count my brews'].map(name => tab.getByRole('switch', { name: new RegExp(name) })));
  const readAll = () => Promise.all(switches.map(tab => Promise.all(tab.map(item => item.getAttribute('aria-checked')))));
  assert.deepEqual(await readAll(), [['true', 'true'], ['true', 'true']]);
  for (const item of switches[1] ?? []) await item.click();
  await page.waitForFunction(() => globalThis.document.querySelector('#count-toggle')?.getAttribute('aria-checked') === 'false', null, { timeout: OTHER_TAB_MS });
  assert.deepEqual(await readAll(), [['false', 'false'], ['false', 'false']], 'switches follow a change made in another tab (POUR-99)');
  for (const item of switches[1] ?? []) await item.click();
  await page.waitForFunction(() => globalThis.document.querySelector('#count-toggle')?.getAttribute('aria-checked') === 'true', null, { timeout: OTHER_TAB_MS });
  await other.close();
}

/** @param {string} id @returns {string} */
function recipeUrl(id) {
  return new URL(`/r/${id}`, process.env.BASE_URL ?? `http://127.0.0.1:${PREVIEW_PORT}/`).href;
}

/** @param {import('@playwright/test').Page} page @param {string} id */
async function setDefaultIn(page, id) {
  await page.goto(recipeUrl(id));
  await page.getByRole('button', { name: '☆ Set as default' }).click();
  await page.getByRole('button', { name: '★ Default recipe' }).waitFor();
}

/** @param {import('@playwright/test').Page} page */
async function assertDefaultFollowsOtherTab(page) {
  await setDefaultIn(page, DEFAULT_RECIPE_ID);
  await page.locator('#favorite').focus();
  const other = await page.context().newPage();
  await setDefaultIn(other, CLEAN_RECIPE_ID);
  const favorite = page.locator('#favorite');
  await page.getByRole('button', { name: '☆ Set as default' }).waitFor({ timeout: OTHER_TAB_MS });
  assert.equal(await favorite.textContent(), '☆ Set as default', 'a tab stops calling its recipe the default once another tab picks a new one (POUR-105)');
  assert.equal(await focusedId(page), 'favorite', 'and keeps keyboard focus where it was (POUR-105)');
  await setDefaultIn(other, DEFAULT_RECIPE_ID);
  await page.getByRole('button', { name: '★ Default recipe' }).waitFor({ timeout: OTHER_TAB_MS });
  assert.equal(await focusedId(page), 'favorite', 'focus stays when the default comes back to this recipe (POUR-105)');
  await other.close();
}

/** @param {import('@playwright/test').Page} page */
async function assertOpensOfflineAfterOneVisit(page) {
  await page.context().setOffline(true);
  await page.reload();
  const opened = await page.getByRole('heading', { name: 'Choose a recipe.' }).waitFor().then(() => true, () => false);
  assert.ok(opened, 'the app opens offline after one visit, also when files were served with Vary: Origin (POUR-90)');
  await page.context().setOffline(false);
}

/** @param {import('@playwright/test').Page} page */
async function assertHistoryJumpOpensTheRecipe(page) {
  await openRecipeFromLibrary(page, DEFAULT_RECIPE);
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: new RegExp(HOFFMANN_RECIPE) }).click();
  await page.getByRole('heading', { name: HOFFMANN_RECIPE }).waitFor();
  await page.evaluate(() => globalThis.history.go(-2));
  const heading = page.getByRole('heading', { name: DEFAULT_RECIPE });
  await heading.waitFor();
  assert.equal(await page.title(), `${DEFAULT_RECIPE} · Overpour`, 'a jump from one recipe to another changes the title (POUR-90)');
  assert.ok(await heading.evaluate(element => element === globalThis.document.activeElement), 'and moves focus to its heading (POUR-90)');
  await page.evaluate(() => globalThis.history.go(-2));
  await page.getByRole('heading', { name: 'Choose a recipe.' }).waitFor();
}

/** @param {import('@playwright/test').Page} page */
async function assertListKeepsItsPlace(page) {
  const scrollY = () => page.evaluate(() => globalThis.scrollY);
  assert.equal(await page.title(), 'Overpour — Pour-over coffee');
  await page.getByRole('button', { name: 'Library' }).click();
  assert.equal(await page.title(), 'Library · Overpour', 'each screen has its own title (POUR-83)');
  assert.equal(await page.evaluate(() => globalThis.document.activeElement?.textContent), 'Library', 'focus moves to the new heading (POUR-83)');
  await page.locator('.recipe-row').last().scrollIntoViewIfNeeded();
  await page.evaluate(() => globalThis.scrollBy(0, 1));
  const listPosition = await scrollY();
  assert.ok(listPosition > 0, 'the library is long enough to scroll');
  await page.locator('.recipe-row').last().click();
  await page.getByRole('button', { name: /Brew this recipe/ }).waitFor();
  assert.equal(await scrollY(), 0, 'a recipe opens at the top (POUR-81)');
  await page.goBack();
  await page.getByRole('heading', { name: 'Library' }).waitFor();
  assert.equal(await scrollY(), listPosition, 'Back returns to the same place in the list (POUR-81)');
  await page.goForward();
  await page.getByRole('button', { name: /Brew this recipe/ }).waitFor();
  await page.goBack();
  await page.getByRole('heading', { name: 'Library' }).waitFor();
  assert.equal(await scrollY(), listPosition, 'Back keeps the place after Forward too (POUR-97)');
  await page.evaluate(() => new Promise(scrolled => {
    globalThis.addEventListener('scrollend', scrolled, { once: true });
    globalThis.scrollTo(0, Math.floor(globalThis.scrollY / 2));
  }));
  const leftPosition = await scrollY();
  await page.goBack();
  await page.getByRole('heading', { name: 'Choose a recipe.' }).waitFor();
  await page.goForward();
  await page.getByRole('heading', { name: 'Library' }).waitFor();
  assert.equal(await scrollY(), leftPosition, 'Forward returns to the place the list was left with Back (POUR-121)');
}

/** @param {import('@playwright/test').Page} page @param {Snap} snap */
async function assertReloadStaysInTheLibrary(page, snap) {
  await page.getByRole('heading', { name: 'Library' }).waitFor();
  await page.reload();
  await page.locator('#app h1').waitFor();
  assert.equal(await page.locator('#app h1').textContent(), 'Library', 'POUR-126 a reload in the Library stays in the Library');
  await snap('reloaded-library');
  await page.goBack();
  await page.getByRole('heading', { name: 'Choose a recipe.' }).waitFor();
}

/** @param {import('@playwright/test').Page} page @returns {Promise<string>} */
function focusedId(page) {
  return page.evaluate(() => globalThis.document.activeElement?.id ?? '');
}

/** @param {import('@playwright/test').Page} page */
async function assertFieldsDoNotZoomOnTouch(page) {
  const sizes = await page.locator('.library-filters select').evaluateAll(fields => fields
    .filter(() => globalThis.matchMedia('(pointer: coarse)').matches)
    .map(field => parseFloat(globalThis.getComputedStyle(field).fontSize)));
  assert.ok(sizes.every(size => size >= NO_ZOOM_FONT_PX), `iPhone zooms the page into a field under 16px (POUR-80): ${sizes}`);
}

/** @param {import('@playwright/test').Page} page @param {{ width: number, height: number }} phone */
async function resizeTo(page, phone) {
  await page.setViewportSize(phone);
  await page.waitForFunction(height => {
    const screen = globalThis.document.querySelector('.phone');
    return screen !== null && globalThis.getComputedStyle(screen).minHeight === `${height}px`;
  }, phone.height);
}

/** @param {import('@playwright/test').Page} page */
async function assertFilterTextFitsOnNarrowPhones(page) {
  const original = page.viewportSize();
  if (!original || original.width >= TOUCH_MAX_WIDTH) return;
  for (const phone of NARROW_PHONES) {
    await resizeTo(page, phone);
    const fits = await page.locator('.library-filters select').evaluateAll(fields => fields.map(field => {
      const style = globalThis.getComputedStyle(field);
      const context = field.ownerDocument.createElement('canvas').getContext('2d');
      if (!context) return false;
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const room = field.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      return context.measureText(field.selectedOptions[0]?.text ?? '').width <= room;
    }));
    assert.ok(fits.every(Boolean), `filter selects cut off Any amount at ${phone.width} wide (POUR-115): ${fits}`);
  }
  await page.setViewportSize(original);
}

/** @param {import('@playwright/test').Page} page */
async function assertRingTextFitsOnSmallPhones(page) {
  const original = page.viewportSize();
  if (!original || original.width >= TOUCH_MAX_WIDTH) return;
  for (const phone of SMALL_PORTRAIT_PHONES) {
    await resizeTo(page, phone);
    const overflowing = await page.locator('#timer-ring').evaluate((ring, inset) => {
      const box = ring.getBoundingClientRect();
      const radius = box.width / 2 - inset;
      const centreX = box.left + box.width / 2;
      const centreY = box.top + box.height / 2;
      return [...ring.querySelectorAll('.timer-inner > *')].filter(line => {
        const range = line.ownerDocument.createRange();
        range.selectNodeContents(line);
        const text = range.getBoundingClientRect();
        const farthestY = Math.max(Math.abs(text.top - centreY), Math.abs(text.bottom - centreY));
        const halfChord = Math.sqrt(Math.max(0, radius * radius - farthestY * farthestY));
        return text.left < centreX - halfChord || text.right > centreX + halfChord;
      }).map(line => line.textContent);
    }, RING_TRACK_PX + RING_TEXT_CLEARANCE_PX);
    assert.deepEqual(overflowing, [], `countdown text runs across or touches the timer ring at ${phone.width}x${phone.height} (POUR-116, POUR-122)`);
  }
  await page.setViewportSize(original);
}

/** @param {import('@playwright/test').Page} page */
async function assertFeaturedTextClearsTheCup(page) {
  const original = page.viewportSize();
  if (!original || original.width >= TOUCH_MAX_WIDTH) return;
  for (const phone of FEATURED_PHONES) {
    await page.setViewportSize(phone);
    for (const recipe of builtInRecipes) {
      await page.evaluate(({ key, id }) => globalThis.localStorage.setItem(key, JSON.stringify(id)), { key: PREFERRED_KEY, id: recipe.id });
      await page.reload();
      await page.getByRole('button', { name: `Open ${recipe.name} recipe` }).waitFor();
      const touching = await page.locator('.featured').evaluate(card => {
        const cup = card.querySelector('.coffee-orb')?.getBoundingClientRect();
        if (!cup) return ['no cup'];
        const radius = cup.width / 2;
        const centreX = cup.left + radius;
        const centreY = cup.top + radius;
        return [...card.querySelectorAll('.featured-copy > *')].filter(line => {
          const range = line.ownerDocument.createRange();
          range.selectNodeContents(line);
          return [...range.getClientRects()].some(text => {
            const nearestX = Math.max(text.left, Math.min(centreX, text.right));
            const nearestY = Math.max(text.top, Math.min(centreY, text.bottom));
            return Math.hypot(nearestX - centreX, nearestY - centreY) < radius;
          });
        }).map(line => line.textContent);
      });
      assert.deepEqual(touching, [], `${recipe.name} featured card text runs onto the cup at ${phone.width} wide (POUR-118)`);
    }
  }
  await page.evaluate(key => globalThis.localStorage.removeItem(key), PREFERRED_KEY);
  await page.setViewportSize(original);
  await page.reload();
}

/** @param {import('@playwright/test').Page} page */
async function assertKeyboardPauseKeepsFocus(page) {
  await page.locator('#pause').focus();
  await page.keyboard.press('Enter');
  await screenText(page, 'Timer running').waitFor();
  assert.equal(await focusedId(page), 'pause', 'focus stays on the control after Resume with the keyboard (POUR-58)');
  await page.keyboard.press('Enter');
  await screenText(page, 'Timer paused').waitFor();
  assert.equal(await focusedId(page), 'pause', 'focus stays on the control after Pause with the keyboard (POUR-58)');
}

/** @param {import('@playwright/test').Page} page @param {Snap} snap */
async function assertStepChangeAnnouncedOnce(page, snap) {
  const liveRegions = page.locator('[aria-live], [role="status"]');
  assert.equal(await liveRegions.count(), 1, 'the brew screen has a single live region (POUR-58)');
  await liveRegions.evaluate(region => region.setAttribute('data-original', 'yes'));
  await page.keyboard.press('Enter');
  await screenText(page, 'Timer running').waitFor();
  const targetTop = (await page.locator('.water-target').boundingBox())?.y;
  await page.clock.runFor(STEP_PREVIEW_MS);
  await page.getByText('UP NEXT 120g Pour 2').waitFor();
  assert.equal(await page.locator('.water-target strong').textContent(), '50g', 'POUR-127 the current target stays large while the next step is previewed');
  assert.equal((await page.locator('.water-target').boundingBox())?.y, targetTop, 'POUR-127 the target does not move when the preview appears');
  await snap('next-step-preview');
  assert.match((await liveRegions.textContent()) ?? '', /^Up next in \d+ seconds\. Step 2 of 5: Pour 2/, 'the preview says how soon the step is (POUR-96)');
  const secondsLeft = async () => Number((await page.locator('#phase-countdown').textContent())?.split(':')[1]);
  const before = await secondsLeft();
  await page.clock.runFor(SECONDS_TO_MS);
  assert.equal(await secondsLeft(), before - 1, 'the time to the next step counts down (POUR-88)');
  await page.clock.runFor(STEP_TWO_MS - STEP_PREVIEW_MS - SECONDS_TO_MS);
  await page.locator('.step-card[data-step="1"]').waitFor();
  assert.equal(await page.locator('.water-target b').textContent(), '+70g TO ADD THIS PHASE', 'the water to add is the step total less the one before (POUR-88)');
  assert.equal(await liveRegions.count(), 1, 'step changes add no live region (POUR-58)');
  assert.equal(await liveRegions.getAttribute('data-original'), 'yes', 'the live region is not recreated by renders (POUR-58)');
  assert.match((await liveRegions.textContent()) ?? '', /^Now\. Step 2 of 5: Pour 2/, 'the step is announced when it starts (POUR-58, POUR-96)');
  await page.clock.runFor(RUNNING_SAMPLE_MS);
  assert.equal(await liveRegions.getAttribute('data-original'), 'yes', 'timer ticks keep the same live region (POUR-58)');
  assert.equal(await focusedId(page), 'pause', 'step changes keep focus on the control (POUR-58)');
}

/** @param {import('@playwright/test').Page} page */
async function assertFitsSidewaysPhones(page) {
  for (const phone of SIDEWAYS_PHONES) {
    await resizeTo(page, phone);
    const pageHeight = await page.evaluate(() => globalThis.document.documentElement.scrollHeight);
    assert.ok(pageHeight <= phone.height, `the brew screen fits a ${phone.width}x${phone.height} phone without scrolling (POUR-80, POUR-88): ${pageHeight}`);
  }
}

/** @param {import('@playwright/test').Page} page @returns {Promise<(number | undefined)[]>} */
async function sidewaysTargetTops(page) {
  const tops = [];
  for (const phone of SIDEWAYS_PHONES) {
    await resizeTo(page, phone);
    tops.push((await page.locator('.water-target').boundingBox())?.y);
  }
  return tops;
}

/** @param {import('@playwright/test').Page} page */
async function assertSummaryLineShowsSideways(page) {
  for (const phone of SIDEWAYS_PHONES) {
    await resizeTo(page, phone);
    const { lineBottom, actionTop } = await page.evaluate(() => ({
      lineBottom: globalThis.document.querySelector('.summary-copy p')?.getBoundingClientRect().bottom ?? Infinity,
      actionTop: globalThis.document.querySelector('.sticky-action')?.getBoundingClientRect().top ?? 0,
    }));
    assert.ok(lineBottom <= actionTop, `POUR-91 the summary's closing line is not hidden behind its buttons on a ${phone.width}x${phone.height} phone: ${lineBottom} > ${actionTop}`);
  }
}

/** @param {import('@playwright/test').Page} page @param {number} scene */
async function showSummaryScene(page, scene) {
  await page.evaluate(pick => { globalThis.Math.random = () => pick; }, (scene + SCENE_PICK_CENTRE) / SUMMARY_SCENE_COUNT);
  await page.goBack();
  await page.getByRole('button', { name: /Brew this recipe/ }).waitFor();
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
    const blocked = await page.locator('.library-filters select').evaluateAll(fields => fields.filter(field => {
      const box = field.getBoundingClientRect();
      return globalThis.document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) !== field;
    }).map(field => field.id));
    assert.deepEqual(blocked, [], `POUR-117 the unknown link notice can be closed so it no longer blocks the filters on a ${phone.width}x${phone.height} phone`);
    await snap(`dismissed-${phone.width}x${phone.height}`);
  }
  if (original) await page.setViewportSize(original);
}

/** @param {import('@playwright/test').Page} page @param {Snap} snap */
async function assertLongestFinishStepFitsSideways(page, snap) {
  await page.setViewportSize({ width: 844, height: 390 });
  await openApp(page);
  await openRecipeFromLibrary(page, 'Bright Morning');
  await page.getByRole('button', { name: /Brew this recipe/ }).click();
  await page.getByRole('button', { name: 'Start brew timer' }).click();
  await page.clock.runFor(COUNTDOWN_SETTLE_MS + BRIGHT_FINISH_SECONDS * SECONDS_TO_MS);
  await screenText(page, '· 03 / 03').waitFor();
  await assertFitsSidewaysPhones(page);
  await snap('bright-finish-step');
}

/** @typedef {(label: string) => Promise<void>} Snap */
/** @type {Record<string, (page: import('@playwright/test').Page, snap: Snap) => Promise<void>>} */
const FLOWS = {
  async home(page) {
    await openApp(page);
    await page.getByRole('button', { name: 'Open Tetsu Kasuya 4:6 recipe' }).waitFor();
    await page.getByRole('button', { name: /All recipes/ }).waitFor();
    await page.getByRole('button', { name: 'Home' }).waitFor();
    await page.getByRole('button', { name: 'Library' }).waitFor();
    assert.equal(await page.getByRole('navigation', { name: 'Main navigation' }).count(), 1);
    await screenText(page, 'Not yet available offline').waitFor();
    assert.equal(await screenText(page, 'Offline ready').count(), 0, 'no offline claim when service worker registration fails (POUR-64)');
    await assertTapTargetsFit(page);
    await page.getByRole('button', { name: 'Home' }).focus();
    await page.keyboard.press('Enter');
    assert.equal(await focusedId(page), 'nav-home', 'pressing Home on Home keeps keyboard focus (POUR-89)');
    await assertFeaturedTextClearsTheCup(page);
  },

  async 'library-filter'(page, snap) {
    await openApp(page);
    await page.getByRole('button', { name: 'Library' }).click();
    await page.getByRole('heading', { name: 'Library' }).waitFor();
    await assertFieldsDoNotZoomOnTouch(page);
    await assertFilterTextFitsOnNarrowPhones(page);
    await assertTapTargetsFit(page);
    await assertKeyboardFocusIsNeverCovered(page);
    assert.equal(await page.getByLabel(PORTION_FILTER).locator('option', { hasText: 'Any amount' }).count(), 1);
    assert.equal(await page.getByLabel(COFFEE_FILTER).locator('option', { hasText: 'Any amount' }).count(), 1);
    assert.equal(await page.getByLabel(COFFEE_FILTER).locator('option', { hasText: '30 g' }).count(), 1);
    assert.equal(await page.getByLabel(PORTION_FILTER).locator('option', { hasText: '500 ml' }).count(), 1);
    await page.getByLabel(PORTION_FILTER).selectOption('500');
    assert.equal(await page.getByRole('button', { name: new RegExp(HOFFMANN_RECIPE) }).count(), 1);
    assert.equal(await page.locator('#library-results .recipe-row').count(), 1);
    assert.match((await page.locator('#library-results .recipe-row').textContent()) ?? '', /30g : 500g/);
    assert.match((await page.locator('#library-count').textContent()) ?? '', /500 ML · 1/);
    assert.equal(await page.getByRole('status').textContent(), '1 recipe matches', 'filter results are announced (POUR-88)');
    await page.getByLabel(COFFEE_FILTER).selectOption('15');
    await page.getByText('No recipes match these filters.').waitFor();
    await page.getByLabel(COFFEE_FILTER).selectOption('30');
    assert.equal(await page.locator('#library-results .recipe-row').count(), 1);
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

  async 'library-offline-line'(page, snap) {
    await page.context().route('**/sw.js', route => route.abort());
    await openApp(page);
    await screenText(page, 'Not yet available offline').waitFor();
    await page.getByRole('button', { name: 'Library' }).click();
    await page.getByRole('heading', { name: 'Library' }).waitFor();
    assert.equal(await screenText(page, OFFLINE_LINE).count(), 0, 'POUR-104 the Library makes no offline claim when the service worker cannot install');
    await snap('not-offline');
    await page.context().unrouteAll();
    /** @type {() => void} */
    let releaseWorker = () => {};
    const workerHeld = new Promise(resolve => { releaseWorker = () => resolve(undefined); });
    await page.context().route('**/sw.js', async route => { await workerHeld; await route.continue(); });
    await page.reload();
    await page.getByRole('button', { name: 'Library' }).click();
    await page.getByRole('heading', { name: 'Library' }).waitFor();
    assert.equal(await screenText(page, OFFLINE_LINE).count(), 0, 'no offline claim while the service worker is still installing');
    await page.locator('#library-results').evaluate(list => list.setAttribute('data-drawn-before-ready', ''));
    releaseWorker();
    await screenText(page, OFFLINE_LINE).waitFor();
    assert.equal(await page.locator('#library-results[data-drawn-before-ready]').count(), 1, 'the line appears without redrawing the Library');
    await snap('ready');
  },

  async detail(page, snap) {
    await openApp(page);
    await openRecipeFromLibrary(page, HOFFMANN_RECIPE);
    await page.getByRole('heading', { name: HOFFMANN_RECIPE }).waitFor();
    await page.getByRole('region', { name: 'Recipe measurements' }).waitFor();
    assert.equal(await page.locator('.detail-header button').count(), 1, 'the header holds only Back on a built-in recipe');
    assert.equal(await page.locator('.detail input').count(), 0, 'the recipe screen has no dose or water fields');
    await snap('recipe');
    await page.getByRole('button', { name: '☆ Set as default' }).click();
    await page.getByRole('button', { name: '★ Default recipe' }).waitFor();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Home' }).click();
    await page.getByRole('button', { name: `Open ${HOFFMANN_RECIPE} recipe` }).waitFor();
    await page.getByRole('button', { name: 'Library' }).click();
    await page.getByRole('heading', { name: 'Library' }).waitFor();
    await page.getByRole('button', { name: /Chad Wong V60/ }).click();
    const credit = page.getByRole('link', { name: '@dailycafeclub' });
    assert.equal(await credit.getAttribute('href'), 'https://www.instagram.com/p/Dgpa6FTMmjD/');
    await page.getByText('Posted by').waitFor();
    await assertTapTargetsFit(page);
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: new RegExp(DEFAULT_RECIPE) }).click();
    await page.getByRole('link', { name: 'Hario UK' }).waitFor();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: /Clean & Sweet/ }).click();
    await page.getByRole('button', { name: /Brew this recipe/ }).waitFor();
    assert.equal(await page.getByText('Posted by').count(), 0, 'recipes without a source show no credit');
    assert.deepEqual(await sectionHeadings(page), ['PREP', 'METHOD'], 'a recipe without a source has no SOURCE heading (POUR-106)');
    await assertDefaultFollowsOtherTab(page);
    await snap('default-from-other-tab');
    await page.goto(new URL(`/r/${DEFAULT_RECIPE_ID}`, page.url()).href);
    await page.getByRole('heading', { name: DEFAULT_RECIPE }).waitFor();
    assert.deepEqual(await sectionHeadings(page), ['PREP', 'SOURCE', 'METHOD'], 'screen readers can jump to each recipe section (POUR-106)');
    await snap('sections');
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
    await page.getByRole('heading', { name: 'Library' }).waitFor();
    await page.getByText('That recipe link is not in Overpour').waitFor();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('heading', { name: 'Choose a recipe.' }).waitFor();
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
    await page.getByRole('button', { name: 'Library' }).click();
    await page.getByLabel(PORTION_FILTER).selectOption('500');
    await page.getByText('Could not save the filters.').waitFor();
    await page.getByRole('button', { name: 'Home' }).click();
    await openRecipeFromLibrary(page, HOFFMANN_RECIPE);
    for (const [name, message] of /** @type {[RegExp, string][]} */ ([
      [/Sound cues/, 'Could not save the sound setting.'],
      [/Count my brews/, 'Could not save the brew counting setting.'],
    ])) {
      const control = page.getByRole('switch', { name });
      const before = await control.getAttribute('aria-checked');
      await control.click();
      await page.getByText(message).waitFor();
      assert.equal(await page.locator('.notice').count(), 1, 'one notice at a time (POUR-89)');
      assert.equal(await control.getAttribute('aria-checked'), before, 'the switch still shows the real setting (POUR-89)');
    }
    await snap('notice');
    await page.getByRole('button', { name: 'Set as default' }).click();
    await page.getByText('Could not save default recipe.').waitFor();
    assert.equal(await focusedId(page), 'favorite', 'keyboard focus stays on the button that was pressed (POUR-89)');
    await page.evaluate(() => Object.assign(globalThis, { storageFull: false }));
    await page.getByRole('switch', { name: /Sound cues/ }).click();
    assert.equal(await page.locator('.notice').count(), 0, 'the notice goes once a choice is saved (POUR-89)');
    await page.evaluate(() => Object.assign(globalThis, { storageFull: true }));
    await page.getByRole('switch', { name: /Sound cues/ }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('heading', { name: 'Library' }).waitFor();
    assert.equal(await page.locator('.notice').count(), 0, 'the notice stays with the screen it is about (POUR-89)');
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
    await openRecipeFromLibrary(page, DEFAULT_RECIPE);
    const soundSwitch = page.getByRole('switch', { name: /Sound cues/ });
    assert.equal(await soundSwitch.getAttribute('aria-checked'), 'false', 'sound cues are off by default');
    await soundSwitch.click();
    assert.equal(await soundSwitch.getAttribute('aria-checked'), 'true');
    await assertOtherTabFollows(page);
    assert.equal(await beeps(), 1, 'turning sound on plays one confirmation beep');
    await snap('on');
    await page.reload();
    await page.getByRole('heading', { name: DEFAULT_RECIPE }).waitFor();
    assert.equal(await page.getByRole('switch', { name: /Sound cues/ }).getAttribute('aria-checked'), 'true', 'the switch is remembered');
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(CLOCK_START_MS);
    await page.getByRole('button', { name: /Brew this recipe/ }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    assert.equal(await page.evaluate(() => Reflect.get(globalThis, 'audio')?.state), 'running', 'the Start tap turns the sound on (POUR-88)');
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await page.evaluate(() => Object.assign(Reflect.get(globalThis, 'audio'), { state: 'interrupted' }));
    await page.clock.runFor((BREW_SECONDS + 1) * SECONDS_TO_MS);
    await screenText(page, 'Brew complete').waitFor();
    assert.equal(await beeps(), 6, 'a beep per new step and a double beep at the end');
    await page.evaluate(() => Object.assign(globalThis, { audioAway: true, beepStarts: [] }, { audio: Object.assign(Reflect.get(globalThis, 'audio'), { state: 'suspended' }) }));
    await page.getByRole('button', { name: 'Restart brew' }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await page.clock.runFor((BREW_SECONDS + 1) * SECONDS_TO_MS);
    await screenText(page, 'Brew complete').waitFor();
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
    await page.getByRole('button', { name: 'Return to recipe' }).click();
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
      if (request.method() === 'GET') return route.fulfill({ json: { day: '2026-12-13', methods: { v60: 128 } } });
      return route.fulfill({ status: TOO_MANY_REQUESTS });
    });
    const brewToTheEnd = async () => {
      await page.clock.install({ time: 0 });
      await page.clock.pauseAt(CLOCK_START_MS);
      await page.getByRole('button', { name: /Brew this recipe/ }).click();
      await page.getByRole('button', { name: 'Start brew timer' }).click();
      await page.clock.runFor(COUNTDOWN_SETTLE_MS);
      await page.clock.runFor((BREW_SECONDS + 1) * SECONDS_TO_MS);
      await screenText(page, 'Brew complete').waitFor();
    };
    await openApp(page);
    await openRecipeFromLibrary(page, DEFAULT_RECIPE);
    const countSwitch = page.getByRole('switch', { name: /Count my brews/ });
    assert.equal(await countSwitch.getAttribute('aria-checked'), 'true', 'counting is on by default');
    await page.getByText('128 V60s brewed today').waitFor();
    await snap('today');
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
    await assertTapTargetsFit(page);
    assert.equal(await page.getByText('NOT STARTED').count(), 1, 'an unstarted brew does not claim a phase has started (POUR-80)');
    await snap('unstarted');
    await assertReadableText(page, '#timer-start');
    await page.keyboard.press('Enter');
    await page.getByText('GET READY').waitFor();
    assert.equal(await page.locator('#pause').count(), 0, 'no pause or resume control during the start countdown (POUR-74)');
    await snap('countdown');
    await assertRingTextFitsOnSmallPhones(page);
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await screenText(page, 'Timer running').waitFor();
    assert.equal(await focusedId(page), 'pause', 'focus moves from Start to Pause once the timer runs (POUR-76)');
    await page.clock.runFor(RUNNING_SAMPLE_MS);
    assert.match((await page.locator('#elapsed').textContent()) ?? '', /^0:0[4-6]$/);
    assert.match((await page.getByRole('timer').getAttribute('aria-label')) ?? '', /^0:0[4-6] elapsed of 3:30$/, 'the spoken time keeps up (POUR-88)');
    await snap('running');
    await assertTapTargetsFit(page);
    assert.equal(await heldWakeLocks(), 1, 'the screen is held awake while the timer runs (POUR-35)');
    await page.getByRole('button', { name: 'Pause timer' }).click();
    await screenText(page, 'Timer paused').waitFor();
    assert.equal(await heldWakeLocks(), 0, 'the screen wake lock is released on pause (POUR-35)');
    await page.getByRole('button', { name: 'Resume timer' }).waitFor();
    await snap('paused');
    await assertTapTargetsFit(page);
    await assertReadableText(page, '#pause');
    await assertKeyboardPauseKeepsFocus(page);
    await assertStepChangeAnnouncedOnce(page, snap);
    await page.getByRole('button', { name: 'Restart brew' }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).waitFor();
    await screenText(page, 'Tap Start to begin').waitFor();
    await page.getByRole('button', { name: 'Return to recipe' }).click();
    await page.getByRole('button', { name: /Brew this recipe/ }).focus();
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await screenText(page, 'Tap Start to begin').waitFor();
    await page.getByRole('button', { name: 'Return to recipe' }).dblclick({ delay: DOUBLE_TAP_MS });
    await page.getByRole('button', { name: /Brew this recipe/ }).waitFor();
    assert.equal(await page.getByRole('heading', { name: DEFAULT_RECIPE }).count(), 1, 'a double tap leaves only one screen (POUR-88)');
  },

  async 'brew-exit-during-countdown'(page, snap) {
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
    assert.equal(await screenText(page, 'Timer running').count(), 0, 'an abandoned countdown is still ticking');
    await page.getByText('GET READY').waitFor();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await screenText(page, 'Timer running').waitFor();
  },

  async 'brew-sideways'(page, snap) {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.clock.install({ time: 0 });
    await openApp(page);
    await page.clock.pauseAt(CLOCK_START_MS);
    await startBrewScreen(page);
    await snap('unstarted');
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await page.getByRole('button', { name: 'Pause timer' }).waitFor();
    await assertFitsSidewaysPhones(page);
    const targetTops = await sidewaysTargetTops(page);
    await page.clock.runFor(STEP_PREVIEW_MS + RUNNING_SAMPLE_MS);
    await page.getByText('UP NEXT 120g Pour 2').waitFor();
    assert.deepEqual(await sidewaysTargetTops(page), targetTops, 'POUR-127 the target does not move sideways when the preview appears');
    await assertFitsSidewaysPhones(page);
    await page.clock.runFor((BREW_SECONDS + 1) * SECONDS_TO_MS);
    await screenText(page, 'Brew complete').waitFor();
    await assertFitsSidewaysPhones(page);
    await snap('complete');
    await page.getByRole('button', { name: 'Finish' }).click();
    await page.getByRole('button', { name: 'Brew again' }).waitFor();
    await assertSummaryLineShowsSideways(page);
    await assertSummaryScenesFillSideways(page);
    await page.setViewportSize({ width: 844, height: 390 });
    await snap('summary');
    await assertLongestFinishStepFitsSideways(page, snap);
  },

  async 'brew-press-during-change'(page) {
    await page.clock.install({ time: CLOCK_START_MS });
    await openApp(page);
    await startBrewScreen(page);
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.getByRole('button', { name: 'Return to recipe' }).hover();
    await page.mouse.down();
    await page.clock.runFor(HALF_COUNTDOWN_MS);
    await page.mouse.up();
    await page.getByRole('button', { name: /Brew this recipe/ }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await screenText(page, 'Timer running').waitFor();
    await page.getByRole('button', { name: 'Pause timer' }).hover();
    await page.mouse.down();
    await page.clock.runFor(STEP_TWO_MS);
    await screenText(page, '· 02 / 05').waitFor();
    await page.mouse.up();
    await screenText(page, 'Timer paused').waitFor();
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
    await screenText(page, 'CURRENT PHASE').waitFor();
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
    await screenText(page, 'Timer running').waitFor();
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
    await screenText(page, 'Timer paused').waitFor();
    assert.equal(await page.locator('.step-card').getAttribute('data-step'), '1', 'pausing as a step starts shows that step (POUR-88)');
    assert.deepEqual(await buzzes(), [200], 'and still gives its cue (POUR-88)');
    await page.getByRole('button', { name: 'Resume timer' }).click();
    await skipTimeWithoutTicks(page, BREW_SECONDS * SECONDS_TO_MS);
    await page.getByRole('button', { name: 'Pause timer' }).click();
    await screenText(page, 'Brew complete').waitFor();
    assert.deepEqual(await buzzes(), [200, 700], 'pausing as the brew ends still gives the final cue (POUR-88)');
    assert.equal(counted, 1, 'and still counts the brew (POUR-88)');
    await page.getByRole('button', { name: 'Restart brew' }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await clickAsTheBrewEnds(page, 'pause');
    await page.getByRole('button', { name: 'Resume timer' }).click();
    await page.clock.runFor(2 * SECONDS_TO_MS);
    await screenText(page, 'Brew complete').waitFor();
    assert.equal(counted, 2, 'a brew that ends while Pause is being handled is still counted (POUR-89)');
    await page.getByRole('button', { name: 'Restart brew' }).click();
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
    await page.getByRole('button', { name: /Brew this recipe/ }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS + RUNNING_SAMPLE_MS);
    await screenText(page, 'Timer running').waitFor();
    assert.equal(await historyLength(), homeEntries + 2, 'home, recipe and brew are three history entries');
    await page.goBack();
    await page.getByRole('heading', { name: DEFAULT_RECIPE }).waitFor();
    await page.getByRole('button', { name: /Return to brew · 0:0\d/ }).waitFor();
    assert.equal(await page.locator('#brew-announcer').textContent(), '', 'nothing about the brew is left to read on the recipe (POUR-96)');
    assert.equal(new URL(page.url()).pathname, `/r/${DEFAULT_RECIPE_ID}`, 'Back from the brew stays on the site, on the recipe');
    await snap('back-from-brew');
    await page.goForward();
    await screenText(page, 'Timer paused').waitFor();
    await page.clock.runFor(RUNNING_SAMPLE_MS);
    await screenText(page, 'Timer paused').waitFor();
    await page.goBack();
    const pausedAt = await page.locator('#begin').textContent();
    await page.getByRole('button', { name: /Return to brew/ }).click();
    await screenText(page, 'Timer paused').waitFor();
    assert.ok(pausedAt?.includes((await page.locator('#elapsed').textContent()) ?? '-'), `the paused brew is kept (POUR-95): ${pausedAt}`);
    await page.goBack();
    await page.getByRole('button', { name: /Return to brew/ }).waitFor();
    await page.reload();
    await page.getByRole('button', { name: /Brew this recipe/ }).waitFor();
    await page.getByRole('heading', { name: DEFAULT_RECIPE }).waitFor();
    await page.goBack();
    await page.getByRole('heading', { name: 'Choose a recipe.' }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/');
    await snap('back-to-home');
    await assertHistoryJumpOpensTheRecipe(page);
    await assertListKeepsItsPlace(page);
    await assertReloadStaysInTheLibrary(page, snap);
  },

  async 'offline-shell'(page, snap) {
    await openApp(page);
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await screenText(page, 'Offline ready').waitFor();
    await snap('home-ready');
    await assertOpensOfflineAfterOneVisit(page);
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
    await page.clock.runFor((BREW_SECONDS - LAST_PREVIEW_SECONDS) * SECONDS_TO_MS);
    await page.getByText('STARTED 2:40').waitFor();
    await snap('last-pour');
    await page.clock.runFor((LAST_PREVIEW_SECONDS + 1) * SECONDS_TO_MS);
    await screenText(page, 'Brew complete').waitFor();
    assert.equal((await page.locator('#elapsed').textContent()) ?? '', '3:30');
    assert.equal(await page.locator('#pause').count(), 0, 'a finished brew shows no pause or resume control (POUR-74)');
    assert.deepEqual(await page.evaluate(() => Reflect.get(globalThis, 'buzzes')), [200, 200, 200, 200, 700], 'a buzz per new step, a long one at the end (POUR-37)');
    assert.equal(await focusedId(page), 'finish-brew', 'focus moves from Pause to Finish when the brew ends (POUR-88)');
    assert.equal(await page.getByText('Steps advance automatically.').count(), 0, 'a finished brew has no steps left to advance (POUR-80)');
    await snap('complete');
    await assertTapTargetsFit(page);
    await page.getByRole('button', { name: 'Finish' }).dblclick({ delay: DOUBLE_TAP_MS });
    await page.getByRole('heading', { name: /brewing|enjoy|next time|good morning/ }).waitFor();
    await snap('summary');
    await assertTapTargetsFit(page);
    await page.getByRole('button', { name: 'Brew again' }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).waitFor();
    assert.equal(await page.locator('#pause').count(), 0, 'Brew again resets to an unstarted brew (POUR-75)');
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await page.clock.runFor((BREW_SECONDS + 1) * SECONDS_TO_MS);
    await page.getByRole('button', { name: 'Finish' }).click();
    await page.goBack();
    await page.getByRole('heading', { name: DEFAULT_RECIPE }).waitFor();
    await page.goForward();
    assert.equal(await page.getByRole('button', { name: 'Brew again' }).count(), 1, 'POUR-91 Forward after leaving the summary shows the summary again');
    await page.goBack();
    await page.getByRole('button', { name: /Brew this recipe/ }).click();
    await page.getByRole('button', { name: 'Start brew timer' }).click();
    await page.clock.runFor(COUNTDOWN_SETTLE_MS);
    await page.clock.runFor((BREW_SECONDS + 1) * SECONDS_TO_MS);
    await page.getByRole('button', { name: 'Finish' }).click();
    await page.getByRole('button', { name: 'Back to recipes' }).click();
    await page.getByRole('heading', { name: 'Library' }).waitFor();
    await assertNoKettleBeforeADryStep(page, snap);
  },
};

/** @param {import('@playwright/test').Page} page @param {(name: string) => Promise<void>} snap */
async function assertNoKettleBeforeADryStep(page, snap) {
  await openRecipeFromLibrary(page, HOFFMANN_RECIPE);
  await page.getByRole('button', { name: /Brew this recipe/ }).click();
  await page.getByRole('button', { name: 'Start brew timer' }).click();
  await page.clock.runFor(COUNTDOWN_SETTLE_MS);
  await page.clock.runFor(HOFFMANN_DRY_PREVIEW_SECONDS * SECONDS_TO_MS);
  await page.getByText('UP NEXT Drawdown').waitFor();
  await snap('dry-step-preview');
  assert.equal(await page.locator('.timer-hint').textContent(), 'Next step is coming up. No water to add.', 'no kettle before a step without water (POUR-96)');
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
