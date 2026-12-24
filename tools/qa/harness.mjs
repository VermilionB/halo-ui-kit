/* ui-kit · qa/harness — общий стенд QA: статический сервер, headless Chrome, пул модулей, счётчики ok/fail.
   Модули лежат в tools/qa/*.mjs и экспортируют { name, weight?, run(t) }; t даёт sleep, fail, ok, newPage, goto,
   shot, noOverflow, attachErrors, BASE, rootDir, log. Модули независимы (свои browser context'ы) и идут параллельно
   (QA_JOBS, по умолчанию 3), вывод каждого модуля буферизуется и печатается целиком. */
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import util from 'node:util';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser'
].filter(Boolean);

export async function runSuite(modules) {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const PORT = Number(process.env.QA_PORT || 4179);
  const BASE = `http://localhost:${PORT}`;
  const shotDir = process.argv[2] || path.join(os.tmpdir(), 'ui-kit-shots');
  fs.mkdirSync(shotDir, { recursive: true });

  const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
  if (!executablePath) {
    console.error('qa: не найден Chrome/Edge. Укажи CHROME_PATH.');
    process.exit(1);
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const failures = [];
  let okCount = 0;

  /* ── Сервер ─────────────────────────────────────────────────────────── */
  const server = spawn(process.execPath, [path.join(rootDir, 'tools', 'serve.mjs'), String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('сервер не стартовал')), 5000);
    server.stdout.on('data', (d) => { if (String(d).includes('dev server')) { clearTimeout(timer); resolve(); } });
    server.on('exit', (code) => reject(new Error('сервер завершился: ' + code)));
  });

  const browser = await chromium.launch({ executablePath, headless: true });

  async function newPage(viewport, opts = {}) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: opts.reducedMotion || 'no-preference', colorScheme: opts.colorScheme || 'dark' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const loc = (m.location() && m.location().url) || '';
      const text = m.text();
      /* внешние шрифты Google и обрывы сети стенда — не ошибки кита (есть системный фолбэк) */
      if (/fonts\.(googleapis|gstatic)\.com/.test(loc)) return;
      if (/ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|ERR_CONNECTION/i.test(text) && !/localhost|127\.0\.0\.1/.test(loc)) return;
      errors.push('console: ' + text + (loc ? ' [' + loc + ']' : ''));
    });
    return { context, page, errors };
  }

  async function goto(page, url) {
    await page.goto(BASE + url, { waitUntil: 'load' });
    await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));
    await sleep(350);
  }

  async function shot(page, name, fullPage = false) {
    const file = path.join(shotDir, name + '.png');
    await page.screenshot({ path: file, fullPage });
    return file;
  }

  async function noOverflow(page) {
    return page.evaluate(() => {
      const de = document.documentElement;
      return { sw: de.scrollWidth, iw: window.innerWidth, overflow: de.scrollWidth > window.innerWidth + 1 };
    });
  }

  function attachErrors(page, errors, tag) {
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  }

  /* ── Запуск модуля с буферизованным выводом ─────────────────────────── */
  async function runModule(mod) {
    const lines = [];
    const log = (...args) => lines.push(util.format(...args));
    const ok = (msg) => { okCount++; log('  ✓ ' + msg); };
    const fail = (msg) => { failures.push('[' + mod.name + '] ' + msg); log('  ✗ ' + msg); };
    const t = { sleep, fail, ok, newPage, goto, shot, noOverflow, attachErrors, BASE, rootDir, log };
    try {
      await mod.run(t);
    } catch (e) {
      fail('qa упал: ' + ((e && e.stack) || e));
    }
    process.stdout.write(lines.join('\n') + '\n');
  }

  const jobs = Math.max(1, Number(process.env.QA_JOBS || 3));
  const queue = modules.slice().sort((a, b) => (b.weight || 0) - (a.weight || 0));
  const started = Date.now();

  try {
    const workers = Array.from({ length: Math.min(jobs, queue.length) }, async () => {
      while (queue.length) {
        const mod = queue.shift();
        await runModule(mod);
      }
    });
    await Promise.all(workers);
  } catch (e) {
    failures.push('qa упал: ' + ((e && e.stack) || e));
    console.error(e);
  } finally {
    await browser.close().catch(() => {});
    server.kill();
  }

  console.log(`\nСкриншоты: ${shotDir}`);
  console.log(`Модулей: ${modules.length} · параллельность: ${jobs} · время: ${Math.round((Date.now() - started) / 1000)} с`);
  console.log(failures.length ? `\n✗ Провалов: ${failures.length} (ok: ${okCount})` : `\n✓ QA пройден: ${okCount} проверок ok, 0 провалов`);
  process.exitCode = failures.length ? 1 : 0;
}
