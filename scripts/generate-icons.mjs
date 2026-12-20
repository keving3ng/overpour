import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const SOURCE = 'public/icon.svg';
const ICON_GREEN = '#214f45';
const APPLE_TOUCH_SIZE = 180;
const SMALL_SIZE = 192;
const LARGE_SIZE = 512;
const PREVIEW_FILE = 'public/og-image.png';
const PREVIEW_WIDTH = 1200;
const PREVIEW_HEIGHT = 630;
const PREVIEW_ICON_SIZE = 300;
const icons = [
  { file: 'public/apple-touch-icon.png', size: APPLE_TOUCH_SIZE, fullBleed: true },
  { file: 'public/icon-192.png', size: SMALL_SIZE, fullBleed: false },
  { file: 'public/icon-512.png', size: LARGE_SIZE, fullBleed: false },
  { file: 'public/icon-maskable-512.png', size: LARGE_SIZE, fullBleed: true },
];

const svgUrl = `data:image/svg+xml;base64,${readFileSync(SOURCE).toString('base64')}`;
const previewHtml = `<body style="margin:0;width:${PREVIEW_WIDTH}px;height:${PREVIEW_HEIGHT}px;display:flex;align-items:center;gap:72px;padding:0 110px;box-sizing:border-box;
background:#f7f1e8;color:#153f37;font-family:system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif">
<img src="${svgUrl}" width="${PREVIEW_ICON_SIZE}" height="${PREVIEW_ICON_SIZE}" style="display:block;flex:none;border-radius:76px;box-shadow:0 24px 60px #624b2d33">
<div style="display:grid;gap:22px">
<div style="font-size:112px;font-weight:700;letter-spacing:-5px;line-height:1">Overpour</div>
<div style="font:italic 44px/1.2 Georgia,'Times New Roman',serif;color:#3c5a52">A calmer way to brew<br>better coffee.</div>
<div style="font:500 30px ui-monospace,'DejaVu Sans Mono',monospace;letter-spacing:2px;color:#d8784d">overpour.cafe</div>
</div></body>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const { file, size, fullBleed } of icons) {
    await page.setViewportSize({ width: size, height: size });
    const background = fullBleed ? ICON_GREEN : 'transparent';
    await page.setContent(`<body style="margin:0;background:${background}"><img src="${svgUrl}" width="${size}" height="${size}" style="display:block"></body>`);
    await page.locator('img').evaluate(image => /** @type {HTMLImageElement} */ (image).decode());
    await page.screenshot({ path: file, omitBackground: !fullBleed });
    console.log(`${file}: ${size}x${size}${fullBleed ? ' full bleed' : ''}`);
  }
  await page.setViewportSize({ width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT });
  await page.setContent(previewHtml);
  await page.locator('img').evaluate(image => /** @type {HTMLImageElement} */ (image).decode());
  await page.screenshot({ path: PREVIEW_FILE });
  console.log(`${PREVIEW_FILE}: ${PREVIEW_WIDTH}x${PREVIEW_HEIGHT} link preview`);
} finally {
  await browser.close();
}
