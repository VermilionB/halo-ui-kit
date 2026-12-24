#!/usr/bin/env node
/* ui-kit · pages — собирает статический сайт для GitHub Pages (или любого хостинга) в папку _site.
   Состав: index.html + README.txt (лаунчер из share/ui-kit-showcase), dist/, showcase/, demo/, favicon.svg, .nojekyll.
   Запуск: node tools/pages.mjs [папка_назначения]   (по умолчанию _site в корне проекта)
   Сборка относительная: сайт работает и в корне домена, и в подпапке /<repo>/ на GitHub Pages. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.resolve(rootDir, process.argv[2] || '_site');

const COPY = [
  ['share/ui-kit-showcase/index.html', 'index.html'],
  ['share/ui-kit-showcase/README.txt', 'README.txt'],
  ['favicon.svg', 'favicon.svg'],
  ['dist', 'dist'],
  ['showcase', 'showcase'],
  ['demo', 'demo']
];

function copy(src, dest) {
  const from = path.join(rootDir, src);
  if (!fs.existsSync(from)) throw new Error('нет файла/папки: ' + src);
  fs.cpSync(from, path.join(outDir, dest), { recursive: true });
}
function size(dir) {
  let total = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) total += size(p);
    else total += fs.statSync(p).size;
  }
  return total;
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
for (const [from, to] of COPY) copy(from, to);
fs.writeFileSync(path.join(outDir, '.nojekyll'), '');
/* Лёгкий редирект с /showcase и /demo без слэша на index.html внутри папки — GitHub Pages сам отдаёт index.html для каталогов. */
console.log(`ui-kit pages: ${path.relative(rootDir, outDir) || outDir}/ — ${(size(outDir) / 1024).toFixed(0)} КБ (index.html, dist/, showcase/, demo/, favicon.svg)`);
console.log('  Локально: npx serve ' + path.relative(rootDir, outDir) + '  ·  GitHub Pages: Settings → Pages → Source: GitHub Actions');
