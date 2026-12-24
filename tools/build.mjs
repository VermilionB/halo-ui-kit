#!/usr/bin/env node
/* ui-kit · build — сборка dist/ui-kit.css, dist/ui-kit.js, минифицированных .min-версий (dev-only esbuild)
   и машинно-читаемого реестра dist/registry.json (tools/registry.mjs).
   Порядок: tokens → base → primitives → effects → blocks → utilities (CSS)
            core (core.js первым, затем остальные) → primitives → effects → blocks (JS) */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';
import { writeRegistry } from './registry.mjs';
import { writeTypes } from './types.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(rootDir, 'src');
const DIST = path.join(rootDir, 'dist');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

const LAYERS = ['primitives', 'effects', 'blocks'];

function exists(p) { try { fs.accessSync(p); return true; } catch { return false; } }

function listFiles(dir, ext) {
  if (!exists(dir)) return [];
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out = out.concat(listFiles(full, ext));
    else if (entry.isFile() && entry.name.endsWith(ext)) out.push(full);
  }
  return out.sort((a, b) => a.localeCompare(b, 'en'));
}

function rel(p) { return path.relative(rootDir, p).replace(/\\/g, '/'); }

const cssFiles = [];
const jsFiles = [];

for (const f of ['styles/tokens.css', 'styles/base.css']) {
  const p = path.join(SRC, f);
  if (exists(p)) cssFiles.push(p);
}
for (const layer of LAYERS) {
  listFiles(path.join(SRC, layer), '.css').forEach((f) => cssFiles.push(f));
}
{
  const p = path.join(SRC, 'styles/utilities.css');
  if (exists(p)) cssFiles.push(p);
}

{
  /* Порядок ядра: pure.js (чистые helpers → UIKit.util) → core.js → overlays.js и остальные по алфавиту */
  const coreDir = path.join(SRC, 'core');
  const coreJs = listFiles(coreDir, '.js');
  const head = ['pure.js', 'core.js']
    .map((n) => coreJs.find((f) => path.basename(f) === n))
    .filter(Boolean);
  const rest = coreJs.filter((f) => !head.includes(f));
  head.concat(rest).forEach((f) => jsFiles.push(f));
}
for (const layer of LAYERS) {
  listFiles(path.join(SRC, layer), '.js').forEach((f) => jsFiles.push(f));
}

const now = new Date();
const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const banner = `/*! ui-kit v${pkg.version} | built ${stamp} | zero-dependency vanilla UI library */\n`;

function concat(files, kind) {
  return (
    banner +
    files
      .map((f) => {
        let body = fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').trimEnd();
        if (kind === 'js' && !body.endsWith(';')) body += ';';
        const head = `\n/* ── ${rel(f)} ${'─'.repeat(Math.max(2, 58 - rel(f).length))} */\n`;
        return head + body + '\n';
      })
      .join('')
  );
}

fs.mkdirSync(DIST, { recursive: true });

const cssFinal = concat(cssFiles, 'css').trimEnd() + '\n';
const jsFinal = concat(jsFiles, 'js').trimEnd() + '\n';

fs.writeFileSync(path.join(DIST, 'ui-kit.css'), cssFinal, 'utf8');
fs.writeFileSync(path.join(DIST, 'ui-kit.js'), jsFinal, 'utf8');

/* Минифицированные версии для продакшна/CDN (обычные файлы остаются читаемыми) */
const minBanner = `/*! ui-kit v${pkg.version} | MIT | minified */\n`;
const minify = (code, loader) => transformSync(code, {
  loader,
  minify: true,
  legalComments: 'none',
  charset: 'utf8',
  target: loader === 'js' ? ['es2019'] : undefined
}).code;
const cssMin = minBanner + minify(cssFinal, 'css');
const jsMin = minBanner + minify(jsFinal, 'js');
fs.writeFileSync(path.join(DIST, 'ui-kit.min.css'), cssMin, 'utf8');
fs.writeFileSync(path.join(DIST, 'ui-kit.min.js'), jsMin, 'utf8');
const registry = writeRegistry();
const dts = writeTypes();

/* Самохостинг шрифтов Geist / Geist Mono (SIL OFL): src/fonts/*.woff2 + OFL → dist/fonts/, fonts.css → dist/ui-kit.fonts.css */
const FONTS_SRC = path.join(SRC, 'fonts');
const FONTS_DIST = path.join(DIST, 'fonts');
let fontCount = 0, fontBytes = 0;
if (exists(FONTS_SRC)) {
  fs.rmSync(FONTS_DIST, { recursive: true, force: true });
  fs.mkdirSync(FONTS_DIST, { recursive: true });
  for (const name of fs.readdirSync(FONTS_SRC).sort((a, b) => a.localeCompare(b, 'en'))) {
    if (!/\.(woff2|txt)$/.test(name)) continue;
    fs.copyFileSync(path.join(FONTS_SRC, name), path.join(FONTS_DIST, name));
    if (name.endsWith('.woff2')) { fontCount++; fontBytes += fs.statSync(path.join(FONTS_SRC, name)).size; }
  }
  fs.writeFileSync(path.join(DIST, 'ui-kit.fonts.css'), fs.readFileSync(path.join(FONTS_SRC, 'fonts.css'), 'utf8'), 'utf8');
}

const kb = (s) => (Buffer.byteLength(s, 'utf8') / 1024).toFixed(1) + ' КБ';
const gz = (s) => (zlib.gzipSync(Buffer.from(s, 'utf8')).length / 1024).toFixed(1) + ' КБ';
console.log(`ui-kit build v${pkg.version}`);
console.log(`  dist/ui-kit.css      ${kb(cssFinal)}  gzip ${gz(cssFinal)}  (${cssFiles.length} файлов)`);
console.log(`  dist/ui-kit.js       ${kb(jsFinal)}  gzip ${gz(jsFinal)}  (${jsFiles.length} файлов)`);
console.log(`  dist/ui-kit.min.css  ${kb(cssMin)}  gzip ${gz(cssMin)}`);
console.log(`  dist/ui-kit.min.js   ${kb(jsMin)}  gzip ${gz(jsMin)}`);
console.log(`  dist/registry.json   ${registry.counts.components} компонентов (${registry.counts.withJs} с JS), ${registry.counts.localeKeys} ключей локали, ${registry.counts.events} событий`);
console.log(`  dist/ui-kit.d.ts     ${kb(dts)}  (TypeScript-декларации: UIKit, API, события, ключи локали)`);
if (fontCount) console.log(`  dist/ui-kit.fonts.css + dist/fonts/  ${fontCount} woff2 (${(fontBytes / 1024).toFixed(1)} КБ, Geist / Geist Mono, SIL OFL)`);
if (!cssFiles.length || !jsFiles.length) {
  console.error('Ошибка: нет исходников для сборки.');
  process.exit(1);
}
