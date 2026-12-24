/* ui-kit · тесты CLI, registry-api и MCP-сервера (node --test). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  searchComponents, listComponents, listCategories, getComponent,
  getGuidePart, localeKeys, installKit, getSetup
} from '../tools/registry-api.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('registry-api: поиск, фильтры и карточка компонента', () => {
  const found = searchComponents({ query: 'date' });
  assert.ok(found.some((c) => c.id === 'date-picker'));
  assert.ok(found.some((c) => c.id === 'calendar'));
  assert.equal(searchComponents({ query: 'select' })[0].id, 'select');
  assert.ok(searchComponents({ query: 'сообщения', limit: 50 }).some((c) => c.id === 'message' || c.id === 'message-scroller'));
  assert.ok(searchComponents({ query: 'ui:toast:show' }).some((c) => c.id === 'toast'));
  const onlyJs = listComponents({ js: true });
  const onlyCss = listComponents({ js: false });
  assert.equal(onlyJs.length + onlyCss.length, listComponents().length);
  assert.ok(onlyJs.every((c) => c.js.length > 0));
  assert.ok(onlyCss.every((c) => c.js.length === 0));
  assert.ok(listCategories().some((g) => g.id === 'forms' && g.count > 0));
  assert.ok(listComponents({ category: 'forms' }).every((c) => c.category === 'forms'));

  const select = getComponent('select');
  assert.equal(select.root, '.ui-select-wrap > .ui-select');
  assert.ok(select.api.length > 0);
  assert.ok(select.events.includes('ui:select:change'));
  assert.equal(select.localeKeys.length, 3);
  assert.ok(select.guide.includes('### Select'));
  assert.ok(select.examples.length > 0);
  assert.ok(!select.dataAttributes.includes('data-ui-theme'));
  assert.throws(() => getComponent('no-such-component'), /не найден/);
});

test('registry-api: гайд, локаль, setup', () => {
  assert.ok(getGuidePart('setup').text.includes('## 1.'));
  assert.ok(getGuidePart('tokens').text.includes('## 4.'));
  assert.ok(getGuidePart('component', 'modal').text.includes('### Modal'));
  assert.throws(() => getGuidePart('component'));
  assert.equal(localeKeys().count, 87);
  assert.deepEqual(localeKeys({ component: 'slider' }).keys, ['slider.label', 'slider.rangeMax', 'slider.rangeMin']);
  assert.ok(localeKeys({ query: 'pagination' }).keys.every((k) => k.startsWith('pagination.')));
  const setup = getSetup();
  assert.ok(setup.html.includes('ui-kit.min.js'));
  assert.ok(getSetup({ min: false }).html.includes('ui-kit.js'));
});

test('registry-api: installKit копирует сборку, шрифты, типы и реестр', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-kit-install-'));
  try {
    const res = installKit(dir, { min: true, fonts: true });
    for (const f of ['ui-kit.min.css', 'ui-kit.min.js', 'ui-kit.fonts.css', 'ui-kit.d.ts', 'registry.json']) {
      assert.ok(fs.existsSync(path.join(dir, f)), 'нет ' + f);
    }
    assert.ok(fs.existsSync(path.join(dir, 'fonts', 'geist-cyrillic.woff2')));
    assert.ok(res.snippet.includes('./ui-kit.min.js'));
    const reg = JSON.parse(fs.readFileSync(path.join(dir, 'registry.json'), 'utf8'));
    assert.equal(reg.counts.components, 73);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('cli: show/search/list --json и машинный вывод', () => {
  const run = (...args) => spawnSync(process.execPath, [path.join(rootDir, 'tools', 'cli.mjs'), ...args], { cwd: rootDir, encoding: 'utf8' });
  const show = run('show', 'select', '--json');
  assert.equal(show.status, 0);
  const card = JSON.parse(show.stdout);
  assert.equal(card.id, 'select');
  assert.ok(card.guide.includes('### Select'));
  const search = run('search', 'chart', '--json');
  assert.equal(search.status, 0);
  assert.ok(JSON.parse(search.stdout).components.some((c) => c.id === 'chart'));
  const list = run('list', '--category=forms', '--json');
  assert.equal(list.status, 0);
  assert.ok(JSON.parse(list.stdout).components.every((c) => c.category === 'forms'));
  const help = run('help');
  assert.equal(help.status, 0);
  assert.ok(help.stdout.includes('mcp'));
});

function mcpSession(messages) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(rootDir, 'tools', 'mcp.mjs')], { cwd: rootDir, stdio: ['pipe', 'pipe', 'pipe'] });
    let buf = '';
    const responses = [];
    const timer = setTimeout(() => { child.kill(); reject(new Error('mcp timeout; got: ' + buf.slice(0, 300))); }, 8000);
    child.stdout.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (line) responses.push(JSON.parse(line));
      }
      const expected = messages.filter((m) => m.id !== undefined).length;
      if (responses.length >= expected) {
        clearTimeout(timer);
        child.kill();
        resolve(responses);
      }
    });
    child.stderr.on('data', () => {});
    child.on('error', reject);
    for (const m of messages) child.stdin.write(JSON.stringify(m) + '\n');
  });
}

test('mcp: initialize, tools/list, tools/call (search, get_component, guide, locale, setup, ошибки)', async () => {
  const res = await mcpSession([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'ui_kit_search', arguments: { query: 'date' } } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'ui_kit_get_component', arguments: { id: 'data-table' } } },
    { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'ui_kit_get_guide', arguments: { part: 'component', id: 'toast' } } },
    { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'ui_kit_locale_keys', arguments: { component: 'select' } } },
    { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'ui_kit_setup', arguments: {} } },
    { jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'no_such_tool', arguments: {} } },
    { jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'ui_kit_get_component', arguments: { id: 'nope-nope' } } },
    { jsonrpc: '2.0', id: 10, method: 'ping' },
    { jsonrpc: '2.0', id: 11, method: 'resources/unknown/method' }
  ]);
  const byId = new Map(res.map((r) => [r.id, r]));

  const init = byId.get(1).result;
  assert.equal(init.protocolVersion, '2025-06-18');
  assert.equal(init.serverInfo.name, 'ui-kit-registry');
  assert.equal(init.serverInfo.version, '1.0.0');
  assert.ok(init.capabilities.tools);
  assert.ok(init.instructions.includes('ui_kit_search'));

  const tools = byId.get(2).result.tools;
  assert.equal(tools.length, 6);
  assert.deepEqual(tools.map((t) => t.name).sort(), ['ui_kit_get_component', 'ui_kit_get_guide', 'ui_kit_list_components', 'ui_kit_locale_keys', 'ui_kit_search', 'ui_kit_setup']);
  for (const t of tools) assert.equal(t.inputSchema.type, 'object');

  const search = JSON.parse(byId.get(3).result.content[0].text);
  assert.ok(search.components.some((c) => c.id === 'date-picker'));
  const table = JSON.parse(byId.get(4).result.content[0].text);
  assert.equal(table.id, 'data-table');
  assert.ok(table.guide.includes('### DataTable'));
  assert.ok(table.events.includes('ui:data-table:sort'));
  const guide = JSON.parse(byId.get(5).result.content[0].text);
  assert.ok(guide.text.includes('### Toast'));
  const loc = JSON.parse(byId.get(6).result.content[0].text);
  assert.deepEqual(loc.keys, ['select.empty', 'select.label', 'select.placeholder']);
  const setup = JSON.parse(byId.get(7).result.content[0].text);
  assert.ok(setup.html.includes('ui-kit.min.js'));

  assert.equal(byId.get(8).result.isError, true);
  assert.ok(JSON.parse(byId.get(8).result.content[0].text).error.includes('no_such_tool'));
  assert.equal(byId.get(9).result.isError, true);
  assert.ok(JSON.parse(byId.get(9).result.content[0].text).error.includes('не найден'));
  assert.deepEqual(byId.get(10).result, {});
  assert.equal(byId.get(11).error.code, -32601);
});

test('mcp: Content-Length фрейминг и неизвестный протокол', async () => {
  const child = spawn(process.execPath, [path.join(rootDir, 'tools', 'mcp.mjs')], { cwd: rootDir, stdio: ['pipe', 'pipe', 'pipe'] });
  const msgs = [
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '1999-01-01' } },
    { jsonrpc: '2.0', id: 2, method: 'resources/list' }
  ];
  const responses = [];
  let buf = Buffer.alloc(0);
  const done = new Promise((resolve, reject) => {
    const timer = setTimeout(() => { child.kill(); reject(new Error('framed mcp timeout')); }, 8000);
    child.stdout.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      while (true) {
        const idx = buf.indexOf('\r\n\r\n');
        if (idx < 0) break;
        const m = /content-length:\s*(\d+)/i.exec(buf.subarray(0, idx).toString('ascii'));
        if (!m) break;
        const len = Number(m[1]);
        if (buf.length < idx + 4 + len) break;
        const payload = buf.subarray(idx + 4, idx + 4 + len).toString('utf8');
        buf = buf.subarray(idx + 4 + len);
        responses.push(JSON.parse(payload));
      }
      if (responses.length >= 2) { clearTimeout(timer); child.kill(); resolve(); }
    });
    child.on('error', reject);
  });
  for (const m of msgs) {
    const json = JSON.stringify(m);
    child.stdin.write('Content-Length: ' + Buffer.byteLength(json, 'utf8') + '\r\n\r\n' + json);
  }
  await done;
  assert.equal(responses[0].id, 1);
  assert.equal(responses[0].result.protocolVersion, '2025-06-18');
  assert.deepEqual(responses[1].result, { resources: [] });
});
