#!/usr/bin/env node
/* ui-kit · registry — машинно-читаемый реестр компонентов dist/registry.json (для агентов, MCP/CLI, IDE).
   Генератор собирает данные из showcase/manifest.js + docs/agent-guide.md + исходников src/<layer>/<id>/*:
   id, категория/группа, файлы, селекторы, классы, data-атрибуты, API, события, ключи локали, JS-компоненты.
   Запуск: node tools/registry.mjs (или в составе node tools/build.mjs) → пишет dist/registry.json.
   check.mjs сверяет dist/registry.json с результатом buildRegistry() байт-в-байт (синхронность). */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NON_COMPONENT_PAGES = new Set(['intro', 'tokens']);

function read(relPath) { return fs.readFileSync(path.join(rootDir, relPath), 'utf8'); }
function exists(relPath) { try { fs.accessSync(path.join(rootDir, relPath)); return true; } catch { return false; } }
function uniqSorted(arr) { return [...new Set(arr)].sort((a, b) => a.localeCompare(b, 'en')); }

function loadManifest() {
  const code = read('showcase/manifest.js');
  const sandbox = { window: { UIKIT_DEMOS: {} } };
  vm.runInNewContext(code, sandbox, { filename: 'showcase/manifest.js' });
  return sandbox.window.UIKIT_MANIFEST;
}

function walkFiles(relDir, out = []) {
  const abs = path.join(rootDir, relDir);
  if (!exists(relDir)) return out;
  for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
    const relPath = relDir + '/' + entry.name;
    if (entry.isDirectory()) walkFiles(relPath, out);
    else if (entry.isFile()) out.push(relPath);
  }
  return out.sort((a, b) => a.localeCompare(b, 'en'));
}

function parseInventory(guide) {
  const rows = {};
  const re = /^\|\s*([a-z0-9-]+)\s*\|\s*([^|]+?)\s*\|\s*([a-z0-9-]+)\s*\|\s*`([^`]+)`\s*\|\s*([a-z]+)\s*\|$/gm;
  let m;
  while ((m = re.exec(guide))) rows[m[1]] = { title: m[2].trim(), group: m[3].trim(), base: m[4].trim(), status: m[5].trim() };
  return rows;
}

function parseGuideSections(guide, ids) {
  const sections = {};
  const parts = guide.split(/\n(?=#{2,3} )/);
  for (const part of parts) {
    const first = part.split('\n', 1)[0];
    if (!first.startsWith('### ')) continue;
    const found = [...first.matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]).filter((id) => ids.has(id));
    if (!found.length) continue;
    for (const id of found) sections[id] = (sections[id] ? sections[id] + '\n' : '') + part;
  }
  return sections;
}

function extractDefineKeys(src) {
  const keys = [];
  const re = /UIKit\.locale\.define\(\{([\s\S]*?)\n\s*\}\);/g;
  let m;
  while ((m = re.exec(src))) {
    for (const km of m[1].matchAll(/['"]([a-z0-9-]+\.[a-zA-Z0-9_.-]+)['"]\s*:/g)) keys.push(km[1]);
  }
  return keys;
}

function extractUsedKeys(src) {
  const keys = [];
  for (const m of src.matchAll(/locale\.t\(\s*['"]([^'"]+)['"]/g)) keys.push(m[1]);
  return keys;
}

export function buildRegistry() {
  const pkg = JSON.parse(read('package.json'));
  const manifest = loadManifest();
  const guide = read('docs/agent-guide.md');
  const inventory = parseInventory(guide);
  const items = manifest.groups.flatMap((g) => (g.items || []).map((it) => ({ ...it, group: g.id, groupTitle: g.title })));
  const componentItems = items.filter((it) => !NON_COMPONENT_PAGES.has(it.id));
  const idSet = new Set(componentItems.map((it) => it.id));
  const sections = parseGuideSections(guide, idSet);

  /* Глобальный словарь локали: кто определяет каждый ключ (для привязки по префиксу) */
  const srcFilesAll = walkFiles('src');
  const keyOwner = new Map();
  const keyPrefix = (k) => k.split('.')[0];
  for (const f of srcFilesAll.filter((x) => x.endsWith('.js'))) {
    const src = read(f);
    for (const k of extractDefineKeys(src)) if (!keyOwner.has(k)) keyOwner.set(k, f);
  }
  const allKeys = [...keyOwner.keys()];

  const components = [];
  for (const it of componentItems) {
    const id = it.id;
    /* Папка компонента: src/<layer>/<id>/ (у всех 73 компонентов есть) */
    const folder = srcFilesAll.filter((f) => f.startsWith('src/') && f.split('/')[2] === id && !f.startsWith('src/core/'));
    const files = folder.filter((f) => /\.(css|js)$/.test(f));
    const jsFiles = files.filter((f) => f.endsWith('.js'));
    const cssFiles = files.filter((f) => f.endsWith('.css'));
    const jsSrc = jsFiles.map(read).join('\n');
    const cssSrc = cssFiles.map(read).join('\n');
    const section = sections[id] || '';

    /* JS-определения и селекторы */
    const defines = [];
    const defineSelectors = [];
    for (const f of jsFiles) {
      const src = read(f);
      const re = /UIKit\.define\('([^']+)',\s*\{([\s\S]*?)selector:\s*'([^']+)'/g;
      let m;
      while ((m = re.exec(src))) {
        if (!defines.includes(m[1])) defines.push(m[1]);
        if (!defineSelectors.includes(m[3])) defineSelectors.push(m[3]);
      }
      /* define без явного selector в первых строках (на всякий случай) */
      for (const dm of src.matchAll(/UIKit\.define\('([^']+)'/g)) if (!defines.includes(dm[1])) defines.push(dm[1]);
    }
    const base = inventory[id] ? inventory[id].base : '';
    const selectors = uniqSorted([base, ...defineSelectors].filter(Boolean));

    /* Классы компонента (из CSS) */
    const classes = uniqSorted([...cssSrc.matchAll(/\.ui-[a-z0-9_-]+/g)].map((m) => m[0].slice(1)));

    /* data-атрибуты (CSS + JS) */
    const dataAttributes = uniqSorted([
      ...[...cssSrc.matchAll(/data-[a-z][a-z0-9-]*/g)].map((m) => m[0]),
      ...[...jsSrc.matchAll(/data-[a-z][a-z0-9-]*/g)].map((m) => m[0]),
      ...(base ? [...base.matchAll(/data-[a-z][a-z0-9-]*/g)].map((m) => m[0]) : [])
    ]).filter((a) => !['data-ui', 'data-ui-theme', 'data-ui-accent', 'data-ui-mounted'].includes(a));

    /* События: из исходников (все ui:*) + из гайда только с префиксом компонента */
    const events = uniqSorted([
      ...[...jsSrc.matchAll(/ui:[a-z][a-z0-9-]*(?::[a-z0-9-]+)+/g)].map((m) => m[0]),
      ...[...section.matchAll(/ui:[a-z][a-z0-9-]*(?::[a-z0-9-]+)+/g)].map((m) => m[0]).filter((e) => e.startsWith('ui:' + id + ':') || e.startsWith('ui:' + id + '-'))
    ]);

    /* API: строки «API» из гайда + заголовочных комментариев JS */
    const api = [];
    for (const line of section.split('\n')) {
      if (/\bAPI\b\s*:/.test(line)) {
        const s = line.replace(/^\s*[-*]\s*/, '').replace(/\*\*/g, '').replace(/`/g, '').replace(/\s*\*\/\s*$/, '').trim().replace(/^API\s*:\s*/, '');
        if (s && !api.includes(s)) api.push(s);
      }
    }
    for (const f of jsFiles) {
      const head = read(f).split('\n').slice(0, 16).join('\n');
      for (const line of head.split('\n')) {
        const m = /\bAPI\s*:\s*(.+)$/.exec(line.replace(/^\s*\*?\s*/, ''));
        if (m) {
          const s = m[1].replace(/`/g, '').replace(/\s*\*\/\s*$/, '').trim();
          if (s && !api.some((a) => a.includes(s) || s.includes(a))) api.push(s);
        }
      }
    }

    /* Ключи локали: определены/использованы в файлах компонента, по префиксу id, упомянуты в гайде */
    const localDefined = extractDefineKeys(jsSrc);
    const localUsed = jsFiles.flatMap((f) => extractUsedKeys(read(f)));
    let prefixKeys = allKeys.filter((k) => keyPrefix(k) === id);
    /* Составные id (icon-button, date-picker, …): ключ может использовать префикс без дефиса или псевдоним */
    if (!prefixKeys.length) {
      const compact = id.replace(/-/g, '');
      prefixKeys = allKeys.filter((k) => keyPrefix(k).replace(/-/g, '') === compact);
    }
    const ownerKeys = idSet.has(id) ? allKeys.filter((k) => keyOwner.get(k) && keyOwner.get(k).split('/')[2] === id) : [];
    const guideKeys = [...section.matchAll(/`([a-z0-9-]+\.[a-zA-Z0-9_.-]+)`/g)].map((m) => m[1]).filter((k) => keyOwner.has(k));
    const localeKeys = uniqSorted([...localDefined, ...localUsed, ...prefixKeys, ...ownerKeys, ...guideKeys].filter((k) => keyOwner.has(k) || localDefined.includes(k) || localUsed.includes(k)));

    const layer = folder.length ? folder[0].split('/')[1] : '';
    const inv = inventory[id] || {};
    components.push({
      id,
      title: it.title,
      category: it.group,
      categoryTitle: it.groupTitle,
      layer,
      status: it.status,
      summary: it.summary || '',
      root: base || selectors[0] || '',
      selectors,
      classes,
      dataAttributes,
      js: defines,
      files,
      demo: exists('showcase/demos/' + id + '.js') ? 'showcase/demos/' + id + '.js' : null,
      api,
      events,
      localeKeys
    });
  }

  const missing = components.filter((c) => !c.files.length).map((c) => c.id);
  if (missing.length) throw new Error('registry: нет файлов в src/**/<id> для: ' + missing.join(', '));

  return {
    schema: 'ui-kit/registry@1',
    name: pkg.name,
    version: pkg.version,
    generator: 'tools/registry.mjs',
    docs: 'docs/agent-guide.md',
    groups: manifest.groups.map((g) => ({ id: g.id, title: g.title })),
    counts: {
      components: components.length,
      withJs: components.filter((c) => c.js.length).length,
      localeKeys: allKeys.length,
      events: uniqSorted(components.flatMap((c) => c.events)).length
    },
    components
  };
}

export function serializeRegistry(reg = buildRegistry()) {
  return JSON.stringify(reg, null, 2) + '\n';
}

export function writeRegistry() {
  const reg = buildRegistry();
  const out = path.join(rootDir, 'dist', 'registry.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, serializeRegistry(reg), 'utf8');
  return reg;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const reg = writeRegistry();
  const kb = (Buffer.byteLength(serializeRegistry(reg), 'utf8') / 1024).toFixed(1);
  console.log(`ui-kit registry: dist/registry.json — ${reg.counts.components} компонентов (${reg.counts.withJs} с JS), ${reg.counts.localeKeys} ключей локали, ${reg.counts.events} событий, ${kb} КБ`);
}
