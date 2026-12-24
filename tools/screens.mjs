#!/usr/bin/env node
/* ui-kit · screens — скриншоты для README (docs/screenshots/*.png), dev-only Playwright + локальный сервер.
   Запуск: node tools/screens.mjs  → showcase-dark.png, showcase-light.png, demo-dark.png (1440×900). */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4191;
const BASE = `http://localhost:${PORT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
if (!CHROME) { console.error('screens: не найден Chrome/Edge. Укажи CHROME_PATH.'); process.exit(1); }

const server = spawn(process.execPath, [path.join(rootDir, 'tools', 'serve.mjs'), String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('сервер не стартовал')), 5000);
  server.stdout.on('data', (d) => { if (String(d).includes('dev server')) { clearTimeout(timer); resolve(); } });
});

const outDir = path.join(rootDir, 'docs', 'screenshots');
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, headless: true });

async function shot({ colorScheme, url, file, prepare }) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme });
  const page = await context.newPage();
  await page.goto(BASE + url, { waitUntil: 'load' });
  await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));
  await sleep(900);
  if (prepare) await prepare(page);
  const out = path.join(outDir, file);
  await page.screenshot({ path: out, type: 'png' });
  console.log(`  docs/screenshots/${file}  ${(fs.statSync(out).size / 1024).toFixed(0)} КБ`);
  await context.close();
}

try {
  console.log('ui-kit screens (1440×900):');
  await shot({ colorScheme: 'dark', url: '/showcase/#/intro', file: 'showcase-dark.png' });
  await shot({
    colorScheme: 'light',
    url: '/showcase/#/tokens',
    file: 'showcase-light.png',
    prepare: async (page) => {
      await page.evaluate(() => window.scrollTo(0, 0));
      await sleep(250);
    }
  });
  await shot({
    colorScheme: 'dark',
    url: '/demo/',
    file: 'demo-dark.png',
    prepare: async (page) => {
      await page.evaluate(() => window.scrollTo(0, 0));
      await sleep(500);
    }
  });
} finally {
  await browser.close();
  server.kill();
}
