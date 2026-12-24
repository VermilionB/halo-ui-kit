/* Быстрый аудит вызовов SC.section / SC.example в showcase/demos: ищет недобор аргументов
   (частая причина «undefined» в тексте страницы). Запуск: node tools/demo-audit.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'showcase', 'demos');
let bad = 0;
function scan(file, src, fnName, expected) {
  let i = 0;
  while ((i = src.indexOf(fnName + '(', i)) !== -1) {
    let j = i + fnName.length + 1, depth = 1, commas = 0, q = null;
    for (; j < src.length && depth > 0; j++) {
      const c = src[j];
      if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; continue; }
      if (c === "'" || c === '"' || c === '`') { q = c; continue; }
      if (c === '(') depth++;
      else if (c === ')') depth--;
      else if (c === ',' && depth === 1) commas++;
    }
    const args = commas + 1;
    if (args < expected) {
      bad++;
      console.log(`${file} line ${src.slice(0, i).split('\n').length}: ${fnName} args=${args}, expected ${expected}`);
    }
    i = j;
  }
}
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  scan(f, src, 'SC.section', 2);   /* тело секции опционально */
  scan(f, src, 'SC.example', 2);
}
console.log(bad ? `Найдено проблем: ${bad}` : 'OK: вызовы SC.section / SC.example корректны');
process.exit(bad ? 1 : 0);
