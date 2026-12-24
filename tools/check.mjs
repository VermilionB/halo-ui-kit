#!/usr/bin/env node
/* ui-kit · check — zero-dependency линтер конвенций проекта (SPEC, раздел 9.1).
   Проверяет: raw-цвета, !important, неймспейсы CSS/переменных, запрещённые API в JS,
   соответствие манифесту showcase, свежесть и валидность dist, размеры сборки (информационно, SPEC 3.5 v1.5),
   физические CSS-свойства вне RTL-исключений (warning, не ошибка). */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { buildRegistry, serializeRegistry } from './registry.mjs';
import { buildTypes } from './types.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(rootDir, 'src');
const DIST = path.join(rootDir, 'dist');
const COMPONENT_DIRS = ['primitives', 'effects', 'blocks'];
/* SPEC 3.5 (v1.5): жёсткий бюджет снят; размеры выводятся информационно + мягкий порог-предупреждение (v1.9) */
const BUDGET_GZIP_CSS = 90 * 1024;
const BUDGET_GZIP_JS = 160 * 1024;

const errors = [];
const warnings = [];
const rel = (p) => path.relative(rootDir, p).replace(/\\/g, '/');
const err = (file, msg) => { errors.push(typeof file === 'string' && !file.startsWith('[') ? `${rel(file)}: ${msg}` : `${file}: ${msg}`); };
const warn = (file, msg) => { warnings.push(typeof file === 'string' && !file.startsWith('[') ? `${rel(file)}: ${msg}` : `${file}: ${msg}`); };

function exists(p) { try { fs.accessSync(p); return true; } catch { return false; } }
function walk(dir, out = []) {
  if (!exists(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out.sort();
}
function lineAt(text, index) { return text.slice(0, index).split('\n').length; }

/* ── i18n: строковые литералы с кириллицей вне словаря UIKit.locale ────
   Дефолтные микротексты живут в UIKit.locale.define({…}) — его вырезаем
   (с сохранением переводов строк), затем ищем кириллицу в строках/шаблонах.
   Исключения — данные демо-блоков Dashboard и Pricing (русские дефолты). */
const I18N_DATA_FILES = new Set(['src/blocks/dashboard/dashboard.js', 'src/blocks/pricing/pricing.js']);
const CYR = /[\u0400-\u04FF]/;

function blankLocaleDictionaries(js) {
  let out = js;
  const needle = 'UIKit.locale.define(';
  let from = 0;
  for (;;) {
    const at = js.indexOf(needle, from);
    if (at === -1) break;
    let i = at + needle.length;
    let depth = 1;
    while (i < js.length && depth > 0) {
      const c = js[i];
      if (c === "'" || c === '"' || c === '`') {
        const q = c;
        i++;
        while (i < js.length) {
          if (js[i] === '\\') { i += 2; continue; }
          if (js[i] === q) { i++; break; }
          i++;
        }
        continue;
      }
      if (c === '/' && js[i + 1] === '/') { while (i < js.length && js[i] !== '\n') i++; continue; }
      if (c === '/' && js[i + 1] === '*') { i += 2; while (i < js.length && !(js[i] === '*' && js[i + 1] === '/')) i++; i += 2; continue; }
      if (c === '(') depth++;
      else if (c === ')') depth--;
      i++;
    }
    const end = i;
    out = out.slice(0, at) + js.slice(at, end).replace(/[^\n]/g, ' ') + out.slice(end);
    from = end;
  }
  return out;
}

function cyrillicLiterals(src) {
  const js = blankLocaleDictionaries(src);
  const hits = [];
  let i = 0, line = 1, prevSig = '';
  const n = js.length;
  function quoted(q) {
    const at = line;
    let val = '';
    i++;
    while (i < n && js[i] !== q) {
      if (js[i] === '\\') {
        const nx = js[i + 1];
        val += nx === 'n' ? '\n' : nx === 't' ? '\t' : nx === 'r' ? '\r' : (nx || '');
        if (nx === '\n') line++;
        i += 2;
        continue;
      }
      if (js[i] === '\n') { line++; break; }
      val += js[i++];
    }
    i++;
    if (CYR.test(val)) hits.push({ line: at, val });
    prevSig = 'str';
  }
  function template() {
    const at = line;
    let val = '';
    i++;
    let depth = 0;
    while (i < n) {
      const c = js[i];
      if (c === '\\') { val += c + js[i + 1]; if (js[i + 1] === '\n') line++; i += 2; continue; }
      if (c === '`' && depth === 0) { i++; break; }
      if (c === '$' && js[i + 1] === '{') { depth++; val += '${'; i += 2; continue; }
      if (c === '}' && depth > 0) { depth--; val += '}'; i++; continue; }
      if (c === '\n') line++;
      val += c;
      i++;
    }
    if (CYR.test(val)) hits.push({ line: at, val });
    prevSig = 'str';
  }
  function regex() {
    i++;
    let inClass = false;
    while (i < n) {
      const c = js[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '[') inClass = true;
      else if (c === ']') inClass = false;
      else if (c === '/' && !inClass) { i++; break; }
      else if (c === '\n') { line++; break; }
      i++;
    }
    while (i < n && /[a-z]/i.test(js[i])) i++;
    prevSig = 'regex';
  }
  while (i < n) {
    const c = js[i];
    if (c === '\n') { line++; i++; continue; }
    if (c === '/' && js[i + 1] === '/') { while (i < n && js[i] !== '\n') i++; continue; }
    if (c === '/' && js[i + 1] === '*') {
      i += 2;
      while (i < n && !(js[i] === '*' && js[i + 1] === '/')) { if (js[i] === '\n') line++; i++; }
      i += 2;
      continue;
    }
    if (c === "'" || c === '"') { quoted(c); continue; }
    if (c === '`') { template(); continue; }
    if (c === '/') {
      if (['', '(', ',', '=', ':', '[', '!', '&', '|', '?', '{', '}', ';', 'return', 'case', 'typeof', '=>'].includes(prevSig)) { regex(); continue; }
      i++; prevSig = '/'; continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      let id = '';
      while (i < n && /[A-Za-z0-9_$]/.test(js[i])) id += js[i++];
      prevSig = ['return', 'case', 'typeof', 'in', 'of', 'delete', 'void', 'new', 'throw', 'else', 'do'].includes(id) ? id : 'id';
      continue;
    }
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9]/.test(c)) { while (i < n && /[0-9a-fx._]/i.test(js[i])) i++; prevSig = 'num'; continue; }
    if (c === '=' && js[i + 1] === '>') { prevSig = '=>'; i += 2; continue; }
    prevSig = c;
    i++;
  }
  return hits;
}

/* ── 1. Структура компонентов ─────────────────────────────────────────── */
for (const layer of COMPONENT_DIRS) {
  const layerDir = path.join(SRC, layer);
  if (!exists(layerDir)) continue;
  for (const entry of fs.readdirSync(layerDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(layerDir, entry.name);
    const files = fs.readdirSync(dir);
    if (!files.includes(`${entry.name}.css`)) err(dir, `нет файла ${entry.name}.css (имя папки и файла должны совпадать)`);
    for (const f of files) {
      if (!f.startsWith(entry.name + '.')) err(path.join(dir, f), 'файл компонента должен называться по имени папки');
    }
  }
}

/* ── 2. CSS-проверки ──────────────────────────────────────────────────── */
function checkSelectors(file, css) {
  const s = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  let i = 0, buf = '', line = 1;
  const stack = [];
  const inKeyframes = () => stack.includes('keyframes');
  while (i < s.length) {
    const ch = s[i];
    if (ch === '\n') line++;
    if (ch === '{') {
      const prelude = buf.trim().replace(/\s+/g, ' ');
      buf = '';
      if (prelude.startsWith('@')) {
        stack.push(/^@(-\w+-)?keyframes\b/i.test(prelude) ? 'keyframes' : 'at');
      } else if (inKeyframes()) {
        stack.push('rule');
      } else {
        if (prelude && !/\.ui-|\[data-ui|:root|\[data-theme|\[data-accent|\[class\^="ui-"\]|\[class\*=" ui-"\]/.test(prelude)) {
          err(file, `строка ${line}: селектор вне неймспейса → ${prelude.slice(0, 90)}`);
        }
        stack.push('rule');
      }
    } else if (ch === '}') {
      stack.pop();
      buf = '';
    } else if (ch === ';' && stack.length && stack[stack.length - 1] !== 'rule') {
      buf = '';
    } else {
      buf += ch;
    }
    i++;
  }
}

for (const file of walk(SRC).filter((f) => f.endsWith('.css') && !rel(f).startsWith('src/fonts/'))) {
  const css = fs.readFileSync(file, 'utf8');
  const isComponent = COMPONENT_DIRS.some((d) => rel(file).startsWith('src/' + d + '/'));
  const isTokens = rel(file) === 'src/styles/tokens.css';

  // raw-цвета (разрешены только в tokens.css)
  let m;
  if (!isTokens) {
    const rawHex = /#[0-9a-fA-F]{3,8}\b/g;
    while ((m = rawHex.exec(css))) err(file, `строка ${lineAt(css, m.index)}: raw-цвет ${m[0]}`);
    const rawRgb = /\b(?:rgba?|hsla?)\(\s*[\d.]/gi;
    while ((m = rawRgb.exec(css))) err(file, `строка ${lineAt(css, m.index)}: raw-цвет ${m[0]}…`);
  }

  if (isComponent) {
    const imp = /!important/g;
    while ((m = imp.exec(css))) err(file, `строка ${lineAt(css, m.index)}: !important запрещён`);
  }

  // имена CSS-переменных (объявления: --name: только в начале значения/строки, а не BEM-модификатор --label::before)
  const decl = /(?:^|[{;\s])(--[A-Za-z0-9_-]+)\s*:/g;
  while ((m = decl.exec(css))) {
    if (!m[1].startsWith('--ui-')) err(file, `строка ${lineAt(css, m.index)}: переменная вне неймспейса ${m[1]}`);
  }
  const usage = /var\(\s*(--[A-Za-z0-9_-]+)/g;
  while ((m = usage.exec(css))) {
    if (!m[1].startsWith('--ui-')) err(file, `строка ${lineAt(css, m.index)}: var() вне неймспейса ${m[1]}`);
  }

  checkSelectors(file, css);
}

/* ── 3. JS-проверки ───────────────────────────────────────────────────── */
const definedComponents = [];
for (const file of walk(SRC).filter((f) => f.endsWith('.js'))) {
  const js = fs.readFileSync(file, 'utf8');
  const isComponent = COMPONENT_DIRS.some((d) => rel(file).startsWith('src/' + d + '/'));

  let m;
  const bad = [/console\.log\s*\(/g, /\bdebugger\b/g, /\beval\s*\(/g];
  for (const re of bad) {
    while ((m = re.exec(js))) err(file, `строка ${lineAt(js, m.index)}: запрещённый паттерн ${m[0]}`);
  }

  const defs = /UIKit\.define\(\s*['"]([a-z0-9-]+)['"]/g;
  while ((m = defs.exec(js))) definedComponents.push({ name: m[1], file });

  if (!I18N_DATA_FILES.has(rel(file))) {
    for (const hit of cyrillicLiterals(js)) {
      err(file, `строка ${hit.line}: кириллица в JS-строке вне UIKit.locale.define (${JSON.stringify(hit.val).slice(0, 70)}) — вынеси микротекст в словарь UIKit.locale`);
    }
  }

  if (isComponent) {
    if (!/UIKit\.define\(/.test(js)) err(file, 'JS компонента должен регистрироваться через UIKit.define()');
    const strict = [
      [/addEventListener\s*\(/g, 'используй ctx.on(...) вместо прямого addEventListener'],
      [/requestAnimationFrame\s*\(/g, 'используй ctx.ticker (UIKit.ticker) вместо прямого requestAnimationFrame'],
      [/getElementById\s*\(/g, 'используй ctx.$(...) / root.querySelector вместо getElementById'],
    ];
    for (const [re, hint] of strict) {
      while ((m = re.exec(js))) err(file, `строка ${lineAt(js, m.index)}: ${hint}`);
    }
    const staticId = /\bid\s*=\s*["']/g;
    while ((m = staticId.exec(js))) err(file, `строка ${lineAt(js, m.index)}: статический id в разметке компонента запрещён`);
  }
}

/* ── 4. Манифест showcase ─────────────────────────────────────────────── */
let manifest = null;
const manifestPath = path.join(rootDir, 'showcase', 'manifest.js');
if (!exists(manifestPath)) {
  err('[manifest]', 'нет showcase/manifest.js');
} else {
  try {
    const code = fs.readFileSync(manifestPath, 'utf8');
    const win = {};
    new Function('window', code)(win);
    manifest = win.UIKIT_MANIFEST;
    if (!manifest || !Array.isArray(manifest.groups)) throw new Error('нет UIKIT_MANIFEST.groups');
  } catch (e) {
    err(manifestPath, 'не читается: ' + e.message);
  }
}

if (manifest) {
  const items = manifest.groups.flatMap((g) => g.items || []);
  const byId = new Map(items.map((it) => [it.id, it]));
  const demoReady = (id) => {
    const p = path.join(rootDir, 'showcase', 'demos', `${id}.js`);
    if (!exists(p)) return false;
    const body = fs.readFileSync(p, 'utf8');
    return new RegExp(`UIKIT_DEMOS\\[['"]${id}['"]\\]\\s*=`).test(body);
  };
  const showcaseJs = exists(path.join(rootDir, 'showcase', 'showcase.js')) ? fs.readFileSync(path.join(rootDir, 'showcase', 'showcase.js'), 'utf8') : '';
  /* Демо грузятся лениво из showcase/demos/<id>.js (showcase.js: s.src = 'demos/' + id + '.js') */
  const lazyDemoLoader = /s\.src\s*=\s*'demos\/'\s*\+\s*id\s*\+\s*'\.js'/.test(showcaseJs);
  if (!lazyDemoLoader) err(`[manifest]`, 'showcase/showcase.js не содержит ленивый загрузчик демо (demos/<id>.js)');
  for (const it of items) {
    if (it.status === 'ready' && !demoReady(it.id)) {
      err(`[manifest]`, `«${it.id}» помечен ready, но нет showcase/demos/${it.id}.js с UIKIT_DEMOS['${it.id}']`);
    }
  }
  for (const { name, file } of definedComponents) {
    const item = byId.get(name);
    if (!item) err(file, `компонент «${name}» не описан в showcase/manifest.js`);
    else if (item.status !== 'ready') err(file, `компонент «${name}» реализован, но в манифесте статус «${item.status}» — поставь ready`);
    else if (!demoReady(name)) err(file, `для «${name}» нет демо showcase/demos/${name}.js`);
  }
}

/* ── 4b. Гайд для агентов (docs/agent-guide.md + llms.txt) ────────────── */
const guidePath = path.join(rootDir, 'docs', 'agent-guide.md');
const llmsPath = path.join(rootDir, 'llms.txt');
const a11yPath = path.join(rootDir, 'docs', 'a11y-audit.md');
const auditPath = path.join(rootDir, 'docs', 'audit-1.0.md');
const compAuditPath = path.join(rootDir, 'docs', 'components-audit.md');
const licensePath = path.join(rootDir, 'LICENSE');
if (!exists(compAuditPath)) err('[guide]', 'нет docs/components-audit.md — аудит дублирования компонентов');
if (!exists(guidePath)) err('[guide]', 'нет docs/agent-guide.md — гайд для агентов');
if (!exists(llmsPath)) err('[guide]', 'нет llms.txt — точка входа для агентов');
if (!exists(a11yPath)) err('[guide]', 'нет docs/a11y-audit.md — a11y-аудит v1.0');
if (!exists(auditPath)) err('[guide]', 'нет docs/audit-1.0.md — повторный аудит v1.0');
if (!exists(licensePath)) err('[pkg]', 'нет LICENSE — лицензия проекта (MIT)');
if (exists(guidePath)) {
  const guide = fs.readFileSync(guidePath, 'utf8');
  const gi = guide.indexOf('<!-- inventory:start -->');
  const gj = guide.indexOf('<!-- inventory:end -->');
  if (gi === -1 || gj === -1 || gj < gi) {
    err(guidePath, 'нет блока inventory (<!-- inventory:start --> … <!-- inventory:end -->)');
  } else {
    const block = guide.slice(gi, gj);
    const rows = new Map();
    for (const line of block.split('\n')) {
      const m = /^\|\s*([a-z0-9-]+)\s*\|([^|]*)\|([^|]*)\|([^|]*)\|\s*(ready|planned)\s*\|\s*$/.exec(line.trim());
      if (m) rows.set(m[1], m[5]);
    }
    if (manifest) {
      const expected = manifest.groups.filter((g) => g.id !== 'start').flatMap((g) => g.items || []);
      for (const it of expected) {
        if (!rows.has(it.id)) err(guidePath, `в inventory нет компонента «${it.id}» из манифеста`);
        else if (rows.get(it.id) !== it.status) err(guidePath, `«${it.id}»: статус в гайде «${rows.get(it.id)}», в манифесте «${it.status}»`);
      }
      const ids = new Set(expected.map((it) => it.id));
      for (const id of rows.keys()) if (!ids.has(id)) err(guidePath, `в inventory лишний компонент «${id}» (нет в манифесте)`);
      const body = (guide.slice(0, gi) + guide.slice(gj)).toLowerCase();
      for (const it of expected) {
        if (it.status !== 'ready') continue;
        if (body.indexOf(it.id) === -1) err(guidePath, `компонент «${it.id}» (ready) не описан вне таблицы inventory`);
      }
    }
  }
}
if (exists(llmsPath)) {
  const llms = fs.readFileSync(llmsPath, 'utf8');
  if (!/docs\/agent-guide\.md/.test(llms)) err(llmsPath, 'нет ссылки на docs/agent-guide.md');
}

/* ── 5. dist ──────────────────────────────────────────────────────────── */
const distCss = path.join(DIST, 'ui-kit.css');
const distJs = path.join(DIST, 'ui-kit.js');
const distCssMin = path.join(DIST, 'ui-kit.min.css');
const distJsMin = path.join(DIST, 'ui-kit.min.js');
let cssSize = 0, jsSize = 0, gzipCss = 0, gzipJs = 0, cssMinSize = 0, jsMinSize = 0;
if (!exists(distCss) || !exists(distJs) || !exists(distCssMin) || !exists(distJsMin)) {
  err('[dist]', 'нет dist/ui-kit.css, dist/ui-kit.js или .min-версий — запусти node tools/build.mjs');
} else {
  const css = fs.readFileSync(distCss, 'utf8');
  const js = fs.readFileSync(distJs, 'utf8');
  const cssMin = fs.readFileSync(distCssMin, 'utf8');
  const jsMin = fs.readFileSync(distJsMin, 'utf8');
  cssSize = Buffer.byteLength(css, 'utf8');
  jsSize = Buffer.byteLength(js, 'utf8');
  cssMinSize = Buffer.byteLength(cssMin, 'utf8');
  jsMinSize = Buffer.byteLength(jsMin, 'utf8');

  const newestSrc = Math.max(
    ...walk(SRC).map((f) => fs.statSync(f).mtimeMs),
    fs.statSync(path.join(rootDir, 'package.json')).mtimeMs,
    exists(path.join(rootDir, 'tools', 'build.mjs')) ? fs.statSync(path.join(rootDir, 'tools', 'build.mjs')).mtimeMs : 0
  );
  if (fs.statSync(distCss).mtimeMs < newestSrc || fs.statSync(distJs).mtimeMs < newestSrc || fs.statSync(distCssMin).mtimeMs < newestSrc || fs.statSync(distJsMin).mtimeMs < newestSrc) {
    err('[dist]', 'сборка устарела (исходники новее dist) — запусти node tools/build.mjs');
  }

  const syntax = spawnSync(process.execPath, ['--check', distJs], { encoding: 'utf8' });
  if (syntax.status !== 0) err('[dist]', 'синтаксическая ошибка в dist/ui-kit.js:\n' + (syntax.stderr || '').trim());
  const syntaxMin = spawnSync(process.execPath, ['--check', distJsMin], { encoding: 'utf8' });
  if (syntaxMin.status !== 0) err('[dist]', 'синтаксическая ошибка в dist/ui-kit.min.js:\n' + (syntaxMin.stderr || '').trim());

  if (!/window\.UIKit\s*=/.test(js)) err('[dist]', 'в dist/ui-kit.js нет window.UIKit');
  if (!/window\.UIKit\s*=/.test(jsMin)) err('[dist]', 'в dist/ui-kit.min.js нет window.UIKit');
  if (!cssMin.trim() || !jsMin.trim()) err('[dist]', 'пустой .min-файл в dist');
  for (const re of [/console\.log\s*\(/g, /\bdebugger\b/g, /\beval\s*\(/g]) {
    const m = re.exec(js);
    if (m) err('[dist]', `в dist/ui-kit.js найдено ${m[0]}`);
  }
  gzipCss = zlib.gzipSync(Buffer.from(css, 'utf8')).length;
  gzipJs = zlib.gzipSync(Buffer.from(js, 'utf8')).length;
  if (gzipCss > BUDGET_GZIP_CSS) warn('[budget]', `gzip CSS ${(gzipCss / 1024).toFixed(1)} КБ превышает мягкий бюджет ${BUDGET_GZIP_CSS / 1024} КБ`);
  if (gzipJs > BUDGET_GZIP_JS) warn('[budget]', `gzip JS ${(gzipJs / 1024).toFixed(1)} КБ превышает мягкий бюджет ${BUDGET_GZIP_JS / 1024} КБ`);
}

/* ── 5b. registry.json: синхронность с манифестом, гайдом и исходниками ── */
{
  const regPath = path.join(DIST, 'registry.json');
  const reg = buildRegistry();
  if (!exists(regPath)) err('[registry]', 'нет dist/registry.json — запусти node tools/build.mjs');
  else if (fs.readFileSync(regPath, 'utf8') !== serializeRegistry(reg)) {
    err('[registry]', 'dist/registry.json устарел — запусти node tools/registry.mjs (или build)');
  }
  for (const { name, file } of definedComponents) {
    if (!reg.components.some((c) => c.js.includes(name))) err(file, `JS-компонент «${name}» не попал в dist/registry.json`);
  }
  for (const c of reg.components) {
    if (!c.files.length) err('[registry]', `у компонента «${c.id}» нет файлов`);
    if (!c.root) err('[registry]', `у компонента «${c.id}» нет корневого селектора`);
  }
}

/* ── 5c. TypeScript-декларации dist/ui-kit.d.ts: свежесть и проверка tsc ── */
{
  const dtsPath = path.join(DIST, 'ui-kit.d.ts');
  const expected = buildTypes();
  if (!exists(dtsPath)) err('[types]', 'нет dist/ui-kit.d.ts — запусти node tools/build.mjs');
  else {
    if (fs.readFileSync(dtsPath, 'utf8') !== expected) err('[types]', 'dist/ui-kit.d.ts устарел — запусти node tools/types.mjs (или build)');
    const tscBin = path.join(rootDir, 'node_modules', 'typescript', 'bin', 'tsc');
    if (exists(tscBin)) {
      const res = spawnSync(process.execPath, [tscBin, '--noEmit', '--strict', '--skipLibCheck', '--target', 'ES2020', '--lib', 'ES2020,DOM', dtsPath], { encoding: 'utf8' });
      if (res.status !== 0) err('[types]', 'ошибка tsc в dist/ui-kit.d.ts:\n' + ((res.stdout || '') + (res.stderr || '')).trim().slice(0, 800));
    } else {
      warn('[types]', 'typescript не установлен — синтаксис dist/ui-kit.d.ts не проверен (npm ci)');
    }
  }
}

/* ── 5d. Самохостинг шрифтов: dist/fonts/*.woff2 + OFL + dist/ui-kit.fonts.css ── */
{
  const fontsSrc = path.join(SRC, 'fonts');
  const fontsDist = path.join(DIST, 'fonts');
  const fontsCssSrc = path.join(fontsSrc, 'fonts.css');
  const fontsCssDist = path.join(DIST, 'ui-kit.fonts.css');
  if (exists(fontsCssSrc)) {
    if (!exists(fontsCssDist)) err('[fonts]', 'нет dist/ui-kit.fonts.css — запусти node tools/build.mjs');
    else {
      const srcCss = fs.readFileSync(fontsCssSrc, 'utf8');
      if (fs.readFileSync(fontsCssDist, 'utf8') !== srcCss) err('[fonts]', 'dist/ui-kit.fonts.css устарел — запусти node tools/build.mjs');
      const faces = (srcCss.match(/@font-face\s*\{/g) || []).length;
      const files = [...srcCss.matchAll(/url\('\.\/fonts\/([^']+)'\)/g)].map((m) => m[1]);
      if (faces < 2 || !files.length) err('[fonts]', 'в fonts.css нет @font-face или ссылок на ./fonts/*.woff2');
      for (const f of new Set(files)) {
        if (!exists('src/fonts/' + f)) err('[fonts]', `fonts.css ссылается на отсутствующий src/fonts/${f}`);
        if (!exists('dist/fonts/' + f)) err('[fonts]', `нет dist/fonts/${f} — запусти node tools/build.mjs`);
      }
      const ofl = ['OFL-Geist.txt', 'OFL-GeistMono.txt'];
      for (const f of ofl) if (!exists('dist/fonts/' + f)) err('[fonts]', `нет лицензии dist/fonts/${f}`);
    }
  }
}

/* ── 6. RTL: физические CSS-свойства (информационно, не ошибка) ───────── */
const RTL_EXCEPTION = [
  'src/blocks/dashboard/dashboard.css',      /* дизайн-канва с абсолютными координатами */
  'src/primitives/segmented/segmented.css',  /* JS-бегунок в физических координатах; порядок зеркалится flex */
  'src/primitives/tabs/tabs.css',            /* JS-индикатор в физических координатах */
  'src/primitives/slider/slider.css'         /* якорь fill/thumb; значение зеркалится в slider.js */
];
const physicalCss = [];
for (const file of walk(SRC)) {
  if (!file.endsWith('.css')) continue;
  const relFile = rel(file);
  if (relFile.endsWith('tokens.css') || RTL_EXCEPTION.includes(relFile)) continue;
  const css = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /(?:^|[;{\s])((?:margin|padding|border)-(?:left|right)(?:-width|-color|-style)?|border-(?:top|bottom)-(?:left|right)-radius|left|right|float|clear|text-align)\s*:\s*([^;}]+)/g;
  let m;
  while ((m = re.exec(css))) {
    const prop = m[1], val = m[2].trim();
    if (prop === 'text-align' && !/^(left|right)\b/.test(val)) continue;
    if ((prop === 'clear' || prop === 'float') && !/^(left|right|both)\b/.test(val)) continue;
    physicalCss.push(`${relFile}: ${prop}: ${val.slice(0, 44)}`);
  }
}
if (physicalCss.length) {
  warn('[rtl]', `физических CSS-свойств вне исключений: ${physicalCss.length} — используй логические inset-inline-*/margin-inline-*/text-align: start|end: ` + physicalCss.slice(0, 6).join('; ') + (physicalCss.length > 6 ? ' …' : ''));
}

/* ── Итог ─────────────────────────────────────────────────────────────── */
const out = [];
if (errors.length) {
  out.push(`✗ Ошибок: ${errors.length}`);
  errors.forEach((e) => out.push('  • ' + e));
}
if (warnings.length) {
  out.push(`⚠ Предупреждений: ${warnings.length}`);
  warnings.forEach((w) => out.push('  • ' + w));
}
if (!errors.length) {
  out.push(`✓ Проверки пройдены: компонентов определено ${definedComponents.length}, dist ${cssSize ? (cssSize / 1024).toFixed(1) + ' + ' + (jsSize / 1024).toFixed(1) + ' КБ (gzip ' + (gzipCss / 1024).toFixed(1) + ' + ' + (gzipJs / 1024).toFixed(1) + ' КБ ≤ бюджета ' + (BUDGET_GZIP_CSS / 1024) + ' + ' + (BUDGET_GZIP_JS / 1024) + '; min ' + (cssMinSize / 1024).toFixed(1) + ' + ' + (jsMinSize / 1024).toFixed(1) + ' КБ)' : '—'}`);
}
console.log(out.join('\n'));
process.exit(errors.length ? 1 : 0);
