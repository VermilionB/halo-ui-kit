/* ui-kit · unit-тесты чистых функций (node --test tests/).
   Загружаем src/core/pure.js в изолированный vm-контекст (как в браузере: создаёт window.UIKit.util). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const code = fs.readFileSync(new URL('../src/core/pure.js', import.meta.url), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(code, sandbox, { filename: 'pure.js' });
const util = sandbox.window.UIKit.util;

test('locale: interpolate подставляет {name}, не трогает неизвестные и null/undefined', () => {
  assert.equal(util.interpolate('Страница {n} из {total}', { n: 3, total: 12 }), 'Страница 3 из 12');
  assert.equal(util.interpolate('{a}-{b}', { a: 0, b: '' }), '0-');
  assert.equal(util.interpolate('{a} {b}', { a: 1 }), '1 {b}');
  assert.equal(util.interpolate('{a}', { a: null, b: 2 }), '{a}');
  assert.equal(util.interpolate('{a}', { b: 2 }), '{a}');
  assert.equal(util.interpolate('без плейсхолдеров'), 'без плейсхолдеров');
  assert.equal(util.interpolate('{a}', null), '{a}');
  assert.equal(util.interpolate('{name}', { name: 'Nova' }), 'Nova');
});

test('pagination: pageItems — полный список, окно соседей, края, многоточия, sib=0', () => {
  assert.deepEqual([...util.pageItems(1, 5, 1)], [1, 2, 3, 4, 5]);
  assert.deepEqual([...util.pageItems(3, 7, 1)], [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual([...util.pageItems(5, 12, 1)], [1, 'gap', 4, 5, 6, 'gap', 12]);
  assert.deepEqual([...util.pageItems(1, 12, 1)], [1, 2, 3, 4, 'gap', 12]);
  assert.deepEqual([...util.pageItems(2, 12, 1)], [1, 2, 3, 4, 'gap', 12]);
  assert.deepEqual([...util.pageItems(12, 12, 1)], [1, 'gap', 9, 10, 11, 12]);
  assert.deepEqual([...util.pageItems(11, 12, 1)], [1, 'gap', 9, 10, 11, 12]);
  assert.deepEqual([...util.pageItems(5, 12, 0)], [1, 'gap', 5, 'gap', 12]);
  assert.deepEqual([...util.pageItems(99, 12, 1)], [1, 'gap', 9, 10, 11, 12]);
  assert.deepEqual([...util.pageItems(0, 12, 1)], [1, 2, 3, 4, 'gap', 12]);
  assert.deepEqual([...util.pageItems(1, 1, 1)], [1]);
});

test('slider: snapValue — зажим, шаг, дробные значения, вырожденные параметры', () => {
  assert.equal(util.snapValue(10.4, 0, 100, 1), 10);
  assert.equal(util.snapValue(10.6, 0, 100, 1), 11);
  assert.equal(util.snapValue(-5, 0, 100, 1), 0);
  assert.equal(util.snapValue(250, 0, 100, 1), 100);
  assert.equal(util.snapValue(1.25, 0, 10, 0.5), 1.5);
  assert.equal(util.snapValue(2.5, 0, 10, 0.5), 2.5);
  assert.equal(util.snapValue(0.1, 0, 1, 0.1), 0.1);
  assert.equal(util.snapValue(0.3, 0, 1, 0.1), 0.3);
  assert.equal(util.snapValue(0.6, 0.25, 5, 0.25), 0.5);
  assert.equal(util.snapValue(77, 0, 0, 1), 77);
  assert.equal(util.snapValue(77, 0, -5, 1), 77);
  assert.equal(util.snapValue(10, 0, 100, 0), 10);
});

test('file-upload: formatSize — Б/КБ/МБ, запятая, порог 10 КБ, локализованные единицы', () => {
  const ru = { b: 'Б', kb: 'КБ', mb: 'МБ' };
  assert.equal(util.formatSize(0, ru), '0 Б');
  assert.equal(util.formatSize(500, ru), '500 Б');
  assert.equal(util.formatSize(1023, ru), '1023 Б');
  assert.equal(util.formatSize(1024, ru), '1,0 КБ');
  assert.equal(util.formatSize(1536, ru), '1,5 КБ');
  assert.equal(util.formatSize(10240, ru), '10 КБ');
  assert.equal(util.formatSize(1048575, ru), '1024 КБ');
  assert.equal(util.formatSize(1048576, ru), '1,0 МБ');
  assert.equal(util.formatSize(2516582, ru), '2,4 МБ');
  assert.equal(util.formatSize(1024, { b: 'B', kb: 'KB', mb: 'MB' }), '1,0 KB');
  assert.equal(util.formatSize(NaN, { b: 'B' }), '0 B');
});

test('dates: parseISODate / toISODate / addDays / daysInMonth', () => {
  const d = util.parseISODate('2026-12-23');
  assert.ok(d && typeof d.getFullYear === 'function');
  assert.equal(Object.prototype.toString.call(d), '[object Date]');
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 11);
  assert.equal(d.getDate(), 23);
  assert.equal(util.toISODate(d), '2026-12-23');
  assert.equal(util.parseISODate('2026-02-30'), null);
  assert.equal(util.parseISODate('2026-13-01'), null);
  assert.equal(util.parseISODate('2026-00-10'), null);
  assert.equal(util.parseISODate('2026-1-1'), null);
  assert.equal(util.parseISODate('abc'), null);
  assert.equal(util.parseISODate(''), null);
  assert.equal(util.parseISODate(null), null);
  assert.equal(util.toISODate(util.parseISODate('2024-02-29')), '2024-02-29');
  assert.equal(util.parseISODate('2025-02-29'), null);
  assert.equal(util.toISODate(util.addDays(util.parseISODate('2026-12-31'), 1)), '2027-01-01');
  assert.equal(util.toISODate(util.addDays(util.parseISODate('2026-03-01'), -1)), '2026-02-28');
  assert.equal(util.toISODate(util.addDays(util.parseISODate('2024-03-01'), -1)), '2024-02-29');
  assert.equal(util.daysInMonth(2026, 1), 28);
  assert.equal(util.daysInMonth(2024, 1), 29);
  assert.equal(util.daysInMonth(2026, 0), 31);
  assert.equal(util.daysInMonth(2026, 11), 31);
  assert.equal(util.pad2(7), '07');
  assert.equal(util.pad2(12), '12');
});

test('search: normalizeSearch и matchesQuery (регистр, ё/е, короткие запросы с начала слова)', () => {
  assert.equal(util.normalizeSearch('  Ёлка   ПУЛ '), 'елка пул');
  assert.equal(util.normalizeSearch(null), '');
  assert.equal(util.normalizeSearch('Message Scroller'), 'message scroller');
  const ai = util.normalizeSearch('AI и чат: Message, MessageScroller, Attachment, CodeBlock, Trace');
  assert.equal(util.matchesQuery(ai, 'чат'), true);
  assert.equal(util.matchesQuery(ai, 'message'), true);
  assert.equal(util.matchesQuery(util.normalizeSearch('Switch: Переключатель с жидким бегунком'), 'чат'), false);
  assert.equal(util.matchesQuery(util.normalizeSearch('Calendar: Календарь даты и диапазона'), 'кален'), true);
  assert.equal(util.matchesQuery(util.normalizeSearch('Chart: скрытая таблица значений'), 'таблиц'), true);
  assert.equal(util.matchesQuery(util.normalizeSearch('Table: Таблица данных'), 'таблица'), true);
  assert.equal(util.matchesQuery(ai, 'zzzz'), false);
  assert.equal(util.matchesQuery(ai, ''), true);
  assert.equal(util.matchesQuery(util.normalizeSearch('alpha beta'), 'lph'), false);
  assert.equal(util.matchesQuery(util.normalizeSearch('alpha beta'), 'lpha'), true);
  assert.equal(util.matchesQuery(util.normalizeSearch('c++ guide'), 'c+'), true);
  assert.equal(util.matchesQuery(util.normalizeSearch('select/pool'), 'select'), true);
});
