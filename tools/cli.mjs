#!/usr/bin/env node
/* ui-kit · cli — CLI-обёртка над реестром компонентов (dist/registry.json) для людей и агентов.
   Команды:
     node tools/cli.mjs list [--category=forms] [--js|--css-only] [--json]
     node tools/cli.mjs search <запрос> [--category=...] [--limit=10] [--json]
     node tools/cli.mjs show <id> [--json] [--no-guide]
     node tools/cli.mjs guide [part] [id]          (setup|rules|tokens|inventory|recipes|checklist|rtl|component <id>|all)
     node tools/cli.mjs locale [компонент] [--query=...] [--json]
     node tools/cli.mjs install <папка> [--regular] [--fonts] [--no-types] [--no-registry]
     node tools/cli.mjs mcp                        (запустить MCP-сервер на stdio)
   Глобальные флаги: --json (машинный вывод), --help. */
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import {
  searchComponents, listComponents, listCategories, getComponent,
  getGuidePart, localeKeys, installKit, getSetup, loadData
} from './registry-api.mjs';
import { startServer } from './mcp.mjs';

function parseArgs(argv) {
  const positional = [];
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq > 0) opts[a.slice(2, eq)] = a.slice(eq + 1);
      else {
        const key = a.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--') && ['category', 'limit', 'query'].includes(key)) { opts[key] = next; i++; }
        else opts[key] = true;
      }
    } else positional.push(a);
  }
  return { positional, opts };
}

const HELP = `ui-kit CLI (реестр: dist/registry.json)

  list   [--category=<id>] [--js|--css-only] [--json]   список компонентов
  search <запрос> [--category=<id>] [--limit=N] [--json] поиск по реестру
  show   <id> [--json] [--no-guide]                    карточка компонента + раздел гайда + примеры
  guide  [part] [id]                                   гайд: setup|rules|tokens|inventory|recipes|checklist|rtl|component <id>|all
  locale [компонент] [--query=<s>] [--json]            ключи UIKit.locale
  install <папка> [--regular] [--fonts] [--no-types] [--no-registry]
                                                       скопировать готовую сборку (ui-kit(.min).css/js, шрифты, d.ts, registry)
  mcp                                                  запустить MCP-сервер (stdio JSON-RPC 2.0)
  help                                                 эта справка

Примеры:
  node tools/cli.mjs search date
  node tools/cli.mjs show select
  node tools/cli.mjs install ./vendor/ui-kit --min --fonts
  node tools/cli.mjs list --js --json`;

function printJson(value) { console.log(JSON.stringify(value, null, 2)); }

function formatCard(c) {
  const lines = [];
  lines.push(`${c.id} — ${c.title}`);
  lines.push(`Группа: ${c.category} (${c.categoryTitle}) · слой: ${c.layer} · статус: ${c.status}`);
  lines.push(`Описание: ${c.summary}`);
  lines.push(`Корень: ${c.root}`);
  if (c.selectors.length > 1) lines.push(`Селекторы: ${c.selectors.join(' · ')}`);
  lines.push(`Классы: ${c.classes.join(' ')}`);
  lines.push(`data-атрибуты: ${c.dataAttributes.join(', ') || '—'}`);
  lines.push(`JS: ${c.js.length ? c.js.join(', ') : 'нет (CSS-only)'}`);
  lines.push(`Файлы: ${c.files.join(', ')}`);
  lines.push(`API: ${c.api.length ? c.api.join(' | ') : '—'}`);
  lines.push(`События: ${c.events.length ? c.events.join(', ') : '—'}`);
  lines.push(`Локаль: ${c.localeKeys.length ? c.localeKeys.join(', ') : '—'}`);
  lines.push(`Демо: ${c.demo || '—'}`);
  if (c.guide) {
    lines.push('');
    lines.push('── Гайд ──');
    lines.push(c.guide.trim());
  }
  return lines.join('\n');
}

export function runCli(argv = process.argv.slice(2), out = console.log) {
  const { positional, opts } = parseArgs(argv);
  const cmd = (positional.shift() || 'help').toLowerCase();
  const log = out;
  if (cmd === 'help' || opts.help) { log(HELP); return 0; }

  if (cmd === 'list') {
    const list = listComponents({ category: opts.category, js: opts.js ? true : (opts['css-only'] ? false : undefined) });
    if (opts.json) { log(JSON.stringify({ count: list.length, categories: listCategories(), components: list.map((c) => ({ id: c.id, title: c.title, category: c.category, summary: c.summary, root: c.root, js: c.js })) }, null, 2)); return 0; }
    const cats = listCategories();
    log(`Компонентов: ${list.length} · групп: ${cats.length}`);
    let last = '';
    for (const c of list) {
      if (c.category !== last) { log(`\n[${c.category}] ${c.categoryTitle}`); last = c.category; }
      log(`  ${c.id.padEnd(20)} ${c.title.padEnd(16)} ${c.root}${c.js.length ? '  (JS)' : ''}`);
    }
    return 0;
  }

  if (cmd === 'search') {
    const query = positional.join(' ');
    if (!query && !opts.category) { log('search: укажи запрос (например: node tools/cli.mjs search select)'); return 2; }
    const found = searchComponents({ query, category: opts.category, js: opts.js ? true : (opts['css-only'] ? false : undefined), limit: opts.limit ? Number(opts.limit) : 20 });
    if (opts.json) { log(JSON.stringify({ query, count: found.length, components: found }, null, 2)); return 0; }
    if (!found.length) { log(`Ничего не найдено по запросу «${query}».`); return 1; }
    log(`Найдено: ${found.length} по запросу «${query}»`);
    for (const c of found) log(`  ${c.id.padEnd(20)} ${c.title.padEnd(16)} ${c.root.padEnd(28)} ${c.summary}`);
    return 0;
  }

  if (cmd === 'show') {
    const id = positional[0];
    if (!id) { log('show: укажи id компонента (node tools/cli.mjs show select)'); return 2; }
    try {
      const c = getComponent(id, { guide: !opts['no-guide'] });
      if (opts.json) printJson(c); else log(formatCard(c));
      return 0;
    } catch (e) {
      log(e.message);
      return 1;
    }
  }

  if (cmd === 'guide') {
    const part = positional[0] || 'all';
    const id = positional[1];
    try {
      const res = getGuidePart(part, id);
      log(res.text);
      return 0;
    } catch (e) {
      log(e.message);
      return 1;
    }
  }

  if (cmd === 'locale') {
    try {
      const res = localeKeys({ component: positional[0], query: opts.query });
      if (opts.json) { printJson(res); return 0; }
      if (res.component) { log(`Локаль «${res.component}» (${res.count}):\n  ` + res.keys.join('\n  ')); return 0; }
      log(`Ключей локали: ${res.count}`);
      for (const k of res.keys) log('  ' + k);
      return 0;
    } catch (e) {
      log(e.message);
      return 1;
    }
  }

  if (cmd === 'setup') {
    const s = getSetup({ min: !opts.regular });
    if (opts.json) { printJson(s); return 0; }
    log(`ui-kit v${s.version} — подключение:`);
    for (const f of s.files) log(`  ${f.file}${f.size ? ' (' + (f.size / 1024).toFixed(1) + ' КБ)' : ''} — ${f.role}`);
    log('\n' + s.html);
    return 0;
  }

  if (cmd === 'install') {
    const target = positional[0];
    if (!target) { log('install: укажи папку назначения (node tools/cli.mjs install ./vendor/ui-kit --fonts)'); return 2; }
    try {
      const res = installKit(target, { min: !opts.regular, fonts: !!opts.fonts, types: !opts['no-types'], registry: !opts['no-registry'] });
      if (opts.json) { printJson(res); return 0; }
      log(`ui-kit установлен в ${res.target}`);
      log('Файлы: ' + res.files.join(', '));
      log('\nСниппет подключения:\n' + res.snippet);
      return 0;
    } catch (e) {
      log(e.message);
      return 1;
    }
  }

  if (cmd === 'mcp') {
    loadData();
    startServer();
    return null; /* сервер работает до закрытия stdin */
  }

  log(`Неизвестная команда «${cmd}». Запусти node tools/cli.mjs help`);
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const code = runCli();
  if (typeof code === 'number') process.exit(code);
}
