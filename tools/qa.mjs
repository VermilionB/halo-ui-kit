#!/usr/bin/env node
/* ui-kit · qa — визуальная и функциональная проверка витрины и демо (dev-only, Playwright + системный Chrome).
   Запуск: node tools/qa.mjs [папка_для_скриншотов]
   Сам поднимает статический сервер на 4179, гоняет сценарии в тёмной/светлой темах,
   на 1440 и 390, проверяет контраст, overflow, консоль. Скриншоты — для глазной проверки. */
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4179;
const BASE = `http://localhost:${PORT}`;
const shotDir = process.argv[2] || path.join(os.tmpdir(), 'ui-kit-shots');
fs.mkdirSync(shotDir, { recursive: true });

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
const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!executablePath) {
  console.error('qa: не найден Chrome/Edge. Укажи CHROME_PATH.');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const failures = [];
const notes = [];
function fail(msg) { failures.push(msg); console.log('  ✗ ' + msg); }
function ok(msg) { console.log('  ✓ ' + msg); }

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

try {
  /* ══ Desktop 1440 ═══════════════════════════════════════════════════ */
  console.log('▸ Desktop 1440×1000');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });

    /* intro */
    await goto(page, '/showcase/#/intro');
    const introTitle = await page.locator('.sc-hero h2').textContent();
    if (!/UI-кит/.test(introTitle || '')) fail('intro: нет заголовка hero');
    const artLabel = await page.locator('[data-art-label]').textContent();
    if (artLabel !== 'violet · dark') fail(`intro: art label «${artLabel}», ожидалось «violet · dark»`);
    await shot(page, 'intro-1440-dark');
    ok('intro 1440 dark');

    /* переход с витрины на демо «Halo» (шапка, меню, hero) */
    const demoLinks = await page.evaluate(() => ({
      top: !!document.querySelector('.sc-topbar .sc-demo-cta[href="../demo/index.html"]'),
      side: !!document.querySelector('.sc-sidebar__foot .sc-demo-link[href="../demo/index.html"]'),
      hero: !!document.querySelector('.sc-hero a[href="../demo/index.html"]')
    }));
    if (!(demoLinks.top && demoLinks.side && demoLinks.hero)) fail('showcase: ссылки на демо «Halo» → ' + JSON.stringify(demoLinks));
    else {
      await page.click('.sc-sidebar__foot .sc-demo-link');
      await sleep(900);
      const onDemo = await page.evaluate(() => ({ path: location.pathname, h1: (document.querySelector('#dm-title') || {}).textContent || '', header: !!(window.UIKit && UIKit.get(document.querySelector('[data-ui-header]'), 'header')) }));
      if (!/\/demo\/index\.html$/.test(onDemo.path) || !/Портфель/.test(onDemo.h1) || !onDemo.header) fail('showcase → демо: переход не сработал ' + JSON.stringify(onDemo));
      else ok('showcase → демо: ссылки на демо «Halo» в шапке, внизу меню и в hero; клик из меню открывает демо');
      await goto(page, '/showcase/#/intro');
    }

    /* tokens: dark → light × accents */
    await goto(page, '/showcase/#/tokens');
    await sleep(300);
    const contrastFails = async () => page.evaluate(() => {
      const rows = [...document.querySelectorAll('.sc-contrast [data-pair]')];
      const pending = rows.filter((r) => r.querySelector('[data-ratio]').textContent === '—').length;
      const fails = rows.filter((r) => { const a = r.querySelector('[data-aa]'); return a && a.classList.contains('is-fail'); })
        .map((r) => r.querySelector('.sc-contrast__label').textContent + ' ' + r.querySelector('[data-ratio]').textContent);
      return { fails, pending, total: rows.length };
    });

    const checkContrast = async (label) => {
      const c = await contrastFails();
      if (c.pending) fail(`tokens ${label}: ${c.pending} строк контраста не посчитаны`);
      if (c.fails.length) fail(`tokens ${label}: контраст ниже AA → ${c.fails.join('; ')}`);
      else ok(`tokens ${label}: контраст ${c.total} пар — все ≥ AA`);
    };

    await checkContrast('dark · violet');
    await shot(page, 'tokens-1440-dark', true);

    for (const accent of ['mint', 'mono', 'violet']) {
      await page.locator(`.sc-swatches [data-accent-value="${accent}"]`).click();
      await sleep(120);
      const attr = await page.evaluate(() => document.documentElement.getAttribute('data-ui-accent'));
      if (accent !== 'violet' && attr !== accent) fail(`tokens: акцент не применился (${accent})`);
      await checkContrast(`dark · ${accent}`);
    }

    await page.locator('.sc-themes [data-theme-value="light"]').click();
    await sleep(200);
    const resolved = await page.evaluate(() => UIKit.theme.resolved());
    if (resolved !== 'light') fail('tokens: тема не переключилась на light');
    await shot(page, 'tokens-1440-light', true);
    for (const accent of ['violet', 'mint', 'mono']) {
      await page.locator(`.sc-swatches [data-accent-value="${accent}"]`).click();
      await sleep(120);
      await checkContrast(`light · ${accent}`);
    }
    await page.locator('.sc-swatches [data-accent-value="mint"]').click();
    await sleep(150);
    await shot(page, 'tokens-1440-light-mint', false);

    /* intro reacts to accent/theme */
    await page.locator('.sc-themes [data-theme-value="dark"]').click();
    await page.locator('.sc-swatches [data-accent-value="mono"]').click();
    await goto(page, '/showcase/#/intro');
    const artLabel2 = await page.locator('[data-art-label]').textContent();
    if (artLabel2 !== 'mono · dark') fail(`intro: art label после смены «${artLabel2}», ожидалось «mono · dark»`);
    else ok('intro: живой предпросмотр следует за темой и акцентом');

    /* все компоненты готовы: запланированных страниц-заглушек больше нет */
    const readyAll = await page.evaluate(() => {
      const items = (window.UIKIT_MANIFEST.groups || []).reduce((acc, g) => acc.concat(g.items || []), []);
      return { total: items.length, planned: items.filter((it) => it.status !== 'ready').length, badges: document.querySelectorAll('.sc-nav__w').length };
    });
    if (readyAll.planned !== 0 || readyAll.badges !== 0) fail('showcase: остались запланированные компоненты ' + JSON.stringify(readyAll));
    else ok(`showcase: все ${readyAll.total} страниц готовы (запланированных заглушек не осталось)`);
    await goto(page, '/showcase/#/intro');
    await page.locator('.sc-swatches [data-accent-value="violet"]').click();
    await page.locator('.sc-themes [data-theme-value="dark"]').click();

    /* demo */
    await goto(page, '/demo/');
    await shot(page, 'demo-1440-dark');
    await page.locator('#dm-theme').click();
    await sleep(250);
    if ((await page.evaluate(() => UIKit.theme.resolved())) !== 'light') fail('demo: тема не переключилась');
    await page.locator('[data-accent-value="mint"]').click();
    await sleep(200);
    await shot(page, 'demo-1440-light-mint');
    ok('demo 1440 dark/light');

    if (errors.length) fail('desktop 1440: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('desktop 1440: консоль чистая');
    await context.close();
  }

  /* ══ Mobile 390 ════════════════════════════════════════════════════ */
  console.log('▸ Mobile 390×844');
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    await goto(page, '/showcase/#/intro');
    await shot(page, 'intro-390-dark');
    let o = await noOverflow(page);
    if (o.overflow) fail(`intro 390: горизонтальный скролл (${o.sw} > ${o.iw})`); else ok('intro 390: без горизонтального скролла');
    await page.locator('#sc-burger').click();
    await sleep(300);
    if (!(await page.locator('#sc-sidebar.is-open').count())) fail('showcase 390: меню не открылось');
    await shot(page, 'intro-390-menu');
    await page.keyboard.press('Escape');
    await sleep(250);
    if (await page.locator('#sc-sidebar.is-open').count()) fail('showcase 390: меню не закрылось по Escape');
    else ok('showcase 390: мобильное меню открывается и закрывается');

    await goto(page, '/showcase/#/tokens');
    await sleep(300);
    await shot(page, 'tokens-390-dark');
    o = await noOverflow(page);
    if (o.overflow) fail(`tokens 390: горизонтальный скролл (${o.sw} > ${o.iw})`); else ok('tokens 390: без горизонтального скролла');

    await goto(page, '/demo/');
    await page.locator('#dm-theme').click();
    await sleep(250);
    await shot(page, 'demo-390-light');
    o = await noOverflow(page);
    if (o.overflow) fail(`demo 390: горизонтальный скролл (${o.sw} > ${o.iw})`); else ok('demo 390: без горизонтального скролла');

    if (errors.length) fail('mobile 390: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('mobile 390: консоль чистая');
    await context.close();
  }

  /* ══ Волна 1: компоненты и формы ════════════════════════════════════ */
  console.log('▸ Волна 1 — компоненты и формы');
  const wave1 = ['button', 'icon-button', 'link', 'badge', 'avatar', 'spinner', 'skeleton', 'divider', 'kbd', 'field', 'input', 'textarea', 'select', 'checkbox', 'radio', 'switch', 'segmented'];
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    let rendered = 0;
    for (const id of wave1) {
      await goto(page, '/showcase/#/' + id);
      const count = await page.locator('.sc-page-body .sc-example').count();
      if (!count) fail(`showcase «${id}»: нет примеров`);
      else rendered++;
      const leaked = await page.evaluate(() => /\bundefined\b|\bNaN\b/.test(document.querySelector('.sc-page-body').innerText));
      if (leaked) fail(`showcase «${id}»: в тексте страницы просочился undefined/NaN (проверь аргументы SC.section/SC.example)`);
      const o = await noOverflow(page);
      if (o.overflow) fail(`showcase «${id}» 1440: горизонтальный скролл (${o.sw} > ${o.iw})`);
    }
    ok(`showcase волны 1: ${rendered}/${wave1.length} страниц отрисованы, переполнения нет`);

    await goto(page, '/showcase/#/button'); await shot(page, 'button-1440', true);
    await goto(page, '/showcase/#/field'); await shot(page, 'field-1440', true);
    await goto(page, '/showcase/#/segmented'); await shot(page, 'segmented-1440', true);
    await goto(page, '/showcase/#/icon-button'); await shot(page, 'icon-button-1440', true);

    /* focus-visible с клавиатуры на Button */
    await goto(page, '/showcase/#/button');
    let focusedBtn = false;
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate(() => !!(document.activeElement && document.activeElement.closest('.sc-page-body .ui-btn')))) { focusedBtn = true; break; }
    }
    const ring = await page.evaluate(() => { const ae = document.activeElement; const cs = getComputedStyle(ae); return { style: cs.outlineStyle, width: cs.outlineWidth, text: (ae.textContent || '').trim().slice(0, 24) }; });
    if (!focusedBtn || ring.style === 'none' || parseFloat(ring.width) < 2) fail(`button: focus-visible с клавиатуры не виден (${JSON.stringify(ring)})`);
    else ok(`button: focus-visible с клавиатуры — ${ring.width} ${ring.style} («${ring.text}»)`);

    /* Segmented: клик, стрелки, API */
    await goto(page, '/showcase/#/segmented');
    const segItems = page.locator('#seg-main .ui-segmented__item');
    const knobLeft = () => page.evaluate(() => document.querySelector('#seg-main .ui-segmented__knob').getBoundingClientRect().left);
    const k0 = await knobLeft();
    await segItems.nth(1).click();
    await sleep(700);
    const k1 = await knobLeft();
    const segOut = await page.locator('[data-seg-out]').textContent();
    if ((await segItems.nth(1).getAttribute('aria-checked')) !== 'true' || !/yearly/.test(segOut) || Math.abs(k1 - k0) < 20) {
      fail(`segmented: клик (checked=${await segItems.nth(1).getAttribute('aria-checked')}, out=«${segOut}», knob ${k0.toFixed(1)}→${k1.toFixed(1)})`);
    } else ok('segmented: клик двигает бегунок и шлёт ui:segmented:change');
    await segItems.nth(1).focus();
    await page.keyboard.press('ArrowLeft');
    await sleep(650);
    if ((await segItems.nth(0).getAttribute('aria-checked')) !== 'true') fail('segmented: ArrowLeft не выбирает предыдущий пункт');
    else ok('segmented: клавиатура (стрелки, roving tabindex)');
    await page.locator('[data-seg-api="yearly"]').click();
    await sleep(650);
    if (!/yearly/.test(await page.locator('[data-seg-out]').textContent())) fail('segmented: API set() не сработал');
    else ok('segmented: API set()');
    const segSeated = await page.evaluate(() => [...document.querySelectorAll('[data-ui-segmented]')].length >= 4 && [...document.querySelectorAll('[data-ui-segmented]')].every((s) => UIKit.has(s, 'segmented')));
    if (!segSeated) fail('segmented: не все экземпляры смонтированы'); else ok('segmented: все экземпляры смонтированы автоматически');

    /* Field: реальная форма */
    await goto(page, '/showcase/#/field');
    await page.locator('#sc-demo-form button[type="submit"]').click();
    await sleep(120);
    const invalidCount = await page.locator('#sc-demo-form .ui-field[data-state="invalid"]').count();
    if (invalidCount < 2) fail(`field: пустая форма не подсветила поля (invalid=${invalidCount})`);
    else ok('field: валидация пустой формы подсвечивает поля');
    await page.fill('#sf-name', 'Марк');
    await page.fill('#sf-email', 'mark@example.com');
    await page.locator('#sf-terms').check();
    await page.fill('#sf-note', 'Первая строка заметки.\nВторая строка.\nТретья строка.\nЧетвёртая строка.');
    await page.locator('#sc-demo-form button[type="submit"]').click();
    await sleep(150);
    const formOut = await page.locator('#sf-out').textContent();
    if (!/"name":"Марк"/.test(formOut) || !/mark@example\.com/.test(formOut)) fail('field: FormData не собрана → ' + formOut);
    else ok('field: FormData собирается нативно, ошибки снимаются');
    const taH = await page.evaluate(() => document.querySelector('#sf-note').offsetHeight);
    if (taH < 100) fail(`field: textarea в форме не выросла по содержимому (${taH}px)`);
    else ok(`field: авто-рост textarea в форме (${taH}px)`);

    /* Textarea: авто-рост и счётчик */
    await goto(page, '/showcase/#/textarea');
    const h0 = await page.evaluate(() => document.querySelector('#ta-note').offsetHeight);
    await page.fill('#ta-note', 'Первая строка заметки.\nВторая строка.\nТретья строка.\nЧетвёртая строка.\nПятая строка.');
    await sleep(100);
    const h1 = await page.evaluate(() => document.querySelector('#ta-note').offsetHeight);
    const taCount = (await page.locator('[data-ta-count]').textContent()).trim();
    if (!(h1 > h0) || !/^\d+ \/ 180$/.test(taCount)) fail(`textarea: авто-рост/счётчик (${h0}→${h1}, «${taCount}»)`);
    else ok(`textarea: авто-рост ${h0}→${h1}px и счётчик «${taCount}»`);

    /* Switch: переключение и статус */
    await goto(page, '/showcase/#/switch');
    const sw0 = await page.locator('[data-switch-out]').textContent();
    await page.locator('[data-switch="paper"]').check();
    await sleep(120);
    const sw1 = await page.locator('[data-switch-out]').textContent();
    if (sw0 === sw1 || !/Тестовый режим: вкл/.test(sw1)) fail('switch: статус не обновился');
    else ok('switch: переключение меняет статус');

    /* Input: валидация email в форме подписки */
    await goto(page, '/showcase/#/input');
    const subInput = page.locator('[data-demo-sub] input[type="email"]');
    await subInput.fill('bad-email');
    await page.locator('[data-demo-sub] button[type="submit"]').click();
    await sleep(100);
    if ((await subInput.getAttribute('aria-invalid')) !== 'true') fail('input: невалидный email не помечен aria-invalid');
    else {
      await subInput.fill('mark@example.com');
      await page.locator('[data-demo-sub] button[type="submit"]').click();
      await sleep(100);
      const subOut = await page.locator('[data-sub-out]').textContent();
      if (!/mark@example\.com/.test(subOut)) fail('input: успешная подписка не отображается');
      else ok('input: валидация email и успешная отправка');
    }

    /* Checkbox: indeterminate */
    await goto(page, '/showcase/#/checkbox');
    const ind = await page.evaluate(() => document.querySelector('input[data-indeterminate]').indeterminate);
    if (!ind) fail('checkbox: indeterminate не выставлен'); else ok('checkbox: indeterminate');

    /* Radio: нативная группа */
    await goto(page, '/showcase/#/radio');
    await page.locator('input[name="rr-withdraw"][value="card"]').check();
    await sleep(80);
    if (!/Банковская карта/.test(await page.locator('[data-radio-out]').textContent())) fail('radio: статус не обновился');
    else ok('radio: группа переключается, статус обновляется');

    /* Select: кастомный список поверх нативного select */
    await goto(page, '/showcase/#/select');
    await sleep(300);
    const payWrap = page.locator('.ui-select-wrap').filter({ has: page.locator('#sel-payout') });
    const payTrigger = payWrap.locator('.ui-select__trigger');
    if ((await payWrap.getAttribute('data-enhanced')) === null) fail('select: обёртка не улучшена (нет data-enhanced)');
    await payTrigger.click();
    await sleep(200);
    const pop = page.locator('.ui-select__popup:not([hidden])');
    const optCount = await pop.locator('.ui-select__option').count();
    const expanded = await payTrigger.getAttribute('aria-expanded');
    if (!(await pop.count()) || optCount !== 4 || expanded !== 'true') fail(`select: список не открылся (popup=${await pop.count()}, options=${optCount}, expanded=${expanded})`);
    else ok(`select: кастомный список открыт (${optCount} опции, aria-expanded=true)`);
    const popBox = await pop.boundingBox();
    if (!popBox || popBox.x + popBox.width > 1440 || popBox.y + popBox.height > 1000) fail('select: список выходит за пределы вьюпорта ' + JSON.stringify(popBox));
    await pop.locator('.ui-select__option', { hasText: 'Раз в месяц' }).click();
    await sleep(180);
    const selState = await page.evaluate(() => {
      const s = document.querySelector('#sel-payout');
      const w = s.closest('.ui-select-wrap');
      return { value: s.value, label: w.querySelector('.ui-select__trigger .ui-select__value').textContent.trim(), open: !!document.querySelector('.ui-select__popup:not([hidden])'), out: document.querySelector('[data-select-out]').textContent };
    });
    if (selState.value !== 'monthly' || selState.label !== 'Раз в месяц' || selState.open || !/monthly/.test(selState.out)) fail('select: выбор опции ' + JSON.stringify(selState));
    else ok('select: выбор из списка → value "monthly", подпись триггера, событие change');
    await payTrigger.focus();
    await page.keyboard.press('ArrowDown');
    await sleep(160);
    const kbOpen = await page.evaluate(() => {
      const t = document.querySelector('#sel-payout').closest('.ui-select-wrap').querySelector('.ui-select__trigger');
      const id = t.getAttribute('aria-activedescendant');
      const el = id ? document.getElementById(id) : null;
      return { expanded: t.getAttribute('aria-expanded'), active: el ? el.textContent.trim() : null };
    });
    await page.keyboard.press('Escape');
    await sleep(140);
    const kbClosed = await page.evaluate(() => {
      const t = document.querySelector('#sel-payout').closest('.ui-select-wrap').querySelector('.ui-select__trigger');
      return { expanded: t.getAttribute('aria-expanded'), hidden: document.querySelectorAll('.ui-select__popup:not([hidden])').length === 0 };
    });
    if (kbOpen.expanded !== 'true' || !kbOpen.active || kbClosed.expanded !== 'false' || !kbClosed.hidden) fail('select: клавиатура ' + JSON.stringify({ kbOpen, kbClosed }));
    else ok(`select: клавиатура (ArrowDown открывает, активный «${kbOpen.active}», Escape закрывает)`);
    await page.locator('[data-select-set]').click();
    await sleep(140);
    const selApi = await page.evaluate(() => {
      const s = document.querySelector('#sel-payout');
      return { value: s.value, label: s.closest('.ui-select-wrap').querySelector('.ui-select__trigger .ui-select__value').textContent.trim() };
    });
    if (selApi.value !== 'threshold' || !/100/.test(selApi.label)) fail('select: внешнее изменение значения/refresh() ' + JSON.stringify(selApi));
    else ok('select: внешнее изменение значения + refresh() синхронизируют триггер');

    if (errors.length) fail('волна 1 (desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 1: консоль чистая');
    await context.close();
  }

  /* Волна 1 на мобильном: все страницы без горизонтального скролла */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    let clean = 0;
    for (const id of wave1) {
      await goto(page, '/showcase/#/' + id);
      const o = await noOverflow(page);
      if (o.overflow) fail(`showcase «${id}» 390: горизонтальный скролл (${o.sw} > ${o.iw})`);
      else clean++;
    }
    ok(`волна 1 (390): ${clean}/${wave1.length} страниц без горизонтального скролла`);
    await goto(page, '/showcase/#/button'); await shot(page, 'button-390', false);
    await goto(page, '/showcase/#/field'); await page.locator('#sc-demo-form').scrollIntoViewIfNeeded(); await shot(page, 'field-390', false);
    await goto(page, '/showcase/#/segmented'); await shot(page, 'segmented-390', false);
    if (errors.length) fail('волна 1 (390): ошибки консоли →\n    ' + errors.join('\n    '));
    await context.close();
  }

  /* ══ Волна 2: эффекты и блоки ═══════════════════════════════════════ */
  console.log('▸ Волна 2 — эффекты и блоки');
  const wave2 = ['reveal', 'odometer', 'dot-field', 'glow-chart', 'gauge', 'globe', 'liquid-glass', 'prompt-bar', 'dashboard', 'pricing'];
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    let rendered2 = 0;
    for (const id of wave2) {
      await goto(page, '/showcase/#/' + id);
      await sleep(800);
      const count = await page.locator('.sc-page-body .sc-example').count();
      if (!count) fail(`showcase «${id}»: нет примеров`); else rendered2++;
      const leaked = await page.evaluate(() => /\bundefined\b|\bNaN\b/.test(document.querySelector('.sc-page-body').innerText));
      if (leaked) fail(`showcase «${id}»: в тексте страницы undefined/NaN`);
      const o = await noOverflow(page);
      if (o.overflow) fail(`showcase «${id}» 1440: горизонтальный скролл (${o.sw} > ${o.iw})`);
    }
    ok(`showcase волны 2: ${rendered2}/${wave2.length} страниц отрисованы, переполнения и утечек нет`);

    /* Reveal */
    await goto(page, '/showcase/#/reveal');
    await sleep(1700);
    const rv = await page.evaluate(() => ({
      total: document.querySelectorAll('.ui-reveal').length,
      done: document.querySelectorAll('.ui-reveal[data-reveal-state="done"]').length,
      hidden: [...document.querySelectorAll('.ui-reveal')].filter((el) => parseFloat(getComputedStyle(el).opacity) < 0.9).length
    }));
    if (!rv.total || rv.hidden > 0 || rv.done < 1) fail('reveal: элементы не проявились ' + JSON.stringify(rv));
    else ok(`reveal: ${rv.done}/${rv.total} элементов проявились (done), скрытых нет`);
    await page.locator('[data-reveal-replay]').click();
    await sleep(60);
    const reOut = await page.evaluate(() => document.querySelectorAll('.ui-reveal[data-reveal-state="out"], .ui-reveal[data-reveal-state="in"]').length);
    await sleep(1700);
    const reDone = await page.evaluate(() => document.querySelectorAll('.ui-reveal[data-reveal-state="done"]').length);
    if (!reOut || !reDone) fail(`reveal: повторный запуск (out/in=${reOut}, done=${reDone})`);
    else ok('reveal: повторный запуск через пересоздание узлов');

    /* Odometer */
    await goto(page, '/showcase/#/odometer');
    await sleep(500);
    await page.locator('[data-odo-period="yearly"]').click();
    await sleep(1250);
    const odoP1 = await page.evaluate(() => document.querySelector('[data-odo-plan="0"] .ui-odometer__sr').textContent.trim());
    const odoP3 = await page.evaluate(() => document.querySelector('[data-odo-plan="2"] .ui-odometer__sr').textContent.replace(/\u00a0|\u202f/g, ' ').trim());
    if (!/182/.test(odoP1) || !/1 430/.test(odoP3)) fail(`odometer: цены за год (${odoP1}; ${odoP3})`);
    else ok(`odometer: цены → ${odoP1}, ${odoP3}`);
    await page.locator('[data-odo-counter]').scrollIntoViewIfNeeded();
    await sleep(1300);
    const odoV = await page.evaluate(() => Math.round(UIKit.get(document.querySelector('[data-odo-counter]'), 'odometer').value));
    if (odoV !== 4820316) fail('odometer: count-up (data-animate) не дошёл до 4820316 (' + odoV + ')');
    else ok('odometer: count-up при появлении (data-animate) → 4 820 316');
    await page.locator('[data-odo-delta="250000"]').click();
    await sleep(900);
    const odoV2 = await page.evaluate(() => Math.round(UIKit.get(document.querySelector('[data-odo-counter]'), 'odometer').value));
    if (odoV2 !== 5070316) fail('odometer: API set(+250000) → ' + odoV2); else ok('odometer: API set() и форматирование');
    await page.locator('[data-odo-dec-toggle]').click();
    await sleep(950);
    const odoDec = await page.evaluate(() => document.querySelector('[data-odo-dec] .ui-odometer__sr').textContent.replace(/\u00a0|\u202f/g, ' ').trim());
    if (!/99[.,]6%/.test(odoDec)) fail('odometer: дробная часть → ' + odoDec); else ok('odometer: дробная часть и суффикс → ' + odoDec);

    /* GlowChart */
    await goto(page, '/showcase/#/glow-chart');
    await sleep(1500);
    const cBox = await page.locator('[data-chart-main]').boundingBox();
    await page.mouse.move(cBox.x + cBox.width * 0.55, cBox.y + cBox.height * 0.5);
    await sleep(180);
    const tip1 = await page.evaluate(() => { const t = document.querySelector('[data-chart-main] .ui-chart__tip'); return { on: t.classList.contains('is-on'), text: t.textContent }; });
    if (!tip1.on || !/%/.test(tip1.text)) fail('glow-chart: тултип не появился (' + JSON.stringify(tip1) + ')');
    else ok('glow-chart: тултип при наведении → ' + tip1.text);
    const cd0 = await page.locator('[data-chart-main] .ui-chart__line').getAttribute('d');
    await page.locator('[data-chart-shuffle]').click();
    await sleep(950);
    const cd1 = await page.locator('[data-chart-main] .ui-chart__line').getAttribute('d');
    if (cd0 === cd1) fail('glow-chart: setValues не изменил линию'); else ok('glow-chart: setValues анимирует линию');
    await page.locator('[data-chart-money]').scrollIntoViewIfNeeded();
    await sleep(1400);
    const mBox = await page.locator('[data-chart-money]').boundingBox();
    await page.mouse.move(mBox.x + mBox.width * 0.5, mBox.y + mBox.height * 0.5);
    await sleep(180);
    const tip2 = await page.evaluate(() => document.querySelector('[data-chart-money] .ui-chart__tip').textContent);
    if (!/^\$/.test(tip2)) fail('glow-chart: свой formatter не применился («' + tip2 + '»)'); else ok('glow-chart: свой formatter → ' + tip2);

    /* Gauge */
    await goto(page, '/showcase/#/gauge');
    await sleep(1400);
    const gaugeCenter = () => page.evaluate(() => parseInt((document.querySelector('[data-gauge-main] .ui-gauge__value').textContent || '').replace(/[^\d-]/g, ''), 10));
    const gBefore = await gaugeCenter();
    await page.locator('[data-gauge-set="73"]').click();
    await sleep(90);
    const gMid = await gaugeCenter();
    if (!(gMid > gBefore && gMid < 73)) fail(`gauge: set(73) должен анимироваться (до=${gBefore}, через 90ms=${gMid})`);
    else ok(`gauge: set(73) анимируется (${gBefore}% → ${gMid}% → …)`);
    await sleep(800);
    let gout = await page.locator('[data-gauge-out]').textContent();
    const gFinal = await gaugeCenter();
    if (!/"percent":73/.test(gout) || gFinal !== 73) fail('gauge: API set(73) → ' + gout + ' / ' + gFinal); else ok('gauge: API set(73) дошёл до 73%, событие ui:gauge:change');
    await page.locator('[data-gauge-set="25"]').click();
    await sleep(800);
    const g25 = await gaugeCenter();
    await page.locator('[data-gauge-set="73"]').click();
    await sleep(90);
    const gMid2 = await gaugeCenter();
    const gAnim = await page.evaluate(() => {
      const r = document.querySelector('[data-gauge-main]');
      const head = [...r.querySelectorAll('.ui-gauge__tick.is-head')];
      return {
        halo: parseFloat(r.querySelector('.ui-gauge__knob-halo').getAttribute('r')),
        head: head.map((t) => parseFloat(t.getAttribute('opacity') || '1')),
        on: r.querySelectorAll('.ui-gauge__tick.is-on').length
      };
    });
    await sleep(850);
    const g73 = await gaugeCenter();
    if (g25 !== 25) fail('gauge: API 25% → ' + g25);
    else if (!(gMid2 > 25 && gMid2 < 73) || g73 !== 73) fail(`gauge: переход API 25% → 73% должен анимироваться (через 90ms=${gMid2}, итог=${g73})`);
    else if (!(gAnim.halo > 11.5) || gAnim.head.length < 3 || gAnim.head[0] >= gAnim.head[gAnim.head.length - 1]) fail('gauge: шлейф/растяжение ореола при движении ' + JSON.stringify(gAnim));
    else ok(`gauge: API 25% → 73% анимируется (25% → ${gMid2}% → 73%), шлейф из ${gAnim.head.length} делений, ореол r=${gAnim.halo.toFixed(1)}`);
    const gSvg = page.locator('[data-gauge-main] .ui-gauge__svg');
    await gSvg.focus();
    await page.keyboard.press('End');
    await sleep(120);
    const gMidEnd = await gaugeCenter();
    await sleep(380);
    const gEndVal = await gaugeCenter();
    gout = await page.locator('[data-gauge-out]').textContent();
    if (!(gMidEnd < 100) || gEndVal !== 100 || !/"percent":100/.test(gout)) fail(`gauge: End должен плавно идти к 100 (через 120ms=${gMidEnd}, итог=${gEndVal})`);
    else ok('gauge: клавиатура End анимируется (… → 100%), role=slider');
    await page.keyboard.press('Home');
    await sleep(450);
    const gHome = await gaugeCenter();
    if (gHome !== 0) fail('gauge: Home не обнулил значение (' + gHome + ')'); else ok('gauge: Home → 0%');
    const gBox = await gSvg.boundingBox();
    await page.mouse.move(gBox.x + gBox.width / 2, gBox.y + 6);
    await page.mouse.down();
    await page.mouse.move(gBox.x + gBox.width - 8, gBox.y + gBox.height / 2, { steps: 6 });
    await page.mouse.up();
    await sleep(150);
    gout = await page.locator('[data-gauge-out]').textContent();
    const gPct = parseInt((gout.match(/"percent":(\d+)/) || [])[1] || '-1', 10);
    if (gPct < 15 || gPct > 38) fail('gauge: перетаскивание (ожидалось ~25%) → ' + gout); else ok('gauge: перетаскивание маркера → ' + gPct + '%');

    /* Globe */
    await goto(page, '/showcase/#/globe');
    await sleep(1400);
    const hashOf = () => page.evaluate(() => {
      const c = document.querySelector('[data-globe-main] canvas');
      const d = c.toDataURL();
      let h = 0; for (let i = 0; i < d.length; i += 7) h = (h * 31 + d.charCodeAt(i)) | 0;
      return h;
    });
    const gh0 = await hashOf();
    const glBox = await page.locator('[data-globe-main] canvas').boundingBox();
    await page.mouse.move(glBox.x + glBox.width / 2, glBox.y + glBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(glBox.x + glBox.width / 2 + 90, glBox.y + glBox.height / 2, { steps: 8 });
    await sleep(250);
    await page.mouse.up();
    await sleep(120);
    const gh1 = await hashOf();
    if (gh0 === gh1) fail('globe: вращение не изменило canvas'); else ok('globe: перетаскивание вращает глобус (canvas меняется)');

    /* LiquidGlass */
    await goto(page, '/showcase/#/liquid-glass');
    await sleep(1300);
    const lg = await page.evaluate(() => {
      const el = document.querySelector('[data-lg-webgl]');
      const api = UIKit.get(el, 'liquid-glass');
      const css = document.querySelector('[data-webgl="false"]');
      return { mode: api && api.mode, glass: el.getAttribute('data-glass'), canvases: el.querySelectorAll('canvas').length, cssGlass: css.getAttribute('data-glass'), label: document.querySelector('[data-lg-mode]').textContent };
    });
    if (lg.glass !== 'webgl' || lg.canvases !== 1 || lg.cssGlass !== 'css') fail('liquid-glass: режимы/фолбэк ' + JSON.stringify(lg));
    else ok('liquid-glass: WebGL2-шейдер активен, CSS-фолбэк рядом (' + lg.label + ')');

    /* PromptBar + PlanCard */
    await goto(page, '/showcase/#/prompt-bar');
    await sleep(900);
    const pForm = page.locator('[data-prompt-demo]');
    await pForm.locator('[data-prompt-input]').fill('Покажи портфель за месяц');
    const pGeom = await page.evaluate(() => {
      const form = document.querySelector('[data-prompt-demo]');
      const bar = form.querySelector('.ui-prompt__bar');
      const br = bar.getBoundingClientRect();
      const btns = [...bar.querySelectorAll('.ui-prompt__icon-btn, .ui-prompt__send')].map((b) => { const r = b.getBoundingClientRect(); return { w: +r.width.toFixed(1), h: +r.height.toFixed(1), cy: +(r.top + r.height / 2).toFixed(1) }; });
      const ta = form.querySelector('[data-prompt-input]');
      return { barH: +br.height.toFixed(1), barCy: +(br.top + br.height / 2).toFixed(1), btns, outline: getComputedStyle(ta).outlineStyle, focused: document.activeElement === ta };
    });
    const badGeom = pGeom.btns.some((b) => Math.abs(b.w - 44) > 0.6 || Math.abs(b.h - 44) > 0.6 || Math.abs(b.cy - pGeom.barCy) > 1.2);
    if (pGeom.outline !== 'none' || !pGeom.focused || badGeom) fail('prompt-bar: геометрия/фокус поля ' + JSON.stringify(pGeom));
    else ok(`prompt-bar: фокус без прямоугольной обводки, кнопки 44×44 по центру бара (h=${pGeom.barH})`);
    await page.keyboard.press('Enter');
    await sleep(350);
    let pst = await pForm.getAttribute('data-state');
    const planOpen = await pForm.locator('.ui-plan-card[data-open="true"]').count();
    const planRows = await pForm.locator('.ui-plan-card__row').count();
    if (pst !== 'sending' || !planOpen || planRows !== 3) fail(`prompt-bar: отправка (state=${pst}, planOpen=${planOpen}, rows=${planRows})`);
    else ok('prompt-bar: Enter отправляет, PlanCard появляется с 3 шагами');
    await sleep(1550);
    pst = await pForm.getAttribute('data-state');
    let pout = await page.locator('[data-prompt-out]').textContent();
    if (pst !== 'idle' || !/Готово/.test(pout)) fail(`prompt-bar: завершение (state=${pst})`); else ok('prompt-bar: setBusy(false) → idle, ответ в логе');
    await pForm.locator('[data-prompt-action="mic"]').click();
    await sleep(1250);
    const recState = await pForm.getAttribute('data-state');
    const recTime = await pForm.locator('[data-prompt-rec-time]').textContent();
    await pForm.locator('[data-prompt-action="mic"]').click();
    await sleep(220);
    const taVal = await pForm.locator('[data-prompt-input]').inputValue();
    const recState2 = await pForm.getAttribute('data-state');
    if (recState !== 'recording' || recTime === '0:00' || recState2 !== 'idle' || taVal !== 'Покажи портфель за месяц') fail(`prompt-bar: запись (state=${recState}/${recState2}, time=${recTime}, value=«${taVal}»)`);
    else ok(`prompt-bar: симуляция записи (таймер ${recTime}), data-transcript подставлен`);
    await pForm.locator('[data-prompt-action="attach"]').click();
    await sleep(100);
    pout = await page.locator('[data-prompt-out]').textContent();
    if (!/attach/.test(pout)) fail('prompt-bar: событие attach не дошло'); else ok('prompt-bar: ui:prompt-bar:attach');

    /* Dashboard */
    await goto(page, '/showcase/#/dashboard');
    await sleep(500);
    const dashEl = page.locator('[data-dash-demo]');
    const layoutD = await dashEl.getAttribute('data-layout');
    if (layoutD !== 'fit') fail('dashboard: ожидался режим fit при контейнере ~1000px, получено ' + layoutD);
    await sleep(3200);
    const dashVals = await page.evaluate(() => {
      const r = document.querySelector('[data-dash-demo]');
      const q = (s) => r.querySelector(s);
      return { tvl: q('[data-d="tvlN"]').textContent, hp: q('[data-d="hp"]').textContent, apy: q('[data-d="apy"]').textContent, rw: q('[data-d="rw"]').textContent, cards: [...r.querySelectorAll('.ui-dashboard__card')].map((c) => parseFloat(getComputedStyle(c).opacity)), chartPath: !!q('[data-d="chart"] path') };
    });
    const normSp = (s) => String(s).replace(/[\u00a0\u202f]/g, ' ');
    if (normSp(dashVals.tvl) !== '$4 820 316' || dashVals.hp !== '98,2%' || dashVals.apy !== '8,3%' || dashVals.cards.some((o) => o < 0.95) || !dashVals.chartPath) fail('dashboard: финальные значения ' + JSON.stringify(dashVals));
    else ok(`dashboard: финальные значения (${dashVals.tvl}, ${dashVals.hp}, APY ${dashVals.apy}), карточки видимы`);
    await dashEl.locator('[data-d="per"] button').nth(2).click();
    await sleep(950);
    let dout = await page.locator('[data-dash-out]').textContent();
    if (!/"index":2/.test(dout)) fail('dashboard: период 30Д → ' + dout); else ok('dashboard: период 30Д, событие ui:dashboard:period');
    await dashEl.locator('[data-d="navs"] button').nth(1).click();
    await sleep(200);
    dout = await page.locator('[data-dash-out]').textContent();
    if (!/Ликвидность/.test(dout)) fail('dashboard: nav → ' + dout); else ok('dashboard: вкладка навигации, событие ui:dashboard:nav');
    await page.locator('[data-dash-highlight="stake"]').scrollIntoViewIfNeeded();
    await page.locator('[data-dash-highlight="stake"]').click();
    await sleep(150);
    const hl = await page.evaluate(() => document.querySelector('[data-dash-demo] [data-d="cE"]').classList.contains('is-hl'));
    if (!hl) fail('dashboard: highlight("stake") не подсветил карточку'); else ok('dashboard: API highlight("stake")');
    await dashEl.locator('[data-d="gauge"] .ui-gauge__svg').focus();
    await page.keyboard.press('End');
    await sleep(700);
    const apyEnd = await dashEl.locator('[data-d="apy"]').textContent();
    dout = await page.locator('[data-dash-out]').textContent();
    if (!/9,8%/.test(apyEnd) || !/"percent":100/.test(dout)) fail(`dashboard: Gauge→APY (apy=${apyEnd}, out=${dout})`);
    else ok('dashboard: Gauge (End=100%) пересчитывает APY → 9,8%');
    await dashEl.scrollIntoViewIfNeeded();
    await sleep(150);
    const chBox = await dashEl.locator('[data-d="chart"]').boundingBox();
    await page.mouse.move(chBox.x + chBox.width * 0.5, chBox.y + chBox.height * 0.5);
    await sleep(280);
    const chartHasTip = await dashEl.locator('[data-d="chart"] g text').count();
    if (!chartHasTip) fail('dashboard: тултип графика не появился'); else ok('dashboard: тултип графика при наведении');

    /* Pricing */
    await goto(page, '/showcase/#/pricing');
    await sleep(1900);
    const pricingEl = page.locator('[data-pricing-demo]');
    const pInfo = await page.evaluate(() => {
      const r = document.querySelector('[data-pricing-demo]');
      const bg = r.querySelector('[data-ui-dot-field]');
      const api = UIKit.get(bg, 'dot-field');
      return { cards: r.querySelectorAll('.ui-pricing__card').length, revealed: r.querySelectorAll('.ui-pricing__card[data-reveal-state="done"]').length, price0: r.querySelector('.ui-odometer__sr').textContent.trim(), zones: api && api.getZones ? api.getZones().length : -1 };
    });
    if (pInfo.cards !== 3 || pInfo.price0 !== '$19' || pInfo.zones < 3) fail('pricing: начальное состояние ' + JSON.stringify(pInfo));
    else ok(`pricing: 3 карточки, ${pInfo.price0}, зон подсветки ${pInfo.zones}, проявилось ${pInfo.revealed}/3`);
    await pricingEl.locator('.ui-segmented__item').nth(1).click();
    await sleep(1200);
    const afterP = await page.evaluate(() => {
      const r = document.querySelector('[data-pricing-demo]');
      return { period: r.getAttribute('data-period'), p0: r.querySelector('.ui-odometer__sr').textContent.trim(), p2: r.querySelectorAll('.ui-odometer__sr')[2].textContent.replace(/\u00a0|\u202f/g, ' ').trim(), sub: parseFloat(getComputedStyle(r.querySelector('.ui-pricing__sub--y')).opacity) };
    });
    const pd = await page.locator('[data-pricing-out]').textContent();
    if (afterP.period !== 'yearly' || !/182/.test(afterP.p0) || !/1 430/.test(afterP.p2) || afterP.sub < 0.9 || !/"period":"yearly"/.test(pd)) fail('pricing: период ' + JSON.stringify(afterP) + ' / ' + pd);
    else ok(`pricing: за год → ${afterP.p0}, ${afterP.p2}; подписи и событие`);
    await pricingEl.locator('.ui-pricing__cta').nth(1).click();
    await sleep(150);
    const sel = await page.evaluate(() => {
      const r = document.querySelector('[data-pricing-demo]');
      const c = r.querySelectorAll('.ui-pricing__card')[1];
      const b = c.querySelector('.ui-pricing__cta');
      return { card: c.getAttribute('data-selected'), pressed: b.getAttribute('aria-pressed'), text: b.textContent.trim() };
    });
    const psel = await page.locator('[data-pricing-out]').textContent();
    if (sel.card !== 'true' || sel.pressed !== 'true' || sel.text !== 'Выбран' || !/"plan":"Про"/.test(psel)) fail('pricing: выбор тарифа ' + JSON.stringify(sel) + ' / ' + psel);
    else ok('pricing: выбор тарифа → data-selected, aria-pressed, ui:pricing:select');
    await shot(page, 'w2-pricing-1440', false);

    if (errors.length) fail('волна 2 (desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 2: консоль чистая');
    await context.close();
  }

  /* Волна 2 на мобильном 390 */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    let clean2 = 0;
    for (const id of wave2) {
      await goto(page, '/showcase/#/' + id);
      await sleep(600);
      const o = await noOverflow(page);
      if (o.overflow) fail(`showcase «${id}» 390: горизонтальный скролл (${o.sw} > ${o.iw})`); else clean2++;
    }
    ok(`волна 2 (390): ${clean2}/${wave2.length} страниц без горизонтального скролла`);
    await goto(page, '/showcase/#/dashboard');
    await sleep(800);
    const dl = await page.evaluate(() => {
      const r = document.querySelector('[data-dash-demo]');
      return { layout: r.getAttribute('data-layout'), cw: r.querySelector('.ui-dashboard__canvas').clientWidth, hint: getComputedStyle(r.querySelector('.ui-dashboard__hint')).display };
    });
    if (dl.layout !== 'scroll' || dl.cw !== 1440 || dl.hint === 'none') fail('dashboard 390: ожидался внутренний скролл ' + JSON.stringify(dl));
    else ok('dashboard 390: режим scroll, канвас 1440px, подсказка видна');
    await page.locator('[data-dash-highlight="route"]').scrollIntoViewIfNeeded();
    await page.locator('[data-dash-highlight="route"]').click();
    await sleep(800);
    const sl = await page.evaluate(() => Math.round(document.querySelector('[data-dash-demo] .ui-dashboard__viewport').scrollLeft));
    if (!(sl > 50)) fail('dashboard 390: highlight("route") не прокрутил (scrollLeft=' + sl + ')'); else ok('dashboard 390: highlight прокручивает к зоне (scrollLeft=' + sl + ')');
    await goto(page, '/showcase/#/pricing');
    await sleep(800);
    const cols = await page.evaluate(() => getComputedStyle(document.querySelector('[data-pricing-demo] .ui-pricing__grid')).gridTemplateColumns.split(' ').length);
    if (cols !== 1) fail('pricing 390: ожидалась 1 колонка, получено ' + cols); else ok('pricing 390: одна колонка (container query)');
    await shot(page, 'w2-dashboard-390');
    if (errors.length) fail('волна 2 (390): ошибки консоли →\n    ' + errors.join('\n    '));
    await context.close();
  }

  /* Волна 2: prefers-reduced-motion */
  console.log('▸ Волна 2 — prefers-reduced-motion');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 }, { reducedMotion: 'reduce' });
    await goto(page, '/showcase/#/pricing');
    await sleep(600);
    const r1 = await page.evaluate(() => ({ revealed: document.querySelectorAll('[data-ui-reveal][data-reveal-state]').length, price: document.querySelector('.ui-odometer__sr').textContent.trim() }));
    await page.locator('[data-pricing-demo] .ui-segmented__item').nth(1).click();
    await sleep(150);
    const r2 = await page.evaluate(() => ({ price: document.querySelector('.ui-odometer__sr').textContent.trim(), running: document.getAnimations().filter((a) => a.playState === 'running').length }));
    if (r1.revealed !== 0 || r2.price !== '$182' || r2.running > 0) fail('reduced pricing: ' + JSON.stringify({ r1, r2 }));
    else ok('reduced: Reveal не скрывает, цена мгновенно $182, анимаций нет');
    await goto(page, '/showcase/#/dashboard');
    await sleep(1300);
    const rd = await page.evaluate(() => {
      const r = document.querySelector('[data-dash-demo]');
      return { tvl: r.querySelector('[data-d="tvlN"]').textContent, op: parseFloat(getComputedStyle(r.querySelector('[data-d="cA"]')).opacity), path: !!r.querySelector('[data-d="chart"] path'), apy: r.querySelector('[data-d="apy"]').textContent };
    });
    if (String(rd.tvl).replace(/[\u00a0\u202f]/g, ' ') !== '$4 820 316' || rd.op < 0.95 || !rd.path || rd.apy !== '8,3%') fail('reduced dashboard: ' + JSON.stringify(rd));
    else ok('reduced: dashboard сразу в финальном состоянии');
    if (errors.length) fail('reduced волна 2: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('reduced волна 2: консоль чистая');
    await context.close();
  }

  /* ══ Волна 3: сквозное демо «Halo» ══════════════════════════════════ */
  console.log('▸ Волна 3 — демо «Halo» (сквозной сценарий)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    const norm = (s) => String(s).replace(/[\u00a0\u202f]/g, ' ').trim();
    await goto(page, '/demo/');
    await sleep(900);
    const boot = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return {
        prompt: !!UIKit.get(q('#dm-prompt'), 'prompt-bar'),
        dash: !!UIKit.get(q('[data-dm-dashboard]'), 'dashboard'),
        pricing: !!UIKit.get(q('[data-dm-pricing]'), 'pricing'),
        layout: q('[data-dm-dashboard]').getAttribute('data-layout'),
        odometers: [...q('[data-dm-pricing]').querySelectorAll('.ui-odometer')].filter((o) => !!UIKit.get(o, 'odometer')).length,
        cards: q('[data-dm-pricing]').querySelectorAll('.ui-pricing__card').length,
        h1: q('#dm-title').textContent
      };
    });
    if (!boot.prompt || !boot.dash || !boot.pricing) fail('demo: блоки не смонтированы ' + JSON.stringify(boot));
    else if (boot.layout !== 'fit' || boot.odometers !== 3 || boot.cards !== 3) fail('demo: стартовое состояние ' + JSON.stringify(boot));
    else ok(`demo: PromptBar + Dashboard (fit) + Pricing (3 карточки, 3 одометра), H1 «${boot.h1}»`);
    const o0 = await noOverflow(page);
    if (o0.overflow) fail(`demo 1440: горизонтальный скролл (${o0.sw})`);

    /* 1) чип «Где сейчас лучший APY?» → план → ответ → подсветка пулов */
    await page.locator('.dm-chip').nth(1).click();
    await sleep(450);
    const d1 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return { state: q('#dm-prompt').getAttribute('data-state'), planOpen: !!q('.ui-plan-card[data-open="true"]'), planRows: document.querySelectorAll('.ui-plan-card__row').length, chipsDisabled: [...document.querySelectorAll('.dm-chip')].every((c) => c.disabled), title: (q('.ui-plan-card__title') || {}).textContent || '' };
    });
    if (d1.state !== 'sending' || !d1.planOpen || d1.planRows !== 3 || !d1.chipsDisabled || !/APY/.test(d1.title)) fail('demo: шаг «план» ' + JSON.stringify(d1));
    else ok('demo: чип → PlanCard (3 шага), состояние sending, чипы заблокированы');
    await sleep(2200);
    await sleep(3200);
    const d2 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return { state: q('#dm-prompt').getAttribute('data-state'), planHidden: q('.ui-plan-card').hidden, chipsEnabled: [...document.querySelectorAll('.dm-chip')].every((c) => !c.disabled), answer: q('[data-dm-answer-text]').textContent, live: q('[data-dm-answer]').classList.contains('is-live'), hlPools: q('[data-dm-dashboard] [data-d="cD"]').classList.contains('is-hl'), apy: q('[data-insight="apy"]').textContent, hp: q('[data-dm-dashboard] [data-d="hp"]').textContent, tvl: q('[data-dm-dashboard] [data-d="tvlN"]').textContent };
    });
    if (d2.state !== 'idle' || !d2.planHidden || !d2.chipsEnabled || !/APY/.test(d2.answer) || !d2.live || !d2.hlPools || d2.apy !== '7,4%' || norm(d2.tvl) !== '$4 820 316' || d2.hp !== '98,2%') fail('demo: шаг «ответ APY» ' + JSON.stringify(d2));
    else ok('demo: ответ про APY, подсветка пулов, инсайт 7,4%, дашборд в финале ($4 820 316, 98,2%)');

    /* 2) свободный ввод → период 30Д + инсайты */
    const inp = page.locator('#dm-prompt [data-prompt-input]');
    await inp.fill('Покажи портфель за месяц');
    await page.keyboard.press('Enter');
    await sleep(450);
    const d3 = await page.evaluate(() => ({ state: document.querySelector('#dm-prompt').getAttribute('data-state'), title: (document.querySelector('.ui-plan-card__title') || {}).textContent || '' }));
    if (d3.state !== 'sending' || !/Покажи портфель за месяц/.test(d3.title)) fail('demo: ввод с клавиатуры ' + JSON.stringify(d3));
    else ok('demo: Enter в поле → план с текстом запроса');
    await sleep(2300);
    await sleep(3300);
    const d4 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return { answer: q('[data-dm-answer-text]').textContent, ret: q('[data-insight="return"]').textContent, pool: q('[data-insight="pool"]').textContent, apy: q('[data-insight="apy"]').textContent, hlChart: q('[data-dm-dashboard] [data-d="cA"]').classList.contains('is-hl'), tvl: q('[data-dm-dashboard] [data-d="tvlN"]').textContent, per: [...q('[data-dm-dashboard] [data-d="per"]').querySelectorAll('button')].map((b) => b.getAttribute('aria-selected')), state: q('#dm-prompt').getAttribute('data-state'), inputVal: q('#dm-prompt [data-prompt-input]').value };
    });
    if (!/21,4%/.test(d4.answer) || d4.ret !== '+21,4%' || d4.pool !== 'Nova · $2,9 млн' || d4.apy !== '8,1%' || !d4.hlChart || norm(d4.tvl) !== '$5 412 880' || d4.per.join() !== 'false,false,true,false' || d4.state !== 'idle' || d4.inputVal !== '') fail('demo: шаг «30 дней» ' + JSON.stringify(d4));
    else ok('demo: «за месяц» → период 30Д, подсветка графика, инсайты +21,4% / Nova $2,9 млн / 8,1%, поле очищено');

    /* 3) voice-симуляция: микрофон → таймер → текст из data-transcript */
    await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(350);
    const micBtn = page.locator('#dm-prompt [data-prompt-action="mic"]');
    await micBtn.click();
    await sleep(1200);
    const d5 = await page.evaluate(() => ({ state: document.querySelector('#dm-prompt').getAttribute('data-state'), time: document.querySelector('#dm-prompt [data-prompt-rec-time]').textContent }));
    await micBtn.click();
    await sleep(250);
    const d6 = await page.evaluate(() => ({ state: document.querySelector('#dm-prompt').getAttribute('data-state'), val: document.querySelector('#dm-prompt [data-prompt-input]').value }));
    if (d5.state !== 'recording' || d5.time === '0:00' || d6.state !== 'idle' || d6.val !== 'Покажи портфель за месяц') fail('demo: запись голоса ' + JSON.stringify({ d5, d6 }));
    else ok(`demo: симуляция записи (таймер ${d5.time}) → подставлен текст из data-transcript`);
    await inp.fill('');
    await sleep(50);

    /* 3b) fallback-интент */
    await inp.fill('Расскажи что-нибудь интересное');
    await page.keyboard.press('Enter');
    await sleep(1900);
    const d7 = await page.evaluate(() => ({ answer: document.querySelector('[data-dm-answer-text]').textContent, ret: document.querySelector('[data-insight="return"]').textContent }));
    if (!/сводка по портфелю за неделю/.test(d7.answer) || d7.ret !== '+12,6%') fail('demo: fallback-интент ' + JSON.stringify(d7));
    else ok('demo: неизвестный запрос → понятная сводка за неделю (fallback)');
    await sleep(3300);

    /* 4) ручной клик периода в дашборде → инсайты и ответ следуют */
    await page.locator('[data-dm-dashboard] [data-d="per"] button').nth(0).click();
    await sleep(950);
    const d8 = await page.evaluate(() => ({ answer: document.querySelector('[data-dm-answer-text]').textContent, ret: document.querySelector('[data-insight="return"]').textContent, apy: document.querySelector('[data-insight="apy"]').textContent }));
    if (!/Период: 24 часа/.test(d8.answer) || d8.ret !== '+1,8%' || d8.apy !== '7,1%') fail('demo: ручной период ' + JSON.stringify(d8));
    else ok('demo: ручной клик 24Ч → инсайты +1,8% / 7,1% и ответ обновились');

    /* 5) Gauge в дашборде: End → APY 9,8% */
    await page.locator('[data-dm-dashboard] [data-d="gauge"] .ui-gauge__svg').focus();
    await page.keyboard.press('End');
    await sleep(700);
    const d9 = await page.evaluate(() => ({ apy: document.querySelector('[data-dm-dashboard] [data-d="apy"]').textContent, rw: document.querySelector('[data-dm-dashboard] [data-d="rw"]').textContent }));
    if (d9.apy !== '9,8%' || norm(d9.rw) !== '$31 760') fail('demo: Gauge→APY ' + JSON.stringify(d9));
    else ok(`demo: шкала стейкинга (End=100%) → APY ${d9.apy}, награды ${norm(d9.rw)}`);

    /* 6) тарифы: год → цены, выбор → тост */
    await page.locator('#pricing').scrollIntoViewIfNeeded();
    await sleep(1500);
    await page.locator('[data-dm-pricing] .ui-segmented__item').nth(1).click();
    await sleep(1200);
    const prices = await page.evaluate(() => [...document.querySelectorAll('[data-dm-pricing] .ui-odometer__sr')].map((o) => o.textContent));
    if (!/182/.test(norm(prices[0])) || !/374/.test(norm(prices[1])) || !/1 430/.test(norm(prices[2]))) fail('demo: цены за год ' + JSON.stringify(prices));
    else ok('demo: переключатель «За год» → одометры $182 / $374 / $1 430');
    await page.locator('[data-dm-pricing] .ui-pricing__cta').nth(1).click();
    await sleep(350);
    const d10 = await page.evaluate(() => { const t = document.querySelector('.ui-toast'); return { toast: t ? t.textContent.replace(/\s+/g, ' ').trim() : '', on: !!(t && t.getAttribute('data-open') === 'true'), tone: t ? t.getAttribute('data-tone') : '', role: t ? t.getAttribute('role') : '', selected: document.querySelectorAll('[data-dm-pricing] .ui-pricing__card')[1].getAttribute('data-selected'), text: document.querySelectorAll('[data-dm-pricing] .ui-pricing__cta')[1].textContent.trim() }; });
    if (!d10.on || d10.tone !== 'success' || d10.role !== 'status' || !/Про/.test(d10.toast) || !/374/.test(d10.toast) || !/за год/i.test(d10.toast) || d10.selected !== 'true' || d10.text !== 'Выбран') fail('demo: выбор тарифа ' + JSON.stringify(d10));
    else ok(`demo: выбор «Про» → ui-toast «${d10.toast}»`);
    await page.evaluate(() => UIKit.toast.closeAll());
    await sleep(320);

    /* 6b) догфудинг: Modal (детали маршрута), вложенная CommandPalette и inert-фон */
    await page.locator('[data-modal-open="dm-route-modal"]').first().click();
    await sleep(420);
    const d11 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const m = q('#dm-route-modal'); const p = m.querySelector('.ui-modal__panel');
      return {
        open: m.getAttribute('data-open'), hidden: m.hidden, focusIn: p.contains(document.activeElement),
        modalInert: m.hasAttribute('inert'), mainInert: q('main').hasAttribute('inert'), headerInert: q('.ui-header').hasAttribute('inert'), footerInert: q('footer').hasAttribute('inert'),
        locks: UIKit.overlays.scrollLocks, layers: UIKit.overlays.inertLayers, steps: m.querySelectorAll('.ui-steps__item').length
      };
    });
    await page.keyboard.press('Control+k');
    await sleep(420);
    const d12 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const pal = q('[data-ui-command-palette]'); const modal = q('#dm-route-modal');
      return {
        paletteOpen: pal.getAttribute('data-open'), paletteHidden: pal.hidden, paletteInert: pal.hasAttribute('inert'),
        modalInert: modal.hasAttribute('inert'), mainInert: q('main').hasAttribute('inert'),
        focusInput: document.activeElement === q('[data-cmd-input]'), locks: UIKit.overlays.scrollLocks, layers: UIKit.overlays.inertLayers
      };
    });
    await page.keyboard.press('Escape');
    await sleep(420);
    const d13 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const pal = q('[data-ui-command-palette]'); const modal = q('#dm-route-modal');
      return {
        paletteHidden: pal.hidden, modalInert: modal.hasAttribute('inert'), mainInert: q('main').hasAttribute('inert'),
        focusInModal: modal.querySelector('.ui-modal__panel').contains(document.activeElement),
        locks: UIKit.overlays.scrollLocks, layers: UIKit.overlays.inertLayers
      };
    });
    await page.keyboard.press('Escape');
    await sleep(440);
    const d14 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return {
        hidden: q('#dm-route-modal').hidden, mainInert: q('main').hasAttribute('inert'), headerInert: q('.ui-header').hasAttribute('inert'), footerInert: q('footer').hasAttribute('inert'),
        locks: UIKit.overlays.scrollLocks, layers: UIKit.overlays.inertLayers,
        focusBack: document.activeElement === q('[data-modal-open="dm-route-modal"]')
      };
    });
    if (!d11.open || d11.hidden || !d11.focusIn || d11.modalInert || !d11.mainInert || !d11.headerInert || !d11.footerInert || d11.locks !== 1 || d11.layers !== 1 || d11.steps !== 3 ||
        d12.paletteOpen !== 'true' || d12.paletteHidden || d12.paletteInert || !d12.modalInert || !d12.mainInert || !d12.focusInput || d12.locks !== 2 || d12.layers !== 2 ||
        !d13.paletteHidden || d13.modalInert || !d13.mainInert || !d13.focusInModal || d13.locks !== 1 || d13.layers !== 1 ||
        !d14.hidden || d14.mainInert || d14.headerInert || d14.footerInert || d14.locks !== 0 || d14.layers !== 0 || !d14.focusBack) fail('demo: modal/вложенная палитра/inert ' + JSON.stringify({ d11, d12, d13, d14 }));
    else ok('demo: Modal «Маршрут NOVA → USDX» (3 шага, inert-фон main/header/footer, inertLayers=1); Ctrl+K поверх модалки — палитра активна, модалка inert, locks=2; Esc снимает верхний слой и возвращает фокус');

    /* 6c) CommandPalette из шапки → команда «Открыть уведомления» → Drawer → тост */
    await page.locator('.ui-header [data-cmd-open]').click();
    await sleep(420);
    const d15 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const pal = q('[data-ui-command-palette]');
      return {
        open: pal.getAttribute('data-open'), hidden: pal.hidden, focusInput: document.activeElement === q('[data-cmd-input]'),
        items: pal.querySelectorAll('.ui-cmd__item').length, groups: pal.querySelectorAll('.ui-cmd__group').length,
        active: (pal.querySelector('.ui-cmd__item.is-active .ui-cmd__label') || {}).textContent || '',
        paletteInert: pal.hasAttribute('inert'), mainInert: q('main').hasAttribute('inert'),
        locks: UIKit.overlays.scrollLocks, layers: UIKit.overlays.inertLayers
      };
    });
    await page.keyboard.type('уведом');
    await sleep(180);
    const d15f = await page.evaluate(() => [...document.querySelectorAll('.ui-cmd__item .ui-cmd__label')].map((x) => x.textContent));
    await page.keyboard.press('Enter');
    await sleep(480);
    const d16 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const dr = q('#dm-notifications'); const pal = q('[data-ui-command-palette]');
      return {
        paletteHidden: pal.hidden, drawerOpen: dr.getAttribute('data-open'), drawerHidden: dr.hidden, drawerInert: dr.hasAttribute('inert'),
        mainInert: q('main').hasAttribute('inert'), headerInert: q('.ui-header').hasAttribute('inert'), footerInert: q('footer').hasAttribute('inert'),
        focusIn: dr.querySelector('.ui-drawer__panel').contains(document.activeElement),
        alerts: dr.querySelectorAll('.ui-alert').length, locks: UIKit.overlays.scrollLocks, layers: UIKit.overlays.inertLayers
      };
    });
    await page.locator('[data-dm-notify-read]').click();
    await sleep(460);
    const d17 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const t = q('.ui-toast'); const dr = q('#dm-notifications');
      return {
        drawerHidden: dr.hidden, drawerInert: dr.hasAttribute('inert'), mainInert: q('main').hasAttribute('inert'),
        toast: t ? t.textContent.replace(/\s+/g, ' ').trim() : '', tone: t ? t.getAttribute('data-tone') : '', role: t ? t.getAttribute('role') : '',
        toastInert: q('.ui-toast-region') ? q('.ui-toast-region').hasAttribute('inert') : null,
        locks: UIKit.overlays.scrollLocks, layers: UIKit.overlays.inertLayers,
        focusBack: document.activeElement === q('.ui-header [data-cmd-open]')
      };
    });
    if (d15.open !== 'true' || d15.hidden || !d15.focusInput || d15.items !== 9 || d15.groups !== 3 || d15.active !== 'К ассистенту' || d15.paletteInert || !d15.mainInert || d15.locks !== 1 || d15.layers !== 1 ||
        d15f.join() !== 'Открыть уведомления' ||
        d16.paletteHidden !== true || d16.drawerOpen !== 'true' || d16.drawerHidden || d16.drawerInert || !d16.mainInert || !d16.headerInert || !d16.footerInert || !d16.focusIn || d16.alerts !== 3 || d16.locks !== 1 || d16.layers !== 1 ||
        !d17.drawerHidden || d17.drawerInert || d17.mainInert || !/Уведомления прочитаны/.test(d17.toast) || d17.tone !== 'success' || d17.role !== 'status' || d17.toastInert !== false || d17.locks !== 0 || d17.layers !== 0 || !d17.focusBack) fail('demo: палитра→уведомления→тост ' + JSON.stringify({ d15, d15f, d16, d17 }));
    else ok('demo: палитра из шапки (9 команд, 3 группы), команда «уведом» → Drawer «Уведомления» (3 алерта, inert-фон, inertLayers=1); «Прочитать все» → тост success «Уведомления прочитаны», inert и lock сняты, фокус вернулся на кнопку в шапке');
    await page.evaluate(() => UIKit.toast.closeAll());
    await sleep(320);

    /* 7) переключатель темы в шапке */
    await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(250);
    await page.locator('#dm-theme').click();
    await sleep(350);
    const lightNow = await page.evaluate(() => UIKit.theme.resolved());
    await page.locator('#dm-theme').click();
    await sleep(350);
    const darkNow = await page.evaluate(() => UIKit.theme.resolved());
    if (lightNow !== 'light' || darkNow !== 'dark') fail(`demo: переключатель темы (${lightNow} → ${darkNow})`);
    else ok('demo: переключатель темы в шапке (light ↔ dark)');

    if (errors.length) fail('demo (desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('demo: консоль чистая');
    await shot(page, 'demo-1440-final', false);
    await context.close();
  }

  /* Демо на мобильном 390 */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    await goto(page, '/demo/');
    await sleep(1000);
    const o = await noOverflow(page);
    if (o.overflow) fail(`demo 390: горизонтальный скролл (${o.sw} > ${o.iw})`);
    const m0 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return {
        layout: q('[data-dm-dashboard]').getAttribute('data-layout'),
        barH: Math.round(q('#dm-prompt .ui-prompt__bar').getBoundingClientRect().height),
        taH: Math.round(q('#dm-prompt [data-prompt-input]').getBoundingClientRect().height),
        ph: q('#dm-prompt [data-prompt-input]').placeholder,
        titleH: Math.round(q('#dm-title').getBoundingClientRect().height)
      };
    });
    if (m0.layout !== 'scroll') fail('demo 390: дашборд должен быть в scroll-режиме, получено ' + m0.layout);
    else if (m0.barH !== 56 || m0.taH !== 44 || m0.ph !== 'Спросите Halo…') fail('demo 390: адаптив промпт-бара ' + JSON.stringify(m0));
    else if (m0.titleH > 120) fail('demo 390: заголовок не в 2 строки (' + m0.titleH + ')');
    else ok('demo 390: без горизонтального скролла, дашборд — внутренний скролл, промпт-бар 56px с коротким placeholder, заголовок в 2 строки');
    await page.locator('.dm-chip').first().click();
    await sleep(4200);
    const o2 = await noOverflow(page);
    const m1 = await page.evaluate(() => ({ answer: document.querySelector('[data-dm-answer-text]').textContent, ret: document.querySelector('[data-insight="return"]').textContent, state: document.querySelector('#dm-prompt').getAttribute('data-state'), layout: document.querySelector('[data-dm-dashboard]').getAttribute('data-layout') }));
    if (o2.overflow) fail(`demo 390 после промпта: горизонтальный скролл (${o2.sw})`);
    if (!/21,4%/.test(m1.answer) || m1.ret !== '+21,4%' || m1.state !== 'idle' || m1.layout !== 'scroll') fail('demo 390: сценарий ' + JSON.stringify(m1)); else ok('demo 390: чип «за месяц» → ответ, инсайты +21,4%, скролл-режим дашборда сохранён');
    await page.locator('#pricing').scrollIntoViewIfNeeded();
    await sleep(1300);
    const cols = await page.evaluate(() => getComputedStyle(document.querySelector('[data-dm-pricing] .ui-pricing__grid')).gridTemplateColumns.split(' ').length);
    if (cols !== 1) fail('demo 390: тарифы должны быть в 1 колонку (' + cols + ')'); else ok('demo 390: тарифы в одну колонку');
    await shot(page, 'demo-390-final');
    await goto(page, '/showcase/#/prompt-bar');
    await sleep(900);
    const spb = await page.evaluate(() => {
      const bar = document.querySelector('.ui-prompt .ui-prompt__bar');
      const ta = document.querySelector('.ui-prompt .ui-prompt__input');
      return { barH: Math.round(bar.getBoundingClientRect().height), ph: ta.placeholder };
    });
    if (spb.barH !== 56) fail('showcase prompt-bar 390: высота бара ' + JSON.stringify(spb)); else ok('showcase prompt-bar 390: бар 56px — placeholder не раздувает поле');
    if (errors.length) fail('demo (390): ошибки консоли →\n    ' + errors.join('\n    '));
    await context.close();
  }

  /* Демо на узком экране 320 + пересчёт высоты поля при ресайзе */
  {
    const { context, page, errors } = await newPage({ width: 320, height: 740 });
    await goto(page, '/demo/');
    await sleep(1000);
    const o = await noOverflow(page);
    const n = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return {
        ph: q('#dm-prompt [data-prompt-input]').placeholder,
        barH: Math.round(q('#dm-prompt .ui-prompt__bar').getBoundingClientRect().height),
        titleH: Math.round(q('#dm-title').getBoundingClientRect().height),
        chipMax: Math.max(...[...document.querySelectorAll('.dm-chip')].map((c) => Math.round(c.getBoundingClientRect().width))),
        innerW: innerWidth
      };
    });
    if (o.overflow) fail(`demo 320: горизонтальный скролл (${o.sw} > ${o.iw})`);
    else if (n.ph !== 'Спросите…' || n.barH !== 56 || n.titleH > 100 || n.chipMax > n.innerW) fail('demo 320: ' + JSON.stringify(n));
    else ok('demo 320: без переполнения, заголовок в 2 строки, промпт-бар 56px, placeholder «Спросите…»');
    await page.evaluate(() => { UIKit.get(document.querySelector('#dm-prompt'), 'prompt-bar').setValue('Покажи портфель за месяц и сравни с прошлой неделей по всем пулам'); });
    await sleep(180);
    const g1 = await page.evaluate(() => Math.round(document.querySelector('#dm-prompt .ui-prompt__bar').getBoundingClientRect().height));
    await page.setViewportSize({ width: 1200, height: 900 });
    await sleep(320);
    const g2 = await page.evaluate(() => {
      const ta = document.querySelector('#dm-prompt [data-prompt-input]');
      return { barH: Math.round(document.querySelector('#dm-prompt .ui-prompt__bar').getBoundingClientRect().height), ph: ta.placeholder };
    });
    if (!(g1 > 56) || g2.barH !== 56 || g2.ph !== 'Спросите Halo о портфеле…') fail(`demo: авто-рост/ресайз (${g1} → ${JSON.stringify(g2)})`);
    else ok(`demo: перенос текста растит бар (${g1}px на 320), после расширения окна высота пересчитывается (56px), placeholder возвращается`);
    await shot(page, 'demo-320-final');
    if (errors.length) fail('demo (320): ошибки консоли →\n    ' + errors.join('\n    '));
    await context.close();
  }

  /* Демо при prefers-reduced-motion */
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 }, { reducedMotion: 'reduce' });
    await goto(page, '/demo/');
    await sleep(900);
    await page.locator('.dm-chip').first().click();
    await sleep(1200);
    const r = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return { answer: q('[data-dm-answer-text]').textContent, ret: q('[data-insight="return"]').textContent, state: q('#dm-prompt').getAttribute('data-state'), tvl: q('[data-dm-dashboard] [data-d="tvlN"]').textContent, op: parseFloat(getComputedStyle(q('[data-dm-dashboard] [data-d="cA"]')).opacity), running: document.getAnimations().filter((a) => a.playState === 'running').length };
    });
    if (!/21,4%/.test(r.answer) || r.ret !== '+21,4%' || r.state !== 'idle' || String(r.tvl).replace(/[\u00a0\u202f]/g, ' ') !== '$5 412 880' || r.op < 0.95 || r.running > 0) fail('demo reduced: ' + JSON.stringify(r));
    else ok('reduced: демо проходит сценарий мгновенно (ответ, инсайты, дашборд в финале, 0 анимаций)');
    if (errors.length) fail('demo reduced: ошибки консоли →\n    ' + errors.join('\n    '));
    await context.close();
  }

  /* ══ Волна 4 — оверлеи и фидбек ═════════════════════════════════════ */
  console.log('▸ Волна 4 — оверлеи и фидбек (Alert, Progress, Tooltip, Popover, Modal, Drawer, Toast, Confirm)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    const w4 = ['alert', 'progress', 'tooltip', 'popover', 'modal', 'drawer', 'toast', 'confirm'];
    let clean = 0;
    for (const id of w4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(450);
      const has = await page.evaluate(() => !!document.querySelector('.sc-sec'));
      const o = await noOverflow(page);
      if (has && !o.overflow) clean++; else fail(`волна 4 «${id}»: демо не отрисовано или переполнение`);
    }
    ok(`волна 4: ${clean}/${w4.length} страниц оверлеев открылись без переполнения`);

    /* Alert */
    await goto(page, '/showcase/#/alert');
    await sleep(500);
    const al0 = await page.evaluate(() => document.querySelectorAll('.ui-alert').length);
    await page.locator('[data-alert-close]').first().click();
    const al1 = await page.evaluate(() => document.querySelectorAll('.ui-alert').length);
    if (al0 < 5 || al1 !== al0 - 1) fail(`alert: закрытие (${al0} → ${al1})`);
    else ok(`alert: 4 тона + закрываемые (${al0} шт.), закрытие убирает уведомление (${al0} → ${al1})`);

    /* Progress */
    await goto(page, '/showcase/#/progress');
    await sleep(500);
    const pr0 = await page.evaluate(() => {
      const m = document.querySelector('[data-progress-main]');
      const ind = document.querySelector('.ui-progress[data-indeterminate]');
      return { role: m.getAttribute('role'), val: UIKit.get(m, 'progress').value, rings: document.querySelectorAll('.ui-progress--ring[role="progressbar"]').length, ind: document.querySelectorAll('.ui-progress[data-indeterminate]').length, indNow: ind.hasAttribute('aria-valuenow') };
    });
    await page.locator('[data-progress-set="86"]').click();
    await sleep(650);
    const pr1 = await page.evaluate(() => {
      const m = document.querySelector('[data-progress-main]');
      return { now: m.getAttribute('aria-valuenow'), text: m.querySelector('.ui-progress__value').textContent, out: document.querySelector('[data-progress-out]').textContent };
    });
    if (pr0.role !== 'progressbar' || pr0.val !== 64 || pr0.rings !== 3 || pr0.ind !== 1 || pr0.indNow || pr1.now !== '86' || pr1.text !== '86%' || !/"value":86/.test(pr1.out)) fail('progress: ' + JSON.stringify({ pr0, pr1 }));
    else ok('progress: полоса 64% → API set(86) → 86% + ui:progress:change; 3 кольца; indeterminate без aria-valuenow');

    /* Tooltip */
    await goto(page, '/showcase/#/tooltip');
    await sleep(500);
    await page.locator('[data-ui-tooltip]').first().hover();
    await sleep(450);
    const tt1 = await page.evaluate(() => {
      const t = document.querySelector('.ui-tooltip'); const b = document.querySelector('[data-ui-tooltip]');
      return { open: t.getAttribute('data-open'), hidden: t.hidden, side: t.getAttribute('data-side'), role: t.getAttribute('role'), linked: b.getAttribute('aria-describedby') === t.id, text: t.textContent };
    });
    await shot(page, 'w4-tooltip');
    await page.keyboard.press('Escape');
    await sleep(260);
    const tt2 = await page.evaluate(() => { const t = document.querySelector('.ui-tooltip'); return { hidden: t.hidden }; });
    await page.locator('a[data-ui-tooltip]').focus();
    await sleep(120);
    const tt3 = await page.evaluate(() => { const t = [...document.querySelectorAll('.ui-tooltip')].find((x) => x.getAttribute('data-open') === 'true'); return t ? t.textContent.slice(0, 24) : ''; });
    if (tt1.open !== 'true' || tt1.hidden || tt1.side !== 'top' || tt1.role !== 'tooltip' || !tt1.linked || !/Подсказка сверху/.test(tt1.text) || !tt2.hidden || !/При фокусе/.test(tt3)) fail('tooltip: ' + JSON.stringify({ tt1, tt2, tt3 }));
    else ok('tooltip: hover (задержка) → слой сверху + aria-describedby; Escape скрывает; фокус показывает сразу');

    /* Popover */
    await goto(page, '/showcase/#/popover');
    await sleep(500);
    await page.locator('[data-popover-trigger]').first().click();
    await sleep(300);
    const po1 = await page.evaluate(() => {
      const p = document.querySelector('.ui-popover[data-open="true"]'); const tr = document.querySelector('[data-popover-trigger]');
      return { open: !!p, inBody: !!p && p.parentElement === document.body, expanded: tr.getAttribute('aria-expanded'), focusIn: !!p && p.contains(document.activeElement) };
    });
    await shot(page, 'w4-popover');
    await page.mouse.click(760, 160);
    await sleep(300);
    const po2 = await page.evaluate(() => ({ open: !!document.querySelector('.ui-popover[data-open="true"]'), expanded: document.querySelector('[data-popover-trigger]').getAttribute('aria-expanded'), hidden: document.querySelector('[data-popover-panel]').hidden }));
    await page.locator('[data-popover-trigger]').first().click();
    await sleep(250);
    await page.keyboard.press('Escape');
    await sleep(320);
    const po3 = await page.evaluate(() => ({ open: !!document.querySelector('.ui-popover[data-open="true"]'), focusOnTrigger: document.activeElement === document.querySelector('[data-popover-trigger]'), out: document.querySelector('[data-popover-out]').textContent }));
    if (!po1.open || !po1.inBody || po1.expanded !== 'true' || !po1.focusIn || po2.open || po2.expanded !== 'false' || !po2.hidden || po3.open || !po3.focusOnTrigger || !/reason: escape/.test(po3.out)) fail('popover: ' + JSON.stringify({ po1, po2, po3 }));
    else ok('popover: клик → панель в body, фокус внутри; клик вне закрывает; Escape закрывает и возвращает фокус');

    /* Modal */
    await goto(page, '/showcase/#/modal');
    await sleep(500);
    await page.locator('[data-modal-open="sc-modal-basic"]').click();
    await sleep(400);
    const md1 = await page.evaluate(() => {
      const m = document.querySelector('#sc-modal-basic'); const p = m.querySelector('.ui-modal__panel');
      return {
        open: m.getAttribute('data-open'), hidden: m.hidden, overflow: getComputedStyle(document.documentElement).overflow,
        focusIn: p.contains(document.activeElement), labelled: p.getAttribute('aria-labelledby'), locks: UIKit.overlays.scrollLocks,
        sideInert: document.querySelector('.sc-sidebar').hasAttribute('inert'), topInert: document.querySelector('.sc-topbar').hasAttribute('inert'),
        modalInert: m.hasAttribute('inert'), layers: UIKit.overlays.inertLayers
      };
    });
    await shot(page, 'w4-modal');
    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
    const mdTab = await page.evaluate(() => document.querySelector('#sc-modal-basic .ui-modal__panel').contains(document.activeElement));
    const mdCancel = await page.evaluate(() => new Promise((res) => {
      const m = document.querySelector('#sc-modal-basic');
      m.addEventListener('ui:modal:beforeclose', (e) => e.preventDefault(), { once: true });
      UIKit.get(m, 'modal').close('test');
      setTimeout(() => res(!m.hidden && m.getAttribute('data-open') === 'true'), 320);
    }));
    await page.keyboard.press('Escape');
    await sleep(400);
    const md2 = await page.evaluate(() => { const m = document.querySelector('#sc-modal-basic'); return { hidden: m.hidden, locks: UIKit.overlays.scrollLocks, overflow: getComputedStyle(document.documentElement).overflow, focusBack: document.activeElement && document.activeElement.getAttribute('data-modal-open'), sideInert: document.querySelector('.sc-sidebar').hasAttribute('inert'), topInert: document.querySelector('.sc-topbar').hasAttribute('inert'), modalInert: m.hasAttribute('inert'), layers: UIKit.overlays.inertLayers }; });
    await page.locator('[data-modal-open="sc-modal-static"]').click();
    await sleep(380);
    await page.keyboard.press('Escape');
    await sleep(340);
    const md3 = await page.evaluate(() => { const m = document.querySelector('#sc-modal-static'); return !m.hidden && m.getAttribute('data-open') === 'true'; });
    await page.locator('#sc-modal-static [data-modal-close]').first().click();
    await sleep(360);
    await page.locator('[data-modal-open="sc-modal-form"]').click();
    await sleep(420);
    await shot(page, 'w4-modal-form');
    const md4 = await page.evaluate(() => { const m = document.querySelector('#sc-modal-form'); return { w: Math.round(m.querySelector('.ui-modal__panel').getBoundingClientRect().width), selects: m.querySelectorAll('.ui-select-wrap').length, locked: UIKit.overlays.scrollLocks }; });
    /* Select внутри модалки: портал в body не попадает под inert */
    await page.locator('#sc-modal-form .ui-select__trigger').click();
    await sleep(320);
    const mdSel = await page.evaluate(() => {
      const pop = document.querySelector('.ui-select__popup:not([hidden])');
      const trig = document.querySelector('#sc-modal-form .ui-select__trigger');
      return {
        open: !!pop, inert: pop ? pop.hasAttribute('inert') : null,
        triggerInert: trig ? trig.hasAttribute('inert') : null,
        modalInert: document.querySelector('#sc-modal-form').hasAttribute('inert'),
        sideInert: document.querySelector('.sc-sidebar').hasAttribute('inert')
      };
    });
    await page.keyboard.press('Escape');
    await sleep(220);
    await page.locator('#sc-modal-form [data-modal-close]').first().click();
    await sleep(380);
    if (md1.open !== 'true' || md1.hidden || md1.overflow !== 'hidden' || !md1.focusIn || !md1.labelled || md1.locks !== 1 || !md1.sideInert || !md1.topInert || md1.modalInert || md1.layers !== 1 || !mdTab || !mdCancel || !md2.hidden || md2.locks !== 0 || md2.overflow !== 'visible' || md2.focusBack !== 'sc-modal-basic' || md2.sideInert || md2.topInert || md2.modalInert || md2.layers !== 0 || !md3 || md4.w !== 720 || md4.selects !== 1 || md4.locked !== 1 || !mdSel.open || mdSel.inert !== false || mdSel.triggerInert !== false || mdSel.modalInert !== false || mdSel.sideInert !== true) fail('modal: ' + JSON.stringify({ md1, mdTab, mdCancel, md2, md3, md4, mdSel }));
    else ok('modal: открытие (фокус внутри, scroll-lock, aria-labelledby, inert-фон и inertLayers=1), Tab-цикл, beforeclose отменяет закрытие, Esc и кнопка закрывают с возвратом фокуса и снятием inert, data-static, форма 720px, Select внутри модалки (портал) не inert');

    /* Drawer */
    await goto(page, '/showcase/#/drawer');
    await sleep(500);
    await page.locator('[data-drawer-open="sc-drawer-right"]').click();
    await sleep(420);
    const dr1 = await page.evaluate(() => { const d = document.querySelector('#sc-drawer-right'); const p = d.querySelector('.ui-drawer__panel'); const r = p.getBoundingClientRect(); return { open: d.getAttribute('data-open'), hidden: d.hidden, focusIn: p.contains(document.activeElement), locks: UIKit.overlays.scrollLocks, w: Math.round(r.width), top: Math.round(r.top), right: Math.round(r.right), h: Math.round(r.height), sideInert: document.querySelector('.sc-sidebar').hasAttribute('inert'), drawerInert: d.hasAttribute('inert'), layers: UIKit.overlays.inertLayers }; });
    await shot(page, 'w4-drawer');
    await page.keyboard.press('Escape');
    await sleep(400);
    await page.locator('[data-drawer-open="sc-drawer-bottom"]').click();
    await sleep(420);
    const dr2 = await page.evaluate(() => { const d = document.querySelector('#sc-drawer-bottom'); const p = d.querySelector('.ui-drawer__panel'); const r = p.getBoundingClientRect(); return { w: Math.round(r.width), bottom: Math.round(r.bottom), vh: innerHeight, radius: getComputedStyle(p).borderTopLeftRadius }; });
    await shot(page, 'w4-drawer-bottom');
    await page.mouse.click(200, 60);
    await sleep(400);
    const dr3 = await page.evaluate(() => ({ rightHidden: document.querySelector('#sc-drawer-right').hidden, bottomHidden: document.querySelector('#sc-drawer-bottom').hidden, locks: UIKit.overlays.scrollLocks, out: document.querySelector('[data-drawer-out]').textContent, sideInert: document.querySelector('.sc-sidebar').hasAttribute('inert'), layers: UIKit.overlays.inertLayers }));
    if (dr1.open !== 'true' || dr1.hidden || !dr1.focusIn || dr1.locks !== 1 || dr1.w !== 420 || dr1.top !== 0 || dr1.right !== 1440 || dr1.h !== 1000 || !dr1.sideInert || dr1.drawerInert || dr1.layers !== 1 || dr2.w !== 1440 || dr2.bottom !== dr2.vh || dr2.radius === '0px' || !dr3.rightHidden || !dr3.bottomHidden || dr3.locks !== 0 || dr3.sideInert || dr3.layers !== 0 || !/reason: backdrop/.test(dr3.out)) fail('drawer: ' + JSON.stringify({ dr1, dr2, dr3 }));
    else ok('drawer: справа 420×1000, inert-фон и inertLayers=1, Esc закрывает; нижний лист 1440px со скруглением, клик по фону закрывает и снимает inert');

    /* Toast */
    await goto(page, '/showcase/#/toast');
    await sleep(500);
    await page.locator('[data-ui-toast][data-tone="success"]').click();
    await sleep(150);
    const ts1 = await page.evaluate(() => { const t = document.querySelector('.ui-toast'); return t ? { tone: t.getAttribute('data-tone'), role: t.getAttribute('role'), region: t.parentElement.className, title: t.querySelector('.ui-toast__title').textContent, bar: !!t.querySelector('.ui-toast__bar') } : null; });
    await sleep(350);
    const tsOpen = await page.evaluate(() => { const t = document.querySelector('.ui-toast'); return !!t && t.getAttribute('data-open') === 'true'; });
    await page.locator('[data-toast-api="action"]').click();
    await sleep(420);
    await shot(page, 'w4-toast');
    const ts2 = await page.evaluate(() => ({ count: document.querySelectorAll('.ui-toast').length, titles: [...document.querySelectorAll('.ui-toast__title')].map((x) => x.textContent) }));
    await page.locator('.ui-toast__action').click();
    await sleep(420);
    const ts3 = await page.evaluate(() => ({ out: document.querySelector('[data-toast-out]').textContent, count: document.querySelectorAll('.ui-toast').length }));
    await page.evaluate(() => UIKit.toast.closeAll());
    await sleep(360);
    await page.mouse.move(700, 200);
    await sleep(150);
    const auto = await page.evaluate(() => new Promise((res) => {
      UIKit.toast.show({ tone: 'info', title: 'Авто', duration: 350 });
      setTimeout(() => { const n1 = document.querySelectorAll('.ui-toast').length; setTimeout(() => res({ n1, n2: document.querySelectorAll('.ui-toast').length, region: !!document.querySelector('.ui-toast-region') }), 500); }, 120);
    }));
    if (!ts1 || ts1.tone !== 'success' || ts1.role !== 'status' || !/ui-toast-region/.test(ts1.region) || ts1.title !== 'Изменения сохранены' || !ts1.bar || !tsOpen || ts2.count !== 2 || !ts2.titles.includes('Отчёт отправлен на почту') || ts3.count !== 1 || !/"reason":"action"/.test(ts3.out) || auto.n1 !== 1 || auto.n2 !== 0 || auto.region) fail('toast: ' + JSON.stringify({ ts1, tsOpen, ts2, ts3, auto }));
    else ok('toast: декларативный success (role=status, полоса), API-тост с action → onClick и закрытие, авто-скрытие по duration, регион очищается');

    /* Confirm */
    await goto(page, '/showcase/#/confirm');
    await sleep(500);
    await page.locator('[data-confirm-main]').first().click();
    await sleep(400);
    const cf1 = await page.evaluate(() => { const m = document.querySelector('.ui-confirm'); const p = m && m.querySelector('.ui-modal__panel'); const ok = m && m.querySelector('[data-confirm-ok]'); return { exists: !!m, role: p && p.getAttribute('role'), focus: document.activeElement && document.activeElement.textContent.trim(), okVariant: ok && ok.getAttribute('data-variant'), labelled: !!(p && p.getAttribute('aria-labelledby')), desc: !!(p && p.getAttribute('aria-describedby')) }; });
    await shot(page, 'w4-confirm');
    await page.locator('.ui-confirm [data-confirm-cancel]').click();
    await sleep(420);
    const cf2 = await page.evaluate(() => ({ out: document.querySelector('[data-confirm-out]').textContent, clean: !document.querySelector('.ui-confirm'), locks: UIKit.overlays.scrollLocks }));
    await page.locator('[data-confirm-api]').click();
    await sleep(380);
    await page.keyboard.press('Escape');
    await sleep(420);
    const cf3 = await page.evaluate(() => document.querySelector('[data-confirm-out]').textContent);
    await page.locator('[data-confirm-api]').click();
    await sleep(380);
    await page.locator('.ui-confirm [data-confirm-ok]').click();
    await sleep(460);
    const cf4 = await page.evaluate(() => ({ out: document.querySelector('[data-confirm-out]').textContent, clean: !document.querySelector('.ui-confirm'), locks: UIKit.overlays.scrollLocks, focusBack: !!document.activeElement && document.activeElement.hasAttribute('data-confirm-api') }));
    if (!cf1.exists || cf1.role !== 'alertdialog' || cf1.focus !== 'Оставить' || cf1.okVariant !== 'danger' || !cf1.labelled || !cf1.desc || !/отменено/.test(cf2.out) || !cf2.clean || cf2.locks !== 0 || cf3 !== 'UIKit.confirm() → false' || cf4.out !== 'UIKit.confirm() → true' || !cf4.clean || cf4.locks !== 0 || !cf4.focusBack) fail('confirm: ' + JSON.stringify({ cf1, cf2, cf3, cf4 }));
    else ok('confirm: alertdialog, фокус на «Оставить», danger-кнопка; отмена (кнопка/Esc) → false, подтверждение → true, чистое закрытие');

    if (errors.length) fail('волна 4 (desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4: консоль чистая');
    await context.close();
  }

  /* Волна 4 на мобильном 390 */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    const w4 = ['alert', 'progress', 'tooltip', 'popover', 'modal', 'drawer', 'toast', 'confirm'];
    let clean = 0;
    for (const id of w4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(350);
      const o = await noOverflow(page);
      if (!o.overflow) clean++; else fail(`волна 4 «${id}» 390: горизонтальный скролл (${o.sw} > ${o.iw})`);
    }
    ok(`волна 4 (390): ${clean}/${w4.length} страниц без горизонтального скролла`);
    await goto(page, '/showcase/#/modal');
    await sleep(450);
    await page.locator('[data-modal-open="sc-modal-basic"]').click();
    await sleep(420);
    const mm = await page.evaluate(() => { const m = document.querySelector('#sc-modal-basic'); const p = m.querySelector('.ui-modal__panel'); const r = p.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), vw: innerWidth, ow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await shot(page, 'w4-modal-390');
    await page.keyboard.press('Escape');
    await sleep(380);
    await goto(page, '/showcase/#/drawer');
    await sleep(450);
    await page.locator('[data-drawer-open="sc-drawer-right"]').click();
    await sleep(420);
    const dm = await page.evaluate(() => { const p = document.querySelector('#sc-drawer-right .ui-drawer__panel'); const r = p.getBoundingClientRect(); return { w: Math.round(r.width), vw: innerWidth, ow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await shot(page, 'w4-drawer-390');
    await page.keyboard.press('Escape');
    await sleep(380);
    await goto(page, '/showcase/#/toast');
    await sleep(450);
    await page.locator('[data-ui-toast][data-tone="success"]').click();
    await sleep(480);
    const tm = await page.evaluate(() => { const r = document.querySelector('.ui-toast-region').getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), vw: innerWidth }; });
    await shot(page, 'w4-toast-390');
    await page.evaluate(() => UIKit.toast.closeAll());
    await sleep(380);
    if (mm.left < 0 || mm.right > mm.vw || mm.ow || dm.w !== dm.vw || dm.ow || tm.left < 0 || tm.right > tm.vw) fail('волна 4 (390): ' + JSON.stringify({ mm, dm, tm }));
    else ok('волна 4 (390): модалка и нижний лист помещаются в экран, тост на всю ширину, без переполнения');
    if (errors.length) fail('волна 4 (390): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4 (390): консоль чистая');
    await context.close();
  }

  /* ══ Волна 4 — контент (Card, Stat, Steps, Table, EmptyState, Accordion) ══ */
  console.log('▸ Волна 4 — контент (Card, Stat, Steps, Table, EmptyState, Accordion)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    const c4 = ['card', 'accordion', 'table', 'stat', 'steps', 'empty-state'];
    let clean = 0;
    for (const id of c4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(450);
      const has = await page.evaluate(() => !!document.querySelector('.sc-sec'));
      const o = await noOverflow(page);
      if (has && !o.overflow) clean++; else fail(`волна 4 «${id}»: демо не отрисовано или переполнение`);
    }
    ok(`волна 4 (контент): ${clean}/${c4.length} страниц открылись без переполнения`);

    /* Card */
    await goto(page, '/showcase/#/card');
    await sleep(500);
    const cd = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.ui-card')];
      const glass = document.querySelector('.ui-card[data-variant="glass"]');
      const grad = document.querySelector('.ui-card[data-variant="gradient"]');
      const inter = document.querySelector('.ui-card[data-interactive]');
      const media = document.querySelector('.ui-card__media');
      const mCard = media.closest('.ui-card');
      const ar = mCard.getBoundingClientRect(), mr = media.getBoundingClientRect();
      return { n: cards.length, glassBf: getComputedStyle(glass).backdropFilter, gradBorder: getComputedStyle(grad).borderTopWidth, interTag: inter && inter.tagName, interHref: inter && inter.getAttribute('href'), media: document.querySelectorAll('.ui-card__media').length, mediaInside: mr.left >= ar.left - 0.5 && mr.right <= ar.right + 0.5 && mr.top >= ar.top - 0.5 && mr.bottom <= ar.bottom + 0.5 };
    });
    if (cd.n < 5 || !/blur/.test(cd.glassBf) || cd.gradBorder !== '1px' || cd.interTag !== 'A' || !cd.interHref || cd.media < 1 || !cd.mediaInside) fail('card: ' + JSON.stringify(cd));
    else ok('card: solid/glass/gradient (blur + рамка 1px), медиа внутри границ карточки, интерактивная карточка-ссылка');

    /* Stat */
    await goto(page, '/showcase/#/stat');
    await sleep(1500);
    const st = await page.evaluate(() => {
      const odo = document.querySelector('.ui-stat [data-ui-odometer]');
      return { stats: document.querySelectorAll('.ui-stat').length, odometer: odo ? Math.round(UIKit.get(odo, 'odometer').value) : -1, sr: odo ? odo.querySelector('.ui-odometer__sr').textContent.replace(/[\u00a0\u202f]/g, ' ') : '', spark: document.querySelector('.ui-stat__spark') ? getComputedStyle(document.querySelector('.ui-stat__spark')).display : 'none', downs: document.querySelectorAll('.ui-stat__delta[data-trend="down"]').length, small: document.querySelectorAll('.ui-stat[data-size="sm"]').length };
    });
    if (st.stats < 5 || st.odometer !== 4820316 || st.sr.trim() !== '$4 820 316' || st.spark !== 'block' || st.downs < 1 || st.small < 2) fail('stat: ' + JSON.stringify(st));
    else ok('stat: 5 карточек, Odometer в значении (4 820 316), дельта up/down, спарклайн, компактный размер');

    /* Steps */
    await goto(page, '/showcase/#/steps');
    await sleep(500);
    const sp = await page.evaluate(() => {
      const s = document.querySelector('[data-steps-h]');
      return { dir: getComputedStyle(s).flexDirection, items: s.querySelectorAll('.ui-steps__item').length, doneBg: getComputedStyle(s.querySelector('[data-state="done"] .ui-steps__marker')).backgroundColor, activeShadow: getComputedStyle(s.querySelector('[data-state="active"] .ui-steps__marker')).boxShadow, timeline: getComputedStyle(document.querySelector('.ui-steps--vertical')).flexDirection, error: document.querySelectorAll('.ui-steps--vertical [data-state="error"]').length };
    });
    await shot(page, 'w4b-steps');
    if (sp.dir !== 'row' || sp.items !== 4 || sp.doneBg === 'rgba(0, 0, 0, 0)' || sp.activeShadow === 'none' || sp.timeline !== 'column' || sp.error !== 1) fail('steps: ' + JSON.stringify(sp));
    else ok('steps: горизонтальные 4 шага (done/active), вертикальный таймлайн с error-состоянием');

    /* EmptyState */
    await goto(page, '/showcase/#/empty-state');
    await sleep(450);
    const es = await page.evaluate(() => ({ n: document.querySelectorAll('.ui-empty').length, small: document.querySelectorAll('.ui-empty[data-size="sm"]').length, actions: document.querySelectorAll('.ui-empty__actions .ui-btn').length, iconBg: getComputedStyle(document.querySelector('.ui-empty__icon')).backgroundColor }));
    if (es.n !== 3 || es.small !== 2 || es.actions < 2 || es.iconBg === 'rgba(0, 0, 0, 0)') fail('empty-state: ' + JSON.stringify(es));
    else ok('empty-state: базовый + 2 компактных, действия и акцентная иконка');

    /* Accordion */
    await goto(page, '/showcase/#/accordion');
    await sleep(500);
    const ac0 = await page.evaluate(() => {
      const root = document.querySelector('[data-acc-main]');
      const items = [...root.querySelectorAll('.ui-accordion__item')];
      return { open: items.map((i) => i.classList.contains('is-open')), h: items.map((i) => Math.round(i.querySelector('.ui-accordion__panel').getBoundingClientRect().height)), expanded: items.map((i) => i.querySelector('.ui-accordion__trigger').getAttribute('aria-expanded')), icons: root.querySelectorAll('.ui-accordion__icon').length, regions: root.querySelectorAll('[role="region"]').length };
    });
    await page.locator('[data-acc-main] .ui-accordion__trigger').nth(1).click();
    await sleep(430);
    const ac1 = await page.evaluate(() => {
      const root = document.querySelector('[data-acc-main]');
      const items = [...root.querySelectorAll('.ui-accordion__item')];
      return { open: items.map((i) => i.classList.contains('is-open')), h: items.map((i) => Math.round(i.querySelector('.ui-accordion__panel').getBoundingClientRect().height)), out: document.querySelector('[data-acc-out]').textContent, api: UIKit.get(root, 'accordion').openIndexes };
    });
    await page.locator('[data-acc-main] .ui-accordion__trigger').nth(1).focus();
    await page.keyboard.press('ArrowDown');
    const acFocus = await page.evaluate(() => document.activeElement.textContent.trim().slice(0, 26));
    await page.keyboard.press('Enter');
    await sleep(430);
    const ac2 = await page.evaluate(() => UIKit.get(document.querySelector('[data-acc-main]'), 'accordion').openIndexes);
    await page.locator('[data-acc-act="open"]').click();
    await sleep(430);
    const ac3 = await page.evaluate(() => { const root = document.querySelector('[data-acc-main]'); const items = [...root.querySelectorAll('.ui-accordion__item')]; return { idxs: UIKit.get(root, 'accordion').openIndexes, h2: Math.round(items[2].querySelector('.ui-accordion__panel').getBoundingClientRect().height) }; });
    await shot(page, 'w4b-accordion');
    /* multiple: открываем два раздела подряд */
    const multiRoot = page.locator('.ui-accordion[data-multiple="true"]');
    await multiRoot.locator('.ui-accordion__trigger').nth(0).click();
    await sleep(380);
    await multiRoot.locator('.ui-accordion__trigger').nth(1).click();
    await sleep(430);
    const acm = await page.evaluate(() => { const r = document.querySelector('.ui-accordion[data-multiple="true"]'); return UIKit.get(r, 'accordion').openIndexes; });
    if (JSON.stringify(ac0.open) !== '[true,false,false,false]' || ac0.h[0] <= 0 || ac0.h[1] !== 0 || ac0.expanded.join() !== 'true,false,false,false' || ac0.icons !== 4 || ac0.regions !== 4 || JSON.stringify(ac1.open) !== '[false,true,false,false]' || ac1.h[0] !== 0 || ac1.h[1] <= 0 || !/"openIndexes":\[1\]/.test(ac1.out) || JSON.stringify(ac1.api) !== '[1]' || !/период разблокир/.test(acFocus) || JSON.stringify(ac2) !== '[2]' || JSON.stringify(ac3.idxs) !== '[2]' || ac3.h2 <= 0 || JSON.stringify(acm) !== '[0,1]') fail('accordion: ' + JSON.stringify({ ac0, ac1, acFocus, ac2, ac3, acm }));
    else ok('accordion: один открытый раздел (0 → 1 → 2), высоты 0↔контент, событие/API, ↑/↓ и Enter, data-multiple открывает несколько');

    /* Table (desktop) */
    await goto(page, '/showcase/#/table');
    await sleep(500);
    const td0 = await page.evaluate(() => {
      const wrap = document.querySelector('[data-table-stack]');
      return { display: getComputedStyle(wrap.querySelector('table')).display, rows: wrap.querySelectorAll('tbody tr').length, numAlign: getComputedStyle(wrap.querySelector('td.ui-table__num')).textAlign, caption: !!document.querySelector('.ui-table__caption') };
    });
    await shot(page, 'w4b-table');
    if (td0.display !== 'table' || td0.rows !== 4 || !/^(right|end)$/.test(td0.numAlign) || !td0.caption) fail('table (1440): ' + JSON.stringify(td0));
    else ok('table: 4 строки, табличная раскладка, числовая колонка вправо, caption');

    if (errors.length) fail('волна 4 (контент, desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4 (контент): консоль чистая');
    await context.close();
  }

  /* Волна 4, контент — мобильный 390 */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    const c4 = ['card', 'accordion', 'table', 'stat', 'steps', 'empty-state'];
    let clean = 0;
    for (const id of c4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(380);
      const o = await noOverflow(page);
      if (!o.overflow) clean++; else fail(`волна 4 «${id}» 390: горизонтальный скролл (${o.sw} > ${o.iw})`);
    }
    ok(`волна 4, контент (390): ${clean}/${c4.length} страниц без горизонтального скролла`);
    await goto(page, '/showcase/#/table');
    await sleep(500);
    const tb = await page.evaluate(() => {
      const wrap = document.querySelector('[data-table-stack]');
      const row = wrap.querySelector('tbody tr');
      const td = wrap.querySelector('tbody td');
      const sw = document.querySelectorAll('.ui-table-wrap')[1];
      return { rowDisplay: getComputedStyle(row).display, rowDir: getComputedStyle(row).flexDirection, tdDisplay: getComputedStyle(td).display, label: getComputedStyle(td, '::before').content, theadPos: getComputedStyle(wrap.querySelector('thead')).position, scroll: { cw: sw.clientWidth, sw: sw.scrollWidth }, pageOw: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    await shot(page, 'w4b-table-390');
    if (tb.rowDisplay !== 'flex' || tb.rowDir !== 'column' || tb.tdDisplay !== 'flex' || tb.label !== '"Пул"' || tb.theadPos !== 'absolute' || !(tb.scroll.sw > tb.scroll.cw) || tb.pageOw) fail('table 390: ' + JSON.stringify(tb));
    else ok('table 390: stack-режим — строки-карточки с подписями data-label; scroll-режим прокручивается внутри обёртки');
    await goto(page, '/showcase/#/steps');
    await sleep(450);
    const sp = await page.evaluate(() => ({ dir: getComputedStyle(document.querySelector('[data-steps-h]')).flexDirection }));
    await shot(page, 'w4b-steps-390');
    if (sp.dir !== 'column') fail('steps 390: горизонтальные шаги не перестроились в колонку (' + sp.dir + ')');
    else ok('steps 390: горизонтальные шаги автоматически стали вертикальными');
    await goto(page, '/showcase/#/accordion');
    await sleep(500);
    await page.locator('[data-acc-main] .ui-accordion__trigger').nth(2).click();
    await sleep(430);
    const acm = await page.evaluate(() => { const r = document.querySelector('[data-acc-main]'); const it = r.querySelectorAll('.ui-accordion__item')[2]; return { idxs: UIKit.get(r, 'accordion').openIndexes, h: Math.round(it.querySelector('.ui-accordion__panel').getBoundingClientRect().height), ow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await shot(page, 'w4b-accordion-390');
    if (JSON.stringify(acm.idxs) !== '[2]' || acm.h <= 0 || acm.ow) fail('accordion 390: ' + JSON.stringify(acm));
    else ok('accordion 390: раскрытие третьего раздела работает, переполнения нет');
    if (errors.length) fail('волна 4 (контент, 390): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4, контент (390): консоль чистая');
    await context.close();
  }

  /* ══ Волна 4 — навигация (Header, Tabs, Breadcrumbs, Pagination, Sidebar, DropdownMenu, CommandPalette, Footer) ══ */
  console.log('▸ Волна 4 — навигация (Header, Tabs, Breadcrumbs, Pagination, Sidebar, DropdownMenu, CommandPalette, Footer)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    const n4 = ['header', 'tabs', 'breadcrumbs', 'pagination', 'sidebar', 'dropdown-menu', 'command-palette', 'footer'];
    let clean = 0;
    for (const id of n4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(480);
      const has = await page.evaluate(() => !!document.querySelector('.sc-sec'));
      const o = await noOverflow(page);
      if (has && !o.overflow) clean++; else fail(`волна 4 «${id}»: демо не отрисовано или переполнение`);
    }
    ok(`волна 4 (навигация): ${clean}/${n4.length} страниц открылись без переполнения`);

    /* Header (desktop) */
    await goto(page, '/showcase/#/header');
    await sleep(450);
    const hd = await page.evaluate(() => ({ nav: getComputedStyle(document.querySelector('.ui-header__nav')).display, burger: getComputedStyle(document.querySelector('[data-header-toggle]')).display, panel: document.querySelector('.ui-header__panel').hidden, links: document.querySelectorAll('.ui-header__panel-link').length }));
    if (hd.nav !== 'flex' || hd.burger !== 'none' || !hd.panel || hd.links !== 3) fail('header (1440): ' + JSON.stringify(hd));
    else ok('header: десктоп — навигация в строке, бургер скрыт, панель собрана из 3 ссылок');

    /* Tabs */
    await goto(page, '/showcase/#/tabs');
    await sleep(500);
    const tb0 = await page.evaluate(() => {
      const root = document.querySelector('[data-tabs-main]'); const ind = root.querySelector('.ui-tabs__indicator');
      return { sel: [...root.querySelectorAll('.ui-tabs__tab')].map((t) => t.getAttribute('aria-selected')), hidden: [...root.querySelectorAll('.ui-tabs__panel')].map((p) => p.hidden), on: ind.getAttribute('data-on'), tr: ind.style.transform, roles: root.querySelectorAll('[role="tab"]').length, regions: root.querySelectorAll('[role="tabpanel"]').length, pill: !!document.querySelector('.ui-tabs[data-variant="pill"]') };
    });
    const tbPill = await page.evaluate(() => {
      const r = document.querySelector('.ui-tabs[data-variant="pill"]');
      const listR = r.querySelector('.ui-tabs__list').getBoundingClientRect();
      const sel = r.querySelector('.ui-tabs__tab[aria-selected="true"]'); const sr = sel.getBoundingClientRect();
      const ind = r.querySelector('.ui-tabs__indicator'); const ir = ind.getBoundingClientRect();
      return { alignL: Math.abs((ir.left - listR.left) - (sr.left - listR.left)) < 1.2, matchW: Math.abs(ir.width - sr.width) < 1.2, behind: parseInt(getComputedStyle(ind).zIndex, 10) < parseInt(getComputedStyle(sel).zIndex, 10), h: Math.round(ir.height), radius: parseFloat(getComputedStyle(ind).borderTopLeftRadius) };
    });
    await page.locator('[data-tabs-main] .ui-tabs__tab').nth(1).click();
    await sleep(620);
    const tb1 = await page.evaluate(() => { const root = document.querySelector('[data-tabs-main]'); return { api: UIKit.get(root, 'tabs').value, idx: UIKit.get(root, 'tabs').index, hidden: [...root.querySelectorAll('.ui-tabs__panel')].map((p) => p.hidden), out: document.querySelector('[data-tabs-out]').textContent, tr: root.querySelector('.ui-tabs__indicator').style.transform }; });
    await shot(page, 'w4d-tabs');
    await page.locator('[data-tabs-main] .ui-tabs__tab').nth(1).focus();
    await page.keyboard.press('ArrowRight');
    await sleep(280);
    const tb2 = await page.evaluate(() => { const root = document.querySelector('[data-tabs-main]'); return { v: UIKit.get(root, 'tabs').value, focus: document.activeElement.getAttribute('data-value') }; });
    await page.keyboard.press('ArrowRight');
    await sleep(280);
    const tb3 = await page.evaluate(() => { const root = document.querySelector('[data-tabs-main]'); return { v: UIKit.get(root, 'tabs').value, focus: document.activeElement.getAttribute('data-value') }; });
    await page.keyboard.press('End');
    await sleep(280);
    const tbEnd = await page.evaluate(() => UIKit.get(document.querySelector('[data-tabs-main]'), 'tabs').value);
    await page.locator('[data-tabs-set="overview"]').click();
    await sleep(280);
    const tb4 = await page.evaluate(() => UIKit.get(document.querySelector('[data-tabs-main]'), 'tabs').value);
    if (JSON.stringify(tb0.sel) !== '["true","false","false","false"]' || tb0.hidden.join() !== 'false,true,true,true' || tb0.on !== 'true' || !/translateX/.test(tb0.tr) || tb0.roles !== 4 || tb0.regions !== 4 || !tb0.pill || !tbPill.alignL || !tbPill.matchW || !tbPill.behind || tbPill.h !== 36 || tbPill.radius < 18 || tb1.api !== 'pools' || JSON.stringify(tb1.hidden) !== '[true,false,true,true]' || !/"value":"pools"/.test(tb1.out) || tb1.tr === tb0.tr || tb2.v !== 'routes' || tb2.focus !== 'routes' || tb3.v !== 'overview' || tb3.focus !== 'overview' || tbEnd !== 'routes' || tb4 !== 'overview') fail('tabs: ' + JSON.stringify({ tb0, tbPill, tb1, tb2, tb3, tbEnd, tb4 }));
    else ok(`tabs: бегунок и панели, пилюля (h=${tbPill.h}px, radius ${tbPill.radius}px) совпадает с вкладкой и лежит под текстом, клик → pools + событие, →/End пропускают disabled и идут по кругу, API select`);

    /* Breadcrumbs */
    await goto(page, '/showcase/#/breadcrumbs');
    await sleep(420);
    const bc = await page.evaluate(() => ({ navs: document.querySelectorAll('.ui-breadcrumbs').length, current: document.querySelectorAll('.ui-breadcrumbs__current[aria-current="page"]').length, compact: !!document.querySelector('.ui-breadcrumbs[data-compact]') }));
    if (bc.navs !== 3 || bc.current !== 3 || !bc.compact) fail('breadcrumbs: ' + JSON.stringify(bc));
    else ok('breadcrumbs: 3 навигации, у каждой aria-current="page", есть data-compact');

    /* Pagination */
    await goto(page, '/showcase/#/pagination');
    await sleep(500);
    const pg0 = await page.evaluate(() => { const r = document.querySelector('[data-page-main]'); const nr = document.querySelector('[data-page-narrow]'); return { btns: [...r.querySelectorAll('button')].map((b) => b.getAttribute('data-page') || b.getAttribute('data-nav')), gaps: r.querySelectorAll('.ui-pagination__gap').length, cur: r.querySelector('[aria-current="page"]').textContent.trim(), narrow: [...nr.querySelectorAll('button')].map((b) => b.getAttribute('data-page') || b.getAttribute('data-nav')) }; });
    await page.locator('[data-page-main] button[data-page="6"]').click();
    await sleep(140);
    const pg1 = await page.evaluate(() => { const r = document.querySelector('[data-page-main]'); return { cur: r.querySelector('[aria-current="page"]').textContent.trim(), api: UIKit.get(r, 'pagination').page, out: document.querySelector('[data-page-out]').textContent, btns: [...r.querySelectorAll('button')].map((b) => b.getAttribute('data-page') || b.getAttribute('data-nav')) }; });
    await page.keyboard.press('ArrowRight');
    await sleep(140);
    const pg2 = await page.evaluate(() => UIKit.get(document.querySelector('[data-page-main]'), 'pagination').page);
    await shot(page, 'w4d-pagination');
    if (pg0.btns.join() !== 'prev,1,4,5,6,12,next' || pg0.gaps !== 2 || pg0.cur !== '5' || pg0.narrow.join() !== 'prev,1,5,12,next' || pg1.cur !== '6' || pg1.api !== 6 || !/страница 6 из 12/.test(pg1.out) || pg1.btns.join() !== 'prev,1,5,6,7,12,next' || pg2 !== 7) fail('pagination: ' + JSON.stringify({ pg0, pg1, pg2 }));
    else ok('pagination: 12 страниц → 1 … 4 5 6 … 12, клик 6 → 6 + событие, → → 7; контейнер 340px → компактный режим 1 … 5 … 12');

    /* DropdownMenu */
    await goto(page, '/showcase/#/dropdown-menu');
    await sleep(450);
    await page.locator('[data-dropdown-trigger]').first().click();
    await sleep(300);
    const dd0 = await page.evaluate(() => { const m = document.querySelector('.ui-dropdown[data-open="true"]'); const tr = document.querySelector('[data-dropdown-trigger]'); return { open: !!m, inBody: !!m && m.parentElement === document.body, expanded: tr.getAttribute('aria-expanded'), focus: document.activeElement.textContent.trim().slice(0, 28), side: m && m.getAttribute('data-side') }; });
    await shot(page, 'w4d-dropdown');
    await page.keyboard.press('ArrowDown');
    const dd1 = await page.evaluate(() => document.activeElement.textContent.trim().slice(0, 28));
    await page.keyboard.press('Escape');
    await sleep(300);
    const dd2 = await page.evaluate(() => ({ open: !!document.querySelector('.ui-dropdown[data-open="true"]'), focusOnTrigger: document.activeElement === document.querySelector('[data-dropdown-trigger]'), out: document.querySelector('[data-dd-out]').textContent }));
    await page.locator('[data-dropdown-trigger]').first().click();
    await sleep(260);
    await page.evaluate(() => document.querySelector('.ui-dropdown[data-open="true"] [data-value="copy"]').click());
    await sleep(360);
    const dd3 = await page.evaluate(() => ({ out: document.querySelector('[data-dd-out]').textContent, hidden: document.querySelector('[data-dropdown-menu]').hidden, focusOnTrigger: document.activeElement === document.querySelector('[data-dropdown-trigger]'), expanded: document.querySelector('[data-dropdown-trigger]').getAttribute('aria-expanded') }));
    await page.locator('[data-dropdown-trigger]').nth(1).click();
    await sleep(260);
    await page.mouse.click(760, 180);
    await sleep(300);
    const dd4 = await page.evaluate(() => !!document.querySelector('.ui-dropdown[data-open="true"]'));
    if (!dd0.open || !dd0.inBody || dd0.expanded !== 'true' || !/^Переименовать/.test(dd0.focus) || dd0.side !== 'bottom' || !/^Дублировать/.test(dd1) || dd2.open || !dd2.focusOnTrigger || !/reason: escape/.test(dd2.out) || !/"value":"copy"/.test(dd3.out) || !/"label":"Дублировать"/.test(dd3.out) || !dd3.hidden || !dd3.focusOnTrigger || dd3.expanded !== 'false' || dd4) fail('dropdown-menu: ' + JSON.stringify({ dd0, dd1, dd2, dd3, dd4 }));
    else ok('dropdown-menu: портал в body, фокус на пунктах (↑/↓), Esc с возвратом фокуса, выбор copy → событие и label без подсказки, клик вне закрывает');

    /* CommandPalette */
    await goto(page, '/showcase/#/command-palette');
    await sleep(500);
    await page.keyboard.press('Control+k');
    await sleep(420);
    const cp0 = await page.evaluate(() => { const r = document.querySelector('[data-ui-command-palette]'); const input = r.querySelector('[data-cmd-input]'); return { open: r.getAttribute('data-open'), hidden: r.hidden, focus: document.activeElement === input, expanded: input.getAttribute('aria-expanded'), items: r.querySelectorAll('.ui-cmd__item').length, groups: r.querySelectorAll('.ui-cmd__group').length, active: r.querySelector('.ui-cmd__item.is-active .ui-cmd__label').textContent, locks: UIKit.overlays.scrollLocks, overflow: getComputedStyle(document.documentElement).overflow, rootInert: r.hasAttribute('inert'), sideInert: document.querySelector('.sc-sidebar').hasAttribute('inert'), layers: UIKit.overlays.inertLayers }; });
    await shot(page, 'w4d-cmd');
    await page.keyboard.type('тариф');
    await sleep(160);
    const cp1 = await page.evaluate(() => [...document.querySelectorAll('.ui-cmd__item .ui-cmd__label')].map((x) => x.textContent));
    await page.keyboard.press('Enter');
    await sleep(380);
    const cp2 = await page.evaluate(() => ({ open: !!document.querySelector('.ui-cmd[data-open="true"]'), hidden: document.querySelector('[data-ui-command-palette]').hidden, out: document.querySelector('[data-cmd-out]').textContent, locks: UIKit.overlays.scrollLocks, sideInert: document.querySelector('.sc-sidebar').hasAttribute('inert'), layers: UIKit.overlays.inertLayers }));
    await page.locator('[data-cmd-open]').click();
    await sleep(380);
    await page.keyboard.type('тема');
    await sleep(160);
    await page.keyboard.press('Enter');
    await sleep(420);
    const cp3 = await page.evaluate(() => ({ theme: UIKit.theme.resolved(), out: document.querySelector('[data-cmd-out]').textContent, hidden: document.querySelector('[data-ui-command-palette]').hidden }));
    await page.evaluate(() => UIKit.theme.set('dark'));
    await page.locator('[data-cmd-open]').click();
    await sleep(320);
    await page.keyboard.type('zzzz');
    await sleep(160);
    const cp4 = await page.evaluate(() => ({ empty: !!document.querySelector('.ui-cmd__empty'), items: document.querySelectorAll('.ui-cmd__item').length }));
    await page.keyboard.press('Escape');
    await sleep(360);
    const cp5 = await page.evaluate(() => ({ open: !!document.querySelector('.ui-cmd[data-open="true"]'), locks: UIKit.overlays.scrollLocks, focusBack: document.activeElement.hasAttribute('data-cmd-open') }));
    if (cp0.open !== 'true' || cp0.hidden || !cp0.focus || cp0.expanded !== 'true' || cp0.items !== 9 || cp0.groups !== 3 || cp0.active !== 'Открыть портфель' || cp0.locks !== 1 || cp0.overflow !== 'hidden' || cp0.rootInert || !cp0.sideInert || cp0.layers !== 1 || cp1.join() !== 'Тарифы и подписка' || cp2.open || !cp2.hidden || !/"label":"Тарифы и подписка"/.test(cp2.out) || cp2.locks !== 0 || cp2.sideInert || cp2.layers !== 0 || cp3.theme !== 'light' || !/Переключить тему/.test(cp3.out) || !cp3.hidden || !cp4.empty || cp4.items !== 0 || cp5.open || cp5.locks !== 0 || !cp5.focusBack) fail('command-palette: ' + JSON.stringify({ cp0, cp1, cp2, cp3, cp4, cp5 }));
    else ok('command-palette: Ctrl+K → 9 команд в 3 группах, фокус в поле, scroll-lock и inert-фон (inertLayers=1); «тариф» → 1 команда, Enter → run + закрытие и снятие inert; «тема» переключает тему; пустой запрос → заглушка; Esc возвращает фокус');

    if (errors.length) fail('волна 4 (навигация, desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4 (навигация): консоль чистая');
    await context.close();
  }

  /* Волна 4, навигация — мобильный 390 */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    const n4 = ['header', 'tabs', 'breadcrumbs', 'pagination', 'sidebar', 'dropdown-menu', 'command-palette', 'footer'];
    let clean = 0;
    for (const id of n4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(400);
      const o = await noOverflow(page);
      if (!o.overflow) clean++; else fail(`волна 4 «${id}» 390: горизонтальный скролл (${o.sw} > ${o.iw})`);
    }
    ok(`волна 4, навигация (390): ${clean}/${n4.length} страниц без горизонтального скролла`);

    /* Header 390 */
    await goto(page, '/showcase/#/header');
    await sleep(450);
    const h0 = await page.evaluate(() => ({ nav: getComputedStyle(document.querySelector('.ui-header__nav')).display, burger: getComputedStyle(document.querySelector('[data-header-toggle]')).display, hidden: document.querySelector('.ui-header__panel').hidden, links: document.querySelectorAll('.ui-header__panel-link').length }));
    await page.locator('[data-header-toggle]').click();
    await sleep(400);
    const h1 = await page.evaluate(() => ({ open: document.querySelector('.ui-header__panel').getAttribute('data-open'), hidden: document.querySelector('.ui-header__panel').hidden, expanded: document.querySelector('[data-header-toggle]').getAttribute('aria-expanded'), label: document.querySelector('[data-header-toggle]').getAttribute('aria-label'), out: document.querySelector('[data-header-out]').textContent }));
    await shot(page, 'w4d-header-390');
    await page.locator('.ui-header__panel-link').nth(1).click();
    await sleep(340);
    const h2 = await page.evaluate(() => ({ hidden: document.querySelector('.ui-header__panel').hidden, expanded: document.querySelector('[data-header-toggle]').getAttribute('aria-expanded') }));
    await page.locator('[data-header-toggle]').click();
    await sleep(360);
    await page.keyboard.press('Escape');
    await sleep(320);
    const h3 = await page.evaluate(() => ({ hidden: document.querySelector('.ui-header__panel').hidden, focus: document.activeElement === document.querySelector('[data-header-toggle]') }));
    if (h0.nav !== 'none' || h0.burger !== 'grid' || !h0.hidden || h0.links !== 3 || h1.open !== 'true' || h1.hidden || h1.expanded !== 'true' || h1.label !== 'Закрыть меню' || !/ui:header:open/.test(h1.out) || !h2.hidden || h2.expanded !== 'false' || !h3.hidden || !h3.focus) fail('header 390: ' + JSON.stringify({ h0, h1, h2, h3 }));
    else ok('header 390: бургер открывает панель из 3 ссылок (aria-expanded/label), клик по ссылке и Esc закрывают');

    /* Tabs 390 */
    await goto(page, '/showcase/#/tabs');
    await sleep(500);
    const t3 = await page.evaluate(() => { const r = document.querySelector('[data-tabs-main]'); const ind = r.querySelector('.ui-tabs__indicator'); return { listOw: r.querySelector('.ui-tabs__list').scrollWidth > r.querySelector('.ui-tabs__list').clientWidth + 1, on: ind.getAttribute('data-on'), w: parseFloat(ind.style.width) || 0, tr: ind.style.transform }; });
    if (t3.on !== 'true' || !(t3.w > 0) || !/translateX/.test(t3.tr)) fail('tabs 390: индикатор не спозиционирован ' + JSON.stringify(t3));
    else ok('tabs 390: список скроллится внутри (страница без переполнения), бегунок виден');

    /* Breadcrumbs 390 */
    await goto(page, '/showcase/#/breadcrumbs');
    await sleep(420);
    const b3 = await page.evaluate(() => [...document.querySelectorAll('.ui-breadcrumbs')].map((n) => [...n.querySelectorAll('.ui-breadcrumbs__item')].map((li) => getComputedStyle(li).display)));
    if (b3[0].some((d) => d === 'none') || b3[2].filter((d) => d === 'none').length !== 3) fail('breadcrumbs 390: ' + JSON.stringify(b3));
    else ok('breadcrumbs 390: обычный путь виден полностью; data-compact скрыл 3 промежуточных пункта');

    /* Pagination 390 */
    await goto(page, '/showcase/#/pagination');
    await sleep(500);
    const p3 = await page.evaluate(() => { const r = document.querySelector('[data-page-main]'); return { btns: [...r.querySelectorAll('button')].map((b) => b.getAttribute('data-page') || b.getAttribute('data-nav')), gaps: r.querySelectorAll('.ui-pagination__gap').length, listH: Math.round(r.querySelector('.ui-pagination__list').getBoundingClientRect().height), btnW: Math.round(r.querySelector('button').getBoundingClientRect().width) }; });
    await shot(page, 'w4d-pagination-390');
    if (p3.btns.join() !== 'prev,1,5,12,next' || p3.gaps !== 2 || p3.listH !== 44 || p3.btnW !== 44) fail('pagination 390: ' + JSON.stringify(p3));
    else ok('pagination 390: компактный режим 1 … 5 … 12, кнопки 44px, одна строка');

    /* Sidebar 390 */
    await goto(page, '/showcase/#/sidebar');
    await sleep(500);
    const s0 = await page.evaluate(() => ({ x: Math.round(document.querySelector('#sc-sidebar-demo').getBoundingClientRect().left), burger: getComputedStyle(document.querySelector('.sc-sb-burger')).display }));
    await page.locator('.sc-sb-burger').click();
    await sleep(430);
    const s1 = await page.evaluate(() => { const sb = document.querySelector('#sc-sidebar-demo'); const bd = document.querySelector('.ui-sidebar__backdrop'); return { open: sb.getAttribute('data-open'), x: Math.round(sb.getBoundingClientRect().left), w: Math.round(sb.getBoundingClientRect().width), backdrop: bd && bd.getAttribute('data-open'), locks: UIKit.overlays.scrollLocks, focusIn: sb.contains(document.activeElement), overflow: getComputedStyle(document.documentElement).overflow, sibInert: sb.nextElementSibling.hasAttribute('inert'), backdropInert: bd ? bd.hasAttribute('inert') : null, sbInert: sb.hasAttribute('inert'), layers: UIKit.overlays.inertLayers }; });
    await shot(page, 'w4d-sidebar-390');
    await page.keyboard.press('Escape');
    await sleep(440);
    const s2 = await page.evaluate(() => ({ open: document.querySelector('#sc-sidebar-demo').hasAttribute('data-open'), locks: UIKit.overlays.scrollLocks, focusBack: document.activeElement === document.querySelector('.sc-sb-burger'), overflow: getComputedStyle(document.documentElement).overflow, sibInert: document.querySelector('#sc-sidebar-demo').nextElementSibling.hasAttribute('inert'), layers: UIKit.overlays.inertLayers }));
    await page.locator('.sc-sb-burger').click();
    await sleep(400);
    await page.locator('#sc-sidebar-demo .ui-sidebar__link').nth(1).click();
    await sleep(440);
    const s3 = await page.evaluate(() => ({ open: document.querySelector('#sc-sidebar-demo').hasAttribute('data-open'), locks: UIKit.overlays.scrollLocks }));
    await page.locator('.sc-sb-burger').click();
    await sleep(400);
    await page.mouse.click(360, 420);
    await sleep(440);
    const s4 = await page.evaluate(() => ({ open: document.querySelector('#sc-sidebar-demo').hasAttribute('data-open'), locks: UIKit.overlays.scrollLocks }));
    if (s0.x >= 0 || s0.burger !== 'grid' || s1.open !== 'true' || s1.x !== 0 || s1.w !== 300 || s1.backdrop !== 'true' || s1.locks !== 1 || !s1.focusIn || s1.overflow !== 'hidden' || !s1.sibInert || s1.backdropInert !== false || s1.sbInert !== false || s1.layers !== 1 || s2.open || s2.locks !== 0 || !s2.focusBack || s2.overflow !== 'visible' || s2.sibInert || s2.layers !== 0 || s3.open || s3.locks !== 0 || s4.open || s4.locks !== 0) fail('sidebar 390: ' + JSON.stringify({ s0, s1, s2, s3, s4 }));
    else ok('sidebar 390: off-canvas 300px, backdrop (не inert), inert-фон контента и inertLayers=1, focus trap и scroll-lock; закрытие по Esc (фокус возвращается, inert снят), клику по ссылке и по фону');

    /* DropdownMenu 390 */
    await goto(page, '/showcase/#/dropdown-menu');
    await sleep(450);
    await page.locator('[data-dropdown-trigger]').first().click();
    await sleep(320);
    const d3 = await page.evaluate(() => { const m = document.querySelector('.ui-dropdown[data-open="true"]'); const r = m.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), vw: innerWidth, vh: innerHeight, ow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await shot(page, 'w4d-dropdown-390');
    await page.keyboard.press('Escape');
    await sleep(250);
    if (d3.left < 0 || d3.right > d3.vw || d3.bottom > d3.vh || d3.top < 0 || d3.ow) fail('dropdown-menu 390: ' + JSON.stringify(d3));
    else ok('dropdown-menu 390: меню в пределах экрана, страница без переполнения');

    /* CommandPalette 390 */
    await goto(page, '/showcase/#/command-palette');
    await sleep(450);
    await page.locator('[data-cmd-open]').click();
    await sleep(430);
    const c3 = await page.evaluate(() => { const r = document.querySelector('.ui-cmd__dialog').getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), vw: innerWidth, items: document.querySelectorAll('.ui-cmd__item').length, ow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await shot(page, 'w4d-cmd-390');
    await page.keyboard.press('Escape');
    await sleep(350);
    if (c3.left < 0 || c3.right > c3.vw || c3.top < 0 || c3.items !== 9 || c3.ow) fail('command-palette 390: ' + JSON.stringify(c3));
    else ok('command-palette 390: диалог 12px от краёв, 9 команд, без переполнения');

    /* Footer 390 */
    await goto(page, '/showcase/#/footer');
    await sleep(420);
    const f3 = await page.evaluate(() => ({ cols: document.querySelector('.ui-footer__cols').children.length, links: document.querySelectorAll('.ui-footer__link').length, top: getComputedStyle(document.querySelector('.ui-footer > .ui-footer__in')).gridTemplateColumns.split(' ').length }));
    await shot(page, 'w4d-footer-390');
    if (f3.cols !== 3 || f3.links !== 14 || f3.top !== 1) fail('footer 390: ' + JSON.stringify(f3));
    else ok('footer 390: 3 колонки и 14 ссылок, верх складывается в одну колонку');

    if (errors.length) fail('волна 4 (навигация, 390): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4, навигация (390): консоль чистая');
    await context.close();
  }

  /* ══ Волна 4 — тяжёлые формы (Slider, Stepper, FileUpload) ══════════ */
  console.log('▸ Волна 4 — тяжёлые формы (Slider, Stepper, FileUpload)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    const f4 = ['slider', 'stepper', 'file-upload'];
    let clean = 0;
    for (const id of f4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(480);
      const has = await page.evaluate(() => !!document.querySelector('.sc-sec'));
      const o = await noOverflow(page);
      if (has && !o.overflow) clean++; else fail(`волна 4 «${id}»: демо не отрисовано или переполнение`);
    }
    ok(`волна 4 (формы): ${clean}/${f4.length} страниц открылись без переполнения`);

    /* Slider */
    await goto(page, '/showcase/#/slider');
    await sleep(520);
    const sl0 = await page.evaluate(() => {
      const s = document.querySelector('[data-slider-single]'); const r = document.querySelector('[data-slider-range]');
      const th = s.querySelector('.ui-slider__thumb'); const rths = [...r.querySelectorAll('.ui-slider__thumb')];
      return { role: th.getAttribute('role'), now: th.getAttribute('aria-valuenow'), vtext: th.getAttribute('aria-valuetext'), min: th.getAttribute('aria-valuemin'), max: th.getAttribute('aria-valuemax'), range: rths.map((t) => [t.getAttribute('aria-valuenow'), t.getAttribute('aria-valuetext')]), single: UIKit.get(s, 'slider').value, rv: UIKit.get(r, 'slider').value, fill: s.querySelector('.ui-slider__fill').style.transform, disabled: document.querySelectorAll('[data-ui-slider][data-disabled] .ui-slider__thumb[tabindex="-1"]').length };
    });
    await page.locator('[data-slider-single] .ui-slider__thumb').focus();
    await page.keyboard.press('ArrowRight');
    await sleep(90);
    const sl1 = await page.evaluate(() => ({ v: UIKit.get(document.querySelector('[data-slider-single]'), 'slider').value, out: document.querySelector('[data-slider-com-out]').textContent }));
    await page.keyboard.press('End');
    await sleep(80);
    const sl2 = await page.evaluate(() => UIKit.get(document.querySelector('[data-slider-single]'), 'slider').value);
    await page.keyboard.press('Home');
    await page.keyboard.press('PageUp');
    await sleep(90);
    const sl3 = await page.evaluate(() => UIKit.get(document.querySelector('[data-slider-single]'), 'slider').value);
    await page.locator('[data-slider-range] .ui-slider__thumb').first().focus();
    await page.keyboard.press('End');
    await sleep(90);
    const sl4 = await page.evaluate(() => UIKit.get(document.querySelector('[data-slider-range]'), 'slider').value);
    await page.keyboard.press('PageDown');
    await sleep(90);
    const sl5 = await page.evaluate(() => UIKit.get(document.querySelector('[data-slider-range]'), 'slider').value);
    await page.locator('[data-slider-set="72"]').click();
    await sleep(120);
    const sl6 = await page.evaluate(() => ({ v: UIKit.get(document.querySelector('[data-slider-single]'), 'slider').value, out: document.querySelector('[data-slider-com-out]').textContent, log: document.querySelector('[data-slider-out]').textContent }));
    await page.locator('[data-slider-set="3,12"]').click();
    await sleep(120);
    const sl7 = await page.evaluate(() => ({ v: UIKit.get(document.querySelector('[data-slider-range]'), 'slider').value, out: document.querySelector('[data-slider-range-out]').textContent }));
    const sbox = await page.locator('[data-slider-single] .ui-slider__track').boundingBox();
    const sth = await page.locator('[data-slider-single] .ui-slider__thumb').boundingBox();
    await page.mouse.move(sth.x + sth.width / 2, sth.y + sth.height / 2);
    await page.mouse.down();
    await page.mouse.move(sbox.x + sbox.width * 0.2, sth.y + sth.height / 2, { steps: 8 });
    await page.mouse.up();
    await sleep(160);
    const sl8 = await page.evaluate(() => { const s = document.querySelector('[data-slider-single]'); return { v: UIKit.get(s, 'slider').value, drag: s.classList.contains('is-drag'), out: document.querySelector('[data-slider-com-out]').textContent }; });
    await shot(page, 'w4e-slider');
    if (sl0.role !== 'slider' || sl0.now !== '40' || sl0.vtext !== '40%' || sl0.min !== '0' || sl0.max !== '100' || JSON.stringify(sl0.range) !== '[["4.5","4,5%"],["9","9%"]]' || sl0.single !== 40 || JSON.stringify(sl0.rv) !== '[4.5,9]' || !/translateX\(0%\) scaleX\(0\.4/.test(sl0.fill) || sl0.disabled !== 1 || sl1.v !== 41 || sl1.out !== '41%' || sl2 !== 100 || sl3 !== 10 || JSON.stringify(sl4) !== '[9,9]' || JSON.stringify(sl5) !== '[4,9]' || sl6.v !== 72 || sl6.out !== '72%' || !/"value":72/.test(sl6.log) || JSON.stringify(sl7.v) !== '[3,12]' || sl7.out !== '3% — 12%' || sl8.v !== 20 || sl8.drag || sl8.out !== '20%') fail('slider: ' + JSON.stringify({ sl0, sl1, sl2, sl3, sl4, sl5, sl6, sl7, sl8 }));
    else ok('slider: ARIA и заполнение (40%, диапазон [4.5, 9]), клавиатура (41 → 100 → 10), диапазон не пересекается ([9,9] → [4,9]), API set, перетаскивание → 20%');

    /* Stepper */
    await goto(page, '/showcase/#/stepper');
    await sleep(500);
    const st0 = await page.evaluate(() => { const s = document.querySelector('[data-stepper-a]'); const inp = s.querySelector('.ui-stepper__input'); return { val: UIKit.get(s, 'stepper').value, input: inp.value, now: inp.getAttribute('aria-valuenow'), role: inp.getAttribute('role'), vmin: inp.getAttribute('aria-valuemin'), vmax: inp.getAttribute('aria-valuemax'), downDis: s.querySelector('[data-step-dir="-1"]').disabled, upDis: s.querySelector('[data-step-dir="1"]').disabled, smVal: document.querySelector('[data-ui-stepper][data-size="sm"] .ui-stepper__input').value, smNow: document.querySelector('[data-ui-stepper][data-size="sm"] .ui-stepper__input').getAttribute('aria-valuenow'), bUnit: document.querySelector('[data-stepper-b] .ui-stepper__unit').textContent }; });
    await page.locator('[data-stepper-a] [data-step-dir="1"]').click();
    await sleep(90);
    const st1 = await page.evaluate(() => ({ v: UIKit.get(document.querySelector('[data-stepper-a]'), 'stepper').value, out: document.querySelector('[data-stepper-out]').textContent }));
    await page.locator('[data-stepper-a] .ui-stepper__input').focus();
    await page.keyboard.press('ArrowDown');
    await sleep(60);
    await page.keyboard.press('PageUp');
    await sleep(80);
    const st2 = await page.evaluate(() => UIKit.get(document.querySelector('[data-stepper-a]'), 'stepper').value);
    await page.locator('[data-stepper-a] .ui-stepper__input').fill('99');
    await page.keyboard.press('Enter');
    await sleep(90);
    const st3 = await page.evaluate(() => { const s = document.querySelector('[data-stepper-a]'); return { v: UIKit.get(s, 'stepper').value, upDis: s.querySelector('[data-step-dir="1"]').disabled, input: s.querySelector('.ui-stepper__input').value }; });
    await page.locator('[data-stepper-a] .ui-stepper__input').fill('abc');
    await page.keyboard.press('Tab');
    await sleep(90);
    const st4 = await page.evaluate(() => document.querySelector('[data-stepper-a] .ui-stepper__input').value);
    await page.locator('[data-stepper-set="9"]').click();
    await sleep(80);
    await page.locator('[data-stepper-up]').click();
    await sleep(80);
    const st5 = await page.evaluate(() => UIKit.get(document.querySelector('[data-stepper-a]'), 'stepper').value);
    await shot(page, 'w4e-stepper');
    if (st0.val !== 3 || st0.input !== '3' || st0.now !== '3' || st0.role !== 'spinbutton' || st0.vmin !== '1' || st0.vmax !== '12' || st0.downDis || st0.upDis || st0.smVal !== '2,5' || st0.smNow !== '2.5' || st0.bUnit !== '%' || st1.v !== 4 || !/Количество маршрутов/.test(st1.out) || st2 !== 12 || st3.v !== 12 || !st3.upDis || st3.input !== '12' || st4 !== '12' || st5 !== 10) fail('stepper: ' + JSON.stringify({ st0, st1, st2, st3, st4, st5 }));
    else ok('stepper: spinbutton + ARIA, «+» → 4 + событие, клавиатура → 12, ввод 99 → кламп 12 и блок «+», «abc» → возврат, API set(9)+stepUp → 10, sm «2,5»');

    /* FileUpload */
    await goto(page, '/showcase/#/file-upload');
    await sleep(500);
    const fu0 = await page.evaluate(() => { const r = document.querySelector('[data-upload-main]'); const inp = r.querySelector('input[type=file]'); const z = r.querySelector('.ui-upload__zone'); return { zoneTag: z.tagName, title: r.querySelector('.ui-upload__title').textContent, multiple: inp.multiple, accept: inp.accept, listHidden: r.querySelector('.ui-upload__list').hidden }; });
    await page.locator('[data-upload-demo]').click();
    await sleep(200);
    const fu1 = await page.evaluate(() => { const r = document.querySelector('[data-upload-main]'); return { items: [...r.querySelectorAll('.ui-upload__name')].map((x) => x.textContent), sizes: [...r.querySelectorAll('.ui-upload__size')].map((x) => x.textContent), out: document.querySelector('[data-upload-out]').textContent, hidden: r.querySelector('.ui-upload__list').hidden, status: r.querySelector('[role="status"]').textContent }; });
    await shot(page, 'w4e-upload');
    await page.locator('[data-upload-demo]').click();
    await sleep(200);
    const fu2 = await page.evaluate(() => document.querySelectorAll('[data-upload-main] .ui-upload__item').length);
    await page.locator('[data-upload-main] input[type=file]').setInputFiles({ name: 'data.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\n1,2\n') });
    await sleep(220);
    const fu3 = await page.evaluate(() => [...document.querySelectorAll('[data-upload-main] .ui-upload__name')].map((x) => x.textContent));
    await page.evaluate(() => document.querySelector('[data-upload-main]').setAttribute('data-max-size', '0.0001'));
    await page.locator('[data-upload-main] input[type=file]').setInputFiles({ name: 'small.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(2048) });
    await sleep(220);
    const fu4 = await page.evaluate(() => { const r = document.querySelector('[data-upload-main]'); return { n: r.querySelectorAll('.ui-upload__item').length, out: document.querySelector('[data-upload-out]').textContent }; });
    await page.evaluate(() => document.querySelector('[data-upload-main]').setAttribute('data-max-size', '10'));
    const fu5 = await page.evaluate(() => {
      const r = document.querySelector('[data-upload-main]');
      const dt = new DataTransfer();
      dt.items.add(new File([new Uint8Array(3000)], 'drop.pdf', { type: 'application/pdf' }));
      r.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }));
      const dragOn = r.getAttribute('data-drag');
      r.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
      r.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      return { dragOn, dragAfter: r.getAttribute('data-drag'), n: r.querySelectorAll('.ui-upload__item').length, names: [...r.querySelectorAll('.ui-upload__name')].map((x) => x.textContent) };
    });
    await page.locator('[data-upload-main] .ui-upload__remove').last().click();
    await sleep(120);
    const fu6 = await page.evaluate(() => ({ n: document.querySelectorAll('[data-upload-main] .ui-upload__item').length, out: document.querySelector('[data-upload-out]').textContent }));
    await page.locator('[data-upload-clear]').click();
    await sleep(120);
    const fu7 = await page.evaluate(() => { const r = document.querySelector('[data-upload-main]'); return { n: r.querySelectorAll('.ui-upload__item').length, hidden: r.querySelector('.ui-upload__list').hidden }; });
    await page.locator('[data-upload-single] input[type=file]').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.alloc(100) });
    await sleep(160);
    await page.locator('[data-upload-single] input[type=file]').setInputFiles({ name: 'b.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(200) });
    await sleep(160);
    const fu8 = await page.evaluate(() => [...document.querySelectorAll('[data-upload-single] .ui-upload__name')].map((x) => x.textContent));
    if (fu0.zoneTag !== 'BUTTON' || !/Перетащите файлы/.test(fu0.title) || !fu0.multiple || fu0.accept !== '.pdf,.csv,.png,.jpg,.jpeg' || !fu0.listHidden || fu1.items.join() !== 'portfolio-q4.pdf,transactions.csv,allocation-chart.png' || fu1.sizes.join() !== '24 КБ,860 Б,117 КБ' || fu1.hidden || !/reject/.test(fu1.out) || !/notes\.txt/.test(fu1.out) || !/Добавлено файлов: 3/.test(fu1.status) || fu2 !== 3 || fu3.join() !== 'portfolio-q4.pdf,transactions.csv,allocation-chart.png,data.csv' || fu4.n !== 4 || !/reason":"size"/.test(fu4.out) || fu5.dragOn !== 'true' || fu5.dragAfter !== null || fu5.n !== 5 || !fu5.names.includes('drop.pdf') || fu6.n !== 4 || !/remove/.test(fu6.out) || fu7.n !== 0 || !fu7.hidden || fu8.join() !== 'b.jpg') fail('file-upload: ' + JSON.stringify({ fu0, fu1, fu2, fu3, fu4, fu5, fu6, fu7, fu8 }));
    else ok('file-upload: кнопка-зона + input[multiple,accept], демо-файлы (3 принято, notes.txt отклонён по типу), дубликаты игнорируются, setInputFiles, лимит размера, drag-over/drop, удаление, clear, одиночный режим заменяет файл');

    if (errors.length) fail('волна 4 (формы, desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4 (формы): консоль чистая');
    await context.close();
  }

  /* Волна 4, тяжёлые формы — мобильный 390 */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    const f4 = ['slider', 'stepper', 'file-upload'];
    let clean = 0;
    for (const id of f4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(420);
      const o = await noOverflow(page);
      if (!o.overflow) clean++; else fail(`волна 4 «${id}» 390: горизонтальный скролл (${o.sw} > ${o.iw})`);
    }
    ok(`волна 4, формы (390): ${clean}/${f4.length} страниц без горизонтального скролла`);
    await goto(page, '/showcase/#/stepper');
    await sleep(450);
    const sm = await page.evaluate(() => { const b = document.querySelector('[data-stepper-a] [data-step-dir="1"]').getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; });
    if (sm.w !== 40 || sm.h !== 40) fail('stepper 390: кнопки должны быть 40px (' + JSON.stringify(sm) + ')'); else ok('stepper 390: кнопки 40×40');
    await goto(page, '/showcase/#/slider');
    await sleep(450);
    const slb = await page.evaluate(() => { const s = document.querySelector('[data-slider-single]'); return { thumb: Math.round(s.querySelector('.ui-slider__thumb').getBoundingClientRect().width), trackW: Math.round(s.querySelector('.ui-slider__track').getBoundingClientRect().width) }; });
    if (slb.thumb !== 22 || slb.trackW < 200) fail('slider 390: ' + JSON.stringify(slb)); else ok('slider 390: трек ' + slb.trackW + 'px, бегунок 22px');
    await goto(page, '/showcase/#/file-upload');
    await sleep(450);
    await page.locator('[data-upload-demo]').click();
    await sleep(250);
    const fu = await page.evaluate(() => { const r = document.querySelector('[data-upload-main]'); return { n: r.querySelectorAll('.ui-upload__item').length, ow: document.documentElement.scrollWidth > innerWidth + 1, rm: Math.round(r.querySelector('.ui-upload__remove').getBoundingClientRect().width) }; });
    await shot(page, 'w4e-upload-390');
    if (fu.n !== 3 || fu.ow || fu.rm !== 44) fail('file-upload 390: ' + JSON.stringify(fu)); else ok('file-upload 390: 3 файла в списке, кнопка удаления 44px, без переполнения');
    if (errors.length) fail('волна 4 (формы, 390): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4, формы (390): консоль чистая');
    await context.close();
  }

  /* ══ Стекло: data-variant="glass" и проброс токенов ══════════════════ */
  console.log('▸ Стекло: data-variant="glass" (Input, Textarea, Select, Stepper) и токены --ui-glass-*');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await goto(page, '/showcase/#/select');
    await sleep(850);
    const g0 = await page.evaluate(() => {
      const sel = document.querySelector('[data-glass-select]');
      const wrap = sel.closest('.ui-select-wrap'); const trig = wrap.querySelector('.ui-select__trigger');
      UIKit.get(sel, 'select').open();
      return { wrapVariant: wrap.getAttribute('data-variant'), trigVariant: trig.getAttribute('data-variant'), trigBf: getComputedStyle(trig).backdropFilter, trigBg: getComputedStyle(trig).backgroundImage };
    });
    await sleep(380);
    const g1 = await page.evaluate(() => {
      const pop = document.querySelector('.ui-select__popup:not([hidden])');
      const st = (el) => { const s = getComputedStyle(el); return { bf: s.backdropFilter, bg: s.backgroundImage, sh: s.boxShadow }; };
      return {
        popVariant: pop.getAttribute('data-variant'), pop: st(pop),
        input: st(document.querySelector('#sc-glass-amount')),
        textarea: st(document.querySelector('#sc-glass-note')),
        stepper: st(document.querySelector('.ui-stepper[data-variant="glass"]'))
      };
    });
    await page.evaluate(() => UIKit.get(document.querySelector('[data-glass-select]'), 'select').close());
    await sleep(220);
    /* акцентное стекло: токены --ui-glass-* с контейнера доходят до триггера и портального списка */
    const g2 = await page.evaluate(() => new Promise((res) => {
      const sel = document.querySelector('select.ui-select[aria-label="Актив (акцентное стекло)"]');
      UIKit.get(sel, 'select').open();
      setTimeout(() => {
        const pop = document.querySelector('.ui-select__popup:not([hidden])');
        const trig = sel.closest('.ui-select-wrap').querySelector('.ui-select__trigger');
        const out = { popVariant: pop.getAttribute('data-variant'), popBg: getComputedStyle(pop).backgroundImage, trigBg: getComputedStyle(trig).backgroundImage, inline: pop.style.getPropertyValue('--ui-glass-bg') };
        UIKit.get(sel, 'select').close();
        res(out);
      }, 260);
    }));
    /* точечный проброс компонентных переменных --ui-input-* на инстанс */
    const g3 = await page.evaluate(() => {
      const host = document.querySelector('.sc-example__preview');
      const el = document.createElement('input');
      el.className = 'ui-input'; el.setAttribute('aria-label', 'Проверка токенов');
      el.style.setProperty('--ui-input-bg', 'rgb(1, 2, 3)');
      el.style.setProperty('--ui-input-line', 'rgb(4, 5, 6)');
      host.appendChild(el);
      const s = getComputedStyle(el);
      const out = { bg: s.backgroundColor, sh: s.boxShadow };
      el.remove();
      return out;
    });
    /* фокус на glass-поле сохраняет блик и тень (слои gloss не теряются; ждём transition box-shadow) */
    await page.evaluate(() => document.querySelector('#sc-glass-amount').focus());
    await sleep(260);
    const g4 = await page.evaluate(() => {
      const el = document.querySelector('#sc-glass-amount');
      const out = { sh: getComputedStyle(el).boxShadow };
      el.blur();
      return out;
    });
    const f = (o) => typeof o === 'string';
    const okGlass = g0.wrapVariant === 'glass' && g0.trigVariant === 'glass' && /blur\(16px\)/.test(g0.trigBf) && /linear-gradient/.test(g0.trigBg)
      && g1.popVariant === 'glass' && /blur\(16px\)/.test(g1.pop.bf) && /linear-gradient/.test(g1.pop.bg) && /inset/.test(g1.pop.sh)
      && /blur\(16px\)/.test(g1.input.bf) && /linear-gradient/.test(g1.input.bg) && /linear-gradient/.test(g1.textarea.bg) && /linear-gradient/.test(g1.stepper.bg)
      && /rgb\(1, 2, 3\)/.test(g3.bg) && /rgb\(4, 5, 6\)/.test(g3.sh)
      && g2.popVariant === 'glass' && g2.popBg === g2.trigBg && /linear-gradient/.test(g2.popBg) && /0\.3\)/.test(g2.popBg)
      && /143, 116, 255/.test(g4.sh) && /inset/.test(g4.sh) && f(g4.sh);
    if (!okGlass) fail('glass: ' + JSON.stringify({ g0, g1, g2, g3, g4 }).slice(0, 1600));
    else ok('glass: Select (триггер + портальный список), Input, Textarea, Stepper — градиент + blur(16px) saturate(1.5); токены --ui-glass-* с контейнера доходят до портала; --ui-input-bg/line пробрасываются на инстанс; фокус сохраняет блик и тень');

    /* нативный фолбэк select без JS-улучшения (data-native) тоже умеет стекло */
    const g5 = await page.evaluate(() => {
      const el = document.createElement('select');
      el.className = 'ui-select'; el.setAttribute('data-variant', 'glass'); el.setAttribute('aria-label', 'Нативный glass');
      el.innerHTML = '<option>Nova</option>';
      document.querySelector('.sc-example__preview').appendChild(el);
      const s = getComputedStyle(el);
      const out = { bf: s.backdropFilter, bg: s.backgroundImage };
      el.remove();
      return out;
    });
    if (!/blur\(16px\)/.test(g5.bf) || !/linear-gradient/.test(g5.bg)) fail('glass (нативный select): ' + JSON.stringify(g5));
    else ok('glass: нативный select[data-variant="glass"] (фолбэк без JS) получает тот же материал');
    if (errors.length) fail('glass: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('glass: консоль чистая');
    await context.close();
  }

  /* ══ i18n: UIKit.locale — дефолты, переопределение до монтирования ══ */
  console.log('▸ i18n: UIKit.locale (переопределение микротекстов до монтирования, интерполяция, reset)');
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    const localeHtml = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/dist/ui-kit.css">
<script src="/dist/ui-kit.js"></script>
<script>
window.__localeDefaults = Object.keys(UIKit.locale.get()).length;
UIKit.locale.set({
  'select.label': 'Choose a value',
  'select.placeholder': 'Pick one…',
  'select.empty': 'No options',
  'stepper.label': 'Number',
  'stepper.decrease': 'Decrease',
  'stepper.increase': 'Increase',
  'slider.label': 'Value',
  'slider.rangeMin': '{label} — min',
  'slider.rangeMax': '{label} — max',
  'pagination.label': 'Pages',
  'pagination.prev': 'Previous page',
  'pagination.next': 'Next page',
  'pagination.page': 'Page {n}',
  'pagination.current': 'Page {n}, current',
  'file-upload.title': 'Choose a file',
  'file-upload.listLabel': 'Selected files',
  'file-upload.remove': 'Remove file {name}',
  'file-upload.added': 'Files added: {count}.',
  'file-upload.addedRejected': 'Added: {added}. Rejected: {rejected}.',
  'file-upload.removed': 'File “{name}” removed.',
  'file-upload.cleared': 'File list cleared.',
  'file-upload.rejectType': 'File “{name}”: invalid type.',
  'file-upload.rejectSize': 'File “{name}” exceeds {max} {unit}.',
  'file-upload.rejectDuplicate': 'File “{name}” already added.',
  'file-upload.rejectCount': 'File limit reached: {max}.',
  'file-upload.rejectGeneric': 'File “{name}” not added.',
  'file-upload.unitB': 'B', 'file-upload.unitKb': 'KB', 'file-upload.unitMb': 'MB',
  'command-palette.label': 'Command palette',
  'command-palette.list': 'Commands',
  'command-palette.defaultGroup': 'Commands',
  'command-palette.emptyTitle': 'Nothing found',
  'command-palette.emptyText': 'Try another query.',
  'confirm.label': 'Confirmation',
  'confirm.title': 'Confirm action?',
  'confirm.ok': 'Confirm',
  'confirm.cancel': 'Cancel',
  'toast.region': 'Notifications',
  'toast.close': 'Close notification',
  'header.open': 'Open menu',
  'header.close': 'Close menu',
  'popover.label': 'Popover',
  'gauge.label': 'Gauge value',
  'globe.label': 'Globe',
  'prompt-bar.recording': 'Recording. Press again to finish.',
  'prompt-bar.recorded': 'Recording finished.',
  'prompt-bar.recordEmpty': 'Recording finished — no text recognized.',
  'prompt-bar.sent': 'Prompt sent, waiting for response.',
  'dropdown-menu.label': 'Menu',
  'resizable.label': 'Resize panels',
  'resizable.value': '{value}%',
  'input-otp.label': 'Verification code',
  'combobox.label': 'Pick from list',
  'combobox.toggle': 'Open list',
  'combobox.clear': 'Clear',
  'combobox.empty': 'Nothing found',
  'calendar.label': 'Calendar',
  'calendar.prev': 'Previous month',
  'calendar.next': 'Next month',
  'date-picker.label': 'Date',
  'date-picker.placeholder': 'Pick a date',
  'date-picker.placeholderRange': 'Pick a range',
  'date-picker.toggle': 'Open calendar',
  'date-picker.clear': 'Clear date',
  'context-menu.label': 'Context menu',
  'hover-card.label': 'Details',
  'data-table.selected': 'Selected: {count}',
  'data-table.clear': 'Clear selection',
  'data-table.empty': 'No data',
  'data-table.loading': 'Loading data…',
  'data-table.selectAll': 'Select all rows',
  'data-table.selectRow': 'Select row {name}',
  'data-table.sort': 'Sort: {label}',
  'data-table.pages': 'Table pages',
  'data-table.range': 'Showing {from}–{to} of {total}',
  'chart.label': 'Chart',
  'chart.noData': 'No data to display',
  'chart.series': 'Value',
  'chart.hint': 'Use left/right arrows to explore values',
  'message-scroller.label': 'Message feed',
  'message-scroller.jump': 'Jump to new messages',
  'code-block.label': 'Code',
  'code-block.copy': 'Copy',
  'code-block.copied': 'Copied',
  'code-block.error': 'Copy failed',
  'code-block.copyLabel': 'Copy code to clipboard'
});
</script>
</head>
<body class="ui-root" style="padding:16px;display:flex;flex-direction:column;gap:12px">
<header class="ui-header" data-ui-header>
  <div class="ui-header__in">
    <a class="ui-header__brand" href="#">Brand</a>
    <nav class="ui-header__nav" aria-label="Primary"><a class="ui-header__link" href="#">Section</a></nav>
    <button type="button" class="ui-btn ui-icon-btn ui-header__burger" data-header-toggle aria-expanded="false">≡</button>
  </div>
</header>
<select class="ui-select" id="fx-select"></select>
<div class="ui-stepper" data-ui-stepper data-min="0" data-max="10" data-value="2"></div>
<div class="ui-slider" data-ui-slider data-range data-min="0" data-max="100" data-value="20,80"></div>
<nav class="ui-pagination" data-ui-pagination data-pages="5" data-page="2"></nav>
<div class="ui-upload" data-ui-upload></div>
<div data-ui-dropdown>
  <button type="button" data-dropdown-trigger aria-haspopup="menu"></button>
  <div class="ui-dropdown" data-dropdown-menu hidden><button type="button" class="ui-dropdown__item" role="menuitem">Item</button></div>
</div>
<div data-ui-popover>
  <button type="button" data-popover-trigger aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="8"/></svg></button>
  <div class="ui-popover" data-popover-panel hidden>Popover body</div>
</div>
<div class="ui-gauge" data-ui-gauge data-value="40" style="width:180px"></div>
<div class="ui-globe" data-ui-globe data-dots="80" style="width:120px;height:120px"></div>
<form class="ui-prompt" data-ui-prompt-bar novalidate>
  <textarea class="ui-prompt__input" data-prompt-input aria-label="Prompt"></textarea>
  <button type="submit" data-prompt-send aria-label="Send">Send</button>
  <p class="ui-sr-only" data-prompt-status role="status" aria-live="polite"></p>
</form>
<button type="button" data-ui-confirm>Delete</button>
<div class="ui-cmd" data-ui-command-palette hidden>
  <div class="ui-cmd__dialog"><input class="ui-cmd__input" data-cmd-input type="text" aria-label="Search"><div class="ui-cmd__list" data-cmd-list></div></div>
</div>
<div class="ui-resizable" data-ui-resizable data-value="40" style="min-height:80px"><div class="ui-resizable__panel">A</div><div class="ui-resizable__panel">B</div></div>
<div class="ui-otp" data-ui-input-otp data-length="4"></div>
<div class="ui-combobox" data-ui-combobox>
  <div class="ui-combobox__control"><input class="ui-combobox__input" data-combobox-input type="text" autocomplete="off"></div>
  <div class="ui-combobox__popup" data-combobox-list role="listbox" hidden></div>
</div>
<div class="ui-calendar" data-ui-calendar data-value="2026-12-23" data-today="2026-12-23" data-locale="en-US" data-week-start="0"></div>
<div class="ui-date-picker" data-ui-date-picker data-mode="single" data-today="2026-12-23">
  <div class="ui-date-picker__control"><input class="ui-date-picker__input" data-date-picker-input type="text"></div>
</div>
<div class="ui-context-menu" data-ui-context-menu>
  <div class="ui-context-menu__area" tabindex="0">Area</div>
  <div class="ui-context-menu__menu" data-context-menu role="menu" hidden><button type="button" class="ui-context-menu__item" role="menuitem" data-value="x">X</button></div>
</div>
<div class="ui-hover-card" data-ui-hover-card>
  <button type="button" class="ui-hover-card__trigger" data-hover-card-trigger aria-label="Target"></button>
  <div class="ui-hover-card__panel" data-hover-card-panel hidden>Body</div>
</div>
<div class="ui-data-table" data-ui-data-table data-page-size="2" data-selectable data-selected="a">
  <table class="ui-table" data-table-el>
    <thead><tr><th data-sortable data-key="pool">Pool</th><th class="ui-table__num" data-sortable data-key="apy" data-sort-type="number">APY</th></tr></thead>
    <tbody><tr data-row-key="a"><td data-label="Pool">Alpha</td><td data-label="APY" class="ui-table__num" data-sort-value="7.4">7.4%</td></tr></tbody>
  </table>
</div>
<div class="ui-chart" data-ui-chart data-type="line" data-title="FX" data-labels="A,B" data-values="1,2"></div>
<div class="ui-message-scroller" data-ui-message-scroller style="--ui-scroller-h:200px">
  <div class="ui-message-scroller__viewport" data-scroller-viewport>
    <div class="ui-message-scroller__content" data-scroller-content></div>
  </div>
</div>
<div class="ui-code" data-ui-code-block data-language="JS"><pre><code>const a = 1;</code></pre></div>
</body></html>`;
    await page.route(BASE + '/__qa/locale.html', (route) => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: localeHtml }));
    await page.goto(BASE + '/__qa/locale.html', { waitUntil: 'load' });
    await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));
    await sleep(550);

    const baseInfo = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const sel = q('#fx-select');
      UIKit.get(sel, 'select').open();
      const l = {
        defaults: window.__localeDefaults,
        select: {
          trigLabel: sel.closest('.ui-select-wrap').querySelector('.ui-select__trigger').getAttribute('aria-label'),
          placeholder: sel.closest('.ui-select-wrap').querySelector('.ui-select__value').textContent,
          empty: (q('.ui-select__popup .ui-select__empty') || {}).textContent || ''
        },
        stepper: {
          input: q('[data-ui-stepper] input').getAttribute('aria-label'),
          down: q('[data-ui-stepper] [data-step-dir="-1"]').getAttribute('aria-label'),
          up: q('[data-ui-stepper] [data-step-dir="1"]').getAttribute('aria-label')
        },
        slider: [...document.querySelectorAll('[data-ui-slider] .ui-slider__thumb')].map((t) => t.getAttribute('aria-label')),
        pag: {
          nav: q('[data-ui-pagination]').getAttribute('aria-label'),
          prev: q('[data-ui-pagination] [data-nav="prev"]').getAttribute('aria-label'),
          next: q('[data-ui-pagination] [data-nav="next"]').getAttribute('aria-label'),
          cur: q('[data-ui-pagination] [aria-current="page"]').getAttribute('aria-label'),
          p3: q('[data-ui-pagination] [data-page="3"]').getAttribute('aria-label')
        },
        upload: {
          title: q('[data-ui-upload] .ui-upload__title').textContent,
          listLabel: q('[data-ui-upload] .ui-upload__list').getAttribute('aria-label')
        },
        dropdown: q('[data-dropdown-menu]').getAttribute('aria-label'),
        popover: q('[data-popover-panel]').getAttribute('aria-label'),
        gauge: q('[data-ui-gauge] svg').getAttribute('aria-label'),
        globe: q('[data-ui-globe] canvas').getAttribute('aria-label'),
        cmd: {
          dialog: q('.ui-cmd__dialog').getAttribute('aria-label'),
          list: q('[data-cmd-list]').getAttribute('aria-label')
        }
      };
      UIKit.get(sel, 'select').close();
      const ua = UIKit.get(q('[data-ui-upload]'), 'file-upload');
      ua.add([new File([new Uint8Array(500)], 'a.pdf', { type: 'application/pdf' })]);
      l.upload.size = q('[data-ui-upload] .ui-upload__size').textContent;
      l.upload.removeLabel = q('[data-ui-upload] .ui-upload__remove').getAttribute('aria-label');
      l.upload.statusAdded = q('[data-ui-upload] [role="status"]').textContent;
      ua.add([new File([new Uint8Array(500)], 'a.pdf', { type: 'application/pdf' })]);
      l.upload.statusDup = q('[data-ui-upload] [role="status"]').textContent;
      ua.clear();
      l.upload.statusCleared = q('[data-ui-upload] [role="status"]').textContent;
      UIKit.toast.show({ title: 'Saved', duration: 0 });
      l.toast = { region: q('.ui-toast-region').getAttribute('aria-label'), close: q('.ui-toast__close').getAttribute('aria-label') };
      UIKit.toast.closeAll();
      const pal = UIKit.get(q('[data-ui-command-palette]'), 'command-palette');
      pal.setCommands([{ label: 'Do thing' }]);
      pal.open();
      l.cmd.group = q('.ui-cmd__group').textContent;
      l.cmd.item = q('.ui-cmd__item .ui-cmd__label').textContent;
      const ci = q('[data-cmd-input]');
      ci.value = 'zzz';
      ci.dispatchEvent(new Event('input', { bubbles: true }));
      l.cmd.emptyTitle = q('.ui-cmd__empty-title').textContent;
      l.cmd.emptyText = q('.ui-cmd__empty-text').textContent;
      pal.close();
      /* Новые компоненты итерации 2: ключи локали */
      const rs = q('[data-ui-resizable] .ui-resizable__handle');
      l.resizable = { label: rs.getAttribute('aria-label'), text: rs.getAttribute('aria-valuetext') };
      l.otp = q('.ui-otp__input').getAttribute('aria-label');
      const cb = q('[data-ui-combobox]');
      const cbApi = UIKit.get(cb, 'combobox');
      cbApi.open();
      const cbe = cb.querySelector('.ui-combobox__empty');
      l.combobox = {
        input: cb.querySelector('[data-combobox-input]').getAttribute('aria-label'),
        toggle: cb.querySelector('.ui-combobox__toggle').getAttribute('aria-label'),
        clear: cb.querySelector('.ui-combobox__clear').getAttribute('aria-label'),
        empty: cbe && !cbe.hidden ? cbe.textContent : ''
      };
      cbApi.close();
      const cal = [...document.querySelectorAll('.ui-calendar')].find((x) => !x.closest('.ui-date-picker__popup'));
      l.calendar = {
        label: cal.getAttribute('aria-label'),
        prev: cal.querySelector('[data-calendar-prev]').getAttribute('aria-label'),
        next: cal.querySelector('[data-calendar-next]').getAttribute('aria-label')
      };
      const dp = q('[data-ui-date-picker]');
      const dpi = dp.querySelector('[data-date-picker-input]');
      l.datePicker = {
        label: dpi.getAttribute('aria-label'),
        ph: dpi.getAttribute('placeholder'),
        toggle: dp.querySelector('.ui-date-picker__toggle').getAttribute('aria-label'),
        clear: dp.querySelector('.ui-date-picker__clear').getAttribute('aria-label')
      };
      l.contextMenu = q('.ui-context-menu__menu').getAttribute('aria-label');
      l.hoverCard = q('.ui-hover-card__panel').getAttribute('aria-label');
      /* Новые компоненты итерации 3: ключи локали */
      const dt = q('[data-ui-data-table]');
      l.dataTable = {
        summary: dt.querySelector('.ui-data-table__summary').textContent,
        clear: dt.querySelector('.ui-data-table__clear').textContent,
        selectAll: dt.querySelector('[data-table-select-all]').getAttribute('aria-label'),
        selectRow: dt.querySelector('[data-table-select]').getAttribute('aria-label'),
        sort: dt.querySelector('.ui-data-table__sort').getAttribute('aria-label'),
        pages: dt.querySelector('.ui-pagination').getAttribute('aria-label'),
        range: dt.querySelector('[data-table-range]').textContent
      };
      const ch = q('[data-ui-chart]');
      l.chart = { label: ch.getAttribute('aria-label'), hint: ch.querySelector('.ui-chart__plot').getAttribute('aria-label') };
      const msc = q('[data-ui-message-scroller]');
      l.ms = { label: msc.querySelector('[data-scroller-content]').getAttribute('aria-label'), jump: msc.querySelector('[data-scroller-jump] span').textContent };
      const cbk = q('[data-ui-code-block]');
      l.codeBlock = { label: cbk.getAttribute('aria-label'), copy: cbk.querySelector('.ui-code__copy-text').textContent, copyLabel: cbk.querySelector('.ui-code__copy').getAttribute('aria-label') };
      l.extra = {
        dtEmpty: UIKit.locale.t('data-table.empty'),
        dtLoading: UIKit.locale.t('data-table.loading'),
        chartNoData: UIKit.locale.t('chart.noData'),
        chartSeries: UIKit.locale.t('chart.series'),
        codeCopied: UIKit.locale.t('code-block.copied'),
        codeError: UIKit.locale.t('code-block.error')
      };
      return l;
    });
    await sleep(300);

    /* Header: aria-label открытия/закрытия из locale */
    await page.locator('[data-header-toggle]').click();
    await sleep(300);
    const hOpen = await page.locator('[data-header-toggle]').getAttribute('aria-label');
    await page.locator('[data-header-toggle]').click();
    await sleep(300);
    const hClosed = await page.locator('[data-header-toggle]').getAttribute('aria-label');

    /* Pagination перерисовывается с новыми подписями */
    const pagNext = await page.evaluate(() => {
      const nav = document.querySelector('[data-ui-pagination]');
      UIKit.get(nav, 'pagination').next();
      return nav.querySelector('[aria-current="page"]').getAttribute('aria-label');
    });

    /* PromptBar: live-объявление */
    const promptStatus = await page.evaluate(() => {
      const ta = document.querySelector('[data-ui-prompt-bar] [data-prompt-input]');
      ta.value = 'hello';
      document.querySelector('[data-ui-prompt-bar]').requestSubmit();
      return document.querySelector('[data-prompt-status]').textContent;
    });

    /* Confirm: дефолтные подписи из locale */
    await page.locator('[data-ui-confirm]').click();
    await sleep(360);
    const confirmInfo = await page.evaluate(() => {
      const m = document.querySelector('.ui-modal.ui-confirm');
      const panel = m && m.querySelector('.ui-modal__panel');
      return {
        title: m && m.querySelector('.ui-modal__title') ? m.querySelector('.ui-modal__title').textContent : '',
        cancel: m && m.querySelector('[data-confirm-cancel]') ? m.querySelector('[data-confirm-cancel]').textContent : '',
        ok: m && m.querySelector('[data-confirm-ok]') ? m.querySelector('[data-confirm-ok]').textContent : '',
        inertMain: document.querySelector('header').hasAttribute('inert'),
        panelInert: panel ? panel.hasAttribute('inert') : null
      };
    });
    await page.locator('[data-confirm-cancel]').click();
    await sleep(380);

    /* API: интерполяция, get без ключа, переопределение null, reset */
    const api = await page.evaluate(() => {
      UIKit.locale.set({ 'select.placeholder': 'One {x}' });
      const interp = UIKit.locale.t('select.placeholder', { x: 'two' });
      const missing = UIKit.locale.get('pagination.page');
      UIKit.locale.set({ 'select.placeholder': null });
      const removed = UIKit.locale.t('select.placeholder');
      UIKit.locale.set({ 'select.placeholder': 'Again' });
      const viaSetNull = (UIKit.locale.set(null), UIKit.locale.t('select.placeholder'));
      const afterReset = UIKit.locale.t('select.placeholder');
      return { interp, missing, removed, viaSetNull, afterReset, unknown: UIKit.locale.t('no.such.key') };
    });

    const okLocale = baseInfo.defaults === 87
      && baseInfo.select.trigLabel === 'Choose a value' && baseInfo.select.placeholder === 'Pick one…' && baseInfo.select.empty === 'No options'
      && baseInfo.stepper.input === 'Number' && baseInfo.stepper.down === 'Decrease' && baseInfo.stepper.up === 'Increase'
      && baseInfo.slider.join('|') === 'Value — min|Value — max'
      && baseInfo.pag.nav === 'Pages' && baseInfo.pag.prev === 'Previous page' && baseInfo.pag.next === 'Next page' && baseInfo.pag.cur === 'Page 2, current' && baseInfo.pag.p3 === 'Page 3'
      && baseInfo.upload.title === 'Choose a file' && baseInfo.upload.listLabel === 'Selected files' && baseInfo.upload.size === '500 B'
      && baseInfo.upload.removeLabel === 'Remove file a.pdf' && baseInfo.upload.statusAdded === 'Files added: 1.' && baseInfo.upload.statusDup === 'File “a.pdf” already added.' && baseInfo.upload.statusCleared === 'File list cleared.'
      && baseInfo.dropdown === 'Menu' && baseInfo.popover === 'Popover' && baseInfo.gauge === 'Gauge value' && baseInfo.globe === 'Globe'
      && baseInfo.cmd.dialog === 'Command palette' && baseInfo.cmd.list === 'Commands' && baseInfo.cmd.group === 'Commands' && baseInfo.cmd.item === 'Do thing'
      && baseInfo.cmd.emptyTitle === 'Nothing found' && baseInfo.cmd.emptyText === 'Try another query.'
      && baseInfo.toast.region === 'Notifications' && baseInfo.toast.close === 'Close notification'
      && hOpen === 'Close menu' && hClosed === 'Open menu'
      && pagNext === 'Page 3, current' && promptStatus === 'Prompt sent, waiting for response.'
      && confirmInfo.title === 'Confirm action?' && confirmInfo.cancel === 'Cancel' && confirmInfo.ok === 'Confirm' && confirmInfo.inertMain === true && confirmInfo.panelInert === false
      && baseInfo.resizable.label === 'Resize panels' && baseInfo.resizable.text === '40%' && baseInfo.otp === 'Verification code'
      && baseInfo.combobox.input === 'Pick from list' && baseInfo.combobox.toggle === 'Open list' && baseInfo.combobox.clear === 'Clear' && baseInfo.combobox.empty === 'Nothing found'
      && baseInfo.calendar.label === 'Calendar' && baseInfo.calendar.prev === 'Previous month' && baseInfo.calendar.next === 'Next month'
      && baseInfo.datePicker.label === 'Date' && baseInfo.datePicker.ph === 'Pick a date' && baseInfo.datePicker.toggle === 'Open calendar' && baseInfo.datePicker.clear === 'Clear date'
      && baseInfo.contextMenu === 'Context menu' && baseInfo.hoverCard === 'Details'
      && baseInfo.dataTable.summary === 'Selected: 1' && baseInfo.dataTable.clear === 'Clear selection'
      && baseInfo.dataTable.selectAll === 'Select all rows' && baseInfo.dataTable.selectRow === 'Select row Alpha'
      && baseInfo.dataTable.sort === 'Sort: Pool' && baseInfo.dataTable.pages === 'Table pages' && baseInfo.dataTable.range === 'Showing 1–1 of 1'
      && baseInfo.chart.label.indexOf('Chart: FX') === 0 && baseInfo.chart.label.indexOf('Use left/right arrows to explore values') !== -1 && baseInfo.chart.hint === baseInfo.chart.label
      && baseInfo.ms.label === 'Message feed' && baseInfo.ms.jump === 'Jump to new messages'
      && baseInfo.codeBlock.label === 'JS' && baseInfo.codeBlock.copy === 'Copy' && baseInfo.codeBlock.copyLabel === 'Copy code to clipboard'
      && baseInfo.extra.dtEmpty === 'No data' && baseInfo.extra.dtLoading === 'Loading data…' && baseInfo.extra.chartNoData === 'No data to display' && baseInfo.extra.chartSeries === 'Value'
      && baseInfo.extra.codeCopied === 'Copied' && baseInfo.extra.codeError === 'Copy failed'
      && api.interp === 'One two' && api.missing === 'Page {n}' && api.removed === 'Выберите…' && api.viaSetNull === 'Выберите…' && api.afterReset === 'Выберите…' && api.unknown === 'no.such.key';
    if (!okLocale) fail('i18n: ' + JSON.stringify({ baseInfo, hOpen, hClosed, pagNext, promptStatus, confirmInfo, api }).slice(0, 1800));
    else ok('i18n: UIKit.locale — 87 дефолтов, set() до монтирования переопределяет Select/Stepper/Slider/Pagination/FileUpload/Dropdown/Popover/Gauge/Globe/CommandPalette/Toast/Header/PromptBar/Confirm/Resizable/InputOTP/Combobox/Calendar/DatePicker/ContextMenu/HoverCard/DataTable/Chart/MessageScroller/CodeBlock; {name}-интерполяция, set(null)/reset() возвращают русские дефолты, живой рендер пагинации и confirm используют словарь');
    if (errors.length) fail('i18n: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('i18n: консоль чистая');
    await context.close();
  }

  /* ══ Волна 6 — итерация 2: 14 новых компонентов ══════════════════════ */
  console.log('▸ Волна 6 — итерация 2 (Toggle, ToggleGroup, Combobox, Calendar, DatePicker, InputOTP, Collapsible, AspectRatio, ScrollArea, Resizable, ContextMenu, HoverCard, NavigationMenu, Menubar)');
  {
    const w6 = ['aspect-ratio', 'toggle', 'toggle-group', 'collapsible', 'scroll-area', 'resizable', 'input-otp', 'combobox', 'calendar', 'date-picker', 'context-menu', 'hover-card', 'navigation-menu', 'menubar'];
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    let rendered = 0;
    for (const id of w6) {
      await goto(page, '/showcase/#/' + id);
      await sleep(160);
      const info = await page.evaluate(() => ({
        secs: document.querySelectorAll('.sc-sec').length,
        leaked: /\bundefined\b|\bNaN\b/.test((document.querySelector('.sc-page-body') || {}).innerText || '')
      }));
      const o = await noOverflow(page);
      if (info.secs && !o.overflow && !info.leaked) rendered++;
      else fail(`волна 6 «${id}»: демо не отрисовано/переполнение/утечка ` + JSON.stringify({ info, o }));
    }
    ok(`волна 6: ${rendered}/${w6.length} новых страниц открылись без переполнения и утечек`);

    /* Toggle */
    await goto(page, '/showcase/#/toggle'); await sleep(160);
    await page.locator('[data-toggle-main]').click();
    let t6 = await page.evaluate(() => ({ p: document.querySelector('[data-toggle-main]').getAttribute('aria-pressed'), out: document.querySelector('[data-toggle-out]').textContent }));
    await page.evaluate(() => UIKit.get(document.querySelector('[data-toggle-main]'), 'toggle').set(false));
    const t6b = await page.evaluate(() => ({ p: document.querySelector('[data-toggle-main]').getAttribute('aria-pressed'), out: document.querySelector('[data-toggle-out]').textContent }));
    if (t6.p !== 'true' || !/pressed: true/.test(t6.out) || t6b.p !== 'false' || !/previous: true/.test(t6b.out)) fail('toggle: ' + JSON.stringify({ t6, t6b }));
    else ok('toggle: клик меняет aria-pressed и шлёт ui:toggle:change; API set() синхронизирует состояние');

    /* ToggleGroup */
    await goto(page, '/showcase/#/toggle-group'); await sleep(160);
    await page.locator('[data-tg-main] [data-value="list"]').click();
    await page.locator('[data-tg-main] [data-value="list"]').focus();
    await page.keyboard.press('ArrowRight'); await sleep(90);
    const tg0 = await page.evaluate(() => ({
      items: [...document.querySelectorAll('[data-tg-main] .ui-toggle-group__item')].map((b) => b.getAttribute('data-value') + ':' + b.getAttribute('aria-pressed') + ':' + b.getAttribute('tabindex')),
      focus: document.activeElement.getAttribute('data-value'),
      val: UIKit.get(document.querySelector('[data-tg-main]'), 'toggle-group').value,
      out: document.querySelector('[data-tg-out]').textContent
    }));
    await page.locator('[data-tg-multi] [data-value="routes"]').click();
    await page.locator('[data-tg-multi] [data-value="tvl"]').click();
    const tg1 = await page.evaluate(() => {
      const api = UIKit.get(document.querySelector('[data-tg-multi]'), 'toggle-group');
      const before = api.values.slice();
      api.set(['routes']);
      return { before, after: api.values.slice() };
    });
    if (tg0.focus !== 'table' || tg0.val !== 'table' || tg0.items.join('|') !== 'grid:false:-1|list:false:-1|table:true:0' || !/table/.test(tg0.out) || tg1.before.join() !== 'apy,routes' || tg1.after.join() !== 'routes') fail('toggle-group: ' + JSON.stringify({ tg0, tg1 }));
    else ok('toggle-group: single — клик + стрелка/roving tabindex, multiple — мультивыбор, API set(); события и aria-pressed синхронны');

    /* Collapsible */
    await goto(page, '/showcase/#/collapsible'); await sleep(160);
    const cl0 = await page.evaluate(() => { const r = document.querySelector('[data-coll-main]'); const t = r.querySelector('.ui-collapsible__trigger'); const p = r.querySelector('.ui-collapsible__panel'); return { open: r.classList.contains('is-open'), exp: t.getAttribute('aria-expanded'), inert: p.hasAttribute('inert') }; });
    await page.locator('[data-coll-main] .ui-collapsible__trigger').click(); await sleep(300);
    const cl1 = await page.evaluate(() => { const r = document.querySelector('[data-coll-main]'); const t = r.querySelector('.ui-collapsible__trigger'); const p = r.querySelector('.ui-collapsible__panel'); return { open: r.classList.contains('is-open'), exp: t.getAttribute('aria-expanded'), inert: p.hasAttribute('inert'), h: Math.round(p.getBoundingClientRect().height), out: document.querySelector('[data-coll-out]').textContent }; });
    await page.locator('[data-coll-main] .ui-collapsible__trigger').click(); await sleep(300);
    const cl2 = await page.evaluate(() => { const r = document.querySelector('[data-coll-main]'); const p = r.querySelector('.ui-collapsible__panel'); return { open: r.classList.contains('is-open'), inert: p.hasAttribute('inert'), h: Math.round(p.getBoundingClientRect().height), api: UIKit.get(r, 'collapsible').isOpen }; });
    if (!cl0.open || cl0.inert || cl0.exp !== 'true' || cl1.open || !cl1.inert || cl1.exp !== 'false' || cl1.h >= 4 || !/open: false/.test(cl1.out) || !cl2.open || cl2.inert || cl2.h <= 20 || !cl2.api) fail('collapsible: ' + JSON.stringify({ cl0, cl1, cl2 }));
    else ok('collapsible: клик/повторный клик, aria-expanded, закрытая панель получает inert и нулевую высоту, событие ui:collapsible:change, API isOpen');

    /* ScrollArea */
    await goto(page, '/showcase/#/scroll-area'); await sleep(160);
    const sa0 = await page.evaluate(() => {
      const v = document.querySelector('.ui-scroll-area[aria-label="Журнал операций"]');
      const h = document.querySelector('.ui-scroll-area[aria-label="Пулы ликвидности"]');
      const cs = getComputedStyle(v);
      return { vScroll: v.scrollHeight > v.clientHeight + 5, vTab: v.getAttribute('tabindex'), sw: cs.scrollbarWidth, hScroll: h.scrollWidth > h.clientWidth + 5, hTab: h.getAttribute('tabindex') };
    });
    await page.locator('.ui-scroll-area[aria-label="Журнал операций"]').focus();
    await page.keyboard.press('PageDown'); await sleep(420);
    const sa1 = await page.evaluate(() => document.querySelector('.ui-scroll-area[aria-label="Журнал операций"]').scrollTop);
    if (!sa0.vScroll || sa0.vTab !== '0' || sa0.sw !== 'thin' || !sa0.hScroll || sa1 <= 0) fail('scroll-area: ' + JSON.stringify({ sa0, sa1 }));
    else ok(`scroll-area: вертикальная и горизонтальная прокрутка, кастомный тонкий скроллбар, tabindex=0; PageDown прокручивает (scrollTop=${Math.round(sa1)})`);

    /* Resizable */
    await goto(page, '/showcase/#/resizable'); await sleep(160);
    const rs0 = await page.evaluate(() => { const r = document.querySelector('[data-res-main]'); const h = r.querySelector('.ui-resizable__handle'); return { val: UIKit.get(r, 'resizable').value, now: h.getAttribute('aria-valuenow'), text: h.getAttribute('aria-valuetext'), orient: h.getAttribute('aria-orientation'), role: h.getAttribute('role'), tab: h.getAttribute('tabindex'), label: h.getAttribute('aria-label') }; });
    const rhb = await page.locator('[data-res-main] .ui-resizable__handle').boundingBox();
    await page.mouse.move(rhb.x + rhb.width / 2, rhb.y + rhb.height / 2);
    await page.mouse.down();
    await page.mouse.move(rhb.x + rhb.width / 2 + 90, rhb.y + rhb.height / 2, { steps: 6 });
    await page.mouse.up(); await sleep(140);
    const rs1 = await page.evaluate(() => { const r = document.querySelector('[data-res-main]'); const h = r.querySelector('.ui-resizable__handle'); return { val: UIKit.get(r, 'resizable').value, now: h.getAttribute('aria-valuenow'), style: r.style.getPropertyValue('--ui-resize'), out: document.querySelector('[data-res-out]').textContent }; });
    await page.locator('[data-res-main] .ui-resizable__handle').focus();
    await page.keyboard.press('Home');
    const rsHome = await page.evaluate(() => UIKit.get(document.querySelector('[data-res-main]'), 'resizable').value);
    await page.keyboard.press('Shift+ArrowRight');
    const rsShift = await page.evaluate(() => UIKit.get(document.querySelector('[data-res-main]'), 'resizable').value);
    await page.locator('[data-res-main] .ui-resizable__handle').dblclick();
    const rsReset = await page.evaluate(() => UIKit.get(document.querySelector('[data-res-main]'), 'resizable').value);
    if (rs0.val !== 42 || rs0.now !== '42' || rs0.role !== 'separator' || rs0.orient !== 'vertical' || rs0.tab !== '0' || !/42%/.test(rs0.text) || !rs0.label || rs1.val <= 42 || rs1.now !== String(rs1.val) || rs1.style !== rs1.val + '%' || !/change/.test(rs1.out) || rsHome !== 25 || rsShift !== 35 || rsReset !== 42) fail('resizable: ' + JSON.stringify({ rs0, rs1, rsHome, rsShift, rsReset }));
    else ok('resizable: drag мышью меняет % и --ui-resize, aria-valuenow/valuetext синхронны; Home/Shift+ArrowRight (25→35) и двойной клик (42) работают, событие change');

    /* InputOTP */
    await goto(page, '/showcase/#/input-otp'); await sleep(160);
    await page.locator('[data-otp-main] input').fill('48a2916'); await sleep(100);
    const io1 = await page.evaluate(() => { const r = document.querySelector('[data-otp-main]'); return { val: r.querySelector('input').value, complete: r.getAttribute('data-complete'), slots: [...r.querySelectorAll('.ui-otp__slot')].map((x) => x.textContent).join(''), submit: document.querySelector('[data-otp-submit]').disabled, out: document.querySelector('[data-otp-out]').textContent }; });
    await page.locator('[data-otp-clear]').click(); await sleep(80);
    const io2 = await page.evaluate(() => { const r = document.querySelector('[data-otp-main]'); return { val: r.querySelector('input').value, complete: r.getAttribute('data-complete'), submit: document.querySelector('[data-otp-submit]').disabled }; });
    await page.locator('[data-otp-fill]').click(); await sleep(80);
    const io3 = await page.evaluate(() => { const r = document.querySelector('[data-otp-main]'); const others = [...document.querySelectorAll('.ui-otp')].slice(1).map((x) => ({ v: x.querySelector('input').value, comp: x.getAttribute('data-complete') })); return { val: r.querySelector('input').value, complete: r.getAttribute('data-complete'), out: document.querySelector('[data-otp-out]').textContent, others, inv: !!document.querySelector('input[aria-invalid="true"]').closest('.ui-otp') }; });
    await page.locator('[data-otp-main] input').focus(); await page.keyboard.press('Backspace'); await sleep(80);
    const io4 = await page.evaluate(() => { const r = document.querySelector('[data-otp-main]'); return { val: r.querySelector('input').value, complete: r.getAttribute('data-complete'), submit: document.querySelector('[data-otp-submit]').disabled }; });
    if (io1.val !== '482916' || io1.complete !== 'true' || io1.slots !== '482916' || io1.submit !== false || !/complete/.test(io1.out) || io2.val !== '' || io2.complete !== 'false' || io2.submit !== true || io3.val !== '482916' || io3.complete !== 'true' || io3.others[0].v !== 'H7K2' || io3.others[0].comp !== 'true' || !io3.inv || io4.val !== '48291' || io4.complete !== 'false' || io4.submit !== true) fail('input-otp: ' + JSON.stringify({ io1, io2, io3, io4 }));
    else ok('input-otp: вставка «48a2916» → очистка до 482916 (ячейки, data-complete, кнопка отправки), clear/fill, text-режим H7K2, ошибка aria-invalid, Backspace; события change/complete');

    /* Combobox */
    await goto(page, '/showcase/#/combobox'); await sleep(160);
    const cb0 = await page.evaluate(() => { const r = document.querySelector('[data-cb-main]'); return { input: r.querySelector('[data-combobox-input]').value, hidden: r.querySelector('[data-combobox-value]').value, name: r.querySelector('[data-combobox-value]').name, toggle: r.querySelector('.ui-combobox__toggle').getAttribute('aria-label'), clearHidden: r.querySelector('.ui-combobox__clear').hidden }; });
    await page.locator('[data-cb-main] [data-combobox-input]').click(); await sleep(240);
    await page.locator('[data-cb-main] [data-combobox-input]').fill('выс'); await sleep(170);
    const cb1 = await page.evaluate(() => { const r = document.querySelector('[data-cb-main]'); const opts = [...r.querySelectorAll('.ui-combobox__option')]; return { open: r.getAttribute('data-open'), exp: r.querySelector('[data-combobox-input]').getAttribute('aria-expanded'), visible: opts.filter((o) => !o.hidden).map((o) => o.getAttribute('data-value')), active: r.querySelector('.ui-combobox__option.is-active').getAttribute('data-value'), ad: r.querySelector('[data-combobox-input]').getAttribute('aria-activedescendant') }; });
    await page.keyboard.press('Enter'); await sleep(190);
    const cb2 = await page.evaluate(() => { const r = document.querySelector('[data-cb-main]'); const sel = r.querySelector('.ui-combobox__option[aria-selected="true"]'); return { input: r.querySelector('[data-combobox-input]').value, hidden: r.querySelector('[data-combobox-value]').value, open: r.getAttribute('data-open'), listHidden: r.querySelector('[data-combobox-list]').hidden, sel: sel ? sel.getAttribute('data-value') : null, out: document.querySelector('[data-cb-out]').textContent }; });
    await page.locator('[data-cb-main] [data-combobox-input]').click(); await sleep(140);
    await page.locator('[data-cb-main] [data-combobox-input]').fill('zzz'); await sleep(170);
    const cb3 = await page.evaluate(() => { const r = document.querySelector('[data-cb-main]'); const em = r.querySelector('.ui-combobox__empty'); return { empty: !!em && !em.hidden, text: em ? em.textContent : '', vis: [...r.querySelectorAll('.ui-combobox__option')].filter((o) => !o.hidden).length }; });
    await page.keyboard.press('Escape'); await sleep(190);
    const cb4 = await page.evaluate(() => { const r = document.querySelector('[data-cb-main]'); return { input: r.querySelector('[data-combobox-input]').value, hidden: r.querySelector('[data-combobox-value]').value, open: r.getAttribute('data-open'), focus: document.activeElement === r.querySelector('[data-combobox-input]') }; });
    await page.locator('[data-cb-main] .ui-combobox__clear').click(); await sleep(140);
    const cb5 = await page.evaluate(() => { const r = document.querySelector('[data-cb-main]'); return { input: r.querySelector('[data-combobox-input]').value, hidden: r.querySelector('[data-combobox-value]').value, clearHidden: r.querySelector('.ui-combobox__clear').hidden, out: document.querySelector('[data-cb-out]').textContent }; });
    await page.keyboard.press('Escape');
    await page.locator('[data-cb-main] [data-combobox-input]').fill('Nova');
    await page.locator('#cb-note').click(); await sleep(180);
    const cb6 = await page.evaluate(() => { const r = document.querySelector('[data-cb-main]'); return { input: r.querySelector('[data-combobox-input]').value, hidden: r.querySelector('[data-combobox-value]').value }; });
    await page.locator('[data-cb-free] [data-combobox-input]').fill('Мой тег'); await sleep(140);
    const cb7 = await page.evaluate(() => { const r = document.querySelector('[data-cb-free]'); return { input: r.querySelector('[data-combobox-input]').value, hidden: r.querySelector('[data-combobox-value]').value }; });
    const cbOk = cb0.input === 'Nova' && cb0.hidden === 'nova' && cb0.name === 'pool' && !cb0.clearHidden &&
      cb1.open === 'true' && cb1.exp === 'true' && cb1.visible.join() === 'delta' && cb1.active === 'delta' && !!cb1.ad &&
      cb2.input === 'Delta' && cb2.hidden === 'delta' && !cb2.open && cb2.listHidden && cb2.sel === 'delta' && /value: delta/.test(cb2.out) &&
      cb3.empty && /Ничего не найдено/.test(cb3.text) && cb3.vis === 0 &&
      cb4.input === 'Delta' && cb4.hidden === 'delta' && !cb4.open && cb4.focus &&
      cb5.input === '' && cb5.hidden === '' && cb5.clearHidden && /source: clear/.test(cb5.out) &&
      cb6.input === 'Nova' && cb6.hidden === 'nova' && cb7.input === 'Мой тег' && cb7.hidden === 'Мой тег';
    if (!cbOk) fail('combobox: ' + JSON.stringify({ cb0, cb1, cb2, cb3, cb4, cb5, cb6, cb7 }));
    else ok('combobox: фильтр «выс» → Delta, Enter выбирает и синхронизирует скрытый input (name=pool), пустой результат и Esc-возврат, strict-сброс при blur, очистка, free-режим; события change/close');
    await page.keyboard.press('Escape');

    /* Calendar */
    await goto(page, '/showcase/#/calendar'); await sleep(160);
    const ca0 = await page.evaluate(() => { const r = document.querySelector('[data-cal-main]'); return { title: r.querySelector('.ui-calendar__title').textContent, sel: r.querySelector('.ui-calendar__cell[aria-selected="true"] .ui-calendar__day').getAttribute('data-date'), disabled: r.querySelector('.ui-calendar__day[data-date="2026-12-04"]').disabled, today: r.querySelector('.ui-calendar__day[aria-current="date"]').getAttribute('data-date'), prev: r.querySelector('[data-calendar-prev]').getAttribute('aria-label') }; });
    await page.locator('[data-cal-main] .ui-calendar__day[data-date="2026-12-28"]').click(); await sleep(180);
    const ca1 = await page.evaluate(() => { const r = document.querySelector('[data-cal-main]'); return { val: UIKit.get(r, 'calendar').value, sel: r.querySelector('.ui-calendar__cell[aria-selected="true"] .ui-calendar__day').getAttribute('data-date'), out: document.querySelector('[data-cal-out]').textContent, tab: r.querySelector('.ui-calendar__day[tabindex="0"]').getAttribute('data-date') }; });
    await page.keyboard.press('ArrowRight'); await sleep(100);
    const ca2 = await page.evaluate(() => { const r = document.querySelector('[data-cal-main]'); return { focus: document.activeElement.getAttribute('data-date'), tab: r.querySelector('.ui-calendar__day[tabindex="0"]').getAttribute('data-date') }; });
    const caPrev = await page.locator('[data-cal-main] [data-calendar-prev]').isDisabled();
    await page.locator('[data-cal-main] [data-calendar-next]').click(); await sleep(110);
    const ca3 = await page.evaluate(() => { const r = document.querySelector('[data-cal-main]'); return { title: r.querySelector('.ui-calendar__title').textContent, month: UIKit.get(r, 'calendar').month, out: document.querySelector('[data-cal-out]').textContent }; });
    await page.locator('[data-cal-main] [data-calendar-prev]').click(); await sleep(110);
    const ca3b = await page.evaluate(() => { const r = document.querySelector('[data-cal-main]'); return { title: r.querySelector('.ui-calendar__title').textContent, month: UIKit.get(r, 'calendar').month }; });
    await page.locator('[data-cal-clear]').click(); await sleep(110);
    const ca4 = await page.evaluate(() => { const r = document.querySelector('[data-cal-main]'); return { val: UIKit.get(r, 'calendar').value, selCount: r.querySelectorAll('.ui-calendar__cell[aria-selected="true"]').length }; });
    const cr0 = await page.evaluate(() => { const r = document.querySelector('[data-cal-range]'); const cell = r.querySelector('.ui-calendar__cell.is-in-range'); return { val: UIKit.get(r, 'calendar').value, inRange: r.querySelectorAll('.ui-calendar__cell.is-in-range').length, start: r.querySelector('.is-range-start .ui-calendar__day').getAttribute('data-date'), end: r.querySelector('.is-range-end .ui-calendar__day').getAttribute('data-date'), inBg: cell ? getComputedStyle(cell.querySelector('.ui-calendar__day')).backgroundColor : '', startBg: getComputedStyle(r.querySelector('.is-range-start .ui-calendar__day')).backgroundColor }; });
    await page.locator('[data-cal-range] .ui-calendar__day[data-date="2026-12-21"]').click();
    await page.locator('[data-cal-range] .ui-calendar__day[data-date="2026-12-24"]').click(); await sleep(140);
    const cr1 = await page.evaluate(() => { const r = document.querySelector('[data-cal-range]'); return { val: UIKit.get(r, 'calendar').value, vals: UIKit.get(r, 'calendar').values }; });
    const caEn = await page.evaluate(() => { const r = document.querySelector('[data-cal-en]'); return { weekdays: [...r.querySelectorAll('.ui-calendar__weekday')].map((x) => x.textContent.trim()), title: r.querySelector('.ui-calendar__title').textContent }; });
    if (ca0.title !== 'Декабрь 2026 г.' || ca0.sel !== '2026-12-23' || !ca0.disabled || ca0.today !== '2026-12-23' || ca0.prev !== 'Предыдущий месяц' || ca1.val !== '2026-12-28' || ca1.sel !== '2026-12-28' || !/2026-12-28/.test(ca1.out) || ca1.tab !== '2026-12-28' || ca2.focus !== '2026-12-29' || ca2.tab !== '2026-12-29' || !caPrev || ca3.title !== 'Январь 2027 г.' || ca3.month.month !== 1 || !/month/.test(ca3.out) || ca3b.title !== 'Декабрь 2026 г.' || ca3b.month.month !== 12 || ca4.val !== '' || ca4.selCount !== 0 || cr0.val !== '2026-12-10,2026-12-18' || cr0.start !== '2026-12-10' || cr0.end !== '2026-12-18' || cr0.inRange <= 3 || cr0.inBg === cr0.startBg || cr1.val !== '2026-12-21,2026-12-24' || !caEn.weekdays[0].toLowerCase().startsWith('sun') || !caEn.weekdays[6].toLowerCase().startsWith('sat') || !/December 2026/.test(caEn.title)) fail('calendar: ' + JSON.stringify({ ca0, ca1, ca2, caPrev, ca3, ca3b, ca4, cr0, cr1, caEn }));
    else ok('calendar: декабрь 2026, выбран 23-е, min-даты disabled и aria-current; клик 28-го + стрелка → 29-е, границы месяцев (prev disabled на декабре, next → янв 2027), clear, диапазон 21–24 с мягкой заливкой середины, en-US + week-start=0; события change/month');

    /* DatePicker */
    await goto(page, '/showcase/#/date-picker'); await sleep(160);
    const dp0 = await page.evaluate(() => { const r = document.querySelector('[data-dp-single]'); return { input: r.querySelector('[data-date-picker-input]').value, hidden: r.querySelector('[data-date-picker-value]').value, ph: r.querySelector('[data-date-picker-input]').placeholder, toggle: r.querySelector('.ui-date-picker__toggle').getAttribute('aria-label'), clearLabel: r.querySelector('.ui-date-picker__clear').getAttribute('aria-label') }; });
    await page.locator('[data-dp-single] [data-date-picker-input]').click(); await sleep(420);
    const dp1 = await page.evaluate(() => { const r = document.querySelector('[data-dp-single]'); const p = document.querySelector('.ui-date-picker__popup:not([hidden])'); const rect = p.getBoundingClientRect(); return { open: r.getAttribute('data-open'), parentBody: p.parentElement === document.body, popOpen: p.getAttribute('data-open'), cal: !!UIKit.get(p.querySelector('[data-ui-calendar]'), 'calendar'), focusDay: document.activeElement.classList.contains('ui-calendar__day'), inView: rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight, day: document.activeElement.getAttribute('data-date') }; });
    await page.locator('.ui-date-picker__popup:not([hidden]) [data-date="2026-12-28"]').click(); await sleep(420);
    const dp2 = await page.evaluate(() => { const r = document.querySelector('[data-dp-single]'); return { input: r.querySelector('[data-date-picker-input]').value, hidden: r.querySelector('[data-date-picker-value]').value, open: r.getAttribute('data-open'), popHidden: !document.querySelector('.ui-date-picker__popup:not([hidden])'), focusInput: document.activeElement === r.querySelector('[data-date-picker-input]'), out: document.querySelector('[data-dp-out]').textContent }; });
    await page.keyboard.press('ArrowDown'); await sleep(380);
    await page.keyboard.press('Escape'); await sleep(380);
    const dp3 = await page.evaluate(() => { const r = document.querySelector('[data-dp-single]'); return { open: r.getAttribute('data-open'), popHidden: !document.querySelector('.ui-date-picker__popup:not([hidden])'), focusInput: document.activeElement === r.querySelector('[data-date-picker-input]') }; });
    await page.locator('[data-dp-single] .ui-date-picker__clear').click(); await sleep(180);
    const dp4 = await page.evaluate(() => { const r = document.querySelector('[data-dp-single]'); return { input: r.querySelector('[data-date-picker-input]').value, hidden: r.querySelector('[data-date-picker-value]').value, clearHidden: r.querySelector('.ui-date-picker__clear').hidden }; });
    const dr0 = await page.evaluate(() => { const r = document.querySelector('[data-dp-range]'); return { input: r.querySelector('[data-date-picker-input]').value, hidden: r.querySelector('[data-date-picker-value]').value }; });
    await page.locator('[data-dp-range] [data-date-picker-input]').click(); await sleep(400);
    await page.locator('.ui-date-picker__popup:not([hidden]) [data-date="2026-12-21"]').click(); await sleep(160);
    const dr1 = await page.evaluate(() => { const r = document.querySelector('[data-dp-range]'); return { input: r.querySelector('[data-date-picker-input]').value, open: r.getAttribute('data-open'), popHidden: !document.querySelector('.ui-date-picker__popup:not([hidden])'), hidden: r.querySelector('[data-date-picker-value]').value }; });
    await page.locator('.ui-date-picker__popup:not([hidden]) [data-date="2026-12-24"]').click(); await sleep(420);
    const dr2 = await page.evaluate(() => { const r = document.querySelector('[data-dp-range]'); return { input: r.querySelector('[data-date-picker-input]').value, hidden: r.querySelector('[data-date-picker-value]').value, open: r.getAttribute('data-open'), popHidden: !document.querySelector('.ui-date-picker__popup:not([hidden])') }; });
    if (dp0.input !== '23.12.2026' || dp0.hidden !== '2026-12-23' || dp0.ph !== 'Выберите дату' || dp0.toggle !== 'Открыть календарь' || dp0.clearLabel !== 'Очистить' ||
        dp1.open !== 'true' || !dp1.parentBody || dp1.popOpen !== 'true' || !dp1.cal || !dp1.focusDay || !dp1.inView || dp1.day !== '2026-12-23' ||
        dp2.input !== '28.12.2026' || dp2.hidden !== '2026-12-28' || dp2.open || !dp2.popHidden || !dp2.focusInput || !/2026-12-28/.test(dp2.out) ||
        dp3.open || !dp3.popHidden || !dp3.focusInput || dp4.input !== '' || dp4.hidden !== '' || !dp4.clearHidden ||
        dr0.input !== '10.12.2026 — 18.12.2026' || dr0.hidden !== '2026-12-10,2026-12-18' || dr1.input !== '21.12.2026 — …' || dr1.open !== 'true' || dr1.popHidden || dr2.input !== '21.12.2026 — 24.12.2026' || dr2.hidden !== '2026-12-21,2026-12-24' || dr2.open || !dr2.popHidden) fail('date-picker: ' + JSON.stringify({ dp0, dp1, dp2, dp3, dp4, dr0, dr1, dr2 }));
    else ok('date-picker: поле 23.12.2026 + скрытый ISO, попап в body с Calendar (фокус на дне, в экране), выбор дня закрывает и возвращает фокус, Esc/клик очистки; range: 10–18 → первый клик 21 «— …», второй 24 закрывает; события change/close');

    /* ContextMenu */
    await goto(page, '/showcase/#/context-menu'); await sleep(160);
    await page.locator('[data-ctx-main] .ui-context-menu__area').click({ button: 'right' }); await sleep(320);
    const cm0 = await page.evaluate(() => { const r = document.querySelector('[data-ctx-main]'); const m = document.querySelector('.ui-context-menu__menu'); const rect = m.getBoundingClientRect(); return { open: r.getAttribute('data-open'), menuOpen: m.getAttribute('data-open'), hidden: m.hidden, parentBody: m.parentElement === document.body, focus: document.activeElement.getAttribute('data-value'), role: m.getAttribute('role'), inView: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight, out: document.querySelector('[data-ctx-out]').textContent }; });
    await page.keyboard.press('ArrowDown');
    const cm1 = await page.evaluate(() => document.activeElement.getAttribute('data-value'));
    await page.keyboard.press('Escape'); await sleep(250);
    const cm2 = await page.evaluate(() => { const r = document.querySelector('[data-ctx-main]'); return { open: r.getAttribute('data-open'), hidden: document.querySelector('.ui-context-menu__menu').hidden, focusArea: document.activeElement === r.querySelector('.ui-context-menu__area'), out: document.querySelector('[data-ctx-out]').textContent }; });
    await page.keyboard.press('Shift+F10'); await sleep(310);
    const cm3 = await page.evaluate(() => { const r = document.querySelector('[data-ctx-main]'); return { open: r.getAttribute('data-open'), focus: document.activeElement.getAttribute('data-value') }; });
    await page.keyboard.press('End'); await page.keyboard.press('Enter'); await sleep(250);
    const cm4 = await page.evaluate(() => { const r = document.querySelector('[data-ctx-main]'); return { open: r.getAttribute('data-open'), hidden: document.querySelector('.ui-context-menu__menu').hidden, out: document.querySelector('[data-ctx-out]').textContent, focusArea: document.activeElement === r.querySelector('.ui-context-menu__area') }; });
    if (cm0.open !== 'true' || cm0.menuOpen !== 'true' || cm0.hidden || !cm0.parentBody || cm0.focus !== 'open' || cm0.role !== 'menu' || !cm0.inView || !/open/.test(cm0.out) || cm1 !== 'pin' || cm2.open || !cm2.hidden || !cm2.focusArea || !/escape/.test(cm2.out) || cm3.open !== 'true' || cm3.focus !== 'open' || cm4.open || !cm4.hidden || !/"value":"delete"/.test(cm4.out) || !cm4.focusArea) fail('context-menu: ' + JSON.stringify({ cm0, cm1, cm2, cm3, cm4 }));
    else ok('context-menu: ПКМ открывает меню в body у курсора (в экране), фокус на первом пункте, ↓ двигает, Esc закрывает и возвращает фокус области; Shift+F10 открывает, End+Enter выбирает delete и возвращает фокус');

    /* HoverCard */
    await goto(page, '/showcase/#/hover-card'); await sleep(160);
    await page.locator('[data-hover-main] [data-hover-card-trigger]').hover(); await sleep(380);
    const hc0 = await page.evaluate(() => { const r = document.querySelector('[data-hover-main]'); const p = document.querySelector('[data-hover-card-panel]'); const t = r.querySelector('[data-hover-card-trigger]'); const rect = p.getBoundingClientRect(); return { open: r.getAttribute('data-open'), hidden: p.hidden, pOpen: p.getAttribute('data-open'), parentBody: p.parentElement === document.body, exp: t.getAttribute('aria-expanded'), role: p.getAttribute('role'), label: p.getAttribute('aria-label'), inView: rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight, out: document.querySelector('[data-hover-out]').textContent }; });
    const hcb = await page.locator('[data-hover-card-panel]').boundingBox();
    await page.mouse.move(hcb.x + hcb.width / 2, hcb.y + hcb.height / 2); await sleep(320);
    const hc1 = await page.evaluate(() => { const p = document.querySelector('[data-hover-card-panel]'); return { hidden: p.hidden, open: p.getAttribute('data-open') }; });
    await page.mouse.move(5, 5); await sleep(420);
    const hc2 = await page.evaluate(() => { const p = document.querySelector('[data-hover-card-panel]'); return { hidden: p.hidden }; });
    await page.evaluate(() => document.querySelector('[data-hover-main] [data-hover-card-trigger]').focus()); await sleep(120);
    const hc3 = await page.evaluate(() => { const p = document.querySelector('[data-hover-card-panel]'); return { hidden: p.hidden, out: document.querySelector('[data-hover-out]').textContent }; });
    await page.keyboard.press('Tab'); await sleep(80);
    const hc4 = await page.evaluate(() => { const p = document.querySelector('[data-hover-card-panel]'); return { inPanel: p.contains(document.activeElement), text: document.activeElement.textContent.trim() }; });
    await page.keyboard.press('Escape'); await sleep(300);
    const hc5 = await page.evaluate(() => { const r = document.querySelector('[data-hover-main]'); const p = document.querySelector('[data-hover-card-panel]'); return { hidden: p.hidden, open: r.getAttribute('data-open'), focusTrigger: document.activeElement === r.querySelector('[data-hover-card-trigger]'), out: document.querySelector('[data-hover-out]').textContent }; });
    if (hc0.open !== 'true' || hc0.hidden || hc0.pOpen !== 'true' || !hc0.parentBody || hc0.exp !== 'true' || hc0.role !== 'dialog' || !hc0.inView || !/hover/.test(hc0.out) || hc1.hidden || hc1.open !== 'true' || !hc2.hidden || hc3.hidden || !/focus/.test(hc3.out) || !hc4.inPanel || !hc5.hidden || hc5.open || !hc5.focusTrigger || !/escape/.test(hc5.out)) fail('hover-card: ' + JSON.stringify({ hc0, hc1, hc2, hc3, hc4, hc5 }));
    else ok('hover-card: hover открывает панель в body (в экране, role=dialog, aria-expanded), курсор на панели удерживает её, уход закрывает; focus открывает сразу, Tab ведёт в ссылку панели, Esc закрывает без повторного открытия и возвращает фокус');

    /* NavigationMenu */
    await goto(page, '/showcase/#/navigation-menu'); await sleep(160);
    const nTrig = page.locator('[data-nav-main] .ui-navigation-menu__trigger');
    await nTrig.nth(0).hover(); await sleep(280);
    const nv0 = await page.evaluate(() => { const r = document.querySelector('[data-nav-main]'); const p = r.querySelectorAll('[data-nav-panel]')[0]; const t = r.querySelectorAll('.ui-navigation-menu__trigger')[0]; const rect = p.getBoundingClientRect(); return { open: r.getAttribute('data-open'), hidden: p.hidden, pOpen: p.getAttribute('data-open'), exp: t.getAttribute('aria-expanded'), idx: UIKit.get(r, 'navigation-menu').index, out: document.querySelector('[data-nav-out]').textContent, fits: rect.right <= innerWidth && rect.width > 300 }; });
    const npb = await page.locator('[data-nav-main] [data-nav-panel]').nth(0).boundingBox();
    await page.mouse.move(npb.x + npb.width / 2, npb.y + npb.height / 2); await sleep(340);
    const nv1 = await page.evaluate(() => { const p = document.querySelectorAll('[data-nav-main] [data-nav-panel]')[0]; return { hidden: p.hidden, open: p.getAttribute('data-open') }; });
    await page.mouse.move(5, 5); await sleep(490);
    const nv2 = await page.evaluate(() => { const r = document.querySelector('[data-nav-main]'); return { open: r.getAttribute('data-open'), hidden: r.querySelectorAll('[data-nav-panel]')[0].hidden, out: document.querySelector('[data-nav-out]').textContent }; });
    await nTrig.nth(0).click(); await sleep(210);
    await nTrig.nth(1).click(); await sleep(230);
    const nv3 = await page.evaluate(() => { const r = document.querySelector('[data-nav-main]'); return { idx: UIKit.get(r, 'navigation-menu').index, p0: r.querySelectorAll('[data-nav-panel]')[0].hidden, p1: r.querySelectorAll('[data-nav-panel]')[1].hidden, exp1: r.querySelectorAll('.ui-navigation-menu__trigger')[1].getAttribute('aria-expanded') }; });
    await page.keyboard.press('Escape'); await sleep(340);
    const nv4 = await page.evaluate(() => { const r = document.querySelector('[data-nav-main]'); return { open: r.getAttribute('data-open'), p1Hidden: r.querySelectorAll('[data-nav-panel]')[1].hidden, focusTrig: document.activeElement === r.querySelectorAll('.ui-navigation-menu__trigger')[1], out: document.querySelector('[data-nav-out]').textContent }; });
    await nTrig.nth(0).focus(); await page.keyboard.press('ArrowDown'); await sleep(180);
    const nv5 = await page.evaluate(() => { const r = document.querySelector('[data-nav-main]'); const p = r.querySelectorAll('[data-nav-panel]')[0]; return { openIdx: UIKit.get(r, 'navigation-menu').index, focusInPanel: p.contains(document.activeElement) }; });
    await page.keyboard.press('Escape'); await sleep(290); await page.keyboard.press('ArrowRight'); await sleep(80);
    const nv6 = await page.evaluate(() => ({ text: document.activeElement.textContent.trim().slice(0, 12), isTrigger: document.activeElement.classList.contains('ui-navigation-menu__trigger') }));
    if (nv0.open !== 'true' || nv0.hidden || nv0.pOpen !== 'true' || nv0.exp !== 'true' || nv0.idx !== 0 || !nv0.fits || !/open/.test(nv0.out) || nv1.hidden || nv2.open !== null || !nv2.hidden || !/hover/.test(nv2.out) || nv3.idx !== 1 || !nv3.p0 || nv3.p1 || nv3.exp1 !== 'true' || nv4.open !== null || !nv4.p1Hidden || !nv4.focusTrig || !/escape/.test(nv4.out) || nv5.openIdx !== 0 || !nv5.focusInPanel || !nv6.isTrigger || !/Решения/.test(nv6.text)) fail('navigation-menu: ' + JSON.stringify({ nv0, nv1, nv2, nv3, nv4, nv5, nv6 }));
    else ok('navigation-menu: hover открывает панель в пределах экрана, курсор в панели удерживает, уход закрывает; клик по триггерам переключает меню (hover+клик не закрывает повторно), Esc возвращает фокус; ArrowDown открывает и фокусирует ссылку, ArrowRight двигает триггеры');

    /* Menubar */
    await goto(page, '/showcase/#/menubar'); await sleep(160);
    const mb0 = await page.evaluate(() => { const r = document.querySelector('[data-mb-main]'); return { triggers: [...r.querySelectorAll('.ui-menubar__trigger')].map((b) => b.textContent.trim() + ':' + b.getAttribute('tabindex') + ':' + b.getAttribute('aria-expanded')), role: r.getAttribute('role') }; });
    await page.locator('[data-mb-main] .ui-menubar__trigger').nth(0).click(); await sleep(250);
    const mb1 = await page.evaluate(() => { const r = document.querySelector('[data-mb-main]'); const dd = r.querySelectorAll('.ui-menubar__dropdown')[0]; return { hidden: dd.hidden, open: dd.getAttribute('data-open'), exp: r.querySelectorAll('.ui-menubar__trigger')[0].getAttribute('aria-expanded'), focus: document.activeElement.getAttribute('data-value'), out: document.querySelector('[data-mb-out]').textContent }; });
    await page.keyboard.press('ArrowDown');
    const mb2 = await page.evaluate(() => document.activeElement.getAttribute('data-value'));
    await page.keyboard.press('ArrowRight'); await sleep(170);
    const mb3 = await page.evaluate(() => { const r = document.querySelector('[data-mb-main]'); return { idx: UIKit.get(r, 'menubar').index, focus: document.activeElement.getAttribute('data-value'), d0: r.querySelectorAll('.ui-menubar__dropdown')[0].hidden, d1: r.querySelectorAll('.ui-menubar__dropdown')[1].hidden }; });
    await page.keyboard.press('Escape'); await sleep(250);
    const mb4 = await page.evaluate(() => { const r = document.querySelector('[data-mb-main]'); return { idx: UIKit.get(r, 'menubar').index, focusTrig: document.activeElement === r.querySelectorAll('.ui-menubar__trigger')[1], d1: r.querySelectorAll('.ui-menubar__dropdown')[1].hidden, out: document.querySelector('[data-mb-out]').textContent }; });
    await page.keyboard.press('ArrowLeft');
    const mb5 = await page.evaluate(() => ({ text: document.activeElement.textContent.trim(), tab: document.activeElement.getAttribute('tabindex') }));
    await page.keyboard.press('ArrowDown'); await sleep(170);
    await page.keyboard.press('End');
    const mb6 = await page.evaluate(() => document.activeElement.getAttribute('data-value'));
    await page.keyboard.press('Enter'); await sleep(210);
    const mb7 = await page.evaluate(() => { const r = document.querySelector('[data-mb-main]'); return { idx: UIKit.get(r, 'menubar').index, hidden: r.querySelectorAll('.ui-menubar__dropdown')[0].hidden, out: document.querySelector('[data-mb-out]').textContent, focusTrig: document.activeElement === r.querySelectorAll('.ui-menubar__trigger')[0] }; });
    await page.locator('[data-mb-main] .ui-menubar__trigger').nth(2).click(); await sleep(250);
    const mb8 = await page.evaluate(() => { const r = document.querySelector('[data-mb-main]'); const dd = r.querySelectorAll('.ui-menubar__dropdown')[2]; const rect = dd.getBoundingClientRect(); return { open: !dd.hidden && dd.getAttribute('data-open') === 'true', inView: rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight, idx: UIKit.get(r, 'menubar').index }; });
    if (mb0.role !== 'menubar' || mb0.triggers.join('|') !== 'Файл:0:false|Правка:-1:false|Вид:-1:false' || mb1.open !== 'true' || mb1.hidden || mb1.exp !== 'true' || mb1.focus !== 'new' || !/open/.test(mb1.out) || mb2 !== 'open' || mb3.idx !== 1 || mb3.focus !== 'undo' || !mb3.d0 || mb3.d1 || mb4.idx !== -1 || !mb4.focusTrig || !mb4.d1 || !/escape/.test(mb4.out) || mb5.text !== 'Файл' || mb5.tab !== '0' || mb6 !== 'delete' || mb7.idx !== -1 || !mb7.hidden || !/"value":"delete"/.test(mb7.out) || !mb7.focusTrig || !mb8.open || !mb8.inView || mb8.idx !== 2) fail('menubar: ' + JSON.stringify({ mb0, mb1, mb2, mb3, mb4, mb5, mb6, mb7, mb8 }));
    else ok('menubar: roving tabindex (Файл=0), клик открывает и фокусирует «Новый портфель» (aria-expanded), ↓/→ переключают меню (Правка → «Отменить»), Esc закрывает с возвратом фокуса, ← ведёт на «Файл», ↓+End выбирает delete и возвращает фокус; меню «Вид» в пределах экрана');

    if (errors.length) fail('волна 6 (desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 6 (desktop): консоль чистая');
    await context.close();
  }

  /* Волна 6 — мобильный 390: навигация-аккордеон, menubar, date-picker */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    await goto(page, '/showcase/#/navigation-menu'); await sleep(180);
    await page.locator('[data-nav-main] .ui-navigation-menu__trigger').nth(0).click(); await sleep(280);
    const mn0 = await page.evaluate(() => { const r = document.querySelector('[data-nav-main]'); const p = r.querySelectorAll('[data-nav-panel]')[0]; const rect = p.getBoundingClientRect(); return { hidden: p.hidden, pos: getComputedStyle(p).position, ow: document.documentElement.scrollWidth > innerWidth + 1, right: Math.round(rect.right), iw: innerWidth, triggerH: Math.round(r.querySelectorAll('.ui-navigation-menu__trigger')[0].getBoundingClientRect().height) }; });
    await goto(page, '/showcase/#/menubar'); await sleep(160);
    await page.locator('[data-mb-main] .ui-menubar__trigger').nth(2).click(); await sleep(260);
    const mn1 = await page.evaluate(() => { const r = document.querySelector('[data-mb-main]'); const dd = r.querySelectorAll('.ui-menubar__dropdown')[2]; const rect = dd.getBoundingClientRect(); return { open: dd.getAttribute('data-open') === 'true', inView: rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight, ow: document.documentElement.scrollWidth > innerWidth + 1, h: Math.round(r.querySelector('.ui-menubar__trigger').getBoundingClientRect().height) }; });
    await goto(page, '/showcase/#/date-picker'); await sleep(160);
    await page.locator('[data-dp-single] [data-date-picker-input]').click(); await sleep(420);
    const mn2 = await page.evaluate(() => { const p = document.querySelector('.ui-date-picker__popup:not([hidden])'); const rect = p.getBoundingClientRect(); return { inView: rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight, ow: document.documentElement.scrollWidth > innerWidth + 1, cell: Math.round(p.querySelector('.ui-calendar__day').getBoundingClientRect().height), nav: Math.round(p.querySelector('.ui-calendar__nav').getBoundingClientRect().height) }; });
    if (!(!mn0.hidden && mn0.pos === 'static' && !mn0.ow && mn0.right <= mn0.iw && mn0.triggerH === 44) || !(mn1.open && mn1.inView && !mn1.ow && mn1.h === 44) || !(mn2.inView && !mn2.ow && mn2.cell === 44 && mn2.nav === 44)) fail('волна 6 (390): ' + JSON.stringify({ mn0, mn1, mn2 }));
    else ok('волна 6 (390): navigation-menu — статичная панель-аккордеон (триггер 44px), menubar — последнее меню в экране (триггер 44px), date-picker — попап в экране, ячейки и навигация 44px, без переполнения');
    if (errors.length) fail('волна 6 (390): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 6 (390): консоль чистая');
    await context.close();
  }

  /* ══ Волна 7 — итерация 3: данные, AI-чат и RTL ═════════════════════ */
  console.log('▸ Волна 7 — итерация 3 (DataTable, Chart, MessageScroller, CodeBlock, Message, Attachment, Trace)');
  {
    const w7 = ['data-table', 'chart', 'message', 'message-scroller', 'attachment', 'code-block', 'trace'];
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    let rendered = 0;
    for (const id of w7) {
      await goto(page, '/showcase/#/' + id);
      await sleep(180);
      const info = await page.evaluate(() => ({
        secs: document.querySelectorAll('.sc-sec').length,
        leaked: /\bundefined\b|\bNaN\b/.test((document.querySelector('.sc-page-body') || {}).innerText || '')
      }));
      const o = await noOverflow(page);
      if (info.secs >= 2 && !o.overflow && !info.leaked) rendered++;
      else fail(`волна 7 «${id}»: демо не отрисовано/переполнение/утечка ` + JSON.stringify({ info, o }));
    }
    ok(`волна 7: ${rendered}/${w7.length} новых страниц открылись без переполнения и утечек`);

    /* ── DataTable ─────────────────────────────────────────────────── */
    await goto(page, '/showcase/#/data-table');
    await sleep(280);
    const dt0 = await page.evaluate(() => {
      const r = document.querySelector('[data-dt-main]');
      const api = UIKit.get(r, 'data-table');
      const vis = () => [...r.querySelectorAll('tbody tr')].filter((tr) => !tr.hidden);
      const all = r.querySelector('[data-table-select-all]');
      const e = document.querySelector('[data-dt-empty]');
      return {
        api: !!api, rows: vis().length, first: vis()[0] && vis()[0].getAttribute('data-row-key'),
        sort: api && api.sort, aria: r.querySelector('th[data-key="apy"]').getAttribute('aria-sort'),
        pages: api && api.pages, page: api && api.page,
        selected: api && api.selected, sum: r.querySelector('.ui-data-table__summary').textContent,
        range: r.querySelector('[data-table-range]').textContent, pagerBtns: r.querySelectorAll('.ui-pagination button').length,
        allInd: all.indeterminate, allChecked: all.checked,
        rowSel: r.querySelector('tr[data-row-key="nova"]').classList.contains('is-selected'),
        rowChecked: r.querySelector('tr[data-row-key="nova"] [data-table-select]').checked,
        rowLabel: r.querySelector('tr[data-row-key="nova"] [data-table-select]').getAttribute('aria-label'),
        empty: {
          api: !!UIKit.get(e, 'data-table'), box: !!e.querySelector('.ui-empty'),
          title: (e.querySelector('.ui-empty__title') || {}).textContent,
          text: (e.querySelector('.ui-empty__text') || {}).textContent,
          footHidden: (e.querySelector('.ui-data-table__foot') || {}).hidden
        }
      };
    });
    const dtOk0 = dt0.api && dt0.rows === 5 && dt0.first === 'pulse' && dt0.sort && dt0.sort.key === 'apy' && dt0.sort.dir === 'desc'
      && dt0.aria === 'descending' && dt0.pages === 3 && dt0.page === 1 && dt0.selected.length === 1 && dt0.selected[0] === 'nova'
      && dt0.sum === 'Выбрано: 1' && dt0.range === 'Показано 1–5 из 12' && dt0.pagerBtns > 0 && dt0.allInd === true && dt0.allChecked === false
      && dt0.rowSel === true && dt0.rowChecked === true && /Nova/.test(dt0.rowLabel)
      && dt0.empty.api && dt0.empty.box && dt0.empty.title === 'Пул не найден' && /фильтр/i.test(dt0.empty.text || '') && dt0.empty.footHidden === true;
    if (!dtOk0) fail('data-table: инициализация/пустое состояние → ' + JSON.stringify(dt0).slice(0, 1200));
    else ok('data-table: сортировка apy:desc (aria-sort, 5 строк, 3 страницы), выбор nova (indeterminate, счётчик, диапазон), пустое состояние EmptyState');

    /* сортировка: asc → desc → none */
    const dtSort = async () => {
      await page.click('[data-dt-main] th[data-key="pool"] .ui-data-table__sort');
      await sleep(120);
      return page.evaluate(() => {
        const r = document.querySelector('[data-dt-main]');
        const api = UIKit.get(r, 'data-table');
        const vis = [...r.querySelectorAll('tbody tr')].filter((tr) => !tr.hidden);
        return { sort: api.sort, aria: r.querySelector('th[data-key="pool"]').getAttribute('aria-sort'), apyAria: r.querySelector('th[data-key="apy"]').getAttribute('aria-sort'), first: vis[0] && vis[0].getAttribute('data-row-key'), out: document.querySelector('[data-dt-out]').textContent };
      });
    };
    const dts1 = await dtSort();
    const dts2 = await dtSort();
    const dts3 = await dtSort();
    if (!(dts1.sort.key === 'pool' && dts1.sort.dir === 'asc' && dts1.aria === 'ascending' && dts1.apyAria === 'none' && dts1.first === 'aqua' && dts1.out.includes('pool:asc')
      && dts2.sort.dir === 'desc' && dts2.aria === 'descending' && dts2.first === 'zephyr' && dts2.out.includes('pool:desc')
      && dts3.sort.key === null && dts3.sort.dir === null && dts3.aria === 'none' && dts3.first === 'nova' && dts3.out.includes('без сортировки'))) {
      fail('data-table: цикл сортировки → ' + JSON.stringify({ dts1, dts2, dts3 }));
    } else ok('data-table: сортировка по клику asc → desc → none, aria-sort переключается, исходный порядок строк восстанавливается');

    /* выбор строк */
    await page.click('[data-dt-main] [data-table-select-all]');
    await sleep(120);
    const dtSel1 = await page.evaluate(() => { const r = document.querySelector('[data-dt-main]'); const api = UIKit.get(r, 'data-table'); const all = r.querySelector('[data-table-select-all]'); return { n: api.selected.length, checked: all.checked, ind: all.indeterminate, sum: r.querySelector('.ui-data-table__summary').textContent, clearHidden: r.querySelector('.ui-data-table__clear').hidden, out: document.querySelector('[data-dt-out]').textContent }; });
    await page.click('[data-dt-main] .ui-data-table__clear');
    await sleep(120);
    const dtSel2 = await page.evaluate(() => { const r = document.querySelector('[data-dt-main]'); const api = UIKit.get(r, 'data-table'); return { n: api.selected.length, anyChecked: [...r.querySelectorAll('tbody [data-table-select]')].some((c) => c.checked), sum: r.querySelector('.ui-data-table__summary').textContent, clearHidden: r.querySelector('.ui-data-table__clear').hidden, out: document.querySelector('[data-dt-out]').textContent }; });
    const dtRowDelta = page.locator('[data-dt-main] tr[data-row-key="delta"] [data-table-select]');
    await dtRowDelta.click();
    await sleep(100);
    const dtSel3 = await page.evaluate(() => { const r = document.querySelector('[data-dt-main]'); const api = UIKit.get(r, 'data-table'); return { sel: api.selected, rowCls: r.querySelector('tr[data-row-key="delta"]').classList.contains('is-selected'), allInd: r.querySelector('[data-table-select-all]').indeterminate }; });
    await page.evaluate(() => UIKit.get(document.querySelector('[data-dt-main]'), 'data-table').clearSelection());
    await sleep(80);
    if (!(dtSel1.n === 12 && dtSel1.checked && !dtSel1.ind && /12/.test(dtSel1.sum) && dtSel1.out.includes('12')
      && dtSel2.n === 0 && !dtSel2.anyChecked && /0/.test(dtSel2.sum) && dtSel2.clearHidden === true && /выбрано 0|очищен/.test(dtSel2.out)
      && dtSel3.sel.length === 1 && dtSel3.sel[0] === 'delta' && dtSel3.rowCls && dtSel3.allInd)) {
      fail('data-table: выбор строк → ' + JSON.stringify({ dtSel1, dtSel2, dtSel3 }));
    } else ok('data-table: select-all (12, indeterminate), сброс выбора, выбор строки delta, clearSelection() через API');

    /* пагинация и размер страницы */
    await page.evaluate(() => { const btns = [...document.querySelectorAll('[data-dt-main] .ui-pagination button')]; const b = btns.find((x) => x.textContent.trim() === '2'); if (b) b.click(); });
    await sleep(150);
    const dtP1 = await page.evaluate(() => { const r = document.querySelector('[data-dt-main]'); const api = UIKit.get(r, 'data-table'); return { page: api.page, rows: [...r.querySelectorAll('tbody tr')].filter((tr) => !tr.hidden).length, range: r.querySelector('[data-table-range]').textContent, out: document.querySelector('[data-dt-out]').textContent }; });
    await page.evaluate(() => UIKit.get(document.querySelector('[data-dt-main]'), 'data-table').setPageSize(4));
    await sleep(120);
    const dtP2 = await page.evaluate(() => { const r = document.querySelector('[data-dt-main]'); const api = UIKit.get(r, 'data-table'); return { page: api.page, pages: api.pages, rows: [...r.querySelectorAll('tbody tr')].filter((tr) => !tr.hidden).length, range: r.querySelector('[data-table-range]').textContent, pagerBtns: r.querySelectorAll('.ui-pagination button').length }; });
    await page.evaluate(() => UIKit.get(document.querySelector('[data-dt-main]'), 'data-table').setPage(3));
    await sleep(120);
    const dtP3 = await page.evaluate(() => { const r = document.querySelector('[data-dt-main]'); const api = UIKit.get(r, 'data-table'); return { page: api.page, rows: [...r.querySelectorAll('tbody tr')].filter((tr) => !tr.hidden).length, range: r.querySelector('[data-table-range]').textContent, out: document.querySelector('[data-dt-out]').textContent }; });
    await page.evaluate(() => { const a = UIKit.get(document.querySelector('[data-dt-main]'), 'data-table'); a.setPageSize(5); a.setPage(1); });
    await sleep(100);
    if (!(dtP1.page === 2 && dtP1.rows === 5 && dtP1.range.includes('6–10') && dtP1.out.includes('страница 2 из 3')
      && dtP2.page === 1 && dtP2.pages === 3 && dtP2.rows === 4 && dtP2.range.includes('1–4') && dtP2.pagerBtns > 0
      && dtP3.page === 3 && dtP3.rows === 4 && dtP3.range.includes('9–12') && dtP3.out.includes('страница 3 из 3'))) {
      fail('data-table: пагинация → ' + JSON.stringify({ dtP1, dtP2, dtP3 }));
    } else ok('data-table: встроенный Pagination (клик по странице 2), setPageSize(4) → 3 страницы, setPage(3) → строки 9–12');

    /* загрузка */
    await page.click('[data-dt-load]');
    await sleep(150);
    const dtL1 = await page.evaluate(() => {
      const r = document.querySelector('[data-dt-main]');
      const l = r.querySelector('.ui-data-table__loading');
      const lr = l.querySelector('.ui-data-table__loading-row');
      const rr = r.querySelector('tbody tr:not([hidden])');
      const lcs = getComputedStyle(l);
      return {
        busy: r.getAttribute('aria-busy'), hidden: l.hidden, sk: l.querySelectorAll('.ui-skeleton').length,
        head: l.querySelectorAll('.ui-data-table__loading-head').length, rows: l.querySelectorAll('.ui-data-table__loading-row').length,
        rowH: Math.round(lr.getBoundingClientRect().height), realRowH: Math.round(rr.getBoundingClientRect().height),
        inert: r.querySelector('.ui-data-table__scroll').hasAttribute('inert'),
        opaque: lcs.backgroundColor !== 'rgba(0, 0, 0, 0)' && lcs.backdropFilter === 'none',
        tracks: (l.style.getPropertyValue('--ui-data-table-cols').match(/minmax/g) || []).length
      };
    });
    await sleep(1050);
    const dtL2 = await page.evaluate(() => { const r = document.querySelector('[data-dt-main]'); const l = r.querySelector('.ui-data-table__loading'); return { busy: r.getAttribute('aria-busy'), hidden: l.hidden, out: document.querySelector('[data-dt-out]').textContent, inert: r.querySelector('.ui-data-table__scroll').hasAttribute('inert') }; });
    const dtLOk = dtL1.busy === 'true' && dtL1.hidden === false && dtL1.sk >= 30 && dtL1.head === 1 && dtL1.rows === 5 && Math.abs(dtL1.rowH - dtL1.realRowH) <= 2 && dtL1.inert === true && dtL1.opaque && dtL1.tracks === 6
      && dtL2.busy === 'false' && dtL2.hidden === true && dtL2.inert === false && dtL2.out.includes('снова доступны');
    if (!dtLOk) fail('data-table: загрузка → ' + JSON.stringify({ dtL1, dtL2 }));
    else ok('data-table: setLoading(true) → aria-busy="true", непрозрачный скелетон (шапка + 5 строк высотой с реальные, 36 полос по 6 колонкам шапки), таблица inert; false → данные снова доступны');

    /* ── Chart ─────────────────────────────────────────────────────── */
    await goto(page, '/showcase/#/chart');
    await sleep(450);
    const ch0 = await page.evaluate(() => {
      const r = document.querySelector('[data-chart-main]');
      const api = UIKit.get(r, 'chart');
      const plot = r.querySelector('.ui-chart__plot');
      const tb = r.querySelector('.ui-chart__table');
      const cols = [...tb.querySelectorAll('thead th')].map((x) => x.textContent);
      return {
        api: !!api, areas: r.querySelectorAll('.ui-chart__area').length, lines: r.querySelectorAll('.ui-chart__line').length,
        legend: [...r.querySelectorAll('.ui-chart__legend-item')].map((x) => x.textContent),
        xlabels: r.querySelectorAll('.ui-chart__xlabel').length, ticks: r.querySelectorAll('.ui-chart__tick').length,
        rows: tb.querySelectorAll('tbody tr').length, cols, caption: (tb.querySelector('caption') || {}).textContent || '',
        sr: tb.classList.contains('ui-sr-only'), plotRole: plot.getAttribute('role'), plotTab: plot.getAttribute('tabindex'),
        plotLabel: plot.getAttribute('aria-label'), svgRole: r.querySelector('.ui-chart__svg').getAttribute('role'),
        barChart: { bars: document.querySelector('[data-chart-bar]').querySelectorAll('.ui-chart__bar').length, legend: document.querySelector('[data-chart-bar]').querySelectorAll('.ui-chart__legend-item').length, type: document.querySelector('[data-chart-bar]').getAttribute('data-type') },
        lineChart: { lines: document.querySelector('[data-chart-line]').querySelectorAll('.ui-chart__line').length, legend: document.querySelector('[data-chart-line]').querySelectorAll('.ui-chart__legend-item').length, type: document.querySelector('[data-chart-line]').getAttribute('data-type') }
      };
    });
    const chOk0 = ch0.api && ch0.areas === 2 && ch0.lines === 2 && ch0.legend.join('|') === 'TVL|Стейкинг' && ch0.xlabels === 7 && ch0.ticks === 5
      && ch0.rows === 7 && ch0.cols.length === 3 && ch0.cols[1] === 'TVL' && ch0.cols[2] === 'Стейкинг' && ch0.caption === 'Ликвидность протокола'
      && ch0.sr && ch0.plotRole === 'group' && ch0.plotTab === '0' && /Ликвидность протокола/.test(ch0.plotLabel) && /стрелки/.test(ch0.plotLabel) && ch0.svgRole === 'img'
      && ch0.barChart.bars === 12 && ch0.barChart.legend === 2 && ch0.barChart.type === 'bar'
      && ch0.lineChart.lines === 3 && ch0.lineChart.legend === 3 && ch0.lineChart.type === 'line';
    if (!chOk0) fail('chart: инициализация → ' + JSON.stringify(ch0).slice(0, 1200));
    else ok('chart: area (2 серии, легенда, 7 подписей X, 5 делений Y, скрытая таблица с caption/scope), bar (12 столбцов), line (3 серии)');

    /* клавиатура и тултип */
    await page.evaluate(() => document.querySelector('[data-chart-main] .ui-chart__plot').focus());
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await sleep(120);
    const chKb = await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); const tip = r.querySelector('.ui-chart__tooltip'); return { hover: r.hasAttribute('data-hover'), open: tip.getAttribute('data-open'), text: tip.textContent, out: document.querySelector('[data-chart-out]').textContent, rows: tip.querySelectorAll('.ui-chart__tooltip-row').length }; });
    await page.keyboard.press('End');
    await sleep(100);
    const chEnd = await page.evaluate(() => ({ out: document.querySelector('[data-chart-out]').textContent }));
    await page.keyboard.press('Escape');
    await sleep(100);
    const chEsc = await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); return { hover: r.hasAttribute('data-hover'), open: r.querySelector('.ui-chart__tooltip').getAttribute('data-open') }; });
    const chPlot = await page.locator('[data-chart-main] .ui-chart__plot').boundingBox();
    await page.mouse.move(chPlot.x + chPlot.width * 0.55, chPlot.y + chPlot.height * 0.5);
    await sleep(140);
    const chPtr = await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); return { open: r.querySelector('.ui-chart__tooltip').getAttribute('data-open'), out: document.querySelector('[data-chart-out]').textContent }; });
    await page.mouse.move(10, 10);
    await sleep(120);
    if (!(chKb.hover && chKb.open === 'true' && chKb.rows === 2 && /TVL/.test(chKb.text) && /Стейкинг/.test(chKb.text) && chKb.out.includes('#1') && chKb.out.includes('Вт')
      && chEnd.out.includes('#6') && chEsc.hover === false && chEsc.open === 'false' && chPtr.open === 'true')) {
      fail('chart: тултип/клавиатура → ' + JSON.stringify({ chKb, chEnd, chEsc, chPtr }).slice(0, 800));
    } else ok('chart: тултип по ←/→/End, Esc скрывает, наведение мыши открывает тултип, событие ui:chart:point с index/label/values');

    /* setData: типы, серия, пустые данные, сброс */
    await page.click('[data-chart-type="bar"]');
    await sleep(250);
    const chBar = await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); return { bars: r.querySelectorAll('.ui-chart__bar').length, type: r.getAttribute('data-type'), pressed: [...document.querySelectorAll('[data-chart-type]')].map((b) => b.getAttribute('aria-pressed')) }; });
    await page.click('[data-chart-extra]');
    await sleep(250);
    const chExtra = await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); return { legend: r.querySelectorAll('.ui-chart__legend-item').length, bars: r.querySelectorAll('.ui-chart__bar').length }; });
    await page.click('[data-chart-empty]');
    await sleep(200);
    const chEmpty = await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); const e = r.querySelector('.ui-chart__empty'); return { empty: !e.hidden, text: e.textContent, svgHidden: r.querySelector('.ui-chart__svg').hidden, out: document.querySelector('[data-chart-out]').textContent }; });
    await page.click('[data-chart-reset]');
    await sleep(300);
    const chReset = await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); return { type: r.getAttribute('data-type'), lines: r.querySelectorAll('.ui-chart__line').length, bars: r.querySelectorAll('.ui-chart__bar').length, legend: r.querySelectorAll('.ui-chart__legend-item').length, areas: r.querySelectorAll('.ui-chart__area').length }; });
    if (!(chBar.bars === 14 && chBar.type === 'bar' && chBar.pressed.join(',') === 'false,true,false'
      && chExtra.legend === 3 && chExtra.bars === 21
      && chEmpty.empty && chEmpty.svgHidden && chEmpty.text === 'Нет данных для отображения' && chEmpty.out.includes('chart.noData')
      && chReset.type === 'area' && chReset.lines === 2 && chReset.bars === 0 && chReset.legend === 2 && chReset.areas === 2)) {
      fail('chart: setData → ' + JSON.stringify({ chBar, chExtra, chEmpty, chReset }));
    } else ok('chart: setData({ type:"bar" }) → 14 столбцов, +серия «Награды» → 21 столбец и 3 легенды, пустые данные → chart.noData, сброс → area');

    /* ResizeObserver: адаптация подписей X к ширине */
    const xlBefore = await page.evaluate(() => document.querySelector('[data-chart-main]').querySelectorAll('.ui-chart__xlabel').length);
    await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); r.dataset.prevWidth = r.style.width; r.style.width = '380px'; });
    await sleep(350);
    const xlAfter = await page.evaluate(() => document.querySelector('[data-chart-main]').querySelectorAll('.ui-chart__xlabel').length);
    await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); r.style.width = r.dataset.prevWidth || ''; });
    await sleep(300);
    if (!(xlBefore === 7 && xlAfter < xlBefore && xlAfter >= 3)) fail(`chart: ResizeObserver не адаптировал подписи X (${xlBefore} → ${xlAfter})`);
    else ok(`chart: ResizeObserver перерисовывает график по ширине (подписи X: ${xlBefore} → ${xlAfter} на 380px)`);

    /* ── MessageScroller ───────────────────────────────────────────── */
    await goto(page, '/showcase/#/message-scroller');
    await sleep(650);
    const ms0 = await page.evaluate(() => {
      const r = document.querySelector('[data-ms-main]');
      const vp = r.querySelector('.ui-message-scroller__viewport');
      const ct = r.querySelector('[data-scroller-content]');
      const api = UIKit.get(r, 'message-scroller');
      const j = r.querySelector('[data-scroller-jump]');
      return {
        api: !!api, following: api.following, at: r.getAttribute('data-at-bottom'), dist: vp.scrollHeight - vp.scrollTop - vp.clientHeight,
        jump: !!j, jumpHidden: j.hidden, jumpH: Math.round(j.getBoundingClientRect().height), jumpLabel: j.getAttribute('aria-label'),
        role: ct.getAttribute('role'), live: ct.getAttribute('aria-live'), vpTab: vp.getAttribute('tabindex'), vpLabel: ct.getAttribute('aria-label'),
        vpOverflow: getComputedStyle(vp).overflowY, code: r.querySelectorAll('.ui-code').length, trace: r.querySelectorAll('.ui-trace').length, att: r.querySelectorAll('.ui-attachment').length,
        msgs: ct.querySelectorAll('.ui-message').length, details: r.querySelectorAll('.ui-trace__detail').length
      };
    });
    const msOk0 = ms0.api && ms0.following && ms0.at === 'true' && ms0.dist <= 1 && ms0.jump && ms0.jumpHidden
      && ms0.role === 'log' && ms0.live === 'polite' && ms0.vpTab === '0' && !!ms0.vpLabel && ms0.vpOverflow === 'auto'
      && ms0.code === 1 && ms0.trace === 1 && ms0.att === 1 && ms0.msgs === 6 && ms0.details === 1;
    if (!msOk0) fail('message-scroller: инициализация → ' + JSON.stringify(ms0).slice(0, 1000));
    else ok('message-scroller: старт у низа (following, data-at-bottom, jump скрыт 44px), role=log/aria-live=polite, композиция Message+Trace+CodeBlock+Attachment');

    await page.click('[data-ms-top]');
    await sleep(200);
    const ms1 = await page.evaluate(() => { const r = document.querySelector('[data-ms-main]'); const vp = r.querySelector('.ui-message-scroller__viewport'); const api = UIKit.get(r, 'message-scroller'); const j = r.querySelector('[data-scroller-jump]'); return { top: vp.scrollTop, following: api.following, at: r.getAttribute('data-at-bottom'), jumpHidden: j.hidden, jumpH: Math.round(j.getBoundingClientRect().height), out: document.querySelector('[data-ms-out]').textContent }; });
    const topBefore = ms1.top;
    await page.evaluate(() => { const c = document.querySelector('[data-ms-main] [data-scroller-content]'); const d = document.createElement('article'); d.className = 'ui-message'; d.setAttribute('data-role', 'assistant'); d.innerHTML = '<span class="ui-message__avatar" aria-hidden="true">AI</span><div class="ui-message__main"><div class="ui-message__bubble"><div class="ui-message__text">Фоновое сообщение, пока пользователь читает выше</div></div></div>'; c.appendChild(d); });
    await sleep(280);
    const ms2 = await page.evaluate(() => { const r = document.querySelector('[data-ms-main]'); const vp = r.querySelector('.ui-message-scroller__viewport'); const api = UIKit.get(r, 'message-scroller'); const j = r.querySelector('[data-scroller-jump]'); return { top: vp.scrollTop, following: api.following, jumpHidden: j.hidden, hasNew: j.getAttribute('data-has-new'), out: document.querySelector('[data-ms-out]').textContent }; });
    if (!(ms1.top < 10 && ms1.following === false && ms1.at === 'false' && ms1.jumpHidden === false && ms1.jumpH >= 44 && ms1.out.includes('вверх')
      && Math.abs(ms2.top - topBefore) < 5 && ms2.following === false && ms2.jumpHidden === false && ms2.hasNew === 'true')) {
      fail('message-scroller: уход вверх + новое сообщение → ' + JSON.stringify({ ms1, ms2 }));
    } else ok('message-scroller: прокрутка вверх останавливает следование, новое сообщение не дёргает позицию и включает data-has-new на кнопке');

    await page.click('[data-ms-main] [data-scroller-jump]');
    await sleep(950);
    const ms3 = await page.evaluate(() => { const r = document.querySelector('[data-ms-main]'); const vp = r.querySelector('.ui-message-scroller__viewport'); const api = UIKit.get(r, 'message-scroller'); return { dist: vp.scrollHeight - vp.scrollTop - vp.clientHeight, following: api.following, at: r.getAttribute('data-at-bottom'), jumpHidden: r.querySelector('[data-scroller-jump]').hidden, out: document.querySelector('[data-ms-out]').textContent }; });
    const msCountBefore = await page.evaluate(() => document.querySelectorAll('[data-ms-main] .ui-message').length);
    await page.fill('[data-ms-input]', 'Проверка нового сообщения');
    await page.click('[data-ms-send]');
    await sleep(450);
    const ms4 = await page.evaluate(() => { const r = document.querySelector('[data-ms-main]'); const vp = r.querySelector('.ui-message-scroller__viewport'); const texts = [...r.querySelectorAll('.ui-message__text')]; return { count: r.querySelectorAll('.ui-message').length, last: texts[texts.length - 1].textContent, dist: vp.scrollHeight - vp.scrollTop - vp.clientHeight }; });
    const inputVal = await page.inputValue('[data-ms-input]');
    await page.click('[data-ms-reply]');
    await sleep(800);
    const ms5 = await page.evaluate(() => { const r = document.querySelector('[data-ms-main]'); const st = [...r.querySelectorAll('.ui-message[data-streaming]')]; return { streaming: st.length, len: st[0] ? st[0].querySelector('.ui-message__text').textContent.length : 0, typingVisible: st[0] ? getComputedStyle(st[0].querySelector('.ui-message__typing')).display !== 'none' : false }; });
    await sleep(2500);
    const ms6 = await page.evaluate(() => { const r = document.querySelector('[data-ms-main]'); const vp = r.querySelector('.ui-message-scroller__viewport'); const api = UIKit.get(r, 'message-scroller'); return { streaming: r.querySelectorAll('.ui-message[data-streaming]').length, dist: vp.scrollHeight - vp.scrollTop - vp.clientHeight, following: api.following, out: document.querySelector('[data-ms-out]').textContent }; });
    if (!(ms3.dist <= 1 && ms3.following && ms3.at === 'true' && ms3.jumpHidden === true && ms3.out.includes('возобновлено')
      && ms4.count === msCountBefore + 1 && ms4.last === 'Проверка нового сообщения' && ms4.dist <= 1 && inputVal === ''
      && ms5.streaming === 1 && ms5.len > 0 && ms5.typingVisible === false
      && ms6.streaming === 0 && ms6.dist <= 1 && ms6.following && ms6.out.includes('завершён'))) {
      fail('message-scroller: jump/отправка/стриминг → ' + JSON.stringify({ ms3, ms4, inputVal, ms5, ms6 }));
    } else ok('message-scroller: кнопка возвращает к низу и возобновляет следование, форма добавляет сообщение и скроллит, стриминг ответа удерживает ленту внизу');

    /* ── CodeBlock ─────────────────────────────────────────────────── */
    await goto(page, '/showcase/#/code-block');
    await sleep(320);
    const cb0 = await page.evaluate(() => {
      const r = document.querySelector('[data-code-main]');
      const api = UIKit.get(r, 'code-block');
      const gutter = r.querySelector('.ui-code__gutter');
      const noNum = document.querySelector('.ui-code[data-line-numbers="false"]');
      const long = [...document.querySelectorAll('.ui-code')].find((x) => !x.hasAttribute('data-language') && !x.hasAttribute('data-title'));
      const pre = long ? long.querySelector('.ui-code__pre') : null;
      return {
        api: !!api, head: !!r.querySelector('.ui-code__head'), lang: r.querySelector('.ui-code__lang').textContent, title: r.querySelector('.ui-code__title').textContent,
        gutterLines: gutter.textContent.split('\n').length, gutterHidden: gutter.hidden, gutterAria: gutter.getAttribute('aria-hidden'), gutterSel: getComputedStyle(gutter).userSelect,
        statusRole: r.querySelector('.ui-code__status').getAttribute('role'),
        copyText: r.querySelector('.ui-code__copy-text').textContent, copyLabel: r.querySelector('.ui-code__copy').getAttribute('aria-label'),
        code: api.code, codeLines: api.code.split('\n').length, hasDigitPrefix: /^1\s/.test(api.code),
        role: r.getAttribute('role'), label: r.getAttribute('aria-label'),
        noNum: noNum ? { hidden: noNum.querySelector('.ui-code__gutter').hidden, lang: noNum.querySelector('.ui-code__lang').textContent } : null,
        long: long ? { lang: long.querySelector('.ui-code__lang').textContent, scrollable: pre.scrollWidth > pre.clientWidth + 2, label: long.getAttribute('aria-label') } : null,
        pageOverflow: document.documentElement.scrollWidth > innerWidth + 1
      };
    });
    const cbOk0 = cb0.api && cb0.head && cb0.lang === 'JS' && cb0.title === 'Копирование и API' && cb0.gutterLines === 8 && !cb0.gutterHidden && cb0.gutterAria === 'true' && cb0.gutterSel === 'none'
      && cb0.statusRole === 'status' && cb0.copyText === 'Копировать' && cb0.codeLines === 8 && !cb0.hasDigitPrefix && cb0.role === 'group' && cb0.label === 'Копирование и API'
      && cb0.noNum && cb0.noNum.hidden === true && cb0.noNum.lang === 'HTML'
      && cb0.long && cb0.long.lang === 'Код' && cb0.long.scrollable && cb0.long.label === 'Код' && cb0.pageOverflow === false;
    if (!cbOk0) fail('code-block: инициализация → ' + JSON.stringify({ ...cb0, code: (cb0.code || '').slice(0, 60) }).slice(0, 1100));
    else ok('code-block: шапка (язык/заголовок), жёлоб 8 строк (aria-hidden, user-select:none), role=group, data-line-numbers="false", длинная строка скроллится внутри');

    await page.click('[data-code-main] .ui-code__copy');
    await sleep(320);
    const cb1 = await page.evaluate(() => { const r = document.querySelector('[data-code-main]'); return { copied: r.querySelector('.ui-code__copy').getAttribute('data-copied'), txt: r.querySelector('.ui-code__copy-text').textContent, status: r.querySelector('.ui-code__status').textContent, out: document.querySelector('[data-code-out]').textContent, codeLen: UIKit.get(r, 'code-block').code.length }; });
    const apiCopy = await page.evaluate(() => UIKit.get(document.querySelector('[data-code-main]'), 'code-block').copy());
    await sleep(1950);
    const cb2 = await page.evaluate(() => { const r = document.querySelector('[data-code-main]'); return { copied: r.querySelector('.ui-code__copy').getAttribute('data-copied'), txt: r.querySelector('.ui-code__copy-text').textContent, status: r.querySelector('.ui-code__status').textContent }; });
    /* ошибка копирования: clipboard отклонён и execCommand=false */
    await page.evaluate(() => {
      window.__origExec = document.execCommand;
      document.execCommand = () => false;
      try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true }); } catch (e) { /* noop */ }
    });
    await page.click('[data-code-main] .ui-code__copy');
    await sleep(350);
    const cb3 = await page.evaluate(() => { const r = document.querySelector('[data-code-main]'); return { copied: r.querySelector('.ui-code__copy').getAttribute('data-copied'), txt: r.querySelector('.ui-code__copy-text').textContent, status: r.querySelector('.ui-code__status').textContent, out: document.querySelector('[data-code-out]').textContent }; });
    if (!(cb1.copied === 'true' && cb1.txt === 'Скопировано' && cb1.status === 'Скопировано' && cb1.out.includes('ui:code-block:copy') && cb1.out.includes('8 строк') && apiCopy === true
      && cb2.copied === 'false' && cb2.txt === 'Копировать' && cb2.status === ''
      && cb3.copied === 'false' && cb3.txt === 'Копировать' && cb3.status === 'Не удалось скопировать' && cb3.out.includes('ui:code-block:error'))) {
      fail('code-block: копирование → ' + JSON.stringify({ cb1, apiCopy, cb2, cb3 }));
    } else ok('code-block: копирование по клику и через API copy(), «Скопировано» сбрасывается через ~1,8 с; при отказе clipboard/фолбэка — ui:code-block:error и текст ошибки');

    /* ── Message ───────────────────────────────────────────────────── */
    await goto(page, '/showcase/#/message');
    await sleep(320);
    const mg = await page.evaluate(() => {
      const cont = document.querySelector('.ui-message[data-continued]');
      const av = cont.querySelector('.ui-message__avatar');
      const streaming = document.querySelector('[data-msg-stream]');
      const text = streaming.querySelector('.ui-message__text');
      const plain = document.querySelector('.ui-message[data-variant="plain"] .ui-message__bubble');
      const bubble = document.querySelector('.ui-message[data-role="assistant"]:not([data-variant]) .ui-message__bubble');
      const emptyStream = [...document.querySelectorAll('.ui-message[data-streaming]')].find((m) => !m.querySelector('.ui-message__text').textContent.trim());
      return {
        msgs: document.querySelectorAll('.ui-message').length,
        roles: [...new Set([...document.querySelectorAll('.ui-message')].map((m) => m.getAttribute('data-role')))].sort().join(','),
        continued: document.querySelectorAll('.ui-message[data-continued]').length,
        avDisplay: getComputedStyle(av).display,
        headDisplay: getComputedStyle(cont.querySelector('.ui-message__head')).display,
        caret: getComputedStyle(text, '::after').content,
        typingEmpty: emptyStream ? getComputedStyle(emptyStream.querySelector('.ui-message__typing')).display : null,
        typingEmptyDots: emptyStream ? emptyStream.querySelectorAll('.ui-message__typing i').length : 0,
        typingInText: getComputedStyle(streaming.querySelector('.ui-message__typing')).display,
        plainShadow: getComputedStyle(plain).boxShadow, plainBg: getComputedStyle(plain).backgroundColor,
        bubbleShadow: getComputedStyle(bubble).boxShadow,
        groups: document.querySelectorAll('.ui-message-group').length,
        listItems: document.querySelectorAll('.ui-message__text ul li').length
      };
    });
    const mgOk = mg.msgs >= 8 && mg.roles === 'assistant,system,user' && mg.continued === 1 && mg.avDisplay === 'none' && mg.headDisplay === 'none'
      && mg.caret !== 'none' && mg.caret !== 'normal' && mg.typingEmpty === 'inline-flex' && mg.typingEmptyDots === 3 && mg.typingInText === 'none'
      && mg.plainShadow === 'none' && (mg.plainBg === 'rgba(0, 0, 0, 0)' || mg.plainBg === 'transparent') && mg.bubbleShadow !== 'none' && mg.groups >= 2 && mg.listItems === 3;
    if (!mgOk) fail('message: роли/варианты/стриминг → ' + JSON.stringify(mg).slice(0, 1000));
    else ok('message: роли assistant/user/system, data-continued скрывает аватар и шапку, plain без пузыря, data-streaming — курсор и три точки набора');

    await page.click('[data-msg-stream-toggle]');
    await sleep(120);
    const mgT1 = await page.evaluate(() => ({ streaming: document.querySelector('[data-msg-stream]').hasAttribute('data-streaming'), btn: document.querySelector('[data-msg-stream-toggle]').textContent, out: document.querySelector('[data-msg-out]').textContent }));
    await page.click('[data-msg-stream-toggle]');
    await sleep(100);
    const mgT2 = await page.evaluate(() => document.querySelector('[data-msg-stream]').hasAttribute('data-streaming'));
    if (!(mgT1.streaming === false && mgT1.out.includes('снят') && mgT2 === true)) fail('message: переключатель стриминга → ' + JSON.stringify({ mgT1, mgT2 }));
    else ok('message: интерактивный пример переключает data-streaming (курсор и точки набора скрываются/возвращаются)');

    /* ── Attachment ────────────────────────────────────────────────── */
    await goto(page, '/showcase/#/attachment');
    await sleep(300);
    const at = await page.evaluate(() => {
      const all = [...document.querySelectorAll('.ui-attachment')];
      const up = all.filter((x) => x.getAttribute('data-state') === 'uploading');
      const firstUp = up[0];
      const prog = firstUp.querySelector('.ui-attachment__progress');
      const bar = firstUp.querySelector('.ui-attachment__progress-bar');
      const err = all.find((x) => x.getAttribute('data-state') === 'error');
      const ready = all.find((x) => !x.hasAttribute('data-state'));
      const out = document.querySelector('[data-att-out]');
      const before = out ? out.textContent : '';
      const rm = ready ? ready.querySelector('.ui-attachment__remove') : null;
      if (rm) rm.click();
      return {
        total: all.length, uploading: up.length, error: all.filter((x) => x.getAttribute('data-state') === 'error').length, sm: all.filter((x) => x.getAttribute('data-size') === 'sm').length,
        ratio: Math.round(bar.getBoundingClientRect().width / prog.getBoundingClientRect().width * 100),
        progRole: prog.getAttribute('role'), progNow: prog.getAttribute('aria-valuenow'),
        errNameColor: err ? getComputedStyle(err.querySelector('.ui-attachment__name')).color : '',
        errStatus: err ? err.querySelector('.ui-attachment__status').textContent : '',
        readyRemove: rm ? rm.getAttribute('aria-label') : '', outBefore: before, outAfter: out ? out.textContent : '',
        readOnlyRemoveHidden: all[3] && all[3].querySelector('.ui-attachment__remove') ? all[3].querySelector('.ui-attachment__remove').hidden : null
      };
    });
    const atOk = at.total === 9 && at.uploading === 3 && at.error === 1 && at.sm === 2 && (at.ratio >= 60 && at.ratio <= 68) && at.progRole === 'progressbar' && at.progNow === '64'
      && at.errStatus.includes('Не удалось загрузить') && at.readyRemove.includes('report-q4.pdf') && at.outAfter.includes('report-q4.pdf') && at.readOnlyRemoveHidden === true;
    if (!atOk) fail('attachment: состояния → ' + JSON.stringify(at));
    else ok('attachment: 9 карточек (ready/uploading/error, sm), полоса прогресса 64% (role=progressbar), ошибка красная, кнопка удаления срабатывает и скрывается атрибутом hidden');

    /* ── Trace ─────────────────────────────────────────────────────── */
    await goto(page, '/showcase/#/trace');
    await sleep(300);
    const tr0 = await page.evaluate(() => {
      const main = document.querySelector('[data-trace-main]');
      const err = document.querySelector('[data-trace-err]');
      const stepStatuses = [...new Set([...document.querySelectorAll('.ui-trace__step')].map((s) => s.getAttribute('data-status')))].sort().join(',');
      return {
        traces: document.querySelectorAll('.ui-trace').length, stepStatuses, mainOpen: main.open, errOpen: err.open,
        markers: document.querySelectorAll('.ui-trace__step .ui-trace__marker').length,
        tools: document.querySelectorAll('.ui-trace__tool').length,
        detailCount: document.querySelectorAll('.ui-trace__detail').length,
        detailOpen: main.querySelector('details.ui-trace__detail').open,
        summaryMinH: Math.round(main.querySelector('.ui-trace__summary').getBoundingClientRect().height),
        chevOpen: getComputedStyle(main.querySelector('.ui-trace__chevron')).transform,
        chevClosed: getComputedStyle(err.querySelector('.ui-trace__chevron')).transform
      };
    });
    await page.click('[data-trace-toggle-err]');
    await sleep(120);
    const tr1 = await page.evaluate(() => ({ open: document.querySelector('[data-trace-err]').open, out: document.querySelector('[data-trace-out]').textContent }));
    await page.click('[data-trace-main] details.ui-trace__detail > summary');
    await sleep(120);
    const tr2 = await page.evaluate(() => ({ detailOpen: document.querySelector('[data-trace-main] details.ui-trace__detail').open }));
    await page.click('[data-trace-main] .ui-trace__summary');
    await sleep(160);
    const tr3 = await page.evaluate(() => ({ open: document.querySelector('[data-trace-main]').open, out: document.querySelector('[data-trace-out]').textContent }));
    await page.click('[data-trace-cycle]');
    await sleep(100);
    const tr4 = await page.evaluate(() => document.querySelector('[data-trace-cycle-step]').getAttribute('data-status'));
    await page.click('[data-trace-cycle]');
    await sleep(100);
    const tr5 = await page.evaluate(() => ({ st: document.querySelector('[data-trace-cycle-step]').getAttribute('data-status'), out: document.querySelector('[data-trace-out]').textContent }));
    const trOk = tr0.traces === 3 && tr0.stepStatuses === 'done,error,pending,running' && tr0.mainOpen && !tr0.errOpen && tr0.markers === 7 && tr0.tools >= 5 && tr0.detailCount === 2 && !tr0.detailOpen
      && tr0.summaryMinH >= 48 && tr0.chevOpen !== tr0.chevClosed && tr1.open === true && tr1.out.includes('open: true') && tr2.detailOpen === true && tr3.open === false && tr3.out.includes('open: false')
      && tr4 === 'done' && tr5.st === 'error' && tr5.out.includes('data-status="error"');
    if (!trOk) fail('trace: состояния/details → ' + JSON.stringify({ tr0, tr1, tr2, tr3, tr4, tr5 }).slice(0, 1100));
    else ok('trace: 3 трейса, все 4 статуса шагов, summary ≥48px, open-состояние и шеврон, вложенный details раскрывается, переключение data-status (running → done → error)');

    if (errors.length) fail('волна 7 (desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 7 (desktop): консоль чистая');
    await context.close();
  }

  /* ══ RTL (1440 + 390): фикстура dir="rtl" на #/tokens ═══════════════ */
  console.log('▸ RTL — зеркалирование, порталы, клавиатура и значения');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await goto(page, '/showcase/#/tokens');
    await sleep(500);
    await page.evaluate(() => document.querySelector('[data-rtl-fixture]').scrollIntoView({ block: 'start' }));
    await sleep(200);
    const rtl0 = await page.evaluate(() => {
      const f = document.querySelector('[data-rtl-fixture]');
      const r = (el) => el.getBoundingClientRect();
      const asst = f.querySelector('.ui-message[data-role="assistant"] .ui-message__bubble');
      const user = f.querySelector('.ui-message[data-role="user"] .ui-message__bubble');
      const avA = f.querySelector('.ui-message[data-role="assistant"] .ui-message__avatar');
      const avU = f.querySelector('.ui-message[data-role="user"] .ui-message__avatar');
      const ths = [...f.querySelectorAll('.ui-data-table thead th')];
      const numTd = f.querySelector('.ui-data-table td.ui-table__num');
      const dpRoot = f.querySelector('[data-rtl-date]');
      const input = dpRoot.querySelector('.ui-date-picker__input');
      const toggle = dpRoot.querySelector('.ui-date-picker__toggle');
      const clear = dpRoot.querySelector('.ui-date-picker__clear');
      const sw = f.querySelector('.ui-switch input');
      return {
        dir: getComputedStyle(f).direction, sw: document.documentElement.scrollWidth, iw: innerWidth,
        fOverflow: f.scrollWidth > f.clientWidth + 1,
        asstRight: r(asst).right, userLeft: r(user).left, avAx: r(avA).left, avUx: r(avU).left,
        th0x: r(ths[0]).left, thLastx: r(ths[ths.length - 1]).left,
        numDir: getComputedStyle(numTd).direction, numAlign: getComputedStyle(numTd).textAlign,
        dpInL: r(input).left, dpToggleL: r(toggle).left, dpClearL: r(clear).left,
        swTransform: getComputedStyle(sw, '::before').transform,
        tableApi: !!UIKit.get(f.querySelector('[data-rtl-table]'), 'data-table'),
        tableSort: f.querySelector('[data-rtl-table] th[data-key="apy"]').getAttribute('aria-sort')
      };
    });
    const rtlOk0 = rtl0.dir === 'rtl' && rtl0.sw <= rtl0.iw + 1 && rtl0.fOverflow === false
      && rtl0.asstRight > rtl0.userLeft && rtl0.avAx > rtl0.avUx
      && rtl0.th0x > rtl0.thLastx && rtl0.numDir === 'ltr' && /left|start/.test(rtl0.numAlign)
      && rtl0.dpToggleL <= rtl0.dpInL + 1 && rtl0.dpClearL > rtl0.dpToggleL
      && /-18(\.\d+)?[,\s)]/.test(rtl0.swTransform) && rtl0.tableApi && rtl0.tableSort === 'descending';
    if (!rtlOk0) fail('RTL: фикстура/сообщения/таблица/switch → ' + JSON.stringify(rtl0).slice(0, 1000));
    else ok('RTL: фикстура dir="rtl" без переполнения; Message зеркалирован (assistant справа, user слева); DataTable — колонки зеркалированы, числа LTR; кнопки DatePicker слева; Switch-бегунок влево');

    /* Select: портал по inline-start (правый край триггера) */
    await page.evaluate(() => { const s = document.querySelector('[data-rtl-select]'); s.closest('.ui-select-wrap').querySelector('.ui-select__trigger').click(); });
    await sleep(260);
    const rtlSel = await page.evaluate(() => {
      const trg = document.querySelector('[data-rtl-select]').closest('.ui-select-wrap').querySelector('.ui-select__trigger');
      const p = document.querySelector('.ui-select__popup:not([hidden])');
      if (!p) return { open: false };
      const tr = trg.getBoundingClientRect(), pr = p.getBoundingClientRect();
      return { open: true, dir: p.getAttribute('dir'), pdir: getComputedStyle(p).direction, aligned: Math.abs(pr.right - tr.right) <= 2, inView: pr.left >= 0 && pr.right <= innerWidth, w: Math.round(pr.width), tw: Math.round(tr.width), align: getComputedStyle(p.querySelector('.ui-select__option')).textAlign };
    });
    await page.evaluate(() => { const p = document.querySelector('.ui-select__popup:not([hidden])'); if (p) p.querySelectorAll('.ui-select__option')[2].click(); });
    await sleep(200);
    const rtlSelOut = await page.evaluate(() => ({ val: document.querySelector('[data-rtl-select]').value, out: document.querySelector('[data-rtl-out]').textContent }));
    if (!(rtlSel.open && rtlSel.dir === 'rtl' && rtlSel.pdir === 'rtl' && rtlSel.aligned && rtlSel.inView && rtlSel.align === 'start' && rtlSelOut.val === 'delta' && rtlSelOut.out.includes('ui:select:change'))) {
      fail('RTL: Select-портал → ' + JSON.stringify({ rtlSel, rtlSelOut }));
    } else ok('RTL: Select — портал получает dir="rtl", выровнен по правому краю триггера (inline-start), option text-align:start, выбор работает');

    /* DatePicker: портал, календарь, выбор */
    await page.evaluate(() => document.querySelector('[data-rtl-date] .ui-date-picker__input').click());
    await sleep(420);
    const rtlDp = await page.evaluate(() => {
      const ctrl = document.querySelector('[data-rtl-date] .ui-date-picker__control');
      const p = document.querySelector('.ui-date-picker__popup:not([hidden])');
      if (!p) return { open: false };
      const cr = ctrl.getBoundingClientRect(), pr = p.getBoundingClientRect();
      const wd = [...p.querySelectorAll('.ui-calendar__weekday')];
      return {
        open: true, dir: p.getAttribute('dir'), calDir: getComputedStyle(p.querySelector('.ui-calendar')).direction,
        aligned: Math.abs(pr.right - cr.right) <= 2, inView: pr.left >= 0 && pr.right <= innerWidth,
        wdMirrored: wd.length ? wd[0].getBoundingClientRect().left > wd[wd.length - 1].getBoundingClientRect().left : false,
        days: p.querySelectorAll('.ui-calendar__day').length
      };
    });
    /* клавиатура календаря в RTL: фокус на выбранном дне (23 дек), ArrowLeft → следующий день (24 дек) */
    await page.keyboard.press('ArrowLeft');
    await sleep(140);
    const rtlCalKb = await page.evaluate(() => { const a = document.activeElement; return { date: a ? a.getAttribute('data-date') : null }; });
    await page.evaluate(() => { const p = document.querySelector('.ui-date-picker__popup:not([hidden])'); const d = p ? p.querySelector('.ui-calendar__day[data-date="2026-12-10"]') : null; if (d) d.click(); });
    await sleep(260);
    const rtlDpOut = await page.evaluate(() => ({ val: document.querySelector('[data-rtl-date]').getAttribute('data-value'), input: document.querySelector('[data-rtl-date] .ui-date-picker__input').value, out: document.querySelector('[data-rtl-out]').textContent, closed: !document.querySelector('.ui-date-picker__popup:not([hidden])') }));
    if (!(rtlDp.open && rtlDp.dir === 'rtl' && rtlDp.calDir === 'rtl' && rtlDp.aligned && rtlDp.inView && rtlDp.wdMirrored && rtlDp.days >= 28
      && rtlCalKb.date === '2026-12-24' && rtlDpOut.val === '2026-12-10' && /10\.12\.2026/.test(rtlDpOut.input) && rtlDpOut.out.includes('ui:date-picker:change') && rtlDpOut.closed)) {
      fail('RTL: DatePicker/Calendar → ' + JSON.stringify({ rtlDp, rtlCalKb, rtlDpOut }));
    } else ok('RTL: DatePicker — попап dir="rtl" по правому краю контрола, календарь зеркалирован (пн справа), ArrowLeft → следующий день, выбор даты работает');

    /* DropdownMenu: портал по inline-start */
    await page.evaluate(() => document.querySelector('[data-rtl-dropdown] [data-dropdown-trigger]').click());
    await sleep(300);
    const rtlDd = await page.evaluate(() => {
      const trg = document.querySelector('[data-rtl-dropdown] [data-dropdown-trigger]');
      const m = document.querySelector('.ui-dropdown[data-open="true"]');
      if (!m) return { open: false };
      const tr = trg.getBoundingClientRect(), mr = m.getBoundingClientRect();
      const item = m.querySelector('.ui-dropdown__item');
      const kbd = m.querySelector('.ui-kbd');
      return { open: true, dir: m.getAttribute('dir'), aligned: Math.abs(mr.right - tr.right) <= 2, inView: mr.left >= 0 && mr.right <= innerWidth, align: getComputedStyle(item).textAlign, kbdLeftOfText: !kbd || kbd.getBoundingClientRect().left < item.querySelector('span').getBoundingClientRect().left };
    });
    await page.evaluate(() => { const m = document.querySelector('.ui-dropdown[data-open="true"]'); if (m) m.querySelector('.ui-dropdown__item').click(); });
    await sleep(200);
    const rtlDdOut = await page.evaluate(() => document.querySelector('[data-rtl-out]').textContent);
    if (!(rtlDd.open && rtlDd.dir === 'rtl' && rtlDd.aligned && rtlDd.inView && rtlDd.align === 'start' && rtlDd.kbdLeftOfText && rtlDdOut.includes('ui:dropdown-menu:select'))) {
      fail('RTL: DropdownMenu → ' + JSON.stringify({ rtlDd, rtlDdOut }));
    } else ok('RTL: DropdownMenu — портал dir="rtl" по правому краю триггера, kbd слева от текста, выбор и событие работают');

    /* Slider в RTL: значение 20 → бегунок у правого края, ArrowLeft увеличивает */
    const rtlSl = await page.evaluate(() => {
      const f = document.querySelector('[data-rtl-fixture]');
      const el = document.createElement('div');
      el.className = 'ui-slider';
      el.setAttribute('data-ui-slider', '');
      el.setAttribute('data-min', '0');
      el.setAttribute('data-max', '100');
      el.setAttribute('data-value', '20');
      el.setAttribute('data-rtl-slider', '');
      el.style.width = '300px';
      f.appendChild(el);
      UIKit.mount(el);
      const api = UIKit.get(el, 'slider');
      const track = el.querySelector('.ui-slider__track');
      const thumb = el.querySelector('.ui-slider__thumb');
      const tr = track.getBoundingClientRect(), hr = thumb.getBoundingClientRect();
      const pos = (hr.left + hr.width / 2 - tr.left) / tr.width;
      thumb.focus();
      return { api: !!api, value: api && api.value, pos: Math.round(pos * 100) / 100, fillW: Math.round(el.querySelector('.ui-slider__fill').getBoundingClientRect().width / tr.width * 100) };
    });
    await page.keyboard.press('ArrowLeft');
    await sleep(100);
    const rtlSl2 = await page.evaluate(() => UIKit.get(document.querySelector('[data-rtl-slider]'), 'slider').value);
    await page.keyboard.press('ArrowRight');
    await sleep(100);
    const rtlSl3 = await page.evaluate(() => UIKit.get(document.querySelector('[data-rtl-slider]'), 'slider').value);
    await page.evaluate(() => { const el = document.querySelector('[data-rtl-slider]'); UIKit.destroy(el); el.remove(); });
    if (!(rtlSl.api && rtlSl.value === 20 && rtlSl.pos >= 0.72 && rtlSl.pos <= 0.86 && rtlSl.fillW >= 15 && rtlSl.fillW <= 25 && rtlSl2 === 21 && rtlSl3 === 20)) {
      fail('RTL: Slider → ' + JSON.stringify({ rtlSl, rtlSl2, rtlSl3 }));
    } else ok('RTL: Slider зеркалит значение (20% → бегунок справа, заливка справа), ArrowLeft увеличивает, ArrowRight уменьшает');

    await shot(page, 'rtl-tokens-1440');
    if (errors.length) fail('RTL (1440): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('RTL (1440): консоль чистая');
    await context.close();
  }
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    await goto(page, '/showcase/#/tokens');
    await sleep(500);
    const r390 = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, dir: getComputedStyle(document.querySelector('[data-rtl-fixture]')).direction }));
    await page.evaluate(() => { const s = document.querySelector('[data-rtl-select]'); s.closest('.ui-select-wrap').querySelector('.ui-select__trigger').click(); });
    await sleep(300);
    const r390s = await page.evaluate(() => { const p = document.querySelector('.ui-select__popup:not([hidden])'); if (!p) return null; const r = p.getBoundingClientRect(); return { l: r.left, r: r.right, iw: innerWidth, dir: p.getAttribute('dir'), ow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await page.keyboard.press('Escape');
    await sleep(200);
    await page.evaluate(() => document.querySelector('[data-rtl-date] .ui-date-picker__input').click());
    await sleep(420);
    const r390d = await page.evaluate(() => { const p = document.querySelector('.ui-date-picker__popup:not([hidden])'); if (!p) return null; const r = p.getBoundingClientRect(); return { inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, dir: p.getAttribute('dir'), ow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await page.keyboard.press('Escape');
    await sleep(200);
    if (!(r390.dir === 'rtl' && r390.sw <= r390.iw + 1 && r390s && r390s.dir === 'rtl' && r390s.l >= 0 && r390s.r <= r390s.iw + 1 && !r390s.ow && r390d && r390d.dir === 'rtl' && r390d.inView && !r390d.ow)) {
      fail('RTL (390): ' + JSON.stringify({ r390, r390s, r390d }));
    } else ok('RTL (390): #/tokens без переполнения, попапы Select и DatePicker в экране, dir="rtl"');
    if (errors.length) fail('RTL (390): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('RTL (390): консоль чистая');
    await context.close();
  }

  /* ══ Поиск по компонентам в меню витрины ═════════════════════════════ */
  console.log('▸ Поиск по компонентам в меню витрины');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await goto(page, '/showcase/#/intro');
    await sleep(350);
    const s0 = await page.evaluate(() => {
      const inp = document.querySelector('#sc-search');
      const r = inp.getBoundingClientRect();
      return { exists: !!inp, label: inp && inp.getAttribute('aria-label'), top: Math.round(r.top), firstNavTop: Math.round(document.querySelector('.sc-nav__link').getBoundingClientRect().top), totalLinks: document.querySelectorAll('.sc-nav__link').length, clearHidden: document.querySelector('#sc-search-clear').hidden, kbdHidden: document.querySelector('#sc-search-kbd').hidden, statusRole: document.querySelector('#sc-search-status').getAttribute('role') };
    });
    if (!(s0.exists && s0.label && s0.top < s0.firstNavTop && s0.totalLinks === 75 && s0.clearHidden && !s0.kbdHidden && s0.statusRole === 'status')) fail('поиск: начальное состояние → ' + JSON.stringify(s0));
    else ok('поиск в меню: поле над «Обзор» (aria-label, подсказка «/»), 75 ссылок, кнопка очистки скрыта');

    const visibleState = () => page.evaluate(() => {
      const links = [...document.querySelectorAll('.sc-nav__link')].filter((a) => !a.closest('[hidden]') && a.getClientRects().length);
      const groups = [...document.querySelectorAll('.sc-nav__group')].filter((g) => !g.hidden).map((g) => g.getAttribute('data-group'));
      const empty = document.querySelector('[data-sc-empty]');
      return { ids: links.map((a) => a.getAttribute('data-id')), groups, emptyHidden: empty.hidden, status: document.querySelector('#sc-search-status').textContent, clearHidden: document.querySelector('#sc-search-clear').hidden, kbdHidden: document.querySelector('#sc-search-kbd').hidden, val: document.querySelector('#sc-search').value };
    });

    await page.fill('#sc-search', 'кален');
    await sleep(120);
    const s1 = await visibleState();
    await page.fill('#sc-search', 'чат');
    await sleep(120);
    const s2 = await visibleState();
    await page.fill('#sc-search', 'zzzz');
    await sleep(120);
    const s3 = await visibleState();
    await page.click('#sc-search-clear');
    await sleep(120);
    const s4 = await visibleState();
    const s1ok = s1.ids.length === 1 && s1.ids[0] === 'calendar' && s1.groups.join(',') === 'forms' && s1.emptyHidden && s1.status === 'Найдено: 1' && !s1.clearHidden && s1.kbdHidden;
    const s2ok = s2.ids.length === 5 && s2.groups.join(',') === 'ai' && s2.status === 'Найдено: 5' && ['message', 'message-scroller', 'attachment', 'code-block', 'trace'].every((x) => s2.ids.includes(x));
    const s3ok = s3.ids.length === 0 && s3.groups.length === 0 && !s3.emptyHidden && s3.status === 'Ничего не найдено';
    const s4ok = s4.ids.length === 75 && s4.groups.length === 9 && s4.emptyHidden && s4.clearHidden && !s4.kbdHidden && s4.status === '' && s4.val === '';
    if (!(s1ok && s2ok && s3ok && s4ok)) fail('поиск: фильтр/очистка → ' + JSON.stringify({ s1, s2, s3, s4 }).slice(0, 1200));
    else ok('поиск: «кален» → Calendar, «чат» → 5 компонентов группы «AI и чат», «zzzz» → пустое состояние, очистка возвращает все 75 ссылок');

    await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await page.keyboard.press('/');
    await sleep(100);
    const k1 = await page.evaluate(() => document.activeElement && document.activeElement.id);
    await page.keyboard.type('таблиц');
    await sleep(140);
    const k2 = await visibleState();
    await page.keyboard.press('Enter');
    await sleep(100);
    const k3 = await page.evaluate(() => ({ cls: document.activeElement && document.activeElement.className, id: document.activeElement && document.activeElement.getAttribute('data-id') }));
    await page.evaluate(() => document.querySelector('#sc-search').focus());
    await page.keyboard.press('Escape');
    await sleep(120);
    const k4 = await visibleState();
    const k5 = await page.evaluate(() => document.activeElement && document.activeElement.id);
    if (!(k1 === 'sc-search' && k2.ids.length === 3 && k2.ids.includes('table') && k2.ids.includes('data-table') && k2.ids.includes('chart') && k3.cls && /sc-nav__link/.test(k3.cls) && k3.id === 'table' && k4.ids.length === 75 && k5 === 'sc-search')) {
      fail('поиск: клавиатура → ' + JSON.stringify({ k1, k2, k3, k4, k5 }).slice(0, 900));
    } else ok('поиск: «/» фокусирует поле, «таблиц» → Table, DataTable и Chart, Enter переводит фокус на первый результат (Table), Esc очищает запрос');

    await page.fill('#sc-search', 'кален');
    await sleep(100);
    await page.click('.sc-nav__link[data-id="calendar"]');
    await sleep(400);
    const nav = await page.evaluate(() => ({ hash: location.hash, h1: (document.querySelector('#sc-page h1') || {}).textContent, cur: (document.querySelector('.sc-nav__link[aria-current="page"]') || {}).getAttribute('data-id') }));
    if (!(nav.hash === '#/calendar' && nav.h1 === 'Calendar' && nav.cur === 'calendar')) fail('поиск: переход по результату → ' + JSON.stringify(nav));
    else ok('поиск: клик по найденному пункту открывает страницу (#/calendar), фильтр сохраняется до очистки');
    if (errors.length) fail('поиск: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('поиск (desktop 1440): консоль чистая');
    await context.close();
  }
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    await goto(page, '/showcase/#/intro');
    await sleep(350);
    await page.click('#sc-burger');
    await sleep(300);
    const m0 = await page.evaluate(() => { const inp = document.querySelector('#sc-search'); const r = inp.getBoundingClientRect(); return { h: Math.round(r.height), sw: document.documentElement.scrollWidth, iw: innerWidth }; });
    await page.fill('#sc-search', 'таблиц');
    await sleep(140);
    const m1 = await page.evaluate(() => {
      const links = [...document.querySelectorAll('.sc-nav__link')].filter((a) => !a.closest('[hidden]') && a.getClientRects().length).map((a) => a.getAttribute('data-id'));
      const sb = document.querySelector('#sc-sidebar').getBoundingClientRect();
      return { links, sw: document.documentElement.scrollWidth, iw: innerWidth, sbRight: Math.round(sb.right), sbW: Math.round(sb.width) };
    });
    await page.click('#sc-search-clear');
    await sleep(120);
    const m2 = await page.evaluate(() => [...document.querySelectorAll('.sc-nav__link')].filter((a) => !a.closest('[hidden]') && a.getClientRects().length).length);
    if (!(m0.h === 44 && m0.sw <= m0.iw + 1 && m1.links.length === 3 && m1.links.includes('table') && m1.links.includes('data-table') && m1.links.includes('chart') && m1.sw <= m1.iw + 1 && m1.sbRight <= m1.iw + 1 && m1.sbW <= 320 && m2 === 75)) {
      fail('поиск (390): ' + JSON.stringify({ m0, m1, m2 }));
    } else ok('поиск (390): в мобильном меню поле 44px, фильтр «таблиц» → 3 пункта, без переполнения, очистка возвращает все 75 ссылок');
    if (errors.length) fail('поиск (390): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('поиск (390): консоль чистая');
    await context.close();
  }

  /* ══ Волна 5 — контраст токенов (WCAG AA) и a11y-смоук ═══════════════ */
  console.log('▸ Волна 5 — контраст токенов (WCAG AA) и a11y-смоук (все страницы + демо)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await goto(page, '/showcase/#/intro');
    await sleep(650);
    const contrast = await page.evaluate(() => {
      const root = document.documentElement;
      function lum(c) {
        const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
        return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
      }
      function blend(fg, bg) { const a = fg.a === undefined ? 1 : fg.a; return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 }; }
      function ratio(fg, bg) { const l1 = lum(fg), l2 = lum(bg); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
      const pairs = [
        ['text', 'bg'], ['text', 'surface'], ['text-muted', 'bg'], ['text-muted', 'surface'], ['text-dim', 'bg'], ['text-dim', 'surface'],
        ['accent', 'bg'], ['accent', 'surface'], ['accent-contrast', 'accent'],
        ['success', 'surface'], ['warning', 'surface'], ['danger', 'surface'], ['info', 'surface'],
        ['success', 'success-soft'], ['warning', 'warning-soft'], ['danger', 'danger-soft'], ['info', 'info-soft']
      ];
      const bad = [];
      let min = { ratio: 99, key: '' };
      let checked = 0;
      for (const theme of ['dark', 'light']) for (const accent of ['violet', 'mint', 'mono']) {
        root.setAttribute('data-ui-theme', theme);
        root.setAttribute('data-ui-accent', accent);
        const col = (n) => UIKit.color('--ui-' + n, root);
        for (const [fgN, bgN] of pairs) {
          const bgRaw = col(bgN);
          const bg = bgN.endsWith('-soft') ? blend(bgRaw, col('bg')) : bgRaw;
          const fg = blend(col(fgN), bg);
          const r = ratio(fg, bg);
          checked++;
          const key = theme + '/' + accent + ' ' + fgN + ' on ' + bgN;
          if (r < 4.5) bad.push(key + ' = ' + r.toFixed(2));
          if (r < min.ratio) min = { ratio: +r.toFixed(2), key };
        }
        /* стекло: текст поверх полупрозрачных слоёв, скомпозитенных на --ui-bg */
        for (const glass of ['surface-glass-strong', 'surface-glass']) {
          const bgG = blend(col(glass), col('bg'));
          for (const fgN of ['text', 'text-muted', 'text-dim']) {
            const fg = blend(col(fgN), bgG);
            const r = ratio(fg, bgG);
            checked++;
            const key = theme + '/' + accent + ' ' + fgN + ' on glass(' + glass + ')';
            if (r < 4.5) bad.push(key + ' = ' + r.toFixed(2));
            if (r < min.ratio) min = { ratio: +r.toFixed(2), key };
          }
        }
      }
      root.setAttribute('data-ui-theme', 'dark');
      root.removeAttribute('data-ui-accent');
      return { checked, bad, min };
    });
    if (contrast.bad.length) fail('контраст токенов (AA ≥ 4.5): ' + contrast.bad.join('; '));
    else ok(`контраст: ${contrast.checked} пар (2 темы × 3 акцента; 17 базовых + 6 пар «текст на стекле») ≥ 4.5, минимум ${contrast.min.ratio} (${contrast.min.key})`);

    /* A11y-смоук: доступные имена, метки полей, alt, дубли id, tabindex, lang, viewport */
    const audit = () => {
      const vis = (el) => {
        if (el.closest('[hidden]')) return false;
        if (el.closest('[aria-hidden="true"]')) return false;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        return el.getClientRects().length > 0;
      };
      const accName = (el) => {
        const al = el.getAttribute('aria-label');
        if (al && al.trim()) return true;
        const lb = el.getAttribute('aria-labelledby');
        if (lb) {
          const ok = lb.split(/\s+/).some((x) => { const n = document.getElementById(x); return n && (n.textContent || '').trim(); });
          if (ok) return true;
        }
        const t = el.getAttribute('title');
        if (t && t.trim()) return true;
        if (el.closest('label')) return true;
        const clone = el.cloneNode(true);
        clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
        if ((clone.textContent || '').trim()) return true;
        if (el.tagName === 'INPUT' && ['submit', 'button', 'reset'].indexOf(el.type) !== -1 && (el.value || '').trim()) return true;
        return false;
      };
      const out = { noName: [], noLabel: [], noAlt: 0, dupIds: [], tabPos: 0, h1: document.querySelectorAll('h1').length, lang: document.documentElement.getAttribute('lang') || '', viewport: !!document.querySelector('meta[name="viewport"]') };
      document.querySelectorAll('button, a[href], [role="button"], [role="tab"], [role="radio"], [role="slider"], [role="switch"], [role="combobox"], [role="menuitem"], [role="option"]').forEach((el) => {
        if (!vis(el) || el.disabled) return;
        if (!accName(el)) out.noName.push(el.tagName.toLowerCase() + '.' + String(el.className || '').split(' ')[0] + (el.getAttribute('role') ? '[' + el.getAttribute('role') + ']' : ''));
      });
      document.querySelectorAll('input:not([type="hidden"]), select, textarea').forEach((el) => {
        if (!vis(el) || el.disabled) return;
        if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title')) return;
        if (el.id && document.querySelector('label[for="' + el.id.replace(/"/g, '\\"') + '"]')) return;
        if (el.closest('label')) return;
        out.noLabel.push(el.tagName.toLowerCase() + '.' + String(el.className || '').split(' ')[0] + ':' + (el.getAttribute('type') || '') + ':' + String(el.getAttribute('placeholder') || '').slice(0, 22));
      });
      document.querySelectorAll('img').forEach((img) => { if (!img.hasAttribute('alt')) out.noAlt++; });
      const seen = {};
      document.querySelectorAll('[id]').forEach((el) => { const id = el.getAttribute('id'); if (seen[id]) out.dupIds.push(id); seen[id] = 1; });
      out.tabPos = document.querySelectorAll('[tabindex]:not([tabindex="0"]):not([tabindex="-1"])').length;
      return out;
    };
    const verdict = (res) => {
      const probs = [];
      if (res.noName.length) probs.push('без доступного имени: ' + res.noName.slice(0, 5).join(', '));
      if (res.noLabel.length) probs.push('поля без метки: ' + res.noLabel.slice(0, 5).join(', '));
      if (res.noAlt) probs.push('img без alt: ' + res.noAlt);
      if (res.dupIds.length) probs.push('дубли id: ' + res.dupIds.slice(0, 5).join(', '));
      if (res.tabPos) probs.push('tabindex > 0: ' + res.tabPos);
      if (res.h1 > 1) probs.push('h1: ' + res.h1);
      if (res.lang !== 'ru') probs.push('lang: ' + JSON.stringify(res.lang));
      if (!res.viewport) probs.push('нет meta viewport');
      return probs;
    };
    const pagesList = await page.evaluate(() => (window.UIKIT_MANIFEST.groups || []).reduce((acc, g) => acc.concat((g.items || []).map((it) => it.id)), []));
    const issues = [];
    for (const id of pagesList) {
      await goto(page, '/showcase/#/' + id);
      await sleep(240);
      const probs = verdict(await page.evaluate(audit));
      if (probs.length) issues.push(id + ' → ' + probs.join('; '));
    }
    if (issues.length) fail('a11y-смоук (витрина):\n    ' + issues.slice(0, 12).join('\n    '));
    else ok(`a11y-смоук: все ${pagesList.length} страниц витрины — доступные имена, метки полей, alt, уникальные id, lang="ru", viewport`);

    await goto(page, '/demo/');
    await sleep(900);
    const demoProbs = verdict(await page.evaluate(audit));
    if (demoProbs.length) fail('a11y-смоук (демо): ' + demoProbs.join('; '));
    else ok('a11y-смоук: демо «Halo» — доступные имена, метки полей, уникальные id, lang="ru", viewport');
    if (errors.length) fail('волна 5 (a11y/контраст): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 5: консоль чистая');
    await context.close();
  }

  /* ══ Все страницы: 390 overflow + light-тема 1440 (смоук) ═══════════ */
  console.log('▸ Все страницы витрины: 390 (overflow) и light-тема 1440 (смоук) + демо в light');
  {
    /* 390: горизонтальный скролл на каждой странице */
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    await goto(page, '/showcase/#/intro');
    const ids = await page.evaluate(() => (window.UIKIT_MANIFEST.groups || []).reduce((acc, g) => acc.concat((g.items || []).map((it) => it.id)), []));
    const bad390 = [];
    for (const id of ids) {
      await goto(page, '/showcase/#/' + id);
      await sleep(120);
      const o = await noOverflow(page);
      if (o.overflow) bad390.push(`${id} (${o.sw}>${o.iw})`);
    }
    if (bad390.length) fail('390 overflow (все страницы): ' + bad390.join(', '));
    else ok(`390: все ${ids.length} страниц витрины — без горизонтального скролла`);
    if (errors.length) fail('390 (все страницы): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('390 (все страницы): консоль чистая');
    await context.close();
  }
  {
    /* light-тема 1440: colorScheme=light, тема auto → light на всех страницах */
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 }, { colorScheme: 'light' });
    await goto(page, '/showcase/#/intro');
    const ids = await page.evaluate(() => (window.UIKIT_MANIFEST.groups || []).reduce((acc, g) => acc.concat((g.items || []).map((it) => it.id)), []));
    const badLight = [];
    for (const id of ids) {
      await goto(page, '/showcase/#/' + id);
      await sleep(100);
      const r = await page.evaluate(() => ({
        resolved: UIKit.theme.resolved(),
        ow: document.documentElement.scrollWidth > window.innerWidth + 1,
        secs: document.querySelectorAll('.sc-sec').length,
        head: !!document.querySelector('#sc-page .sc-page-head'),
        leaked: /\bundefined\b|\bNaN\b/.test((document.querySelector('.sc-page-body') || {}).innerText || '')
      }));
      if (r.resolved !== 'light' || r.ow || !r.secs || !r.head || r.leaked) badLight.push(id + ' ' + JSON.stringify(r));
    }
    if (badLight.length) fail('light 1440 (все страницы): ' + badLight.slice(0, 10).join('; '));
    else ok(`light 1440: все ${ids.length} страниц витрины в светлой теме (auto → light): контент на месте, без переполнения и утечек undefined/NaN`);
    await goto(page, '/demo/');
    await sleep(900);
    const dm = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return {
        resolved: UIKit.theme.resolved(), theme: UIKit.theme.get(),
        ow: document.documentElement.scrollWidth > window.innerWidth + 1,
        h1: (q('#dm-title') || {}).textContent || '',
        prompt: !!UIKit.get(q('#dm-prompt'), 'prompt-bar'),
        header: !!UIKit.get(q('[data-ui-header]'), 'header'),
        palette: !!UIKit.get(q('[data-ui-command-palette]'), 'command-palette'),
        insights: document.querySelectorAll('.ui-stat.dm-insight').length
      };
    });
    if (dm.resolved !== 'light' || dm.theme !== 'auto' || dm.ow || !/Портфель/.test(dm.h1) || !dm.prompt || !dm.header || !dm.palette || dm.insights !== 3) fail('light demo: ' + JSON.stringify(dm));
    else ok('light 1440: демо «Halo» в auto-теме следует prefers-color-scheme: light; Header, PromptBar, CommandPalette, 3 инсайта, без переполнения');
    if (errors.length) fail('light 1440 (все страницы + демо): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('light 1440 (все страницы + демо): консоль чистая');
    await context.close();
  }

  /* ══ file:// (без сервера) ══════════════════════════════════════════ */
  console.log('▸ file:// (dist работает без сервера)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await page.goto(pathToFileURL(path.join(rootDir, 'showcase', 'index.html')).href + '#/intro', { waitUntil: 'load' });
    await sleep(600);
    const state = await page.evaluate(() => ({
      hasUiKit: !!(window.UIKit && window.UIKit.version),
      version: window.UIKit && window.UIKit.version,
      title: document.title,
      cssLoaded: getComputedStyle(document.querySelector('.sc-sidebar')).borderRightWidth !== '0px'
    }));
    if (!state.hasUiKit || !state.cssLoaded) fail('file://: кит не загрузился со стилями/скриптом: ' + JSON.stringify(state));
    await page.locator('.sc-themes [data-theme-value="light"]').click();
    await sleep(150);
    const l = await page.evaluate(() => UIKit.theme.resolved());
    if (l !== 'light') fail('file://: переключение темы не работает');
    await page.goto(pathToFileURL(path.join(rootDir, 'demo', 'index.html')).href, { waitUntil: 'load' });
    await sleep(700);
    if (!(await page.locator('#dm-title').count())) fail('file://: демо не отрисовалось');
    const df = await page.evaluate(() => ({
      header: !!UIKit.get(document.querySelector('[data-ui-header]'), 'header'),
      palette: !!UIKit.get(document.querySelector('[data-ui-command-palette]'), 'command-palette'),
      modal: !!UIKit.get(document.querySelector('#dm-route-modal'), 'modal'),
      drawer: !!UIKit.get(document.querySelector('#dm-notifications'), 'drawer'),
      footer: !!document.querySelector('.ui-footer'),
      insights: document.querySelectorAll('.ui-stat.dm-insight').length,
      prompt: !!UIKit.get(document.querySelector('#dm-prompt'), 'prompt-bar')
    }));
    if (!df.header || !df.palette || !df.modal || !df.drawer || !df.footer || df.insights !== 3 || !df.prompt) fail('file://: компоненты демо не смонтированы ' + JSON.stringify(df));
    if (errors.length) fail('file://: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('file://: витрина и демо работают без сервера');
    await context.close();
  }

  /* ══ Reduced motion ═════════════════════════════════════════════════ */
  console.log('▸ prefers-reduced-motion: reduce');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 }, { reducedMotion: 'reduce' });
    await goto(page, '/showcase/#/tokens');
    const reduced = await page.evaluate(() => UIKit.motion.reduced);
    if (!reduced) fail('reduced-motion: UIKit.motion.reduced = false');
    const play = page.locator('.sc-motion__play').first();
    await play.scrollIntoViewIfNeeded();
    await play.click();
    await sleep(120);
    const anims = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => ({
      type: a.constructor.name,
      name: a.animationName || a.transitionProperty || '',
      target: a.effect && a.effect.target ? String(a.effect.target.className || a.effect.target.tagName) : '',
      duration: a.effect && a.effect.getTiming ? a.effect.getTiming().duration : ''
    })));
    if (anims.length > 0) fail(`reduced-motion: запущено анимаций: ${JSON.stringify(anims)}`);
    else ok('reduced-motion: движение отключено, ошибок нет');
    if (errors.length) fail('reduced-motion: ошибки консоли →\n    ' + errors.join('\n    '));
    await context.close();
  }
} catch (e) {
  failures.push('qa упал: ' + (e && e.stack || e));
  console.error(e);
} finally {
  await browser.close().catch(() => {});
  server.kill();
}

console.log(`\nСкриншоты: ${shotDir}`);
console.log(failures.length ? `\n✗ Провалов: ${failures.length}` : '\n✓ QA пройден');
process.exit(failures.length ? 1 : 0);
