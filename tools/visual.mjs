#!/usr/bin/env node
/* ui-kit · visual — скриншот-регрессия ключевых страниц (baseline + pixel diff), dev-only Playwright.
   Запуск:
     node tools/visual.mjs            — сравнить с baseline (tests/visual/baseline/*.png)
     node tools/visual.mjs --update   — перегенерировать baseline
     node tools/visual.mjs --only=data-table   — только состояния, в имени которых есть подстрока
   Контекст: prefers-reduced-motion: reduce (статические состояния), фиксированные viewport/тема/акцент.
   Сравнение — в браузере через canvas: порог по каналу 16 и доля различающихся пикселей ≤ 0.1%. */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.VISUAL_PORT || 4192);
const BASE = `http://localhost:${PORT}`;
const shotDir = path.join(rootDir, 'tests', 'visual', 'baseline');
const diffDir = path.join(rootDir, 'tests', 'visual', 'diff');
const UPDATE = process.argv.includes('--update');
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const ONLY = onlyArg ? onlyArg.slice('--only='.length) : '';

const CHROME = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser'
].filter(Boolean).find((p) => fs.existsSync(p));
if (!CHROME) { console.error('visual: не найден Chrome/Edge. Укажи CHROME_PATH.'); process.exit(1); }

const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const states = [
  /* desktop dark 1440 */
  { name: 'dark-tokens', url: '/showcase/#/tokens', scheme: 'dark' },
  { name: 'dark-data-table', url: '/showcase/#/data-table', scheme: 'dark' },
  { name: 'dark-chart', url: '/showcase/#/chart', scheme: 'dark' },
  { name: 'dark-message-scroller', url: '/showcase/#/message-scroller', scheme: 'dark' },
  { name: 'dark-date-picker', url: '/showcase/#/date-picker', scheme: 'dark' },
  { name: 'dark-calendar', url: '/showcase/#/calendar', scheme: 'dark' },
  { name: 'dark-combobox', url: '/showcase/#/combobox', scheme: 'dark' },
  { name: 'dark-attachment', url: '/showcase/#/attachment', scheme: 'dark' },
  { name: 'dark-toggle-group', url: '/showcase/#/toggle-group', scheme: 'dark' },
  { name: 'dark-trace', url: '/showcase/#/trace', scheme: 'dark' },
  { name: 'dark-code-block', url: '/showcase/#/code-block', scheme: 'dark' },
  { name: 'dark-menubar', url: '/showcase/#/menubar', scheme: 'dark' },
  /* desktop light 1440 */
  { name: 'light-tokens', url: '/showcase/#/tokens', scheme: 'light' },
  { name: 'light-data-table', url: '/showcase/#/data-table', scheme: 'light' },
  { name: 'light-chart', url: '/showcase/#/chart', scheme: 'light' },
  { name: 'light-message-scroller', url: '/showcase/#/message-scroller', scheme: 'light' },
  { name: 'light-calendar', url: '/showcase/#/calendar', scheme: 'light' },
  { name: 'light-toggle-group', url: '/showcase/#/toggle-group', scheme: 'light' },
  /* mobile 390 */
  { name: 'm-dark-data-table', url: '/showcase/#/data-table', scheme: 'dark', viewport: MOBILE },
  { name: 'm-dark-chart', url: '/showcase/#/chart', scheme: 'dark', viewport: MOBILE },
  { name: 'm-dark-message-scroller', url: '/showcase/#/message-scroller', scheme: 'dark', viewport: MOBILE },
  { name: 'm-dark-calendar', url: '/showcase/#/calendar', scheme: 'dark', viewport: MOBILE },
  { name: 'm-dark-attachment', url: '/showcase/#/attachment', scheme: 'dark', viewport: MOBILE },
  { name: 'm-light-tokens', url: '/showcase/#/tokens', scheme: 'light', viewport: MOBILE }
].filter((s) => !ONLY || s.name.includes(ONLY));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn(process.execPath, [path.join(rootDir, 'tools', 'serve.mjs'), String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('сервер не стартовал')), 5000);
  server.stdout.on('data', (d) => { if (String(d).includes('dev server')) { clearTimeout(timer); resolve(); } });
});
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
fs.mkdirSync(shotDir, { recursive: true });

const MAX_DIFF_RATIO = 0.001;
const TOLERANCE = 16;

async function capture(state) {
  const context = await browser.newContext({ viewport: state.viewport || DESKTOP, deviceScaleFactor: 1, colorScheme: state.scheme, reducedMotion: 'reduce' });
  /* Внешние шрифты (Google Fonts) грузятся нестабильно и меняют переносы строк — для эталона только локальные ресурсы */
  await context.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
    return route.abort();
  });
  const page = await context.newPage();
  await page.goto(BASE + state.url, { waitUntil: 'load' });
  await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));
  /* Ждём, пока демо завершат стартовые rAF-циклы и стабилизируют layout */
  await sleep(1100);
  const buf = await page.screenshot({ type: 'png' });
  await context.close();
  return buf;
}

async function compare(page, a, b) {
  return page.evaluate(async ({ a, b, tolerance }) => {
    function load(src) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('image load'));
        img.src = 'data:image/png;base64,' + src;
      });
    }
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    if (ia.width !== ib.width || ia.height !== ib.height) return { sizeMismatch: true, aw: ia.width, ah: ia.height, bw: ib.width, bh: ib.height, diff: 1, ratio: 1 };
    const w = ia.width, h = ia.height;
    const ca = document.createElement('canvas'); ca.width = w; ca.height = h;
    const cb = document.createElement('canvas'); cb.width = w; cb.height = h;
    const xa = ca.getContext('2d', { willReadFrequently: true }); xa.drawImage(ia, 0, 0);
    const xb = cb.getContext('2d', { willReadFrequently: true }); xb.drawImage(ib, 0, 0);
    const da = xa.getImageData(0, 0, w, h).data;
    const db = xb.getImageData(0, 0, w, h).data;
    let diff = 0;
    const out = xa.createImageData(w, h);
    const od = out.data;
    for (let i = 0; i < da.length; i += 4) {
      const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]), Math.abs(da[i + 3] - db[i + 3]));
      if (d > tolerance) {
        diff++;
        od[i] = 255; od[i + 1] = 40; od[i + 2] = 40; od[i + 3] = 255;
      } else {
        const g = (da[i] + da[i + 1] + da[i + 2]) / 3;
        od[i] = g * 0.5 + 127; od[i + 1] = g * 0.5 + 127; od[i + 2] = g * 0.5 + 127; od[i + 3] = 255;
      }
    }
    let diffPng = null;
    if (diff) {
      const cd = document.createElement('canvas'); cd.width = w; cd.height = h;
      cd.getContext('2d').putImageData(out, 0, 0);
      diffPng = cd.toDataURL('image/png').split(',')[1];
    }
    return { diff, total: w * h, ratio: diff / (w * h), diffPng };
  }, { a: a.toString('base64'), b: b.toString('base64'), tolerance: TOLERANCE });
}

let ok = 0, fail = 0;
const cmpPage = await (await browser.newContext()).newPage();
try {
  console.log(`ui-kit visual ${UPDATE ? '(update baseline)' : '(compare)'}: ${states.length} состояний, порог ${(MAX_DIFF_RATIO * 100).toFixed(2)}% пикселей (>${TOLERANCE} по каналу)`);
  for (const st of states) {
    const buf = await capture(st);
    const basePath = path.join(shotDir, st.name + '.png');
    if (UPDATE) {
      fs.writeFileSync(basePath, buf);
      console.log(`  ~ baseline ${st.name}  ${(buf.length / 1024).toFixed(0)} КБ`);
      continue;
    }
    if (!fs.existsSync(basePath)) {
      console.log(`  ✗ ${st.name}: нет baseline (запусти node tools/visual.mjs --update)`);
      fail++;
      continue;
    }
    const base = fs.readFileSync(basePath);
    if (base.equals(buf)) {
      console.log(`  ✓ ${st.name}  (0 px)`);
      ok++;
      continue;
    }
    const res = await compare(cmpPage, base, buf);
    if (res.diff / res.total <= MAX_DIFF_RATIO) {
      console.log(`  ✓ ${st.name}  (${res.diff} px, ${(res.ratio * 100).toFixed(3)}% ≤ порога)`);
      ok++;
    } else {
      console.log(`  ✗ ${st.name}: ${res.diff} px (${(res.ratio * 100).toFixed(2)}%)${res.sizeMismatch ? ' — размер не совпал' : ''}`);
      fail++;
      if (res.diffPng) {
        fs.mkdirSync(diffDir, { recursive: true });
        fs.writeFileSync(path.join(diffDir, st.name + '.png'), Buffer.from(res.diffPng, 'base64'));
      }
    }
  }
} finally {
  await cmpPage.context().close().catch(() => {});
  await browser.close().catch(() => {});
  server.kill();
}
if (UPDATE) {
  console.log(`\nBaseline обновлён: ${states.length} файлов в tests/visual/baseline/`);
} else {
  console.log(fail ? `\n✗ Visual: ${fail} расхождений (diff — tests/visual/diff/)` : `\n✓ Visual: ${ok}/${states.length} состояний совпали с baseline`);
  process.exitCode = fail ? 1 : 0;
}
