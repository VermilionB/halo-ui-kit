#!/usr/bin/env node
/* ui-kit · mcp — MCP-сервер (Model Context Protocol, stdio JSON-RPC 2.0) над dist/registry.json и docs/agent-guide.md.
   Ноль зависимостей. Транспорт: newline-delimited JSON (стандарт MCP stdio) + поддержка Content-Length фрейминга.
   Запуск: node tools/mcp.mjs   (логи только в stderr; stdout — протокол)
   Инструменты: ui_kit_search, ui_kit_list_components, ui_kit_get_component, ui_kit_get_guide, ui_kit_locale_keys, ui_kit_setup.
   Пример конфигурации клиента (Claude Desktop / Cursor / OpenCode):
     { "mcpServers": { "ui-kit": { "command": "node", "args": ["D:/Projects/ui-kit/tools/mcp.mjs"] } } } */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  loadData, searchComponents, listComponents, listCategories,
  getComponent, getGuidePart, localeKeys, getSetup
} from './registry-api.mjs';

const FALLBACK_PROTOCOL = '2025-06-18';
const SUPPORTED_PROTOCOLS = ['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25'];

const TOOLS = [
  {
    name: 'ui_kit_search',
    description: 'Поиск компонентов ui-kit по id, названию, описанию, классам, data-атрибутам, событиям и ключам локали. Возвращает краткие карточки с id, корневым селектором, событиями и локалью.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Поисковый запрос (например: select, дата, upload, date-picker, «переключатель»)' },
        category: { type: 'string', description: 'Фильтр по группе: primitives, effects, blocks, forms, content, overlays, navigation, data, ai ...' },
        js: { type: 'boolean', description: 'true — только JS-компоненты, false — только CSS-only' },
        limit: { type: 'number', description: 'Максимум результатов (по умолчанию 20)' }
      }
    }
  },
  {
    name: 'ui_kit_get_component',
    description: 'Полная карточка компонента: разметка (root/selectors), классы, data-атрибуты, файлы, API, события, ключи локали, раздел гайда и HTML-примеры.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'id компонента из реестра (например: select, data-table, date-picker)' },
        includeGuide: { type: 'boolean', description: 'Включить раздел docs/agent-guide.md и примеры (по умолчанию true)' }
      },
      required: ['id']
    }
  },
  {
    name: 'ui_kit_list_components',
    description: 'Список компонентов ui-kit с группами (категориями) и количеством; можно фильтровать по category/js.',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string', description: 'Группа компонентов (необязательно)' },
        js: { type: 'boolean', description: 'true — только JS-компоненты, false — только CSS-only' }
      }
    }
  },
  {
    name: 'ui_kit_get_guide',
    description: 'Часть гайда для агентов (docs/agent-guide.md): setup, rules, tokens, inventory, recipes, checklist, rtl, component (с id) или all.',
    inputSchema: {
      type: 'object',
      properties: {
        part: { type: 'string', enum: ['setup', 'rules', 'tokens', 'inventory', 'recipes', 'checklist', 'rtl', 'component', 'all'], description: 'Раздел гайда (по умолчанию all)' },
        id: { type: 'string', description: 'id компонента (для part="component")' }
      }
    }
  },
  {
    name: 'ui_kit_locale_keys',
    description: 'Ключи локали UIKit.locale: все или для конкретного компонента/поиска. Значения переопределяются через UIKit.locale.set({...}).',
    inputSchema: {
      type: 'object',
      properties: {
        component: { type: 'string', description: 'id компонента (необязательно)' },
        query: { type: 'string', description: 'Подстрока ключа (необязательно)' }
      }
    }
  },
  {
    name: 'ui_kit_setup',
    description: 'Как подключить ui-kit: файлы dist/ (CSS/JS/min, шрифты, реестр, d.ts), HTML-сниппет и куда смотреть дальше.',
    inputSchema: {
      type: 'object',
      properties: {
        min: { type: 'boolean', description: 'Использовать минифицированные файлы (по умолчанию true)' }
      }
    }
  }
];

function textResult(value, isError = false) {
  const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  return isError ? { content: [{ type: 'text', text }], isError: true } : { content: [{ type: 'text', text }] };
}

function compactCard(c) {
  return { id: c.id, title: c.title, category: c.category, summary: c.summary, root: c.root, hasJs: c.js.length > 0 };
}

function callTool(name, args) {
  args = args && typeof args === 'object' ? args : {};
  switch (name) {
    case 'ui_kit_search': {
      const found = searchComponents({ query: args.query, category: args.category, js: args.js, limit: args.limit });
      return textResult({ query: args.query || '', count: found.length, components: found });
    }
    case 'ui_kit_get_component': {
      try {
        return textResult(getComponent(args.id, { guide: args.includeGuide !== false }));
      } catch (e) {
        if (e.code === 'NOT_FOUND') return textResult({ error: e.message, hint: 'Вызови ui_kit_search или ui_kit_list_components, чтобы найти id.' }, true);
        throw e;
      }
    }
    case 'ui_kit_list_components': {
      const list = listComponents({ category: args.category, js: args.js });
      return textResult({ count: list.length, categories: listCategories(), components: list.map(compactCard) });
    }
    case 'ui_kit_get_guide': {
      try {
        return textResult(getGuidePart(args.part || 'all', args.id));
      } catch (e) {
        return textResult({ error: e.message }, true);
      }
    }
    case 'ui_kit_locale_keys': {
      try {
        return textResult(localeKeys({ component: args.component, query: args.query }));
      } catch (e) {
        return textResult({ error: e.message }, true);
      }
    }
    case 'ui_kit_setup':
      return textResult(getSetup({ min: args.min !== false }));
    default:
      return textResult({ error: 'Неизвестный инструмент: ' + name, available: TOOLS.map((t) => t.name) }, true);
  }
}

export function handleMessage(msg) {
  if (msg === null || typeof msg !== 'object' || Array.isArray(msg)) {
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } };
  }
  const isNotification = msg.id === undefined || msg.id === null;
  const { id, method, params } = msg;
  const ok = (result) => (isNotification ? null : { jsonrpc: '2.0', id, result });
  const fail = (code, message) => (isNotification ? null : { jsonrpc: '2.0', id, error: { code, message } });
  if (typeof method !== 'string') return fail(-32600, 'Invalid Request: method required');
  if (isNotification) return null; /* notifications/initialized, notifications/cancelled и др. — без ответа */
  try {
    if (method === 'initialize') {
      const { registry } = loadData();
      const requested = params && typeof params.protocolVersion === 'string' ? params.protocolVersion : FALLBACK_PROTOCOL;
      const protocolVersion = SUPPORTED_PROTOCOLS.includes(requested) ? requested : FALLBACK_PROTOCOL;
      return ok({
        protocolVersion,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'ui-kit-registry', version: registry.version },
        instructions: 'Локальный MCP-сервер дизайн-системы ui-kit (zero-dependency vanilla CSS + JS). Сначала ui_kit_search или ui_kit_list_components, затем ui_kit_get_component для разметки/API/событий/примера и ui_kit_get_guide для правил. Подключение: dist/ui-kit.min.css + dist/ui-kit.min.js, <body class="ui-root" data-ui-theme="dark" data-ui-accent="violet">, токены var(--ui-*), микротексты UIKit.locale.'
      });
    }
    if (method === 'ping') return ok({});
    if (method === 'tools/list') return ok({ tools: TOOLS });
    if (method === 'tools/call') {
      if (!params || typeof params.name !== 'string') return fail(-32602, 'Invalid params: name required');
      return ok(callTool(params.name, params.arguments));
    }
    if (method === 'resources/list') return ok({ resources: [] });
    if (method === 'prompts/list') return ok({ prompts: [] });
    if (method === 'logging/setLevel') return ok({});
    return fail(-32601, 'Method not found: ' + method);
  } catch (e) {
    return fail(-32603, String((e && e.message) || e));
  }
}

export function startServer(input = process.stdin, output = process.stdout) {
  let buf = Buffer.alloc(0);
  let framed = false;

  function send(obj) {
    const json = JSON.stringify(obj);
    if (framed) output.write('Content-Length: ' + Buffer.byteLength(json, 'utf8') + '\r\n\r\n' + json);
    else output.write(json + '\n');
  }

  function onPayload(text) {
    let msg;
    try { msg = JSON.parse(text); }
    catch (e) { send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); return; }
    if (Array.isArray(msg)) {
      const out = msg.map((m) => handleMessage(m)).filter(Boolean);
      if (out.length) send(out);
    } else {
      const res = handleMessage(msg);
      if (res) send(res);
    }
  }

  function drain() {
    while (buf.length) {
      let skip = 0;
      while (skip < buf.length && (buf[skip] === 10 || buf[skip] === 13 || buf[skip] === 32 || buf[skip] === 9)) skip++;
      if (skip) buf = buf.subarray(skip);
      if (!buf.length) return;
      const head = buf.subarray(0, Math.min(buf.length, 20)).toString('ascii');
      if (!framed && head.length < 15 && 'content-length:'.startsWith(head.toLowerCase())) return; /* ждём остаток заголовка */
      if (/^content-length:/i.test(head)) {
        framed = true;
        const idx = buf.indexOf('\r\n\r\n');
        if (idx < 0) return;
        const m = /content-length:\s*(\d+)/i.exec(buf.subarray(0, idx).toString('ascii'));
        if (!m) { buf = buf.subarray(idx + 4); continue; }
        const len = Number(m[1]);
        if (buf.length < idx + 4 + len) return;
        const payload = buf.subarray(idx + 4, idx + 4 + len).toString('utf8');
        buf = buf.subarray(idx + 4 + len);
        onPayload(payload);
        continue;
      }
      const nl = buf.indexOf(10);
      if (nl < 0) return;
      const line = buf.subarray(0, nl).toString('utf8').replace(/\r$/, '').trim();
      buf = buf.subarray(nl + 1);
      if (line) onPayload(line);
    }
  }

  input.on('data', (chunk) => { buf = Buffer.concat([buf, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)]); drain(); });
  input.on('end', () => {
    const tail = buf.toString('utf8').trim();
    buf = Buffer.alloc(0);
    if (tail) onPayload(tail);
  });
  input.resume();
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.error('ui-kit mcp — MCP-сервер над dist/registry.json (stdio JSON-RPC 2.0).');
    console.error('Инструменты: ' + TOOLS.map((t) => t.name).join(', '));
    console.error('Запуск: node tools/mcp.mjs (подключи в MCP-клиенте как command: node, args: [путь/tools/mcp.mjs])');
    process.exit(0);
  }
  try {
    loadData();
  } catch (e) {
    console.error('ui-kit mcp: не удалось загрузить реестр (запусти node tools/build.mjs): ' + ((e && e.message) || e));
    process.exit(1);
  }
  startServer();
}
