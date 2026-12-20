import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const PNG_SIGNATURE = '89504e470d0a1a0a';
const PNG_SIGNATURE_BYTES = 8;
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;
const APPLE_TOUCH_SIZE = '180x180';
const PREVIEW_MIN_WIDTH = 1200;
const PREVIEW_MIN_HEIGHT = 630;
const publicFile = (/** @type {string} */ src) => new URL(`../public${src}`, import.meta.url);
const manifest = JSON.parse(fs.readFileSync(publicFile('/manifest.webmanifest'), 'utf8'));
const indexHtml = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const appleTouchHref = indexHtml.match(/<link rel="apple-touch-icon" sizes="([^"]+)" href="([^"]+)"/);

/** @param {string} src */
function pngSize(src) {
  const bytes = fs.readFileSync(publicFile(src));
  assert.equal(bytes.subarray(0, PNG_SIGNATURE_BYTES).toString('hex'), PNG_SIGNATURE, `${src} is a PNG`);
  return `${bytes.readUInt32BE(PNG_WIDTH_OFFSET)}x${bytes.readUInt32BE(PNG_HEIGHT_OFFSET)}`;
}

test('POUR-59: every manifest and apple-touch icon exists in public/ at its declared size', () => {
  assert.ok(appleTouchHref, 'index.html declares a sized apple-touch-icon');
  const icons = [...manifest.icons, { src: appleTouchHref[2], sizes: appleTouchHref[1], type: 'image/png' }];
  for (const icon of icons) {
    assert.ok(fs.existsSync(publicFile(icon.src)), `${icon.src} exists`);
    if (icon.type === 'image/png') assert.equal(pngSize(icon.src), icon.sizes, `${icon.src} is ${icon.sizes}`);
  }
});

test('POUR-59: home screen icons include 192 and 512 PNGs, a maskable PNG and a 180 px apple-touch PNG', () => {
  const pngs = manifest.icons.filter((/** @type {{ type: string }} */ icon) => icon.type === 'image/png');
  const has = (/** @type {string} */ sizes, /** @type {string} */ purpose) =>
    pngs.some((/** @type {{ sizes: string, purpose: string }} */ icon) => icon.sizes === sizes && icon.purpose.split(' ').includes(purpose));
  assert.ok(has('192x192', 'any'), '192 px PNG');
  assert.ok(has('512x512', 'any'), '512 px PNG');
  assert.ok(has('512x512', 'maskable'), '512 px maskable PNG');
  assert.equal(appleTouchHref?.[1], APPLE_TOUCH_SIZE);
  assert.match(appleTouchHref?.[2] ?? '', /\.png$/);
});

test('POUR-60: the link preview image named by og:image is a PNG of at least 1200x630', () => {
  const previewUrl = indexHtml.match(/<meta property="og:image" content="([^"]+)"/)?.[1] ?? '';
  const [width, height] = pngSize(new URL(previewUrl).pathname).split('x').map(Number);
  assert.ok(width >= PREVIEW_MIN_WIDTH && height >= PREVIEW_MIN_HEIGHT, `${previewUrl} is ${width}x${height}`);
});
