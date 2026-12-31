import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const SOURCE = 'public/icon.svg';
const ICON_ORANGE = '#d8552f';
const APPLE_TOUCH_SIZE = 180;
const SMALL_SIZE = 192;
const LARGE_SIZE = 512;
const FAVICON_FILE = 'public/favicon.ico';
const FAVICON_SIZE = 48;
const ICO_HEADER_BYTES = 22;
const MASKABLE_SCALE = 0.8;
const PREVIEW_FILE = 'public/og-image.png';
const PREVIEW_WIDTH = 1200;
const PREVIEW_HEIGHT = 630;
const icons = [
  { file: 'public/apple-touch-icon.png', size: APPLE_TOUCH_SIZE, fullBleed: true, scale: 1 },
  { file: 'public/icon-192.png', size: SMALL_SIZE, fullBleed: false, scale: 1 },
  { file: 'public/icon-512.png', size: LARGE_SIZE, fullBleed: false, scale: 1 },
  { file: 'public/icon-maskable-512.png', size: LARGE_SIZE, fullBleed: true, scale: MASKABLE_SCALE },
];

const svgUrl = `data:image/svg+xml;base64,${readFileSync(SOURCE).toString('base64')}`;
const fontUrl = `data:font/woff2;base64,${readFileSync('src/fonts/gabarito.woff2').toString('base64')}`;
const previewHtml = `<style>@font-face{font-family:Gabarito;font-weight:400 900;src:url(${fontUrl})}
body{margin:0;width:${PREVIEW_WIDTH}px;height:${PREVIEW_HEIGHT}px;display:flex;align-items:center;gap:64px;padding:0 64px;box-sizing:border-box;
background:${ICON_ORANGE};color:#fbf3e4;font:800 58px/.98 Gabarito;letter-spacing:-1px}
svg{display:block;flex:none;width:600px}
p{margin:24px 0 0;color:#1f0c07;font-size:30px;letter-spacing:0}</style>
<body>${readFileSync('src/art/wordmark.svg', 'utf8')}<div>Pour-over,<br>one pour<br>at a time.<p>overpour.cafe</p></div></body>`;

/** @param {Buffer} png @returns {Buffer} */
function icoWith(png) {
  const header = Buffer.alloc(ICO_HEADER_BYTES);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt8(FAVICON_SIZE, 6);
  header.writeUInt8(FAVICON_SIZE, 7);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(ICO_HEADER_BYTES, 18);
  return Buffer.concat([header, png]);
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  /** @param {{ size: number, fullBleed: boolean, scale: number }} icon */
  const drawIcon = async ({ size, fullBleed, scale }) => {
    await page.setViewportSize({ width: size, height: size });
    const background = fullBleed ? ICON_ORANGE : 'transparent';
    await page.setContent(`<body style="margin:0;background:${background}"><img src="${svgUrl}" width="${size}" height="${size}" style="display:block;scale:${scale}"></body>`);
    await page.locator('img').evaluate(image => /** @type {HTMLImageElement} */ (image).decode());
    return page.screenshot({ omitBackground: !fullBleed });
  };
  for (const icon of icons) {
    writeFileSync(icon.file, await drawIcon(icon));
    console.log(`${icon.file}: ${icon.size}x${icon.size}${icon.fullBleed ? ' full bleed' : ''}`);
  }
  writeFileSync(FAVICON_FILE, icoWith(await drawIcon({ size: FAVICON_SIZE, fullBleed: false, scale: 1 })));
  await page.setViewportSize({ width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT });
  await page.setContent(previewHtml);
  await page.evaluate(() => globalThis.document.fonts.ready);
  await page.screenshot({ path: PREVIEW_FILE });
  console.log(`${PREVIEW_FILE}: ${PREVIEW_WIDTH}x${PREVIEW_HEIGHT} link preview`);
} finally {
  await browser.close();
}
