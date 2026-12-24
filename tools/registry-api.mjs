/* ui-kit · registry-api — общий слой над dist/registry.json и docs/agent-guide.md для CLI и MCP-сервера.
   Без зависимостей: чтение реестра, поиск/фильтры, карточка компонента с разделом гайда и примером разметки,
   список ключей локали, установка готовой сборки в папку проекта. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let cache = null;

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(rootDir, relPath), 'utf8'));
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

export function loadData() {
  if (cache) return cache;
  const registry = readJson('dist/registry.json');
  const guidePath = path.join(rootDir, 'docs', 'agent-guide.md');
  const guide = fs.existsSync(guidePath) ? fs.readFileSync(guidePath, 'utf8') : '';
  const ids = new Set(registry.components.map((c) => c.id));
  const sections = parseGuideSections(guide, ids);
  cache = { registry, guide, sections };
  return cache;
}

export function resetCache() { cache = null; }

function norm(s) {
  return String(s === null || s === undefined ? '' : s).toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
}

export function listCategories() {
  const { registry } = loadData();
  return registry.groups.map((g) => ({ ...g, count: registry.components.filter((c) => c.category === g.id).length }));
}

export function listComponents(opts = {}) {
  const { registry } = loadData();
  const category = opts.category ? norm(opts.category) : '';
  const onlyJs = opts.js === true ? true : (opts.js === false ? false : null);
  return registry.components.filter((c) => {
    if (category && c.category !== category && norm(c.categoryTitle) !== category) return false;
    if (onlyJs === true && !c.js.length) return false;
    if (onlyJs === false && c.js.length) return false;
    return true;
  });
}

function publicCard(c) {
  return {
    id: c.id,
    title: c.title,
    category: c.category,
    categoryTitle: c.categoryTitle,
    summary: c.summary,
    root: c.root,
    js: c.js,
    events: c.events,
    dataAttributes: c.dataAttributes,
    localeKeys: c.localeKeys
  };
}

export function searchComponents(opts = {}) {
  const { registry } = loadData();
  const q = norm(opts.query);
  const category = opts.category ? norm(opts.category) : '';
  const onlyJs = opts.js === true ? true : (opts.js === false ? false : null);
  const limit = Math.max(1, Math.min(100, Number(opts.limit) || 20));
  const scored = [];
  for (const c of registry.components) {
    if (category && c.category !== category && norm(c.categoryTitle) !== category) continue;
    if (onlyJs === true && !c.js.length) continue;
    if (onlyJs === false && c.js.length) continue;
    let score = 0;
    if (!q) score = 1;
    else {
      const hay = {
        id: norm(c.id),
        title: norm(c.title),
        summary: norm(c.summary),
        category: norm(c.categoryTitle + ' ' + c.category),
        classes: c.classes.map(norm),
        data: c.dataAttributes.map(norm),
        events: c.events.map(norm),
        locale: c.localeKeys.map(norm),
        api: c.api.map(norm)
      };
      const tokens = q.split(' ').filter(Boolean);
      let allMatch = true;
      for (const t of tokens) {
        let ts = 0;
        if (hay.id === t) ts += 100;
        if (hay.id.includes(t)) ts += 40;
        if (hay.title.includes(t)) ts += 30;
        if (hay.classes.some((x) => x === t || x === '.' + t || x === 'ui-' + t)) ts += 25;
        if (hay.data.some((x) => x === t || x.includes(t))) ts += 20;
        if (hay.events.some((x) => x.includes(t))) ts += 18;
        if (hay.summary.includes(t)) ts += 12;
        if (hay.category.includes(t)) ts += 8;
        if (hay.locale.some((x) => x.includes(t))) ts += 6;
        if (hay.api.some((x) => x.includes(t))) ts += 6;
        if (!ts) { allMatch = false; break; }
        score += ts;
      }
      if (!allMatch) continue;
    }
    scored.push({ c, score });
  }
  scored.sort((a, b) => b.score - a.score || a.c.id.localeCompare(b.c.id, 'en'));
  return scored.slice(0, limit).map(({ c, score }) => ({ ...publicCard(c), score }));
}

export function getGuidePart(part, id) {
  const { guide, sections } = loadData();
  const p = norm(part || 'all');
  if (p === 'component') {
    if (!id) throw new Error('get_guide: для part="component" нужен id компонента');
    const text = sections[id];
    if (!text) throw new Error('get_guide: нет раздела гайда для «' + id + '»');
    return { part: 'component', id, text };
  }
  if (p === 'all' || !p) return { part: 'all', text: guide };
  const ranges = {
    setup: [/^## 1\. /m, /^## 2\. /m],
    rules: [/^## 2\. /m, /^## 3\. /m],
    tokens: [/^## 3\. /m, /^## 5\. /m],
    inventory: [/^## 5\. /m, /^## 6\. /m],
    recipes: [/^## 14\. /m, /^## 16\. /m],
    checklist: [/^## 16\. /m, /^## 17\. /m],
    rtl: [/^### RTL \/ направление письма/m, null]
  };
  const range = ranges[p];
  if (!range) throw new Error('get_guide: неизвестный part «' + part + '» (setup, rules, tokens, inventory, recipes, checklist, rtl, component, all)');
  const start = guide.search(range[0]);
  if (start < 0) throw new Error('get_guide: раздел «' + part + '» не найден');
  let end = guide.length;
  if (range[1]) {
    const tail = guide.slice(start + 1);
    const m = tail.search(range[1]);
    if (m >= 0) end = start + 1 + m;
  }
  return { part: p, text: guide.slice(start, end).trim() + '\n' };
}

export function getComponent(id, opts = {}) {
  const { registry, sections } = loadData();
  if (!id) throw new Error('get_component: укажи id компонента');
  const c = registry.components.find((x) => x.id === id) || registry.components.find((x) => norm(x.id) === norm(id));
  if (!c) {
    const near = searchComponents({ query: id, limit: 5 }).map((x) => x.id);
    const err = new Error('Компонент «' + id + '» не найден' + (near.length ? '. Похожие: ' + near.join(', ') : ''));
    err.code = 'NOT_FOUND';
    throw err;
  }
  const guideText = sections[c.id] || '';
  const wantGuide = opts.guide !== false;
  const htmlBlocks = [...guideText.matchAll(/```html\n([\s\S]*?)```/g)].map((m) => m[1].trim());
  return {
    ...c,
    files: c.files,
    ...(wantGuide ? { guide: guideText, examples: htmlBlocks.slice(0, 3) } : {})
  };
}

export function localeKeys(opts = {}) {
  const { registry } = loadData();
  if (opts.component) {
    const c = registry.components.find((x) => x.id === opts.component);
    if (!c) throw new Error('locale: компонент «' + opts.component + '» не найден');
    return { component: c.id, count: c.localeKeys.length, keys: c.localeKeys.slice() };
  }
  const all = [...new Set(registry.components.flatMap((c) => c.localeKeys))].sort((a, b) => a.localeCompare(b, 'en'));
  const q = norm(opts.query);
  const filtered = q ? all.filter((k) => norm(k).includes(q)) : all;
  const byComponent = {};
  for (const c of registry.components) if (c.localeKeys.length) byComponent[c.id] = c.localeKeys;
  return { count: filtered.length, keys: filtered, byComponent };
}

export function getSetup(opts = {}) {
  const { registry } = loadData();
  const min = opts.min !== false;
  const css = min ? 'ui-kit.min.css' : 'ui-kit.css';
  const js = min ? 'ui-kit.min.js' : 'ui-kit.js';
  return {
    version: registry.version,
    files: [
      { file: 'dist/' + css, role: 'styles', size: fs.existsSync(path.join(rootDir, 'dist', css)) ? fs.statSync(path.join(rootDir, 'dist', css)).size : null },
      { file: 'dist/' + js, role: 'script', size: fs.existsSync(path.join(rootDir, 'dist', js)) ? fs.statSync(path.join(rootDir, 'dist', js)).size : null },
      { file: 'dist/ui-kit.fonts.css', role: 'fonts (optional, with dist/fonts/*.woff2)', size: null },
      { file: 'dist/registry.json', role: 'machine-readable registry', size: null },
      { file: 'dist/ui-kit.d.ts', role: 'TypeScript declarations', size: null }
    ],
    html: [
      '<link rel="stylesheet" href="dist/ui-kit.fonts.css">',
      '<link rel="stylesheet" href="dist/' + css + '">',
      '<html lang="ru" data-ui-theme="dark" data-ui-accent="violet">',
      '<body class="ui-root">',
      '  <!-- классы .ui-* и маркеры data-ui-* -->',
      '  <script src="dist/' + js + '"></script>',
      '</body>'
    ].join('\n'),
    docs: ['docs/agent-guide.md', 'llms.txt', 'dist/registry.json', 'dist/ui-kit.d.ts']
  };
}

export function installKit(targetDir, opts = {}) {
  if (!targetDir) throw new Error('install: укажи папку назначения');
  const outDir = path.resolve(process.cwd(), targetDir);
  const distDir = path.join(rootDir, 'dist');
  const min = opts.min !== false;
  const css = min ? 'ui-kit.min.css' : 'ui-kit.css';
  const js = min ? 'ui-kit.min.js' : 'ui-kit.js';
  fs.mkdirSync(outDir, { recursive: true });
  const copied = [];
  const copyFile = (name) => {
    const from = path.join(distDir, name);
    if (!fs.existsSync(from)) throw new Error('install: нет dist/' + name + ' — запусти node tools/build.mjs');
    fs.copyFileSync(from, path.join(outDir, name));
    copied.push(name);
  };
  copyFile(css);
  copyFile(js);
  if (opts.fonts) {
    copyFile('ui-kit.fonts.css');
    const fontsFrom = path.join(distDir, 'fonts');
    if (fs.existsSync(fontsFrom)) {
      fs.mkdirSync(path.join(outDir, 'fonts'), { recursive: true });
      for (const f of fs.readdirSync(fontsFrom)) fs.copyFileSync(path.join(fontsFrom, f), path.join(outDir, 'fonts', f));
      copied.push('fonts/');
    }
  }
  if (opts.types !== false) copyFile('ui-kit.d.ts');
  if (opts.registry !== false) copyFile('registry.json');
  const snippet = [
    opts.fonts ? '<link rel="stylesheet" href="./ui-kit.fonts.css">' : null,
    '<link rel="stylesheet" href="./' + css + '">',
    '<body class="ui-root" data-ui-theme="dark" data-ui-accent="violet">',
    '  <script src="./' + js + '"></script>',
    '</body>'
  ].filter(Boolean).join('\n');
  return { target: outDir, min, files: copied, snippet };
}

export { rootDir };
