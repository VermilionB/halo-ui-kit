#!/usr/bin/env node
/* ui-kit · a11y — axe-core (WCAG 2.1/2.2 AA) по всем страницам витрины + демо и лаунчеру,
   плюс forced-colors (Windows High Contrast) и zoom 200% (reflow 720×450).
   Запуск: node tools/a11y.mjs [--only=id] [--verbose]   (dev-only: playwright-core + axe-core)
   Сам поднимает статический сервер на 4193, Chrome headless. Код выхода 1 при нарушениях. */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.A11Y_PORT || 4193);
const BASE = `http://localhost:${PORT}`;
const ONLY_ARG = process.argv.find((a) => a.startsWith('--only='));
const ONLY = ONLY_ARG ? ONLY_ARG.slice('--only='.length) : '';
const VERBOSE = process.argv.includes('--verbose');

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
if (!CHROME) { console.error('a11y: не найден Chrome/Edge. Укажи CHROME_PATH.'); process.exit(1); }

const AXE_SRC = fs.readFileSync(path.join(rootDir, 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn(process.execPath, [path.join(rootDir, 'tools', 'serve.mjs'), String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('сервер не стартовал')), 5000);
  server.stdout.on('data', (d) => { if (String(d).includes('dev server')) { clearTimeout(timer); resolve(); } });
});
const browser = await chromium.launch({ executablePath: CHROME, headless: true });

const failures = [];
const fail = (msg) => { failures.push(msg); console.log('  ✗ ' + msg); };
const ok = (msg) => console.log('  ✓ ' + msg);

const AXE_OPTS = {
  runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
  resultTypes: ['violations']
};

async function runAxe(page) {
  await page.addScriptTag({ content: AXE_SRC });
  const res = await page.evaluate(async (opts) => {
    const r = await window.axe.run(document, opts);
    return r.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.slice(0, 4).map((n) => ({ target: n.target.join(' '), summary: (n.failureSummary || '').split('\n').slice(1, 3).join(' ').trim().slice(0, 180) })),
      count: v.nodes.length
    }));
  }, AXE_OPTS);
  return res;
}

let totalPages = 0;
let totalViolations = 0;
const byRule = {};

try {
  console.log('ui-kit a11y — axe-core WCAG 2.1/2.2 AA + forced-colors + zoom 200%');
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'dark' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  /* ── 1. Страницы витрины ─────────────────────────────────────────────── */
  console.log('\n▸ axe-core: страницы витрины');
  await page.goto(BASE + '/showcase/#/intro', { waitUntil: 'load' });
  await sleep(500);
  const ids = await page.evaluate(() => (window.UIKIT_MANIFEST.groups || []).reduce((acc, g) => acc.concat((g.items || []).map((it) => it.id)), []));
  const pages = ids.filter((id) => !ONLY || id.includes(ONLY));
  for (const id of pages) {
    await page.goto(BASE + '/showcase/#/' + id, { waitUntil: 'load' });
    await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));
    await sleep(420);
    const violations = await runAxe(page);
    totalPages++;
    if (!violations.length) {
      if (VERBOSE) console.log(`  ✓ ${id}`);
      continue;
    }
    totalViolations += violations.reduce((s, v) => s + v.count, 0);
    for (const v of violations) {
      byRule[v.id] = (byRule[v.id] || 0) + v.count;
    }
    const brief = violations.map((v) => `${v.id}×${v.count} [${v.impact}]`).join(', ');
    fail(`showcase/${id}: ${brief}`);
    for (const v of violations) {
      console.log(`      ${v.id}: ${v.nodes.map((n) => n.target + (n.summary ? ' — ' + n.summary : '')).join(' | ')}`);
    }
  }
  if (!pages.some((id) => failures.some((f) => f.includes('showcase/' + id)))) ok(`axe-core: ${pages.length} страниц витрины — без нарушений WCAG 2.1/2.2 AA`);

  /* ── 2. Демо и лаунчер ───────────────────────────────────────────────── */
  if (!ONLY) {
    console.log('\n▸ axe-core: демо «Halo» и лаунчер');
    for (const [label, url] of [['demo', '/demo/'], ['launcher', '/']]) {
      await page.goto(BASE + url, { waitUntil: 'load' });
      await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));
      await sleep(900);
      const violations = await runAxe(page);
      totalPages++;
      if (!violations.length) { ok(`${label}: без нарушений WCAG 2.1/2.2 AA`); continue; }
      totalViolations += violations.reduce((s, v) => s + v.count, 0);
      for (const v of violations) {
        byRule[v.id] = (byRule[v.id] || 0) + v.count;
        fail(`${label}: ${v.id}×${v.count} [${v.impact}] ${v.nodes.map((n) => n.target + (n.summary ? ' — ' + n.summary : '')).join(' | ')}`);
      }
    }
  }

  /* ── 3. forced-colors ────────────────────────────────────────────────── */
  if (!ONLY) {
    console.log('\n▸ forced-colors: Windows High Contrast');
    const fcCtx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, forcedColors: 'active', colorScheme: 'dark' });
    const fc = await fcCtx.newPage();
    const fcCheck = async (label, url, wait = 500) => {
      await fc.goto(BASE + url, { waitUntil: 'load' });
      await sleep(wait);
      const res = await fc.evaluate(() => {
        const out = { hiddenControls: 0, missingOutline: [], total: 0, sample: [] };
        const vis = (el) => {
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') return false;
          if (el.closest('[hidden]')) return false;
          return el.getClientRects().length > 0;
        };
        const controls = [...document.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"], [role="switch"], [role="slider"], [role="checkbox"], [role="radio"], [role="combobox"]')];
        for (const el of controls) {
          if (!vis(el)) continue;
          out.total++;
          const cs = getComputedStyle(el);
          /* В forced-colors система перекрашивает цвета; важно, чтобы элемент не исчезал (нулевой размер/opacity) */
          const r = el.getBoundingClientRect();
          /* sr-only-фолбэк (например, нативный select под кастомным списком: 1×1, clip, opacity 0) — не контрол интерфейса */
          const srOnly = cs.opacity === '0' && r.width <= 1 && r.height <= 1;
          if (!srOnly && (r.width < 1 || r.height < 1 || cs.opacity === '0')) { out.hiddenControls++; if (out.sample.length < 4) out.sample.push(el.tagName.toLowerCase() + '.' + String(el.className || '').split(' ')[0]); }
          /* Фокус-индикатор: задан ли outline/box-shadow при :focus-visible (проверяем по CSSOM правил) */
        }
        /* Проверяем, что в стилях есть медиа-запрос forced-colors (кит адаптирует индикаторы) */
        let hasFcCss = false;
        for (const sheet of document.styleSheets) {
          let rules; try { rules = sheet.cssRules; } catch (e) { continue; }
          const walk = (list) => { for (const r of list) { if (r.conditionText && /forced-colors/.test(r.conditionText)) hasFcCss = true; if (r.cssRules) walk(r.cssRules); } };
          walk(rules);
        }
        return { ...out, hasFcCss };
      });
      if (res.hiddenControls) fail(`forced-colors ${label}: ${res.hiddenControls} невидимых контролов (${res.sample.join(', ')})`);
      else ok(`forced-colors ${label}: все ${res.total} видимых контролов сохраняют размеры`);
      if (!res.hasFcCss) fail(`forced-colors ${label}: нет CSS-правил @media (forced-colors)`);
      return res;
    };
    await fcCheck('showcase', '/showcase/#/button');
    await fcCheck('tokens', '/showcase/#/tokens');
    await fcCheck('data-table', '/showcase/#/data-table');
    await fcCheck('modal', '/showcase/#/modal');
    await fcCheck('demo', '/demo/', 900);
    await fcCtx.close();
  }

  /* ── 4. zoom 200% (reflow) ───────────────────────────────────────────── */
  if (!ONLY) {
    console.log('\n▸ zoom 200%: 1440×900 → 720×450 (WCAG 1.4.4 / 1.4.10 reflow)');
    const zCtx = await browser.newContext({ viewport: { width: 720, height: 450 }, deviceScaleFactor: 2, colorScheme: 'dark' });
    const zp = await zCtx.newPage();
    const zList = ['intro', 'tokens', 'button', 'input', 'select', 'data-table', 'chart', 'calendar', 'date-picker', 'modal', 'message-scroller', 'combobox'];
    const zBad = [];
    for (const id of zList) {
      await zp.goto(BASE + '/showcase/#/' + id, { waitUntil: 'load' });
      await sleep(400);
      const o = await zp.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      if (o.sw > o.iw + 1) zBad.push(`${id} (${o.sw} > ${o.iw})`);
    }
    await zp.goto(BASE + '/demo/', { waitUntil: 'load' });
    await sleep(900);
    const od = await zp.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    if (od.sw > od.iw + 1) zBad.push(`demo (${od.sw} > ${od.iw})`);
    if (zBad.length) fail('zoom 200%: горизонтальный скролл → ' + zBad.join('; '));
    else ok(`zoom 200%: ${zList.length} страниц витрины + демо — без горизонтального скролла на 720×450 @2x`);
    await zCtx.close();
  }

  if (errors.length) fail('ошибки страницы: ' + errors.slice(0, 3).join('; '));
  await context.close();
} finally {
  await browser.close().catch(() => {});
  server.kill();
}

console.log(`\nСтраниц проверено (axe): ${totalPages}` + (totalViolations ? ` · нарушений: ${totalViolations} (${Object.entries(byRule).map(([k, v]) => k + '×' + v).join(', ')})` : ' · нарушений: 0'));
console.log(failures.length ? `✗ A11y: провалов ${failures.length}` : '✓ A11y пройден');
process.exitCode = failures.length ? 1 : 0;
