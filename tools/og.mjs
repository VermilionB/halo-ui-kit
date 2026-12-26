#!/usr/bin/env node
/* ui-kit · og — генерация OG-превью 1200×630 для витрины и демо «Halo» (dev-only Playwright).
   Запуск: node tools/og.mjs   → showcase/og-image.png, demo/og-image.png
   Картинки используются в метатегах og:image / twitter:image на GitHub Pages. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser'
].filter(Boolean).find((p) => fs.existsSync(p));
if (!CHROME) { console.error('og: не найден Chrome/Edge. Укажи CHROME_PATH.'); process.exit(1); }

const FONT = "'Segoe UI Variable Display', 'Segoe UI', system-ui, -apple-system, sans-serif";
const MONO = "Consolas, 'Cascadia Mono', ui-monospace, monospace";

function shell({ accentA, accentB, glowB, brandMark, brandName, brandSub, title, subtitle, chips, footLeft, footRight }) {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:1200px;height:630px}
  body{position:relative;overflow:hidden;background:#08070f;color:#f3f2fb;font-family:${FONT}}
  .glow{position:absolute;inset:0;background:
    radial-gradient(760px 460px at 88% -12%, ${accentA}, transparent 66%),
    radial-gradient(620px 440px at -10% 112%, ${glowB}, transparent 66%),
    radial-gradient(560px 380px at 56% 128%, ${accentB}, transparent 62%)}
  .grid{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.09) 1px, transparent 1px);background-size:26px 26px;-webkit-mask-image:radial-gradient(760px 460px at 78% 22%, #000, transparent 76%);mask-image:radial-gradient(760px 460px at 78% 22%, #000, transparent 76%)}
  .wrap{position:relative;height:100%;padding:52px 64px 46px;display:flex;flex-direction:column}
  .brand{display:flex;align-items:center;gap:14px}
  .mark{width:46px;height:46px;border-radius:14px;background:linear-gradient(140deg, ${brandMark[0]}, ${brandMark[1]});box-shadow:0 14px 44px ${brandMark[2]};display:grid;place-items:center}
  .mark i{width:12px;height:12px;border-radius:50%;background:#0a0914;box-shadow:0 0 0 6px rgba(10,9,20,.24)}
  .brand b{display:block;font-size:21px;font-weight:700;letter-spacing:-.02em;line-height:1.1}
  .brand small{display:block;margin-top:3px;font-family:${MONO};font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:rgba(243,242,251,.52)}
  h1{margin-top:44px;font-size:74px;line-height:1.03;letter-spacing:-.045em;font-weight:700;max-width:1040px}
  h1 span{background:linear-gradient(92deg, #c7bbff 0%, #8b6fff 42%, #46e0a4 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
  .sub{margin-top:20px;font-size:23px;line-height:1.4;color:rgba(243,242,251,.72);max-width:900px}
  .chips{margin-top:auto;display:flex;flex-wrap:wrap;gap:10px}
  .chip{padding:9px 15px;border-radius:999px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.13);font-size:16px;line-height:1.2;color:rgba(243,242,251,.86);white-space:nowrap}
  .chip b{color:#cfc4ff;font-weight:600}
  .chip.mint b{color:#7ff0c4}
  .foot{margin-top:22px;display:flex;justify-content:space-between;align-items:center;font-family:${MONO};font-size:15px;color:rgba(243,242,251,.5)}
  .foot em{font-style:normal;color:#7ff0c4}
  </style></head><body>
  <div class="glow"></div><div class="grid"></div>
  <div class="wrap">
    <div class="brand">
      <span class="mark"><i></i></span>
      <span><b>${brandName}</b><small>${brandSub}</small></span>
    </div>
    <h1>${title}</h1>
    <p class="sub">${subtitle}</p>
    <div class="chips">${chips.map((c) => `<span class="chip${c.mint ? ' mint' : ''}">${c.html}</span>`).join('')}</div>
    <div class="foot"><span>${footLeft}</span><span>${footRight}</span></div>
  </div>
  </body></html>`;
}

const showcaseHtml = shell({
  accentA: 'rgba(148,121,255,.46)',
  accentB: 'rgba(106,72,240,.28)',
  glowB: 'rgba(70,224,164,.20)',
  brandMark: ['#a48cff', '#4b31b8', 'rgba(148,121,255,.48)'],
  brandName: 'ui·kit',
  brandSub: 'zero-dependency · vanilla css &amp; js',
  title: 'Премиальный UI-кит<br><span>без единой зависимости</span>',
  subtitle: '73 компонента и 75 страниц витрины: тёмная и светлая темы, 3 акцента, стекло, RTL и локализация.',
  chips: [
    { html: '<b>0</b> runtime-зависимостей' },
    { html: '<b>73</b> компонента' },
    { html: 'контраст <b>AA</b> · 138 пар' },
    { html: 'UIKit.locale · <b>87</b> ключей' },
    { html: 'RTL', mint: true },
    { html: 'inert-фон и reduced-motion' }
  ],
  footLeft: 'vermilionb.github.io/halo-ui-kit',
  footRight: 'витрина · демо «Halo» · <em>MIT</em>'
});

const demoHtml = shell({
  accentA: 'rgba(70,224,164,.34)',
  accentB: 'rgba(148,121,255,.34)',
  glowB: 'rgba(70,224,164,.18)',
  brandMark: ['#7ff0c4', '#128a63', 'rgba(70,224,164,.42)'],
  brandName: 'Halo',
  brandSub: 'демо-приложение на ui-kit · v1.0.0',
  title: 'Портфель под<br><span>управлением AI</span>',
  subtitle: 'Сквозное демо на компонентах кита: PromptBar, Dashboard, Pricing, ⌘K-палитра, Modal и Drawer.',
  chips: [
    { html: '<b>98,2%</b> здоровье сети' },
    { html: '<b>7,4%</b> APY' },
    { html: '<b>128</b> маршрутов' },
    { html: '⌘K палитра', mint: true },
    { html: 'тёмная / светлая тема' },
    { html: '3 акцента <b>+ sunset</b>' }
  ],
  footLeft: 'vermilionb.github.io/halo-ui-kit/demo',
  footRight: 'ui-kit · <em>73 компонента</em>'
});

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
const page = await context.newPage();
async function shoot(html, outRel) {
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));
  await page.waitForTimeout(150);
  const file = path.join(rootDir, outRel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file, type: 'png' });
  console.log(`  ${outRel}  ${(fs.statSync(file).size / 1024).toFixed(0)} КБ  (1200×630)`);
}
console.log('ui-kit og:');
await shoot(showcaseHtml, 'showcase/og-image.png');
await shoot(demoHtml, 'demo/og-image.png');
await browser.close();
