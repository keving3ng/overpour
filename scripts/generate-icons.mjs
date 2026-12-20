import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const SOURCE = 'public/icon.svg';
const ICON_GREEN = '#214f45';
const APPLE_TOUCH_SIZE = 180;
const SMALL_SIZE = 192;
const LARGE_SIZE = 512;
const icons = [
  { file: 'public/apple-touch-icon.png', size: APPLE_TOUCH_SIZE, fullBleed: true },
  { file: 'public/icon-192.png', size: SMALL_SIZE, fullBleed: false },
  { file: 'public/icon-512.png', size: LARGE_SIZE, fullBleed: false },
  { file: 'public/icon-maskable-512.png', size: LARGE_SIZE, fullBleed: true },
];

const svgUrl = `data:image/svg+xml;base64,${readFileSync(SOURCE).toString('base64')}`;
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
} finally {
  await browser.close();
}
