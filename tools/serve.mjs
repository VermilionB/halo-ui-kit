#!/usr/bin/env node
/* ui-kit · serve — крошечный статический сервер для разработки (zero-dependency).
   Использование: node tools/serve.mjs [port]   (по умолчанию 4173)
   Открывает корень проекта: /showcase/ и /demo/ */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2] || process.env.PORT || 4173);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

const server = http.createServer((req, res) => {
  let urlPath;
  try { urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400); return res.end('Bad request'); }
  if (urlPath === '/') { res.writeHead(302, { Location: '/showcase/' }); return res.end(); }
  let file = path.normalize(path.join(rootDir, urlPath));
  if (!file.startsWith(rootDir)) { res.writeHead(403); return res.end('Forbidden'); }
  try {
    let stat = fs.statSync(file);
    if (stat.isDirectory()) {
      if (!urlPath.endsWith('/')) { res.writeHead(302, { Location: urlPath + '/' }); return res.end(); }
      file = path.join(file, 'index.html');
      stat = fs.statSync(file);
    }
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': stat.size, 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 — не найдено: ' + urlPath);
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`ui-kit dev server: http://localhost:${port}/showcase/  ·  http://localhost:${port}/demo/`);
});
