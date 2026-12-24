/* ui-kit · core/pure — чистые функции без DOM и состояния (доступны как UIKit.util.*; тесты — tests/pure.test.mjs).
   Загружается первым в dist/ui-kit.js: создаёт window.UIKit (если ещё нет) и кладёт helpers в UIKit.util.
   Компоненты используют эти функции (pagination → pageItems, slider → snapValue, file-upload → formatSize,
   calendar/date-picker → parseISODate/addDays/toISODate/daysInMonth, core.locale → interpolate, showcase → matchesQuery). */
(function () {
  'use strict';

  var UIKit = (window.UIKit = window.UIKit || {});
  var util = (UIKit.util = UIKit.util || {});

  function own(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }

  /* Интерполяция строк словаря UIKit.locale: {name} → значение из vars; неизвестные плейсхолдеры остаются как есть. */
  function interpolate(text, vars) {
    if (!vars) return String(text);
    return String(text).replace(/\{([a-z0-9_-]+)\}/gi, function (m, k) {
      return own(vars, k) && vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m;
    });
  }

  /* Список элементов пагинации: числа и 'gap' (многоточие) — окно соседей вокруг текущей страницы. */
  function pageItems(cur, total, sib) {
    sib = sib === undefined ? 1 : sib;
    cur = Math.max(1, Math.min(total, cur));
    function range(a, b) { var out = []; for (var i = a; i <= b; i++) out.push(i); return out; }
    if (total <= sib * 2 + 5) return range(1, total);
    var size = sib * 2 + 1;
    var start = Math.max(2, Math.min(cur - sib, total - 1 - (size - 1)));
    var end = start + size - 1;
    var leadGap = start > 3;
    var tailGap = end < total - 2;
    if (!leadGap) start = 2;
    if (!tailGap) end = total - 1;
    var out = [1];
    if (leadGap) out.push('gap');
    for (var i = start; i <= end; i++) {
      if (i > 1 && i < total) out.push(i);
    }
    if (tailGap) out.push('gap');
    out.push(total);
    return out;
  }

  function decimalsOf(n) {
    var s = String(n);
    var i = s.indexOf('.');
    return i === -1 ? 0 : s.length - i - 1;
  }

  /* Шаг ползунка: зажим в [min,max], привязка к шагу, округление по точности шага/min. */
  function snapValue(v, min, max, step) {
    if (!(max > min)) max = min + 100;
    if (!(step > 0)) step = 1;
    v = Math.max(min, Math.min(max, v));
    var k = Math.round((v - min) / step);
    var pow = Math.pow(10, Math.max(decimalsOf(step), decimalsOf(min)) + 2);
    return Math.round((min + k * step) * pow) / pow;
  }

  /* Размер файла: units = { b, kb, mb } (строки из UIKit.locale) → '500 Б' / '1,5 КБ' / '2,4 МБ'. */
  function formatSize(bytes, units) {
    bytes = Number(bytes) || 0;
    units = units || {};
    if (bytes < 1024) return bytes + ' ' + (units.b || 'B');
    if (bytes < 1048576) return (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0).replace('.', ',') + ' ' + (units.kb || 'KB');
    return (bytes / 1048576).toFixed(1).replace('.', ',') + ' ' + (units.mb || 'MB');
  }

  /* Даты: ISO (YYYY-MM-DD) ↔ Date (локальная полночь), без времени и зон. */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function toISODate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseISODate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    var date = new Date(y, mo - 1, d);
    if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
    return date;
  }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }

  /* Поиск по компонентам витрины: нормализация и совпадение (короткие запросы ≤3 — только с начала слова). */
  function normalizeSearch(s) {
    return String(s === null || s === undefined ? '' : s).toLowerCase().replace(/\u0451/g, '\u0435').replace(/\s+/g, ' ').trim();
  }
  function matchesQuery(hay, q) {
    if (!q) return true;
    if (hay.indexOf(q) === -1) return false;
    if (q.length >= 4) return true;
    var escQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('(^|[^\\p{L}\\p{N}])' + escQ, 'u').test(hay);
  }

  Object.assign(util, {
    interpolate: interpolate,
    pageItems: pageItems,
    snapValue: snapValue,
    formatSize: formatSize,
    pad2: pad2,
    toISODate: toISODate,
    parseISODate: parseISODate,
    addDays: addDays,
    daysInMonth: daysInMonth,
    normalizeSearch: normalizeSearch,
    matchesQuery: matchesQuery
  });
})();
