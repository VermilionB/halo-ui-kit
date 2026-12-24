#!/usr/bin/env node
/* ui-kit · perf — смоук производительности опубликованной витрины/демо (Playwright + CDP, без Lighthouse-зависимости).
   Запуск:
     node tools/perf.mjs                 — живой GitHub Pages (https://vermilionb.github.io/halo-ui-kit/)
     node tools/perf.mjs --local         — локальная сборка (tools/serve.mjs, порт 4195)
     node tools/perf.mjs --url=<base>    — свой адрес
   Меряет mobile-профиль 390×844 (Moto G-класс, кэш выключен): TTFB, FCP, LCP, CLS, DOMContentLoaded,
   суммарный transfer и по типам ресурсов, число запросов. Жёсткие бюджеты по весу — ошибка,
   тайминги — предупреждение (сеть GitHub Pages нестабильна). */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCAL = process.argv.includes('--local');
const URL_ARG = process.argv.find((a) => a.startsWith('--url='));
const BASE = URL_ARG ? URL_ARG.slice(6).replace(/\/$/, '') : (LOCAL ? 'http://localhost:4195' : 'https://vermilionb.github.io/halo-ui-kit');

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
if (!CHROME) { console.error('perf: не найден Chrome/Edge. Укажи CHROME_PATH.'); process.exit(1); }

/* Бюджеты (transfer по сети). GitHub Pages отдаёт gzip/brotli: min-сборка ≈ 32 КБ CSS + 73 КБ JS.
   Локальный serve.mjs не сжимает — для --local бюджеты на сырые размеры (min ≈ 220 КБ CSS + 239 КБ JS). */
const BUDGETS = LOCAL
  ? { totalKb: 900, jsKb: 300, cssKb: 260, requests: 15, lcpMs: 2000, cls: 0.1 }
  : { totalKb: 350, jsKb: 130, cssKb: 50, requests: 15, lcpMs: 3500, cls: 0.1 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let server = null;
if (LOCAL) {
  server = spawn(process.execPath, [path.join(rootDir, 'tools', 'serve.mjs'), '4195'], { stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('сервер не стартовал')), 5000);
    server.stdout.on('data', (d) => { if (String(d).includes('dev server')) { clearTimeout(t); resolve(); } });
  });
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const failures = [];
const warnings = [];

async function measure(label, url) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36'
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 2 });

  const resources = new Map();
  cdp.on('Network.responseReceived', (e) => {
    resources.set(e.requestId, { type: e.type || 'Other', url: e.response.url, status: e.response.status, encoded: 0 });
  });
  cdp.on('Network.loadingFinished', (e) => {
    const r = resources.get(e.requestId);
    if (r) r.encoded = e.encodedDataLength || 0;
  });

  /* CLS и LCP — наблюдатели до навигации */
  await page.addInitScript(() => {
    window.__perf = { cls: 0, lcp: 0 };
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (!e.hadRecentInput) window.__perf.cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((list) => {
        const es = list.getEntries();
        const last = es[es.length - 1];
        if (last) window.__perf.lcp = last.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch (e) { /* старый Chrome */ }
  });

  await page.goto(url, { waitUntil: 'load', timeout: 45000 });
  await sleep(1200);

  const nav = await page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    return {
      ttfb: n ? n.responseStart : 0,
      dcl: n ? n.domContentLoadedEventEnd : 0,
      load: n ? n.loadEventEnd : 0,
      fcp: fcp ? fcp.startTime : 0,
      cls: window.__perf ? window.__perf.cls : 0,
      lcp: window.__perf ? window.__perf.lcp : 0
    };
  });

  const byType = {};
  let total = 0, count = 0;
  for (const r of resources.values()) {
    if (!r.status || r.status >= 400) continue;
    if (/fonts\.(googleapis|gstatic)\.com/.test(r.url)) continue;
    count++;
    total += r.encoded;
    byType[r.type] = (byType[r.type] || 0) + r.encoded;
  }
  const kb = (b) => +(b / 1024).toFixed(1);
  const res = {
    label, url,
    ttfb: Math.round(nav.ttfb), fcp: Math.round(nav.fcp), lcp: Math.round(nav.lcp || nav.fcp), cls: +nav.cls.toFixed(3),
    dcl: Math.round(nav.dcl), load: Math.round(nav.load),
    totalKb: kb(total), jsKb: kb(byType.Script || 0), cssKb: kb(byType.Stylesheet || 0),
    fontKb: kb(byType.Font || 0), imgKb: kb(byType.Image || 0), docKb: kb(byType.Document || 0), requests: count
  };
  await context.close();
  return res;
}

const targets = [
  ['showcase', BASE + '/showcase/'],
  ['demo', BASE + '/demo/']
];

console.log(`ui-kit perf (${LOCAL ? 'локально' : BASE}) · mobile 390×844 @2x · CPU ×2 · кэш выключен`);
try {
  for (const [label, url] of targets) {
    let r;
    try { r = await measure(label, url); }
    catch (e) {
      failures.push(`${label}: не загрузилось — ${String(e.message || e).slice(0, 120)}`);
      console.log(`  ✗ ${label}: ${String(e.message || e).slice(0, 120)}`);
      continue;
    }
    console.log(`\n▸ ${label} (${r.url})`);
    console.log(`  вес: всего ${r.totalKb} КБ (JS ${r.jsKb}, CSS ${r.cssKb}, шрифты ${r.fontKb}, картинки ${r.imgKb}, HTML ${r.docKb}) · запросов ${r.requests}`);
    console.log(`  тайминги: TTFB ${r.ttfb} мс · FCP ${r.fcp} мс · LCP ${r.lcp} мс · CLS ${r.cls} · DCL ${r.dcl} мс · load ${r.load} мс`);
    if (r.totalKb > BUDGETS.totalKb) failures.push(`${label}: total ${r.totalKb} КБ > ${BUDGETS.totalKb}`);
    if (r.jsKb > BUDGETS.jsKb) failures.push(`${label}: JS ${r.jsKb} КБ > ${BUDGETS.jsKb}`);
    if (r.cssKb > BUDGETS.cssKb) failures.push(`${label}: CSS ${r.cssKb} КБ > ${BUDGETS.cssKb}`);
    if (r.requests > BUDGETS.requests) failures.push(`${label}: ${r.requests} запросов > ${BUDGETS.requests}`);
    if (r.lcp > BUDGETS.lcpMs) warnings.push(`${label}: LCP ${r.lcp} мс > ${BUDGETS.lcpMs}`);
    if (r.cls > BUDGETS.cls) warnings.push(`${label}: CLS ${r.cls} > ${BUDGETS.cls}`);
    const ok = r.totalKb <= BUDGETS.totalKb && r.jsKb <= BUDGETS.jsKb && r.cssKb <= BUDGETS.cssKb && r.requests <= BUDGETS.requests;
    console.log(`  ${ok ? '✓' : '✗'} бюджеты: всего ≤ ${BUDGETS.totalKb} КБ · JS ≤ ${BUDGETS.jsKb} КБ · CSS ≤ ${BUDGETS.cssKb} КБ · запросов ≤ ${BUDGETS.requests}`);
  }
} finally {
  await browser.close().catch(() => {});
  if (server) server.kill();
}

if (warnings.length) console.log('\n⚠ Предупреждения:\n  ' + warnings.join('\n  '));
if (failures.length) {
  console.log('\n✗ Провалы:\n  ' + failures.join('\n  '));
  process.exitCode = 1;
} else {
  console.log('\n✓ Perf-смоук пройден' + (warnings.length ? ' (с предупреждениями по таймингам)' : ''));
}
