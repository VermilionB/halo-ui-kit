/*! ui-kit v1.0.0 | built 2026-12-26 | zero-dependency vanilla UI library */

/* ── src/core/pure.js ────────────────────────────────────────── */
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

/* ── src/core/core.js ────────────────────────────────────────── */
/* ==========================================================================
   ui-kit · core
   Неймспейс UIKit: реестр компонентов, авто-монтирование, единый тикер,
   темы/акценты, утилиты движения и цвета. Zero-dependency, IIFE.
   ========================================================================== */
(function () {
  'use strict';

  var VERSION = '1.0.0';
  var STORE_THEME = 'ui-kit:theme';
  var STORE_ACCENT = 'ui-kit:accent';
  var THEMES = ['dark', 'light'];
  var ACCENTS = ['violet', 'mint', 'mono'];

  var UIKit = (window.UIKit = window.UIKit || {});
  var root = document.documentElement;

  /* ── Утилиты: математика и движение ─────────────────────────────────── */
  function clamp(v, a, b) {
    a = a === undefined ? 0 : a;
    b = b === undefined ? 1 : b;
    return Math.max(a, Math.min(b, v));
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function easeOut(t) { return 1 - Math.pow(1 - clamp(t), 3); }
  function easeOutQuart(t) { return 1 - Math.pow(1 - clamp(t), 4); }
  function easeOutQuint(t) { return 1 - Math.pow(1 - clamp(t), 5); }
  function easeInOut(t) {
    t = clamp(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function easeInOutQuint(t) {
    t = clamp(t);
    return t < 0.5 ? 16 * Math.pow(t, 5) : 1 - Math.pow(-2 * t + 2, 5) / 2;
  }
  /* Пружина: ступенчатый отклик 0→1 (как в Liquid Button) */
  function spring(x, w, z) {
    w = w === undefined ? 13 : w;
    z = z === undefined ? 0.55 : z;
    if (x <= 0) return 0;
    var wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * x) * (Math.cos(wd * x) + (z * w / wd) * Math.sin(wd * x));
  }
  /* Пружина: импульс (затухающий «дзынь») */
  function kick(x, w, z) {
    w = w === undefined ? 18 : w;
    z = z === undefined ? 0.3 : z;
    return x <= 0 ? 0 : Math.exp(-z * w * x) * Math.sin(w * Math.sqrt(1 - z * z) * x);
  }

  var uidSeq = 0;
  function uid(prefix) { return (prefix || 'ui') + '-' + (++uidSeq).toString(36); }

  /* Одноразовый кадр: возвращает функцию отмены. Для разовых задач (пересчёт позиции и т.п.),
     постоянные циклы — только через ticker. */
  function rafOnce(fn) {
    var id = requestAnimationFrame(function (ts) { fn(ts); });
    return function () { cancelAnimationFrame(id); };
  }

  /* ── События ────────────────────────────────────────────────────────── */
  function emit(target, type, detail, opts) {
    var ev = new CustomEvent(type, {
      bubbles: true,
      cancelable: !!(opts && opts.cancelable),
      detail: detail
    });
    target.dispatchEvent(ev);
    return !ev.defaultPrevented;
  }
  function on(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    return function () { target.removeEventListener(type, handler, options); };
  }

  /* ── Локализация микротекстов (UIKit.locale) ──────────────────────────
     Компоненты регистрируют русские дефолты через define({ 'key': '…' }),
     приложение переопределяет их до монтирования: set({ 'key': '…' }).
     Плейсхолдеры — {name}; get(key, vars) / t(key, vars) возвращают строку.
     set(null) / reset() снимают переопределения (возврат к дефолтам). */
  var localeDefaults = Object.create(null);
  var localeOverrides = Object.create(null);
  function localeOwn(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }
  /* Интерполяция {name} — чистая функция в core/pure.js (UIKit.util.interpolate, тесты в tests/pure.test.mjs) */
  function localeFill(text, vars) {
    if (UIKit.util && typeof UIKit.util.interpolate === 'function') return UIKit.util.interpolate(text, vars);
    return String(text);
  }
  var locale = {
    define: function (map) {
      if (!map || typeof map !== 'object') return locale;
      Object.keys(map).forEach(function (k) {
        if (map[k] !== null && map[k] !== undefined) localeDefaults[k] = String(map[k]);
      });
      return locale;
    },
    set: function (map) {
      if (map === null || map === undefined) return locale.reset();
      if (typeof map !== 'object') return locale;
      Object.keys(map).forEach(function (k) {
        if (map[k] === null || map[k] === undefined) delete localeOverrides[k];
        else localeOverrides[k] = String(map[k]);
      });
      return locale;
    },
    reset: function () {
      Object.keys(localeOverrides).forEach(function (k) { delete localeOverrides[k]; });
      return locale;
    },
    get: function (key, vars) {
      if (key === undefined || key === null) {
        var all = {};
        Object.keys(localeDefaults).forEach(function (k) { all[k] = localeDefaults[k]; });
        Object.keys(localeOverrides).forEach(function (k) { all[k] = localeOverrides[k]; });
        return all;
      }
      var raw = localeOwn(localeOverrides, key) ? localeOverrides[key]
        : (localeOwn(localeDefaults, key) ? localeDefaults[key] : String(key));
      return localeFill(raw, vars);
    },
    t: function (key, vars) { return locale.get(key, vars); }
  };
  UIKit.locale = locale;

  /* ── Цвет: резолв токена в rgb через пробный элемент ────────────────── */
  function parseColor(str) {
    if (!str) return null;
    str = String(str).trim();
    var m = str.match(/^rgba?\(([^)]+)\)$/i);
    if (m) {
      var p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
      if (p.length < 3 || p.some(isNaN)) return null;
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 && !isNaN(p[3]) ? p[3] : 1 };
    }
    m = str.match(/^color\(srgb\s+([^)]+)\)$/i);
    if (m) {
      var q = m[1].split(/[\s\/]+/).filter(Boolean).map(parseFloat);
      if (q.length < 3 || q.some(isNaN)) return null;
      return { r: q[0] * 255, g: q[1] * 255, b: q[2] * 255, a: q.length > 3 && !isNaN(q[3]) ? q[3] : 1 };
    }
    return null;
  }
  /* resolveColor('--ui-accent' | 'rgba(…)' | '#fff', el) → {r,g,b,a} */
  function resolveColor(value, el) {
    var probe = document.createElement('span');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;visibility:hidden;';
    probe.style.color = /^--/.test(value) ? 'var(' + value + ')' : value;
    var host = el || document.body || root;
    host.appendChild(probe);
    var resolved = getComputedStyle(probe).color;
    probe.remove();
    return parseColor(resolved);
  }
  function rgba(c, alpha) {
    if (!c) return 'rgba(0,0,0,0)';
    var a = alpha === undefined ? c.a : alpha * c.a;
    return 'rgba(' + Math.round(c.r) + ',' + Math.round(c.g) + ',' + Math.round(c.b) + ',' + (+a.toFixed(4)) + ')';
  }

  /* ── Единый тикер (один rAF на весь кит) ────────────────────────────── */
  var ticker = (function () {
    var subs = new Set();
    var raf = 0;
    var last = 0;
    function loop(ts) {
      raf = 0;
      var dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
      last = ts;
      Array.from(subs).forEach(function (fn) {
        if (!subs.has(fn)) return;
        try { fn(dt, ts); } catch (e) { console.error('[ui-kit] ticker:', e); subs.delete(fn); }
      });
      if (subs.size && !document.hidden) raf = requestAnimationFrame(loop);
    }
    function start() {
      if (raf || document.hidden || !subs.size) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
    return {
      add: function (fn) { subs.add(fn); start(); return function () { subs.delete(fn); }; },
      remove: function (fn) { subs.delete(fn); },
      start: start,
      get size() { return subs.size; }
    };
  })();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) ticker.start(); });

  /* ── Видимость элемента (IntersectionObserver) ──────────────────────── */
  function visible(el, onChange, opts) {
    opts = opts || {};
    var now = false;
    var io = new IntersectionObserver(function (entries) {
      var v = entries[0].isIntersecting;
      if (v === now) return;
      now = v;
      onChange(v);
    }, { threshold: opts.threshold === undefined ? 0.05 : opts.threshold, rootMargin: opts.rootMargin || '0px' });
    io.observe(el);
    return function () { io.disconnect(); };
  }

  /* ── Motion ─────────────────────────────────────────────────────────── */
  var motionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  /* Пресеты пружин из signature-языка (SPEC 4.5) */
  var SPRINGS = {
    soft: { w: 11, z: 0.62 },
    base: { w: 13, z: 0.55 },
    snappy: { w: 16, z: 0.5 },
    tight: { w: 18, z: 0.42 },
    wobble: { w: 18, z: 0.3 }
  };
  function springPreset(preset) {
    return typeof preset === 'string' ? (SPRINGS[preset] || SPRINGS.base) : (preset || SPRINGS.base);
  }
  var motion = {
    get reduced() { return motionMQ.matches; },
    onChange: function (cb) {
      var fn = function () { cb(motionMQ.matches); };
      motionMQ.addEventListener('change', fn);
      return function () { motionMQ.removeEventListener('change', fn); };
    },
    springs: SPRINGS,
    /* ступенчатый пружинный отклик 0→1: motion.spring(t, 'snappy') */
    spring: function (x, preset) {
      var p = springPreset(preset);
      return spring(x, p.w, p.z);
    },
    /* импульсный кик: motion.kick(t, 'wobble') */
    kick: function (x, preset) {
      var p = springPreset(preset || 'wobble');
      return kick(x, p.w, p.z);
    },
    /* FPS-независимое сглаживание следования: follow(current, target, dt, k) */
    follow: function (current, target, dt, k) {
      k = k === undefined ? 10 : k;
      return current + (target - current) * (1 - Math.exp(-dt * k));
    }
  };
  if (motionMQ.addEventListener) {
    motionMQ.addEventListener('change', function () {
      emit(document, 'ui:motionchange', { reduced: motionMQ.matches });
    });
  }

  /* ── Хранилище ──────────────────────────────────────────────────────── */
  function storeGet(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } }
  function storeSet(key, val) {
    try { if (val === null || val === undefined || val === '') window.localStorage.removeItem(key); else window.localStorage.setItem(key, val); } catch (e) { /* noop */ }
  }

  /* ── Темы и акценты ─────────────────────────────────────────────────── */
  var systemLight = window.matchMedia('(prefers-color-scheme: light)');

  function themeState(target) {
    var el = target || root;
    var theme = el.getAttribute('data-ui-theme') || 'auto';
    var accent = el.getAttribute('data-ui-accent') || 'violet';
    var resolved = theme === 'auto' ? (systemLight.matches ? 'light' : 'dark') : theme;
    return { theme: theme, accent: accent, resolved: resolved };
  }
  function emitTheme(target) {
    var el = target || root;
    var state = themeState(el);
    if (el !== document) emit(el, 'ui:themechange', state);
    else emit(document, 'ui:themechange', state);
    if (el !== document) emit(el, 'ui:accentchange', { accent: state.accent });
  }

  var theme = {
    get: function () { return themeState(root).theme; },
    resolved: function () { return themeState(root).resolved; },
    set: function (value, opts) {
      if (['auto'].concat(THEMES).indexOf(value) === -1) return;
      if (value === 'auto') root.removeAttribute('data-ui-theme');
      else root.setAttribute('data-ui-theme', value);
      if (!opts || opts.persist !== false) storeSet(STORE_THEME, value === 'auto' ? '' : value);
      emitTheme(root);
    },
    toggle: function (target) {
      if (target && target !== root) {
        var cur = themeState(target).resolved;
        target.setAttribute('data-ui-theme', cur === 'dark' ? 'light' : 'dark');
        emitTheme(target);
        return target.getAttribute('data-ui-theme');
      }
      var next = themeState(root).resolved === 'dark' ? 'light' : 'dark';
      theme.set(next);
      return next;
    }
  };

  /* ── Пользовательские акценты: UIKit.accent.define(name, { light, dark } | { accent, ... }) ──
     Токены пишутся в <style data-ui-accent-defs> как [data-ui-accent="name"]{ --ui-accent… };
     для пары light/dark недостающие hover/active/contrast/soft/softer/glow выводятся автоматически. */
  var customAccents = {};
  var accentStyleEl = null;
  /* Сохранённый пользовательский акцент, который ещё не зарегистрирован (define) на момент boot:
     запоминаем и применяем сразу при регистрации — даже если на <html> статически стоит акцент по умолчанию */
  var pendingStoredAccent = '';
  function parseHexColor(hex) {
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    var h = m[1].length === 3 ? m[1].replace(/(.)/g, '$1$1') : m[1];
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  }
  function autoContrast(hex) {
    var c = parseHexColor(hex);
    if (!c) return '#ffffff';
    function ch(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    function lum(col) { return 0.2126 * ch(col.r) + 0.7152 * ch(col.g) + 0.0722 * ch(col.b); }
    function ratio(a, b) { return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
    var L = lum(c);
    var w = ratio(L, 1);                 /* белый текст */
    var d = ratio(L, lum(parseHexColor('#0b0818'))); /* тёмный фирменный текст */
    if (d >= 4.5 && d >= w) return '#0b0818';
    if (w >= 4.5) return '#ffffff';
    /* редкая середина: ни #0b0818, ни белый не дают 4.5 — берём максимальный контраст (белый/чёрный) */
    return ratio(L, 1) >= ratio(L, 0) ? '#ffffff' : '#000000';
  }
  function mixColor(a, pct, b) { return 'color-mix(in srgb, ' + a + ' ' + pct + '%, ' + b + ')'; }
  function accentOptions() { return ACCENTS.concat(Object.keys(customAccents)); }
  function buildAccentCss(t) {
    if (!t || typeof t !== 'object') return '';
    var d = {};
    if (t.light && t.dark) {
      var L = t.light, D = t.dark;
      d['--ui-accent'] = 'light-dark(' + L + ', ' + D + ')';
      d['--ui-accent-hover'] = t.hover || 'light-dark(' + mixColor(L, 86, 'black') + ', ' + mixColor(D, 86, 'white') + ')';
      d['--ui-accent-active'] = t.active || 'light-dark(' + mixColor(L, 74, 'black') + ', ' + mixColor(D, 74, 'white') + ')';
      d['--ui-accent-contrast'] = t.contrast || 'light-dark(' + autoContrast(L) + ', ' + autoContrast(D) + ')';
      d['--ui-accent-soft'] = t.soft || 'light-dark(' + mixColor(L, 12, 'transparent') + ', ' + mixColor(D, 16, 'transparent') + ')';
      d['--ui-accent-softer'] = t.softer || 'light-dark(' + mixColor(L, 6, 'transparent') + ', ' + mixColor(D, 8, 'transparent') + ')';
      d['--ui-accent-glow'] = t.glow || 'light-dark(' + mixColor(L, 26, 'transparent') + ', ' + mixColor(D, 40, 'transparent') + ')';
    } else if (t.accent) {
      d['--ui-accent'] = t.accent;
      d['--ui-accent-hover'] = t.hover || 'color-mix(in srgb, var(--ui-accent) 86%, var(--ui-text))';
      d['--ui-accent-active'] = t.active || 'color-mix(in srgb, var(--ui-accent) 74%, var(--ui-text))';
      d['--ui-accent-contrast'] = t.contrast || autoContrast(t.accent);
      d['--ui-accent-soft'] = t.soft || 'color-mix(in srgb, var(--ui-accent) 14%, transparent)';
      d['--ui-accent-softer'] = t.softer || 'color-mix(in srgb, var(--ui-accent) 7%, transparent)';
      d['--ui-accent-glow'] = t.glow || 'color-mix(in srgb, var(--ui-accent) 30%, transparent)';
    } else return '';
    return Object.keys(d).map(function (k) { return k + ':' + d[k]; }).join(';');
  }
  function renderAccentStyles() {
    if (!accentStyleEl) {
      accentStyleEl = document.createElement('style');
      accentStyleEl.setAttribute('data-ui-accent-defs', '');
      (document.head || document.documentElement).appendChild(accentStyleEl);
    }
    accentStyleEl.textContent = Object.keys(customAccents).map(function (n) {
      return '[data-ui-accent="' + n + '"]{' + customAccents[n] + '}';
    }).join('\n');
  }

  var accent = {
    get options() { return accentOptions(); },
    get: function () { return themeState(root).accent; },
    set: function (value, opts) {
      if (accentOptions().indexOf(value) === -1) return;
      pendingStoredAccent = '';
      if (value === 'violet') root.removeAttribute('data-ui-accent');
      else root.setAttribute('data-ui-accent', value);
      if (!opts || opts.persist !== false) storeSet(STORE_ACCENT, value === 'violet' ? '' : value);
      emitTheme(root);
    },
    /* Регистрирует пользовательский акцент (не из встроенных violet/mint/mono).
       { light: '#..', dark: '#..' } — авто-вывод остальных токенов; либо { accent, hover, active, contrast, soft, softer, glow }. */
    define: function (name, tokens) {
      if (typeof name !== 'string' || !/^[a-z0-9][a-z0-9_-]*$/i.test(name) || ACCENTS.indexOf(name) !== -1) {
        console.error('[ui-kit] accent.define: invalid or reserved name (violet/mint/mono are built-in):', name);
        return accent;
      }
      var css = buildAccentCss(tokens);
      if (!css) {
        console.error('[ui-kit] accent.define: expected { light, dark } or { accent, ... }');
        return accent;
      }
      customAccents[name] = css;
      renderAccentStyles();
      /* Сохранённый акцент мог быть восстановлен до регистрации пользовательского — применяем сейчас.
         Статический data-ui-accent на <html> («violet» по умолчанию) не должен мешать: выбор пользователя важнее. */
      if (storeGet(STORE_ACCENT) === name && (pendingStoredAccent === name || !root.hasAttribute('data-ui-accent'))) {
        pendingStoredAccent = '';
        root.setAttribute('data-ui-accent', name);
        emitTheme(root);
      }
      return accent;
    },
    undefine: function (name) {
      if (!customAccents[name]) return accent;
      delete customAccents[name];
      renderAccentStyles();
      if (root.getAttribute('data-ui-accent') === name) accent.set('violet');
      return accent;
    }
  };

  if (systemLight.addEventListener) {
    systemLight.addEventListener('change', function () {
      if (!root.hasAttribute('data-ui-theme')) emitTheme(root);
    });
  }

  /* Восстановление сохранённых темы/акцента при загрузке ядра */
  (function restoreStored() {
    var t = storeGet(STORE_THEME);
    if (THEMES.indexOf(t) !== -1) root.setAttribute('data-ui-theme', t);
    var a = storeGet(STORE_ACCENT);
    if (a === 'violet') root.removeAttribute('data-ui-accent');
    else if (ACCENTS.indexOf(a) !== -1) root.setAttribute('data-ui-accent', a);
    else if (a) pendingStoredAccent = a;
  })();

  /* ── Реестр компонентов ─────────────────────────────────────────────── */
  var registry = new Map();
  var booted = false;

  function mountedList(el) {
    var raw = el.getAttribute('data-ui-mounted');
    return raw ? raw.split(/\s+/).filter(Boolean) : [];
  }
  function addMounted(el, name) {
    var list = mountedList(el);
    if (list.indexOf(name) === -1) { list.push(name); el.setAttribute('data-ui-mounted', list.join(' ')); }
  }
  function removeMounted(el, name) {
    var list = mountedList(el).filter(function (n) { return n !== name; });
    if (list.length) el.setAttribute('data-ui-mounted', list.join(' '));
    else el.removeAttribute('data-ui-mounted');
  }

  function mountOne(el, name, def) {
    if (!el || el.nodeType !== 1) return null;
    if (!el.__ui) el.__ui = {};
    if (el.__ui[name]) return el.__ui[name];

    var ctrl = new AbortController();
    var cleanups = [];
    var ctx = {
      name: name,
      el: el,
      signal: ctrl.signal,
      uid: function (part) { return uid(part || name); },
      on: function (target, type, fn, options) {
        target.addEventListener(type, fn, Object.assign({ signal: ctrl.signal }, options || {}));
      },
      own: function (fn) { if (typeof fn === 'function') cleanups.push(fn); },
      raf: function (fn) {
        var cancel = rafOnce(fn);
        cleanups.push(cancel);
        return cancel;
      },
      emit: function (action, detail, opts) { return emit(el, 'ui:' + name + ':' + action, detail, opts); },
      ticker: ticker,
      visible: function (cb, opts) {
        var stop = visible(el, cb, opts);
        if (cleanups) cleanups.push(stop);
        return stop;
      },
      color: function (token) { return resolveColor(token, el); },
      reduced: function () { return motion.reduced; },
      $: function (sel) { return el.querySelector(sel); },
      $$: function (sel) { return Array.prototype.slice.call(el.querySelectorAll(sel)); }
    };

    var api;
    try {
      api = def.create(el, ctx) || {};
    } catch (e) {
      console.error('[ui-kit] ' + name + ': mount error', e);
      ctrl.abort();
      return null;
    }

    var inst = { name: name, el: el, api: api };
    inst.destroy = function () {
      if (!el.__ui || el.__ui[name] !== inst) return;
      try { if (typeof api.destroy === 'function') api.destroy(); }
      catch (e) { console.error('[ui-kit] ' + name + ': destroy error', e); }
      cleanups.splice(0).forEach(function (fn) {
        try { fn(); } catch (e) { console.error('[ui-kit] ' + name + ': cleanup', e); }
      });
      ctrl.abort();
      delete el.__ui[name];
      if (!Object.keys(el.__ui).length) delete el.__ui;
      removeMounted(el, name);
      emit(el, 'ui:' + name + ':destroy', {});
    };

    el.__ui[name] = inst;
    addMounted(el, name);
    emit(el, 'ui:' + name + ':mount', { api: api });
    return inst;
  }

  function scan(rootNode, onlyName, onlyDef) {
    if (!rootNode) return;
    var pairs = onlyName ? [[onlyName, onlyDef]] : Array.from(registry.entries());
    pairs.forEach(function (pair) {
      var name = pair[0], def = pair[1];
      var sel = def.selector || '[data-ui-' + name + ']';
      try {
        if (rootNode.nodeType === 1 && rootNode.matches(sel)) mountOne(rootNode, name, def);
        if (rootNode.querySelectorAll) {
          Array.prototype.forEach.call(rootNode.querySelectorAll(sel), function (el) { mountOne(el, name, def); });
        }
      } catch (e) { console.error('[ui-kit] ' + name + ': scan error', e); }
    });
  }

  function destroyTree(node) {
    if (!node || node.nodeType !== 1) return;
    var visit = function (el) {
      if (el.__ui) Object.keys(el.__ui).forEach(function (name) { try { el.__ui[name].destroy(); } catch (e) { /* noop */ } });
    };
    visit(node);
    if (node.querySelectorAll) Array.prototype.forEach.call(node.querySelectorAll('*'), visit);
  }

  var removedQueue = [];
  var removedScheduled = false;
  function queueRemoved(node) {
    if (node.nodeType !== 1) return;
    removedQueue.push(node);
    if (removedScheduled) return;
    removedScheduled = true;
    queueMicrotask(function () {
      removedScheduled = false;
      var nodes = removedQueue.splice(0);
      nodes.forEach(function (n) { if (!n.isConnected) destroyTree(n); });
    });
  }

  function boot() {
    if (booted) return;
    booted = true;
    /* Наблюдатель подключается ДО первого сканирования: компоненты, которые при монтировании
       сами создают разметку с вложенными компонентами (например, Pricing → карточки с Odometer
       и Reveal), будут до-сканированы в микрозадаче после boot. */
    var mo = new MutationObserver(function (records) {
      records.forEach(function (rec) {
        /* узел могли добавить и убрать до микрозадачи — отсоединённые не монтируем */
        rec.addedNodes.forEach(function (n) { if (n.nodeType === 1 && n.isConnected) scan(n); });
        rec.removedNodes.forEach(queueRemoved);
      });
    });
    mo.observe(root, { childList: true, subtree: true });
    UIKit._observer = mo;
    scan(document);
  }

  UIKit.define = function (name, def) {
    if (!name || !def || typeof def.create !== 'function') {
      console.error('[ui-kit] define: name and create(root, ctx) are required');
      return;
    }
    registry.set(name, def);
    if (booted) scan(document, name, def);
  };

  UIKit.mount = function (el) { scan(el || document); return el; };
  UIKit.destroy = function (el) { destroyTree(el); return el; };
  UIKit.get = function (el, name) {
    if (!el || !el.__ui) return name ? null : {};
    if (name) return el.__ui[name] ? el.__ui[name].api : null;
    var out = {};
    Object.keys(el.__ui).forEach(function (k) { out[k] = el.__ui[k].api; });
    return out;
  };
  UIKit.has = function (el, name) { return !!(el && el.__ui && el.__ui[name]); };
  UIKit.components = function () { return Array.from(registry.keys()); };
  UIKit.ready = function (fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  };

  UIKit.version = VERSION;
  UIKit.util = Object.assign(UIKit.util || {}, {
    clamp: clamp, lerp: lerp, seg: seg,
    easeOut: easeOut, easeOutQuart: easeOutQuart, easeOutQuint: easeOutQuint,
    easeInOut: easeInOut, easeInOutQuint: easeInOutQuint,
    spring: spring, kick: kick
  });
  UIKit.uid = uid;
  UIKit.raf = rafOnce;
  UIKit.emit = emit;
  UIKit.on = on;
  UIKit.color = resolveColor;
  UIKit.rgba = rgba;
  UIKit.parseColor = parseColor;
  UIKit.ticker = ticker;
  UIKit.visible = visible;
  UIKit.motion = motion;
  UIKit.theme = theme;
  UIKit.accent = accent;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();

/* ── src/core/overlays.js ────────────────────────────────────── */
/* ui-kit · overlays — общие примитивы для оверлеев (Modal, Drawer, Popover, Tooltip, Confirm).
   UIKit.overlays → { focusables, trapFocus, lockScroll, unlockScroll, inertBackground, onOutside, place, focus, isVisible }.
   Focus trap возвращает фокус на элемент-инициатор; блокировка прокрутки ref-counted
   (несколько оверлеев сразу); inertBackground делает фон inert (только верхний слой активен,
   вложенные слои и порталы/toast исключены); place() позиционирует fixed-слой у опорного элемента. */
(function () {
  'use strict';

  var FOCUSABLE = 'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, summary, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest('[hidden]')) return false;
    var cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') return false;
    return el.getClientRects().length > 0;
  }

  function focusables(root) {
    if (!root) return [];
    return Array.prototype.filter.call(root.querySelectorAll(FOCUSABLE), function (el) {
      return !el.disabled && el.tabIndex !== -1 && isVisible(el);
    });
  }

  function focusEl(el) {
    if (!el || typeof el.focus !== 'function') return;
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) { /* noop */ } }
  }

  /* Ловушка фокуса: Tab/Shift+Tab ходят по кругу, фокус извне возвращается внутрь.
     release(restore=true) снимает ловушку и возвращает фокус на прежний элемент. */
  function trapFocus(container, opts) {
    opts = opts || {};
    var prev = opts.returnTo !== undefined ? opts.returnTo : document.activeElement;
    var released = false;

    function list() { return focusables(container); }
    function initial() {
      if (opts.initial) {
        var t = typeof opts.initial === 'function' ? opts.initial() : opts.initial;
        if (t && t.focus) return t;
      }
      var auto = container.querySelector('[autofocus]');
      if (auto && isVisible(auto)) return auto;
      return list()[0] || container;
    }
    function onKey(e) {
      if (e.key !== 'Tab') return;
      var items = list();
      if (!items.length) { e.preventDefault(); focusEl(container); return; }
      var first = items[0], last = items[items.length - 1];
      var active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || active === container || !container.contains(active)) { e.preventDefault(); focusEl(last); }
      } else if (active === last || !container.contains(active)) {
        e.preventDefault();
        focusEl(first);
      }
    }
    function onFocusIn(e) {
      if (released || container.contains(e.target)) return;
      var items = list();
      focusEl(items[0] || container);
    }
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('focusin', onFocusIn, true);
    focusEl(initial());
    return function release(restore) {
      if (released) return;
      released = true;
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('focusin', onFocusIn, true);
      if (restore !== false) focusEl(prev);
    };
  }

  /* Блокировка прокрутки страницы (счётчик ссылок) */
  var lockCount = 0;
  var saved = null;
  function lockScroll() {
    if (lockCount++ > 0) return;
    var de = document.documentElement;
    var sw = Math.max(0, window.innerWidth - de.clientWidth);
    saved = { overflow: de.style.overflow, paddingRight: de.style.paddingRight };
    de.style.overflow = 'hidden';
    if (sw) de.style.paddingRight = sw + 'px';
  }
  function unlockScroll() {
    if (lockCount === 0) return;
    if (--lockCount > 0) return;
    var de = document.documentElement;
    de.style.overflow = saved ? saved.overflow : '';
    de.style.paddingRight = saved ? saved.paddingRight : '';
    saved = null;
  }

  /* ── Inert-фон модальных слоёв ───────────────────────────────────────
     Активен только верхний слой (стек слоёв): всё вне его ветки до body
     получает inert; при закрытии верхнего слоя разметка пересчитывается
     для предыдущего. Возвращает идемпотентную функцию release().
     Не трогаем: SCRIPT/STYLE/LINK/TEMPLATE/NOSCRIPT, toast-регион, backdrop
     Sidebar, скрытые узлы (порталы Select/Popover/Dropdown/Tooltip/другие
     оверлеи откроются позже и сами станут слоем) и исходный inert хоста. */
  var inertLayers = [];
  var inertMarked = new Set();
  var inertOrigin = new WeakMap();

  function inertSkip(el) {
    var tag = el.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'TEMPLATE' || tag === 'NOSCRIPT') return true;
    if (el.hidden) return true;
    var cl = el.classList;
    return !!cl && (cl.contains('ui-toast-region') || cl.contains('ui-sidebar__backdrop'));
  }

  function collectOutside(exceptEl, set) {
    if (!exceptEl || !exceptEl.isConnected) {
      Array.prototype.forEach.call(document.body.children, function (n) {
        if (!inertSkip(n)) set.add(n);
      });
      return;
    }
    var child = exceptEl;
    var parent = child.parentElement;
    while (parent && parent !== document.documentElement) {
      Array.prototype.forEach.call(parent.children, function (sib) {
        if (sib !== child && !inertSkip(sib)) set.add(sib);
      });
      if (parent === document.body) break;
      child = parent;
      parent = parent.parentElement;
    }
  }

  function recomputeInert() {
    var next = new Set();
    var top = inertLayers[inertLayers.length - 1];
    if (top) collectOutside(top.except, next);
    inertMarked.forEach(function (el) {
      if (next.has(el)) return;
      var had = inertOrigin.get(el);
      inertOrigin.delete(el);
      if (!had) el.removeAttribute('inert');
    });
    next.forEach(function (el) {
      if (inertMarked.has(el)) return;
      inertOrigin.set(el, el.hasAttribute('inert'));
      if (!el.hasAttribute('inert')) el.setAttribute('inert', '');
    });
    inertMarked = next;
  }

  function inertBackground(exceptEl) {
    var layer = { except: exceptEl || null };
    inertLayers.push(layer);
    recomputeInert();
    var released = false;
    return function releaseInert() {
      if (released) return;
      released = true;
      var i = inertLayers.indexOf(layer);
      if (i !== -1) inertLayers.splice(i, 1);
      recomputeInert();
    };
  }

  /* Клик вне элемента (pointerdown в capture). opts.ignore — массив элементов-исключений */
  function onOutside(el, handler, opts) {
    opts = opts || {};
    function onDown(e) {
      if (!el.isConnected || el.contains(e.target)) return;
      var ignore = opts.ignore || [];
      for (var i = 0; i < ignore.length; i++) {
        var n = ignore[i];
        if (n && ((n.contains && n.contains(e.target)) || n === e.target)) return;
      }
      handler(e);
    }
    document.addEventListener('pointerdown', onDown, true);
    return function () { document.removeEventListener('pointerdown', onDown, true); };
  }

  /* Позиционирование fixed-слоя относительно якоря: side (bottom|top|left|right), align (start|end|center).
     RTL: align="start|end" трактуется логически — start = inline-start (в RTL это правый край якоря), end = inline-end;
     направление берётся у якоря (портал может жить в body вне rtl-поддерева), а самому слою выставляется тот же dir.
     style.right/bottom сбрасываются в auto, чтобы logical inset-inline-start из CSS не конфликтовал с left/top. */
  function place(floating, anchor, opts) {
    opts = opts || {};
    var gap = opts.gap === undefined ? 8 : opts.gap;
    var side = opts.side || 'bottom';
    var align = opts.align || 'start';
    var ar = anchor.getBoundingClientRect();
    var fw = floating.offsetWidth, fh = floating.offsetHeight;
    var vw = window.innerWidth, vh = window.innerHeight;
    var pad = 8;
    var rtl = false;
    try {
      var acs = getComputedStyle(anchor);
      rtl = acs.direction === 'rtl';
      var dir = rtl ? 'rtl' : 'ltr';
      if (floating.getAttribute('dir') !== dir) floating.setAttribute('dir', dir);
    } catch (e) { rtl = false; }
    if (side === 'bottom' && ar.bottom + gap + fh > vh - pad && ar.top - gap - fh > pad) side = 'top';
    else if (side === 'top' && ar.top - gap - fh < pad && ar.bottom + gap + fh < vh - pad) side = 'bottom';
    else if (side === 'right' && ar.right + gap + fw > vw - pad && ar.left - gap - fw > pad) side = 'left';
    else if (side === 'left' && ar.left - gap - fw < pad && ar.right + gap + fw < vw - pad) side = 'right';
    var x, y;
    if (side === 'bottom' || side === 'top') {
      y = side === 'bottom' ? ar.bottom + gap : ar.top - gap - fh;
      var a = align;
      if (rtl) { if (a === 'start') a = 'end'; else if (a === 'end') a = 'start'; }
      if (a === 'end') x = ar.right - fw;
      else if (a === 'center') x = ar.left + (ar.width - fw) / 2;
      else x = ar.left;
    } else {
      x = side === 'right' ? ar.right + gap : ar.left - gap - fw;
      if (align === 'end') y = ar.bottom - fh;
      else if (align === 'center') y = ar.top + (ar.height - fh) / 2;
      else y = ar.top;
    }
    x = Math.max(pad, Math.min(x, vw - fw - pad));
    y = Math.max(pad, Math.min(y, vh - fh - pad));
    floating.style.right = 'auto';
    floating.style.bottom = 'auto';
    floating.style.left = Math.round(x) + 'px';
    floating.style.top = Math.round(y) + 'px';
    floating.setAttribute('data-side', side);
    return { side: side, x: x, y: y, rtl: rtl };
  }

  UIKit.overlays = {
    FOCUSABLE: FOCUSABLE,
    focusables: focusables,
    trapFocus: trapFocus,
    lockScroll: lockScroll,
    unlockScroll: unlockScroll,
    get scrollLocks() { return lockCount; },
    inertBackground: inertBackground,
    get inertLayers() { return inertLayers.length; },
    onOutside: onOutside,
    place: place,
    focus: focusEl,
    isVisible: isVisible
  };
})();

/* ── src/primitives/accordion/accordion.js ───────────────────── */
/* ui-kit · Accordion (JS) — один или несколько открытых разделов, клавиатура, плавное раскрытие.
   Разметка: <div class="ui-accordion" data-ui-accordion [data-multiple="true"]>
                <div class="ui-accordion__item" [data-open]>
                  <button type="button" class="ui-accordion__trigger">Вопрос</button>
                  <div class="ui-accordion__panel"><div class="ui-accordion__content"><p>Ответ</p></div></div>
                </div>
              </div>
   Клавиатура: ↑/↓ — соседний заголовок, Home/End — первый/последний, Enter/Space — переключить (нативная кнопка).
   Событие: ui:accordion:change { index, open, openIndexes }. API: UIKit.get(el, 'accordion') → { open(i), close(i), toggle(i), openIndexes }. */
(function () {
  'use strict';

  var CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  UIKit.define('accordion', {
    selector: '[data-ui-accordion]',
    create: function (root, ctx) {
      var single = root.getAttribute('data-multiple') !== 'true';
      var items = ctx.$$('.ui-accordion__item');
      var base = ctx.uid('acc');

      items.forEach(function (item, i) {
        var trigger = item.querySelector('.ui-accordion__trigger');
        var panel = item.querySelector('.ui-accordion__panel');
        if (!trigger || !panel) return;
        if (!trigger.getAttribute('id')) trigger.setAttribute('id', base + '-t' + i);
        if (!panel.getAttribute('id')) panel.setAttribute('id', base + '-p' + i);
        trigger.setAttribute('type', 'button');
        trigger.setAttribute('aria-controls', panel.getAttribute('id'));
        panel.setAttribute('role', 'region');
        panel.setAttribute('aria-labelledby', trigger.getAttribute('id'));
        if (!trigger.querySelector('.ui-accordion__icon')) {
          var ic = document.createElement('span');
          ic.className = 'ui-accordion__icon';
          ic.setAttribute('aria-hidden', 'true');
          ic.innerHTML = CHEVRON;
          trigger.appendChild(ic);
        }
        var initial = item.hasAttribute('data-open') || trigger.getAttribute('aria-expanded') === 'true';
        item.classList.toggle('is-open', initial);
        trigger.setAttribute('aria-expanded', String(initial));
      });

      function triggerOf(item) { return item ? item.querySelector('.ui-accordion__trigger') : null; }
      function isOpen(item) { return !!item && item.classList.contains('is-open'); }
      function indexes() {
        var out = [];
        items.forEach(function (it, idx) { if (isOpen(it)) out.push(idx); });
        return out;
      }
      function setOpen(item, shouldOpen, silent) {
        var idx = items.indexOf(item);
        if (idx === -1) return;
        if (shouldOpen && single) {
          items.forEach(function (other) {
            if (other === item || !isOpen(other)) return;
            other.classList.remove('is-open');
            var ot = triggerOf(other);
            if (ot) ot.setAttribute('aria-expanded', 'false');
          });
        }
        item.classList.toggle('is-open', !!shouldOpen);
        var trigger = triggerOf(item);
        if (trigger) trigger.setAttribute('aria-expanded', String(!!shouldOpen));
        if (!silent) ctx.emit('change', { index: idx, open: !!shouldOpen, openIndexes: indexes() });
      }

      ctx.on(root, 'click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('.ui-accordion__trigger') : null;
        if (!t || !root.contains(t)) return;
        var item = t.closest('.ui-accordion__item');
        setOpen(item, !isOpen(item), false);
      });

      ctx.on(root, 'keydown', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('.ui-accordion__trigger') : null;
        if (!t) return;
        var idx = -1;
        items.forEach(function (it, i) { if (it.contains(t)) idx = i; });
        if (idx === -1) return;
        var next = -1;
        if (e.key === 'ArrowDown') next = (idx + 1) % items.length;
        else if (e.key === 'ArrowUp') next = (idx - 1 + items.length) % items.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = items.length - 1;
        else return;
        e.preventDefault();
        var nt = triggerOf(items[next]);
        if (nt) nt.focus();
      });

      /* Включаем transition после первого кадра, чтобы начальное состояние не анимировалось */
      ctx.raf(function () { root.setAttribute('data-ready', ''); });

      return {
        open: function (i) { setOpen(items[i], true, false); },
        close: function (i) { setOpen(items[i], false, false); },
        toggle: function (i) { setOpen(items[i], !isOpen(items[i]), false); },
        refresh: function () { if (single) { var first = -1; items.forEach(function (it, i) { if (isOpen(it)) { if (first === -1) first = i; else setOpen(it, false, true); } }); } },
        get openIndexes() { return indexes(); }
      };
    }
  });
})();

/* ── src/primitives/calendar/calendar.js ─────────────────────── */
/* ui-kit · Calendar (JS) — выбор даты или диапазона: сетка role="grid", roving tabindex, клавиатура.
   Разметка: <div class="ui-calendar" data-ui-calendar data-value="2026-12-23"
                  data-min="2026-12-01" data-max="2027-01-31" data-locale="ru-RU" data-week-start="1"
                  [data-range] [data-month="2026-12"] [data-today="2026-12-23"]></div>
   Клавиатура: ←/→/↑/↓ — день/неделя, Home/End — края недели, PageUp/PageDown — месяц, Shift+PageUp/Down — год,
               Enter/Space — выбрать (нативная кнопка).
   События: ui:calendar:change { value, values }, ui:calendar:month { year, month }.
   API: UIKit.get(el, 'calendar') → { value, values, month, set(v, { silent }), clear(opts), goMonth(delta, opts), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'calendar.label': 'Календарь',
    'calendar.prev': 'Предыдущий месяц',
    'calendar.next': 'Следующий месяц'
  });

  var PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  var NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

  /* Чистые хелперы дат — UIKit.util (тесты в tests/pure.test.mjs) */
  var pad2 = UIKit.util.pad2;
  function toISO(d) { return UIKit.util.toISODate(d); }
  function parseISO(s) { return UIKit.util.parseISODate(s); }
  function dayStart(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { return UIKit.util.addDays(d, n); }
  function daysInMonth(y, m) { return UIKit.util.daysInMonth(y, m); }
  function compareDates(a, b) { return dayStart(a).getTime() - dayStart(b).getTime(); }
  function sameDay(a, b) { return !!a && !!b && compareDates(a, b) === 0; }
  function monthIndex(y, m) { return y * 12 + m; }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  function safeFormat(locale, opts, date) {
    try { return new Intl.DateTimeFormat(locale, opts).format(date); }
    catch (e) {
      try { return new Intl.DateTimeFormat('ru-RU', opts).format(date); } catch (e2) { return ''; }
    }
  }

  UIKit.define('calendar', {
    selector: '[data-ui-calendar]',
    create: function (root, ctx) {
      var range = root.hasAttribute('data-range');
      var locale = root.getAttribute('data-locale') || 'ru-RU';
      var weekStart = parseInt(root.getAttribute('data-week-start') || '1', 10);
      if (weekStart !== 0 && weekStart !== 6) weekStart = 1;
      var minDate = parseISO(root.getAttribute('data-min'));
      var maxDate = parseISO(root.getAttribute('data-max'));
      if (minDate && maxDate && compareDates(minDate, maxDate) > 0) { var tmp = minDate; minDate = maxDate; maxDate = tmp; }
      var today = parseISO(root.getAttribute('data-today')) || dayStart(new Date());
      var base = ctx.uid('calendar');

      var selected = [];
      var focusDate = null;
      var viewYear = today.getFullYear();
      var viewMonth = today.getMonth();

      function isEnabled(date) {
        if (!date) return false;
        if (minDate && compareDates(date, minDate) < 0) return false;
        if (maxDate && compareDates(date, maxDate) > 0) return false;
        return true;
      }
      function inView(date) { return date.getFullYear() === viewYear && date.getMonth() === viewMonth; }
      function selectedIndex(date) {
        for (var i = 0; i < selected.length; i++) if (sameDay(selected[i], date)) return i;
        return -1;
      }
      function isCellSelected(date) {
        if (!selected.length) return false;
        if (!range) return sameDay(selected[0], date);
        if (selected.length === 1) return sameDay(selected[0], date);
        return compareDates(date, selected[0]) >= 0 && compareDates(date, selected[1]) <= 0;
      }
      function monthBounds() {
        var minIdx = minDate ? monthIndex(minDate.getFullYear(), minDate.getMonth()) : -Infinity;
        var maxIdx = maxDate ? monthIndex(maxDate.getFullYear(), maxDate.getMonth()) : Infinity;
        return { min: minIdx, max: maxIdx };
      }
      function clampViewMonth() {
        var b = monthBounds();
        var idx = monthIndex(viewYear, viewMonth);
        if (idx < b.min) { idx = b.min; }
        if (idx > b.max) { idx = b.max; }
        if (isFinite(idx)) { viewYear = Math.floor(idx / 12); viewMonth = idx % 12; }
      }

      /* ── Каркас ──────────────────────────────────────────────────────── */
      root.textContent = '';
      root.setAttribute('role', 'group');
      var rootLabel = root.getAttribute('aria-label') || root.getAttribute('data-label') || UIKit.locale.t('calendar.label');
      root.setAttribute('aria-label', rootLabel);
      if (range) root.setAttribute('data-range', '');

      var head = document.createElement('div');
      head.className = 'ui-calendar__head';
      var prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'ui-calendar__nav';
      prevBtn.setAttribute('data-calendar-prev', '');
      prevBtn.setAttribute('aria-label', UIKit.locale.t('calendar.prev'));
      prevBtn.innerHTML = PREV;
      var titleEl = document.createElement('div');
      titleEl.className = 'ui-calendar__title';
      titleEl.setAttribute('aria-live', 'polite');
      var nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'ui-calendar__nav';
      nextBtn.setAttribute('data-calendar-next', '');
      nextBtn.setAttribute('aria-label', UIKit.locale.t('calendar.next'));
      nextBtn.innerHTML = NEXT;
      head.appendChild(prevBtn);
      head.appendChild(titleEl);
      head.appendChild(nextBtn);
      root.appendChild(head);

      var table = document.createElement('table');
      table.className = 'ui-calendar__grid';
      table.setAttribute('role', 'grid');
      table.setAttribute('aria-label', rootLabel);
      var thead = document.createElement('thead');
      var headRow = document.createElement('tr');
      headRow.setAttribute('role', 'row');
      var weekLong = [];
      var baseSunday = new Date(2024, 0, 7);
      for (var w = 0; w < 7; w++) {
        var wd = (weekStart + w) % 7;
        weekLong.push(safeFormat(locale, { weekday: 'long' }, addDays(baseSunday, wd)));
        var th = document.createElement('th');
        th.className = 'ui-calendar__weekday';
        th.setAttribute('scope', 'col');
        th.setAttribute('role', 'columnheader');
        var shortName = safeFormat(locale, { weekday: 'short' }, addDays(baseSunday, wd)).replace(/\.$/, '');
        th.setAttribute('abbr', weekLong[w]);
        th.textContent = shortName;
        headRow.appendChild(th);
      }
      thead.appendChild(headRow);
      table.appendChild(thead);
      var tbody = document.createElement('tbody');
      table.appendChild(tbody);
      root.appendChild(table);

      function ensureFocus() {
        if (!focusDate) focusDate = selected[0] || today;
        if (!inView(focusDate) || !isEnabled(focusDate)) {
          var pick = null;
          for (var i = 0; i < selected.length && !pick; i++) if (inView(selected[i]) && isEnabled(selected[i])) pick = selected[i];
          if (!pick && inView(today) && isEnabled(today)) pick = today;
          if (!pick) {
            var dim = daysInMonth(viewYear, viewMonth);
            for (var d = 1; d <= dim; d++) {
              var cand = new Date(viewYear, viewMonth, d);
              if (isEnabled(cand)) { pick = cand; break; }
            }
          }
          focusDate = pick || new Date(viewYear, viewMonth, 1);
        }
      }

      function focusDay(iso) {
        var btn = tbody.querySelector('.ui-calendar__day[data-date="' + iso + '"]');
        if (!btn || btn.disabled) return;
        try { btn.focus({ preventScroll: true }); } catch (e) { try { btn.focus(); } catch (e2) { /* noop */ } }
      }

      function render(opts) {
        opts = opts || {};
        clampViewMonth();
        ensureFocus();
        titleEl.textContent = cap(safeFormat(locale, { month: 'long', year: 'numeric' }, new Date(viewYear, viewMonth, 1)));
        var b = monthBounds();
        var idx = monthIndex(viewYear, viewMonth);
        prevBtn.disabled = idx <= b.min;
        nextBtn.disabled = idx >= b.max;

        tbody.textContent = '';
        var first = new Date(viewYear, viewMonth, 1);
        var offset = (first.getDay() - weekStart + 7) % 7;
        var start = addDays(first, -offset);
        var focusedIso = toISO(focusDate);
        var todayIso = toISO(today);
        var startSel = selected[0] || null;
        var endSel = selected.length > 1 ? selected[1] : null;

        for (var r = 0; r < 6; r++) {
          var tr = document.createElement('tr');
          tr.setAttribute('role', 'row');
          for (var c = 0; c < 7; c++) {
            var date = addDays(start, r * 7 + c);
            var iso = toISO(date);
            var outside = date.getMonth() !== viewMonth || date.getFullYear() !== viewYear;
            var enabled = isEnabled(date);
            var cellSelected = isCellSelected(date);
            var td = document.createElement('td');
            td.className = 'ui-calendar__cell';
            td.setAttribute('role', 'gridcell');
            td.setAttribute('aria-selected', String(cellSelected));
            if (outside) td.classList.add('is-outside');
            if (range) {
              if (startSel && sameDay(date, startSel)) td.classList.add('is-range-start');
              if (endSel && sameDay(date, endSel)) td.classList.add('is-range-end');
              if (startSel && endSel && compareDates(date, startSel) > 0 && compareDates(date, endSel) < 0) td.classList.add('is-in-range');
            }
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ui-calendar__day';
            btn.setAttribute('data-date', iso);
            btn.textContent = String(date.getDate());
            var label = safeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, date);
            if (label) btn.setAttribute('aria-label', label);
            if (iso === todayIso) btn.setAttribute('aria-current', 'date');
            if (!enabled) btn.disabled = true;
            btn.setAttribute('tabindex', iso === focusedIso && enabled ? '0' : '-1');
            td.appendChild(btn);
            tr.appendChild(td);
          }
          tbody.appendChild(tr);
        }
        if (opts.focus) focusDay(focusedIso);
      }

      function values() { return selected.map(toISO); }
      function emitChange() {
        var vals = values();
        var value = vals.join(',');
        root.setAttribute('data-value', value);
        ctx.emit('change', { value: value, values: vals });
      }
      function emitMonth() {
        ctx.emit('month', { year: viewYear, month: viewMonth + 1 });
      }

      function selectDate(date) {
        if (!isEnabled(date)) return;
        if (range) {
          if (selected.length === 0 || selected.length === 2) selected = [date];
          else if (sameDay(date, selected[0])) selected = [date, date];
          else {
            if (compareDates(date, selected[0]) < 0) selected = [date, selected[0]];
            else selected = [selected[0], date];
          }
        } else {
          selected = [date];
        }
        var changedView = !inView(date);
        viewYear = date.getFullYear();
        viewMonth = date.getMonth();
        focusDate = date;
        render({ focus: true });
        emitChange();
        if (changedView) emitMonth();
      }

      function goMonth(delta, opts) {
        opts = opts || {};
        var b = monthBounds();
        var idx = monthIndex(viewYear, viewMonth) + delta;
        idx = Math.max(b.min, Math.min(b.max, idx));
        if (!isFinite(idx) || idx === monthIndex(viewYear, viewMonth)) return false;
        viewYear = Math.floor(idx / 12);
        viewMonth = idx % 12;
        if (focusDate) {
          var day = Math.min(focusDate.getDate(), daysInMonth(viewYear, viewMonth));
          focusDate = new Date(viewYear, viewMonth, day);
        }
        render({ focus: false });
        if (!opts.silent) emitMonth();
        return true;
      }

      ctx.on(prevBtn, 'click', function () { goMonth(-1, {}); });
      ctx.on(nextBtn, 'click', function () { goMonth(1, {}); });

      ctx.on(tbody, 'click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.ui-calendar__day') : null;
        if (!btn || !tbody.contains(btn) || btn.disabled) return;
        var d = parseISO(btn.getAttribute('data-date'));
        if (d) selectDate(d);
      });

      ctx.on(tbody, 'keydown', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.ui-calendar__day') : null;
        if (!btn || !tbody.contains(btn)) return;
        var cur = parseISO(btn.getAttribute('data-date'));
        if (!cur) return;
        var target = null;
        var k = e.key;
        var rtl = getComputedStyle(root).direction === 'rtl';
        if (k === 'ArrowLeft') target = addDays(cur, rtl ? 1 : -1);
        else if (k === 'ArrowRight') target = addDays(cur, rtl ? -1 : 1);
        else if (k === 'ArrowUp') target = addDays(cur, -7);
        else if (k === 'ArrowDown') target = addDays(cur, 7);
        else if (k === 'Home') {
          var off = (cur.getDay() - weekStart + 7) % 7;
          target = addDays(cur, -off);
        } else if (k === 'End') {
          var off2 = (cur.getDay() - weekStart + 7) % 7;
          target = addDays(cur, 6 - off2);
        } else if (k === 'PageUp' || k === 'PageDown') {
          e.preventDefault();
          var dir = k === 'PageUp' ? -1 : 1;
          var stepYears = e.shiftKey ? dir * 12 : dir;
          var b = monthBounds();
          var ni = monthIndex(cur.getFullYear(), cur.getMonth()) + stepYears;
          ni = Math.max(b.min, Math.min(b.max, ni));
          if (!isFinite(ni) || ni === monthIndex(cur.getFullYear(), cur.getMonth())) return;
          var ny = Math.floor(ni / 12), nm = ni % 12;
          target = new Date(ny, nm, Math.min(cur.getDate(), daysInMonth(ny, nm)));
        } else return;
        e.preventDefault();
        if (!target || !isEnabled(target)) return;
        focusDate = target;
        var monthChanged = !inView(target);
        viewYear = target.getFullYear();
        viewMonth = target.getMonth();
        render({ focus: true });
        if (monthChanged) emitMonth();
      });

      /* ── Начальное состояние ─────────────────────────────────────────── */
      function normalizeInitial() {
        var raw = root.getAttribute('data-value') || '';
        var parts = String(raw).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        var dates = parts.map(parseISO).filter(function (d) { return d && isEnabled(d); });
        if (!range) dates = dates.slice(0, 1);
        else dates = dates.slice(0, 2).sort(compareDates);
        selected = dates;
        var monthAttr = /^(\d{4})-(\d{2})$/.exec(root.getAttribute('data-month') || '');
        if (monthAttr) { viewYear = +monthAttr[1]; viewMonth = Math.max(0, Math.min(11, +monthAttr[2] - 1)); }
        else if (selected.length) { viewYear = selected[0].getFullYear(); viewMonth = selected[0].getMonth(); }
        else { viewYear = today.getFullYear(); viewMonth = today.getMonth(); }
        focusDate = selected[0] || today;
        clampViewMonth();
        render({ focus: false });
      }

      function set(v, opts) {
        opts = opts || {};
        var parts = Array.isArray(v) ? v.map(String) : String(v === null || v === undefined ? '' : v).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        var dates = parts.map(parseISO).filter(function (d) { return d && isEnabled(d); });
        if (!range) dates = dates.slice(0, 1);
        else dates = dates.slice(0, 2).sort(compareDates);
        selected = dates;
        if (selected.length) {
          viewYear = selected[0].getFullYear();
          viewMonth = selected[0].getMonth();
          focusDate = selected[0];
        }
        clampViewMonth();
        render({ focus: false });
        if (!opts.silent) emitChange();
      }

      normalizeInitial();

      return {
        get value() { return values().join(','); },
        get values() { return values(); },
        get month() { return { year: viewYear, month: viewMonth + 1 }; },
        set: set,
        clear: function (opts) {
          selected = [];
          render({ focus: false });
          if (!opts || !opts.silent) emitChange();
        },
        goMonth: goMonth,
        refresh: function () { normalizeInitial(); }
      };
    }
  });
})();

/* ── src/primitives/collapsible/collapsible.js ───────────────── */
/* ui-kit · Collapsible (JS) — одна раскрывающаяся секция с плавной высотой.
   Разметка: <div class="ui-collapsible" data-ui-collapsible [data-open]>
                <button type="button" class="ui-collapsible__trigger">Заголовок</button>
                <div class="ui-collapsible__panel"><div class="ui-collapsible__content">…</div></div>
              </div>
   JS: type="button", id, aria-controls/expanded, role="region", inert закрытой панели, шеврон.
   Событие: ui:collapsible:change { open }. API: UIKit.get(el, 'collapsible') → { open(), close(), toggle(), isOpen, refresh() }. */
(function () {
  'use strict';

  var CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  UIKit.define('collapsible', {
    selector: '[data-ui-collapsible]',
    create: function (root, ctx) {
      var trigger = ctx.$('.ui-collapsible__trigger') || ctx.$('[data-collapsible-trigger]');
      var panel = ctx.$('.ui-collapsible__panel') || ctx.$('[data-collapsible-panel]');
      if (!trigger || !panel) return {};

      var base = ctx.uid('collapsible');
      if (!trigger.getAttribute('id')) trigger.setAttribute('id', base + '-t');
      if (!panel.getAttribute('id')) panel.setAttribute('id', base + '-p');
      trigger.setAttribute('type', 'button');
      trigger.setAttribute('aria-controls', panel.getAttribute('id'));
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-labelledby', trigger.getAttribute('id'));
      if (root.hasAttribute('data-disabled')) trigger.disabled = true;
      if (!trigger.querySelector('.ui-collapsible__icon')) {
        var ic = document.createElement('span');
        ic.className = 'ui-collapsible__icon';
        ic.setAttribute('aria-hidden', 'true');
        ic.innerHTML = CHEVRON;
        trigger.appendChild(ic);
      }

      function isOpen() { return root.classList.contains('is-open'); }
      function apply(open, silent) {
        var next = !!open;
        var prev = isOpen();
        root.classList.toggle('is-open', next);
        trigger.setAttribute('aria-expanded', String(next));
        if (next) panel.removeAttribute('inert');
        else panel.setAttribute('inert', '');
        if (next !== prev && !silent) ctx.emit('change', { open: next });
      }

      var initial = root.hasAttribute('data-open') || trigger.getAttribute('aria-expanded') === 'true';
      apply(initial, true);

      ctx.on(trigger, 'click', function () {
        if (trigger.disabled) return;
        apply(!isOpen(), false);
      });

      ctx.raf(function () { root.setAttribute('data-ready', ''); });

      return {
        get isOpen() { return isOpen(); },
        open: function () { apply(true, false); },
        close: function () {
          var hadFocus = panel.contains(document.activeElement);
          apply(false, false);
          if (hadFocus) { try { trigger.focus({ preventScroll: true }); } catch (e) { trigger.focus(); } }
        },
        toggle: function () { apply(!isOpen(), false); },
        refresh: function () { apply(isOpen(), true); }
      };
    }
  });
})();

/* ── src/primitives/combobox/combobox.js ─────────────────────── */
/* ui-kit · Combobox (JS) — поле с фильтруемым списком, strict/free-режимы, скрытый input для формы.
   Разметка:
   <div class="ui-combobox" data-ui-combobox data-mode="strict|free" data-name="pool" data-value="nova">
     <div class="ui-combobox__control">
       <input class="ui-combobox__input" data-combobox-input type="text" placeholder="…" aria-label="…" autocomplete="off">
     </div>
     <div class="ui-combobox__popup" data-combobox-list role="listbox" hidden>
       <button type="button" class="ui-combobox__option" role="option" data-value="nova">Nova <span class="ui-combobox__option-meta">7,4%</span></button>
     </div>
   </div>
   Клавиатура: ↑/↓ — движение по вариантам, Home/End, Enter — выбрать, Esc — закрыть и вернуть текст, Tab — закрыть.
   События: ui:combobox:open {}, ui:combobox:close { reason }, ui:combobox:change { value, label, source }.
   API: { value, label, open(), close(), toggle(), setOptions(list), setValue(v, { silent }), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'combobox.label': 'Выбор из списка',
    'combobox.toggle': 'Открыть список',
    'combobox.clear': 'Очистить',
    'combobox.empty': 'Ничего не найдено'
  });

  var CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  var CLEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function norm(s) {
    return String(s === null || s === undefined ? '' : s).toLowerCase().replace(/\u0451/g, '\u0435').replace(/\s+/g, ' ').trim();
  }

  UIKit.define('combobox', {
    selector: '[data-ui-combobox]',
    create: function (root, ctx) {
      var input = ctx.$('[data-combobox-input]') || ctx.$('.ui-combobox__input');
      var list = ctx.$('[data-combobox-list]') || ctx.$('.ui-combobox__popup');
      if (!input || !list) return {};

      var mode = root.getAttribute('data-mode') === 'free' ? 'free' : 'strict';
      var clearable = root.getAttribute('data-clearable') !== 'false';
      var disabled = root.hasAttribute('data-disabled') && root.getAttribute('data-disabled') !== 'false';
      var base = ctx.uid('combobox');

      var control = ctx.$('.ui-combobox__control') || input.parentElement;
      if (!control || !control.classList.contains('ui-combobox__control')) {
        control = document.createElement('div');
        control.className = 'ui-combobox__control';
        if (input.parentNode) input.parentNode.insertBefore(control, input);
        control.appendChild(input);
      }
      if (!list.classList.contains('ui-combobox__popup')) list.classList.add('ui-combobox__popup');
      if (!list.getAttribute('id')) list.setAttribute('id', base + '-list');
      list.setAttribute('role', 'listbox');
      list.hidden = true;

      input.setAttribute('type', 'text');
      input.setAttribute('role', 'combobox');
      input.setAttribute('aria-haspopup', 'listbox');
      input.setAttribute('aria-expanded', 'false');
      input.setAttribute('aria-controls', list.getAttribute('id'));
      input.setAttribute('aria-autocomplete', 'list');
      input.setAttribute('autocomplete', 'off');
      input.setAttribute('spellcheck', 'false');
      if (!input.hasAttribute('aria-label') && !input.hasAttribute('aria-labelledby')) {
        input.setAttribute('aria-label', root.getAttribute('data-label') || UIKit.locale.t('combobox.label'));
      }

      /* Скрытый input для значения формы */
      var formName = root.getAttribute('data-name') || (input.getAttribute('name') || '');
      if (input.getAttribute('name') && formName) input.removeAttribute('name');
      var valueInput = ctx.$('[data-combobox-value]');
      if (!valueInput && formName) {
        valueInput = document.createElement('input');
        valueInput.type = 'hidden';
        valueInput.setAttribute('data-combobox-value', '');
        valueInput.setAttribute('name', formName);
        root.appendChild(valueInput);
      }

      /* Кнопки toggle / clear */
      var toggleBtn = ctx.$('[data-combobox-toggle]') || ctx.$('.ui-combobox__toggle');
      if (!toggleBtn) {
        toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'ui-combobox__toggle';
        toggleBtn.setAttribute('data-combobox-toggle', '');
        toggleBtn.innerHTML = CHEVRON;
        control.appendChild(toggleBtn);
      }
      toggleBtn.setAttribute('aria-label', toggleBtn.getAttribute('aria-label') || UIKit.locale.t('combobox.toggle'));
      toggleBtn.setAttribute('aria-controls', list.getAttribute('id'));
      toggleBtn.setAttribute('aria-expanded', 'false');
      var clearBtn = null;
      if (clearable) {
        clearBtn = ctx.$('[data-combobox-clear]') || ctx.$('.ui-combobox__clear');
        if (!clearBtn) {
          clearBtn = document.createElement('button');
          clearBtn.type = 'button';
          clearBtn.className = 'ui-combobox__clear';
          clearBtn.setAttribute('data-combobox-clear', '');
          clearBtn.innerHTML = CLEAR;
          control.appendChild(clearBtn);
        }
        clearBtn.setAttribute('aria-label', clearBtn.getAttribute('aria-label') || UIKit.locale.t('combobox.clear'));
      }
      if (disabled) {
        input.disabled = true;
        toggleBtn.disabled = true;
        if (clearBtn) clearBtn.disabled = true;
      }

      var options = [];
      var rendered = [];     /* { opt, el } */
      var emptyEl = null;
      var selected = null;
      var open = false;
      var active = -1;
      var visible = [];
      var lastValue = '';
      var lastLabel = '';
      var baseLabel = '';

      function emitChange(source) {
        var value = currentValue();
        var label = currentLabel();
        if (value === lastValue && label === lastLabel && source !== 'clear') return;
        lastValue = value;
        lastLabel = label;
        ctx.emit('change', { value: value, label: label, source: source });
      }
      function syncHidden() {
        if (valueInput) valueInput.value = currentValue();
      }
      function currentValue() {
        if (mode === 'free') return selected && input.value === selected.label ? selected.value : input.value;
        return selected ? selected.value : '';
      }
      function currentLabel() {
        if (selected && (mode === 'strict' || input.value === selected.label)) return selected.label;
        return mode === 'free' ? input.value : '';
      }
      function syncClear() {
        if (!clearBtn) return;
        clearBtn.hidden = !(input.value.length > 0 || selected);
      }
      function syncValueState() {
        syncHidden();
        syncClear();
        rendered.forEach(function (r) {
          r.el.setAttribute('aria-selected', String(!!selected && selected.value === r.opt.value));
        });
      }

      function renderList() {
        list.textContent = '';
        rendered = [];
        visible = [];
        emptyEl = document.createElement('div');
        emptyEl.className = 'ui-combobox__empty';
        emptyEl.setAttribute('role', 'presentation');
        emptyEl.textContent = UIKit.locale.t('combobox.empty');
        emptyEl.hidden = true;
        options.forEach(function (opt, idx) {
          var el = document.createElement('button');
          el.type = 'button';
          el.className = 'ui-combobox__option';
          el.setAttribute('role', 'option');
          el.setAttribute('id', base + '-opt-' + idx);
          el.setAttribute('tabindex', '-1');
          el.setAttribute('data-value', opt.value);
          if (opt.disabled) {
            el.disabled = true;
            el.setAttribute('aria-disabled', 'true');
          }
          var lab = document.createElement('span');
          lab.className = 'ui-combobox__option-label';
          lab.textContent = opt.label;
          el.appendChild(lab);
          if (opt.meta) {
            var meta = document.createElement('span');
            meta.className = 'ui-combobox__option-meta';
            meta.textContent = opt.meta;
            el.appendChild(meta);
          }
          list.appendChild(el);
          rendered.push({ opt: opt, el: el });
        });
        list.appendChild(emptyEl);
        syncValueState();
      }

      function setActive(idx, scroll) {
        if (active >= 0 && active < rendered.length) {
          rendered[active].el.classList.remove('is-active');
          rendered[active].el.removeAttribute('data-active');
        }
        active = idx;
        if (active < 0 || active >= visible.length) {
          active = -1;
          input.removeAttribute('aria-activedescendant');
          return;
        }
        var item = visible[active];
        item.el.classList.add('is-active');
        item.el.setAttribute('data-active', 'true');
        input.setAttribute('aria-activedescendant', item.el.getAttribute('id'));
        if (scroll && item.el.scrollIntoView) {
          try { item.el.scrollIntoView({ block: 'nearest' }); } catch (e) { /* noop */ }
        }
      }
      function moveActive(delta) {
        if (!visible.length) return;
        var start = active < 0 ? (delta > 0 ? -1 : 0) : active;
        var pos = start;
        for (var k = 0; k < visible.length; k++) {
          pos = ((start + delta * (k + 1)) % visible.length + visible.length) % visible.length;
          if (!visible[pos].opt.disabled) { setActive(pos, true); return; }
        }
      }
      function edgeActive(last) {
        if (!visible.length) return;
        var n = visible.length;
        for (var k = 0; k < n; k++) {
          var pos = last ? n - 1 - k : k;
          if (!visible[pos].opt.disabled) { setActive(pos, true); return; }
        }
      }
      function applyFilter() {
        var typing = !(selected && input.value === selected.label);
        var q = typing ? norm(input.value) : '';
        visible = [];
        rendered.forEach(function (r) {
          var hay = norm(r.opt.label + ' ' + (r.opt.keywords || '') + ' ' + r.opt.value);
          var match = !q || hay.indexOf(q) !== -1;
          r.el.hidden = !match;
          if (match) visible.push(r);
        });
        if (emptyEl) emptyEl.hidden = visible.length > 0;
        var selPos = -1;
        visible.forEach(function (r, i) { if (selected && r.opt.value === selected.value) selPos = i; });
        if (selPos >= 0) setActive(selPos, false);
        else if (visible.length) edgeActive(false);
        else setActive(-1);
      }

      function place() {
        var r = root.getBoundingClientRect();
        var ph = list.offsetHeight || 0;
        var fitsBelow = r.bottom + 8 + ph <= window.innerHeight || window.innerHeight - r.bottom >= r.top;
        root.setAttribute('data-placement', fitsBelow ? 'bottom' : 'top');
      }
      function openFn(reason) {
        if (open || input.disabled || input.readOnly) return;
        open = true;
        root.setAttribute('data-open', 'true');
        input.setAttribute('aria-expanded', 'true');
        toggleBtn.setAttribute('aria-expanded', 'true');
        list.hidden = false;
        applyFilter();
        place();
        ctx.emit('open', { reason: reason || 'api' });
      }
      function normalizeStrict() {
        if (mode !== 'strict') return;
        if (selected && input.value === selected.label) return;
        var q = norm(input.value);
        var exact = null;
        if (q) {
          options.forEach(function (o) { if (!o.disabled && norm(o.label) === q) exact = o; });
          if (!exact) options.forEach(function (o) { if (!o.disabled && norm(o.value) === q) exact = o; });
        }
        if (exact) {
          selected = exact;
          input.value = exact.label;
          syncValueState();
          emitChange('blur');
        } else {
          input.value = selected ? selected.label : '';
          syncValueState();
          if (lastValue !== currentValue()) emitChange('blur');
        }
      }
      function closeFn(reason, focusInput) {
        if (!open) return;
        open = false;
        root.removeAttribute('data-open');
        root.removeAttribute('data-placement');
        input.setAttribute('aria-expanded', 'false');
        toggleBtn.setAttribute('aria-expanded', 'false');
        list.hidden = true;
        setActive(-1);
        if (focusInput) { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }
        if (reason !== 'select') normalizeStrict();
        else if (mode === 'free') emitChange('select');
        syncValueState();
        ctx.emit('close', { reason: reason || 'api' });
      }
      function selectOption(opt, opts) {
        opts = opts || {};
        if (!opt || opt.disabled) return;
        var changed = !selected || selected.value !== opt.value || input.value !== opt.label;
        selected = opt;
        input.value = opt.label;
        syncValueState();
        if (changed && !opts.silent) emitChange(opts.source || 'select');
      }
      function clearValue(source, silent) {
        selected = null;
        input.value = '';
        syncValueState();
        if (!silent) emitChange(source || 'clear');
      }

      /* ── События ─────────────────────────────────────────────────────── */
      ctx.on(input, 'click', function () { if (!open) openFn('input'); });
      ctx.on(input, 'input', function () {
        if (!open) openFn('input');
        if (mode === 'free') {
          if (selected && input.value !== selected.label) selected = null;
          syncValueState();
          emitChange('input');
        } else syncClear();
        applyFilter();
        if (open) place();
      });
      ctx.on(input, 'keydown', function (e) {
        var k = e.key;
        if (k === 'ArrowDown' || k === 'ArrowUp') {
          e.preventDefault();
          if (!open) { openFn('keyboard'); return; }
          if (active < 0) { if (k === 'ArrowDown') edgeActive(false); else edgeActive(true); }
          else moveActive(k === 'ArrowDown' ? 1 : -1);
          return;
        }
        if (k === 'Home' || k === 'End') {
          if (!open) return;
          e.preventDefault();
          edgeActive(k === 'End');
          return;
        }
        if (k === 'Enter') {
          if (!open) return;
          if (active >= 0 && visible[active]) {
            e.preventDefault();
            selectOption(visible[active].opt, { source: 'select' });
            closeFn('select', true);
          }
          return;
        }
        if (k === 'Escape' || k === 'Esc') {
          if (!open) return;
          e.preventDefault();
          e.stopPropagation();
          closeFn('escape', true);
          return;
        }
        if (k === 'Tab') {
          if (open) closeFn('tab', false);
        }
      });
      ctx.on(toggleBtn, 'pointerdown', function (e) { e.preventDefault(); });
      ctx.on(toggleBtn, 'click', function (e) {
        e.preventDefault();
        if (input.disabled) return;
        if (open) closeFn('toggle', true);
        else { try { input.focus({ preventScroll: true }); } catch (err) { input.focus(); } openFn('toggle'); }
      });
      if (clearBtn) {
        ctx.on(clearBtn, 'pointerdown', function (e) { e.preventDefault(); });
        ctx.on(clearBtn, 'click', function (e) {
          e.preventDefault();
          if (input.disabled) return;
          clearValue('clear', false);
          input.focus();
          if (!open) openFn('clear');
        });
      }
      ctx.on(list, 'pointerdown', function (e) { e.preventDefault(); });
      ctx.on(list, 'pointermove', function (e) {
        var el = e.target && e.target.closest ? e.target.closest('.ui-combobox__option') : null;
        if (!el || el.hidden) return;
        for (var i = 0; i < visible.length; i++) {
          if (visible[i].el === el) {
            if (!visible[i].opt.disabled && i !== active) setActive(i, false);
            return;
          }
        }
      });
      ctx.on(list, 'click', function (e) {
        var el = e.target && e.target.closest ? e.target.closest('.ui-combobox__option') : null;
        if (!el || !el.getAttribute('data-value')) return;
        for (var i = 0; i < visible.length; i++) {
          if (visible[i].el === el) {
            selectOption(visible[i].opt, { source: 'select' });
            closeFn('select', true);
            return;
          }
        }
      });
      ctx.on(root, 'focusout', function (e) {
        if (!open) return;
        var to = e.relatedTarget;
        if (to && root.contains(to)) return;
        closeFn('blur', false);
      });
      ctx.on(document, 'pointerdown', function (e) {
        if (!open) return;
        if (root.contains(e.target)) return;
        closeFn('outside', false);
      }, true);
      ctx.on(window, 'resize', function () { if (open) closeFn('resize', false); });
      ctx.on(window, 'scroll', function (e) {
        if (!open) return;
        if (e.target && e.target !== document && root.contains(e.target)) return;
        closeFn('scroll', false);
      }, true);

      /* ── Инициализация ──────────────────────────────────────────────── */
      function readOptionsFromDom() {
        var out = [];
        ctx.$$('.ui-combobox__option', list).forEach(function (el) {
          var labelEl = el.querySelector('.ui-combobox__option-label');
          var metaEl = el.querySelector('.ui-combobox__option-meta');
          var label = labelEl ? labelEl.textContent.trim() : el.textContent.trim();
          if (metaEl) label = label.replace(metaEl.textContent.trim(), '').trim();
          out.push({
            value: el.getAttribute('data-value') !== null ? el.getAttribute('data-value') : label,
            label: el.getAttribute('data-label') || label,
            meta: metaEl ? metaEl.textContent.trim() : (el.getAttribute('data-meta') || ''),
            keywords: el.getAttribute('data-keywords') || '',
            disabled: !!el.disabled || el.getAttribute('aria-disabled') === 'true'
          });
        });
        return out;
      }
      function normalizeOptions(arr) {
        return (Array.isArray(arr) ? arr : []).map(function (o) {
          o = o || {};
          var label = String(o.label !== undefined ? o.label : (o.title !== undefined ? o.title : o.value || ''));
          return {
            value: o.value !== undefined ? String(o.value) : label,
            label: label,
            meta: o.meta !== undefined ? String(o.meta) : '',
            keywords: o.keywords !== undefined ? String(o.keywords) : '',
            disabled: !!o.disabled
          };
        }).filter(function (o) { return o.label.length > 0; });
      }
      function initSelection() {
        var raw = root.getAttribute('data-value');
        if (raw === null || raw === undefined) raw = valueInput ? valueInput.value : input.value;
        raw = String(raw === null || raw === undefined ? '' : raw);
        selected = null;
        if (raw) {
          var q = norm(raw);
          options.forEach(function (o) { if (!o.disabled && (norm(o.value) === q || norm(o.label) === q)) selected = o; });
        }
        if (selected) input.value = selected.label;
        else if (mode === 'strict') input.value = '';
        else input.value = raw;
        syncValueState();
        lastValue = currentValue();
        lastLabel = currentLabel();
      }

      options = readOptionsFromDom();
      if (!options.length) options = normalizeOptions(JSON.parse(root.getAttribute('data-options') || '[]'));
      renderList();
      initSelection();

      return {
        get value() { return currentValue(); },
        get label() { return currentLabel(); },
        open: function () { openFn('api'); },
        close: function () { closeFn('api', false); },
        toggle: function () { if (open) closeFn('toggle', false); else openFn('toggle'); },
        setOptions: function (arr) {
          options = normalizeOptions(arr);
          if (selected) {
            var keep = null;
            options.forEach(function (o) { if (o.value === selected.value) keep = o; });
            selected = keep;
            if (keep) input.value = keep.label;
          }
          renderList();
          syncClear();
          if (open) { applyFilter(); place(); }
        },
        setValue: function (v, opts) {
          opts = opts || {};
          var s = v === null || v === undefined ? '' : String(v);
          if (!s) {
            clearValue('api', !!opts.silent);
            return;
          }
          var hit = null;
          var q = norm(s);
          options.forEach(function (o) { if (!o.disabled && (norm(o.value) === q || norm(o.label) === q)) hit = o; });
          if (hit) { selectOption(hit, { silent: !!opts.silent, source: 'api' }); syncValueState(); return; }
          if (mode === 'free') {
            selected = null;
            input.value = s;
            syncValueState();
            if (!opts.silent) emitChange('api');
          }
        },
        refresh: function () {
          syncValueState();
          if (open) applyFilter();
        }
      };
    }
  });
})();

/* ── src/primitives/file-upload/file-upload.js ───────────────── */
/* ui-kit · FileUpload (JS) — dropzone: выбор файлов, drag-and-drop, валидация, список, удаление.
   Разметка: <div class="ui-upload" data-ui-upload data-title="…" data-hint="…" data-accept=".pdf,.csv,image/*"
                   data-max-size="10" data-max-files="5" data-multiple></div>
   События: ui:file-upload:add { files }, ui:file-upload:reject { name, reason, maxMb?, maxFiles? },
             ui:file-upload:remove { file, name, index }, ui:file-upload:clear {}.
   API: UIKit.get(el, 'file-upload') → { files, add(list), remove(i), clear(), open() }.
   Причины отказа: 'type' | 'size' | 'duplicate' | 'count'. Одиночный режим (без data-multiple): новый файл заменяет старый. */
(function () {
  'use strict';

  UIKit.locale.define({
    'file-upload.title': 'Выберите файл',
    'file-upload.listLabel': 'Выбранные файлы',
    'file-upload.remove': 'Удалить файл {name}',
    'file-upload.added': 'Добавлено файлов: {count}.',
    'file-upload.addedRejected': 'Добавлено файлов: {added}. Отклонено: {rejected}.',
    'file-upload.removed': 'Файл «{name}» удалён.',
    'file-upload.cleared': 'Список файлов очищен.',
    'file-upload.rejectType': 'Файл «{name}»: недопустимый тип.',
    'file-upload.rejectSize': 'Файл «{name}» больше {max} {unit}.',
    'file-upload.rejectDuplicate': 'Файл «{name}» уже добавлен.',
    'file-upload.rejectCount': 'Достигнут лимит файлов: {max}.',
    'file-upload.rejectGeneric': 'Файл «{name}» не добавлен.',
    'file-upload.unitB': 'Б',
    'file-upload.unitKb': 'КБ',
    'file-upload.unitMb': 'МБ'
  });

  var ICON_UPLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>';
  var ICON_FILE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function fmtSize(bytes) {
    return UIKit.util.formatSize(bytes, {
      b: UIKit.locale.t('file-upload.unitB'),
      kb: UIKit.locale.t('file-upload.unitKb'),
      mb: UIKit.locale.t('file-upload.unitMb')
    });
  }
  function matchesAccept(file, accept) {
    if (!accept) return true;
    var rules = accept.split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
    if (!rules.length) return true;
    var name = String(file.name || '').toLowerCase();
    var type = String(file.type || '').toLowerCase();
    for (var i = 0; i < rules.length; i++) {
      var rule = rules[i];
      if (rule.charAt(0) === '.') { if (name.length >= rule.length && name.slice(-rule.length) === rule) return true; }
      else if (rule.slice(-2) === '/*') { if (type.indexOf(rule.slice(0, -1)) === 0) return true; }
      else if (type === rule) return true;
    }
    return false;
  }

  UIKit.define('file-upload', {
    selector: '[data-ui-upload]',
    create: function (root, ctx) {
      var disabled = root.hasAttribute('data-disabled');
      var files = [];

      /* ── Разметка ───────────────────────────────────────────────────── */
      root.textContent = '';
      var zone = document.createElement('button');
      zone.type = 'button';
      zone.className = 'ui-upload__zone';
      if (disabled) zone.disabled = true;
      var ic = document.createElement('span');
      ic.className = 'ui-upload__icon';
      ic.setAttribute('aria-hidden', 'true');
      ic.innerHTML = ICON_UPLOAD;
      var titleEl = document.createElement('span');
      titleEl.className = 'ui-upload__title';
      titleEl.textContent = root.getAttribute('data-title') || UIKit.locale.t('file-upload.title');
      var hintEl = document.createElement('span');
      hintEl.className = 'ui-upload__hint';
      hintEl.textContent = root.getAttribute('data-hint') || '';
      if (!hintEl.textContent) hintEl.hidden = true;
      zone.appendChild(ic);
      zone.appendChild(titleEl);
      zone.appendChild(hintEl);

      var input = document.createElement('input');
      input.type = 'file';
      input.className = 'ui-upload__input';
      input.tabIndex = -1;
      input.setAttribute('aria-hidden', 'true');
      if (root.hasAttribute('data-multiple')) input.multiple = true;
      if (root.getAttribute('data-accept')) input.accept = root.getAttribute('data-accept');

      var listEl = document.createElement('ul');
      listEl.className = 'ui-upload__list';
      listEl.setAttribute('role', 'list');
      listEl.setAttribute('aria-label', root.getAttribute('data-list-label') || UIKit.locale.t('file-upload.listLabel'));
      listEl.hidden = true;

      var statusEl = document.createElement('p');
      statusEl.className = 'ui-sr-only';
      statusEl.setAttribute('role', 'status');
      statusEl.setAttribute('aria-live', 'polite');

      root.appendChild(zone);
      root.appendChild(input);
      root.appendChild(listEl);
      root.appendChild(statusEl);

      function announce(text) { statusEl.textContent = text; }

      function renderList() {
        listEl.textContent = '';
        listEl.hidden = !files.length;
        files.forEach(function (file, i) {
          var li = document.createElement('li');
          li.className = 'ui-upload__item';
          var fic = document.createElement('span');
          fic.className = 'ui-upload__file-icon';
          fic.setAttribute('aria-hidden', 'true');
          fic.innerHTML = ICON_FILE;
          var meta = document.createElement('div');
          meta.className = 'ui-upload__meta';
          var name = document.createElement('div');
          name.className = 'ui-upload__name';
          name.textContent = file.name;
          name.setAttribute('title', file.name);
          var size = document.createElement('div');
          size.className = 'ui-upload__size';
          size.textContent = fmtSize(file.size);
          meta.appendChild(name);
          meta.appendChild(size);
          var rm = document.createElement('button');
          rm.type = 'button';
          rm.className = 'ui-upload__remove';
          rm.setAttribute('data-file-index', String(i));
          rm.setAttribute('aria-label', UIKit.locale.t('file-upload.remove', { name: file.name }));
          rm.innerHTML = ICON_X;
          li.appendChild(fic);
          li.appendChild(meta);
          li.appendChild(rm);
          listEl.appendChild(li);
        });
      }

      function rejectText(r) {
        if (r.reason === 'type') return UIKit.locale.t('file-upload.rejectType', { name: r.name });
        if (r.reason === 'size') return UIKit.locale.t('file-upload.rejectSize', { name: r.name, max: r.maxMb, unit: UIKit.locale.t('file-upload.unitMb') });
        if (r.reason === 'duplicate') return UIKit.locale.t('file-upload.rejectDuplicate', { name: r.name });
        if (r.reason === 'count') return UIKit.locale.t('file-upload.rejectCount', { max: r.maxFiles });
        return UIKit.locale.t('file-upload.rejectGeneric', { name: r.name });
      }

      function addFiles(list) {
        if (disabled) return [];
        var incoming = Array.prototype.slice.call(list || []);
        if (!incoming.length) return [];
        var accept = root.getAttribute('data-accept') || '';
        var maxMb = parseFloat(root.getAttribute('data-max-size'));
        var maxBytes = isFinite(maxMb) && maxMb > 0 ? maxMb * 1024 * 1024 : 0;
        var multiple = root.hasAttribute('data-multiple');
        var maxFiles = parseInt(root.getAttribute('data-max-files') || '0', 10) || 0;
        var added = [], rejected = [];
        incoming.forEach(function (file) {
          if (matchesAccept(file, accept)) {
            if (maxBytes && file.size > maxBytes) { rejected.push({ name: file.name, reason: 'size', maxMb: maxMb }); return; }
            var dup = files.some(function (f) { return f.name === file.name && f.size === file.size; });
            if (dup) { rejected.push({ name: file.name, reason: 'duplicate' }); return; }
            if (!multiple) {
              files.length = 0;
              added.length = 0;
              files.push(file);
              added.push(file);
              return;
            }
            if (maxFiles && files.length >= maxFiles) { rejected.push({ name: file.name, reason: 'count', maxFiles: maxFiles }); return; }
            files.push(file);
            added.push(file);
          } else {
            rejected.push({ name: file.name, reason: 'type' });
          }
        });
        if (added.length) {
          renderList();
          ctx.emit('add', { files: added.slice() });
        }
        rejected.forEach(function (r) { ctx.emit('reject', r); });
        if (added.length && rejected.length) announce(UIKit.locale.t('file-upload.addedRejected', { added: added.length, rejected: rejected.length }));
        else if (added.length) announce(UIKit.locale.t('file-upload.added', { count: added.length }));
        else if (rejected.length) announce(rejectText(rejected[rejected.length - 1]));
        return added.slice();
      }

      function removeAt(i) {
        var idx = parseInt(i, 10);
        if (isNaN(idx) || idx < 0 || idx >= files.length) return;
        var file = files[idx];
        files.splice(idx, 1);
        renderList();
        ctx.emit('remove', { file: file, name: file.name, index: idx });
        announce(UIKit.locale.t('file-upload.removed', { name: file.name }));
      }
      function clear() {
        if (!files.length) return;
        files.length = 0;
        renderList();
        ctx.emit('clear', {});
        announce(UIKit.locale.t('file-upload.cleared'));
      }
      function openPicker() {
        if (disabled) return;
        try { input.click(); } catch (e) { /* noop */ }
      }

      ctx.on(zone, 'click', openPicker);
      ctx.on(input, 'change', function () {
        if (input.files && input.files.length) addFiles(input.files);
        input.value = '';
      });
      ctx.on(listEl, 'click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.ui-upload__remove') : null;
        if (!btn || !listEl.contains(btn)) return;
        removeAt(btn.getAttribute('data-file-index'));
      });

      /* Drag-and-drop */
      var dragDepth = 0;
      function hasFiles(e) {
        var dt = e.dataTransfer;
        if (!dt) return false;
        var types = dt.types ? Array.prototype.slice.call(dt.types) : [];
        return types.indexOf('Files') !== -1 || (dt.files && dt.files.length > 0);
      }
      ctx.on(root, 'dragenter', function (e) {
        if (disabled || !hasFiles(e)) return;
        e.preventDefault();
        dragDepth++;
        root.setAttribute('data-drag', 'true');
      });
      ctx.on(root, 'dragover', function (e) {
        if (disabled || !hasFiles(e)) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
        root.setAttribute('data-drag', 'true');
      });
      ctx.on(root, 'dragleave', function (e) {
        if (disabled) return;
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) root.removeAttribute('data-drag');
      });
      ctx.on(root, 'drop', function (e) {
        if (disabled) return;
        e.preventDefault();
        dragDepth = 0;
        root.removeAttribute('data-drag');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
      });

      return {
        get files() { return files.slice(); },
        add: addFiles,
        remove: removeAt,
        clear: clear,
        open: openPicker
      };
    }
  });
})();

/* ── src/primitives/input-otp/input-otp.js ───────────────────── */
/* ui-kit · InputOTP (JS) — одноразовый код: настоящий input поверх ячеек, маска, вставка, события.
   Разметка: <div class="ui-otp" data-ui-input-otp data-length="6" data-mode="numeric" data-name="code">
                <input class="ui-otp__input" data-otp-input name="code" type="text" aria-label="Код подтверждения">
              </div>
   Если input не указан в разметке, JS создаст его (name — из data-name, aria-label — из data-label или UIKit.locale).
   События: ui:input-otp:change { value, complete }, ui:input-otp:complete { value }.
   API: UIKit.get(el, 'input-otp') → { value, set(v, { silent }), clear(opts), focus(), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'input-otp.label': 'Код подтверждения'
  });

  UIKit.define('input-otp', {
    selector: '[data-ui-input-otp]',
    create: function (root, ctx) {
      var length = parseInt(root.getAttribute('data-length') || '6', 10);
      if (!isFinite(length) || length < 1) length = 6;
      length = Math.min(12, length);
      var mode = root.getAttribute('data-mode') === 'text' ? 'text' : 'numeric';
      root.setAttribute('data-length', String(length));

      var input = ctx.$('[data-otp-input]') || ctx.$('.ui-otp__input');
      if (!input) {
        input = document.createElement('input');
        input.className = 'ui-otp__input';
        input.setAttribute('data-otp-input', '');
        root.appendChild(input);
      }
      input.setAttribute('type', 'text');
      input.setAttribute('inputmode', mode === 'numeric' ? 'numeric' : 'text');
      input.setAttribute('autocomplete', input.getAttribute('autocomplete') || 'one-time-code');
      input.setAttribute('autocapitalize', mode === 'text' ? 'characters' : 'off');
      input.setAttribute('autocorrect', 'off');
      input.setAttribute('spellcheck', 'false');
      /* Длину ограничивает JS (slice после очистки), а не maxlength: иначе вставка
         форматированного кода «482 916» обрезалась бы браузером до очистки пробелов */
      input.removeAttribute('maxlength');
      if (!input.getAttribute('name') && root.getAttribute('data-name')) input.setAttribute('name', root.getAttribute('data-name'));
      if (!input.hasAttribute('aria-label') && !input.hasAttribute('aria-labelledby')) {
        input.setAttribute('aria-label', root.getAttribute('data-label') || UIKit.locale.t('input-otp.label'));
      }
      if (root.hasAttribute('data-required')) input.required = true;
      if (root.hasAttribute('data-disabled') && root.getAttribute('data-disabled') !== 'false') input.disabled = true;
      if (root.hasAttribute('data-readonly') && root.getAttribute('data-readonly') !== 'false') input.readOnly = true;
      if (root.getAttribute('aria-invalid') === 'true' && !input.hasAttribute('aria-invalid')) input.setAttribute('aria-invalid', 'true');

      function sanitize(raw) {
        var s = String(raw === null || raw === undefined ? '' : raw);
        if (mode === 'numeric') return s.replace(/[^0-9]/g, '');
        return s.replace(/[^0-9a-zA-Z\u0400-\u04FF]/g, '').toUpperCase();
      }

      /* Ячейки */
      var slotsEl = document.createElement('div');
      slotsEl.className = 'ui-otp__slots';
      slotsEl.setAttribute('aria-hidden', 'true');
      var slots = [];
      for (var i = 0; i < length; i++) {
        var slot = document.createElement('span');
        slot.className = 'ui-otp__slot';
        slot.setAttribute('data-slot', String(i));
        slotsEl.appendChild(slot);
        slots.push(slot);
      }
      root.insertBefore(slotsEl, input);

      var initial = sanitize(input.value).slice(0, length);
      input.value = initial;
      var last = initial;

      function updateActive() {
        var active = -1;
        if (document.activeElement === input && !input.disabled) {
          var pos = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
          if (input.value.length >= length) active = length - 1;
          else active = Math.max(0, Math.min(pos, input.value.length, length - 1));
        }
        slots.forEach(function (el, idx) {
          el.textContent = input.value[idx] || '';
          el.classList.toggle('is-filled', idx < input.value.length);
          el.classList.toggle('is-active', idx === active);
        });
        if (active >= 0) root.setAttribute('data-active', String(active));
        else root.removeAttribute('data-active');
      }
      function updateComplete() {
        var complete = input.value.length === length;
        root.setAttribute('data-complete', String(complete));
        return complete;
      }
      function refresh() {
        updateActive();
        updateComplete();
      }
      function commit(next, opts) {
        opts = opts || {};
        var clean = sanitize(next).slice(0, length);
        var prev = last;
        var prevComplete = prev.length === length;
        input.value = clean;
        last = clean;
        refresh();
        if (!opts.silent && clean !== prev) {
          var complete = clean.length === length;
          ctx.emit('change', { value: clean, complete: complete });
          if (complete && !prevComplete) ctx.emit('complete', { value: clean });
        }
      }

      ctx.on(input, 'input', function () { commit(input.value, {}); });
      ctx.on(input, 'focus', refresh);
      ctx.on(input, 'blur', function () { ctx.raf(refresh); });
      ctx.on(input, 'keyup', refresh);
      ctx.on(input, 'click', refresh);
      ctx.on(input, 'select', refresh);

      refresh();

      return {
        get value() { return input.value; },
        set: function (v, opts) { commit(v, opts || {}); },
        clear: function (opts) { commit('', opts || {}); },
        focus: function () { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } },
        refresh: function () {
          if (input.value !== last) commit(input.value, {});
          else refresh();
        }
      };
    }
  });
})();

/* ── src/primitives/pagination/pagination.js ─────────────────── */
/* ui-kit · Pagination (JS) — постраничная навигация: рендер кнопок, многоточия, компактный режим, клавиатура.
   Разметка: <nav class="ui-pagination" data-ui-pagination data-pages="12" data-page="3" aria-label="Страницы"></nav>
   Атрибуты: data-pages (всего страниц), data-page (текущая, с 1). Клик по странице/стрелкам меняет состояние;
   на ширине контейнера < 420px включается компактный режим (1 … 5 … 12).
   Клавиатура: ←/→ — предыдущая/следующая страница (фокус остаётся на кнопке текущей страницы).
   Событие: ui:pagination:change { page, pages, previous }. API: UIKit.get(el, 'pagination') → { page, pages, set(n), next(), prev(), setPages(n) }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'pagination.label': 'Страницы',
    'pagination.prev': 'Предыдущая страница',
    'pagination.next': 'Следующая страница',
    'pagination.page': 'Страница {n}',
    'pagination.current': 'Страница {n}, текущая'
  });

  var CHEV_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  var CHEV_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

  function escAttr(s) {
    return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* Список элементов: числа и 'gap' (чистая функция — UIKit.util.pageItems, тесты в tests/pure.test.mjs) */
  function pageItems(cur, total, sib) { return UIKit.util.pageItems(cur, total, sib); }

  UIKit.define('pagination', {
    selector: '[data-ui-pagination]',
    create: function (root, ctx) {
      var total = Math.max(1, parseInt(root.getAttribute('data-pages') || '1', 10) || 1);
      var page = parseInt(root.getAttribute('data-page') || '1', 10) || 1;
      page = Math.max(1, Math.min(total, page));
      if (!root.hasAttribute('aria-label')) root.setAttribute('aria-label', UIKit.locale.t('pagination.label'));

      var compact = false;
      function isCompact() {
        var w = root.clientWidth;
        return w > 0 && w < 420;
      }

      function render() {
        var sib = compact ? 0 : 1;
        var items = pageItems(page, total, sib);
        var html = '<div class="ui-pagination__list">';
        html += '<button type="button" class="ui-pagination__btn" data-nav="prev" aria-label="' + escAttr(UIKit.locale.t('pagination.prev')) + '"' + (page <= 1 ? ' disabled' : '') + '>' + CHEV_L + '</button>';
        items.forEach(function (it) {
          if (it === 'gap') {
            html += '<span class="ui-pagination__gap" aria-hidden="true">…</span>';
            return;
          }
          var cur = it === page;
          var label = UIKit.locale.t(cur ? 'pagination.current' : 'pagination.page', { n: it });
          html += '<button type="button" class="ui-pagination__btn" data-page="' + it + '" aria-label="' + escAttr(label) + '"' + (cur ? ' aria-current="page"' : '') + '>' + it + '</button>';
        });
        html += '<button type="button" class="ui-pagination__btn" data-nav="next" aria-label="' + escAttr(UIKit.locale.t('pagination.next')) + '"' + (page >= total ? ' disabled' : '') + '>' + CHEV_R + '</button>';
        html += '</div>';
        root.innerHTML = html;
      }

      function focusSel(sel) {
        if (!sel) return;
        var el = root.querySelector(sel);
        if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
      }

      function setPage(n, opts) {
        opts = opts || {};
        n = parseInt(n, 10);
        if (isNaN(n)) return;
        n = Math.max(1, Math.min(total, n));
        if (n === page) { if (opts.focusSel) focusSel(opts.focusSel); return; }
        var previous = page;
        page = n;
        render();
        if (opts.focusSel) focusSel(opts.focusSel);
        ctx.emit('change', { page: page, pages: total, previous: previous });
      }

      ctx.on(root, 'click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn || !root.contains(btn) || btn.disabled) return;
        if (btn.hasAttribute('data-nav')) {
          var dir = btn.getAttribute('data-nav') === 'next' ? 1 : -1;
          setPage(page + dir, { focusSel: '[data-nav="' + btn.getAttribute('data-nav') + '"]' });
        } else if (btn.hasAttribute('data-page')) {
          var n = parseInt(btn.getAttribute('data-page'), 10);
          setPage(n, { focusSel: '[data-page="' + n + '"]' });
        }
      });

      ctx.on(root, 'keydown', function (e) {
        if (e.key === 'ArrowLeft' && page > 1) { e.preventDefault(); setPage(page - 1, { focusSel: '[aria-current="page"]' }); }
        else if (e.key === 'ArrowRight' && page < total) { e.preventDefault(); setPage(page + 1, { focusSel: '[aria-current="page"]' }); }
      });

      compact = isCompact();
      render();

      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () {
          var next = isCompact();
          if (next === compact) return;
          compact = next;
          render();
        });
        ro.observe(root);
        ctx.own(function () { ro.disconnect(); });
      }

      /* root может быть <nav> — роль навигации уже семантическая; для <div> добавим role="navigation" */
      if (root.tagName !== 'NAV' && !root.hasAttribute('role')) root.setAttribute('role', 'navigation');

      return {
        get page() { return page; },
        get pages() { return total; },
        set: function (n) { setPage(n, {}); },
        next: function () { setPage(page + 1, {}); },
        prev: function () { setPage(page - 1, {}); },
        setPages: function (n) {
          n = Math.max(1, parseInt(n, 10) || 1);
          total = n;
          if (page > total) page = total;
          render();
        }
      };
    }
  });
})();

/* ── src/primitives/progress/progress.js ─────────────────────── */
/* ui-kit · Progress (JS) — полоса и кольцо прогресса.
   Полоса: <div class="ui-progress" data-ui-progress data-value="64" data-label="Загрузка"></div>
   Кольцо: <div class="ui-progress ui-progress--ring" data-ui-progress data-value="72" data-caption="готово" aria-label="Готовность"></div>
   Атрибуты: data-value, data-max (100), data-tone (accent|success|warning|danger), data-label, data-caption,
             data-indeterminate (полоса, без значения), data-size у кольца → --ui-progress-size.
   API: UIKit.get(el, 'progress') → { value, indeterminate, set(v), setIndeterminate(bool), refresh() }.
   Событие: ui:progress:change { value, percent }. role="progressbar" + aria-valuemin/max/now ставятся автоматически. */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';

  UIKit.define('progress', {
    selector: '[data-ui-progress]',
    create: function (root, ctx) {
      var ring = root.classList.contains('ui-progress--ring');
      var max = parseFloat(root.getAttribute('data-max') || '100');
      if (!isFinite(max) || max <= 0) max = 100;
      var min = 0;
      var value = parseFloat(root.getAttribute('data-value') || '0');
      if (!isFinite(value)) value = 0;
      value = Math.max(min, Math.min(max, value));
      var label = root.getAttribute('data-label') || '';
      var caption = root.getAttribute('data-caption') || '';
      var indeterminate = root.hasAttribute('data-indeterminate') && !ring;

      if (ring && root.getAttribute('data-size')) {
        var sz = parseFloat(root.getAttribute('data-size'));
        if (isFinite(sz) && sz > 0) root.style.setProperty('--ui-progress-size', sz + 'px');
      }
      if (!root.hasAttribute('role')) root.setAttribute('role', 'progressbar');
      root.setAttribute('aria-valuemin', String(min));
      root.setAttribute('aria-valuemax', String(max));
      if (label && !root.hasAttribute('aria-label')) root.setAttribute('aria-label', label);

      root.textContent = '';
      var valueEl = null;
      if (ring) {
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', 'ui-progress__svg');
        svg.setAttribute('viewBox', '0 0 120 120');
        svg.setAttribute('aria-hidden', 'true');
        var track = document.createElementNS(NS, 'circle');
        track.setAttribute('class', 'ui-progress__ring-track');
        track.setAttribute('cx', '60'); track.setAttribute('cy', '60'); track.setAttribute('r', '52');
        var fill = document.createElementNS(NS, 'circle');
        fill.setAttribute('class', 'ui-progress__ring-fill');
        fill.setAttribute('cx', '60'); fill.setAttribute('cy', '60'); fill.setAttribute('r', '52');
        fill.setAttribute('pathLength', '100');
        svg.appendChild(track);
        svg.appendChild(fill);
        root.appendChild(svg);
        var center = document.createElement('span');
        center.className = 'ui-progress__center';
        valueEl = document.createElement('b');
        valueEl.className = 'ui-progress__num';
        center.appendChild(valueEl);
        if (caption) {
          var cap = document.createElement('span');
          cap.className = 'ui-progress__cap';
          cap.textContent = caption;
          center.appendChild(cap);
        }
        root.appendChild(center);
      } else {
        if (label) {
          var head = document.createElement('div');
          head.className = 'ui-progress__head';
          var lab = document.createElement('span');
          lab.className = 'ui-progress__label';
          lab.textContent = label;
          head.appendChild(lab);
          valueEl = document.createElement('span');
          valueEl.className = 'ui-progress__value';
          head.appendChild(valueEl);
          root.appendChild(head);
        }
        var bar = document.createElement('div');
        bar.className = 'ui-progress__track';
        var barFill = document.createElement('div');
        barFill.className = 'ui-progress__fill';
        bar.appendChild(barFill);
        root.appendChild(bar);
      }

      function render() {
        var p = Math.max(0, Math.min(1, (value - min) / (max - min)));
        root.style.setProperty('--ui-progress-p', p.toFixed(4));
        if (valueEl) valueEl.textContent = Math.round(p * 100) + '%';
        if (indeterminate) {
          root.setAttribute('data-indeterminate', '');
          root.removeAttribute('aria-valuenow');
        } else {
          root.removeAttribute('data-indeterminate');
          root.setAttribute('aria-valuenow', String(Math.round(value)));
        }
      }
      render();

      return {
        get value() { return value; },
        get indeterminate() { return indeterminate; },
        set: function (v) {
          var next = parseFloat(v);
          if (isNaN(next)) return;
          value = Math.max(min, Math.min(max, next));
          indeterminate = false;
          render();
          ctx.emit('change', { value: value, percent: Math.round((value - min) / (max - min) * 100) });
        },
        setIndeterminate: function (on) {
          if (ring) return;
          indeterminate = !!on;
          render();
        },
        refresh: render
      };
    }
  });
})();

/* ── src/primitives/resizable/resizable.js ───────────────────── */
/* ui-kit · Resizable (JS) — перетаскиваемый разделитель двух панелей: pointer, клавиатура, ARIA separator.
   Разметка: <div class="ui-resizable" data-ui-resizable data-min="20" data-max="80" data-value="40" [data-direction="vertical"]>
                <div class="ui-resizable__panel">…</div><div class="ui-resizable__panel">…</div>
              </div>
   Разделитель .ui-resizable__handle[role="separator"] (с __grip) создаётся автоматически, если его нет в разметке.
   Клавиатура: ←/→ (horizontal), ↑/↓ (vertical), Home/End — min/max; Shift — двойной шаг data-step (5); двойной клик — data-default.
   События: ui:resizable:input { value }, ui:resizable:change { value }. API: { value, set(v, { silent }), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'resizable.label': 'Изменение размера панелей',
    'resizable.value': '{value}%'
  });

  UIKit.define('resizable', {
    selector: '[data-ui-resizable]',
    create: function (root, ctx) {
      var panels = ctx.$$('.ui-resizable__panel');
      if (panels.length < 2) return {};
      var direction = root.getAttribute('data-direction') === 'vertical' ? 'vertical' : 'horizontal';
      root.setAttribute('data-direction', direction);

      var handle = ctx.$('.ui-resizable__handle') || ctx.$('[role="separator"]');
      if (!handle) {
        handle = document.createElement('div');
        handle.className = 'ui-resizable__handle';
        root.insertBefore(handle, panels[1]);
      }
      if (!handle.querySelector('.ui-resizable__grip')) {
        var grip = document.createElement('span');
        grip.className = 'ui-resizable__grip';
        grip.setAttribute('aria-hidden', 'true');
        handle.appendChild(grip);
      }
      handle.setAttribute('role', 'separator');
      handle.setAttribute('aria-orientation', direction === 'vertical' ? 'horizontal' : 'vertical');
      if (!handle.hasAttribute('aria-label')) handle.setAttribute('aria-label', UIKit.locale.t('resizable.label'));

      var disabled = root.hasAttribute('data-disabled') && root.getAttribute('data-disabled') !== 'false';
      var min = parseFloat(root.getAttribute('data-min'));
      var max = parseFloat(root.getAttribute('data-max'));
      if (!isFinite(min)) min = 20;
      if (!isFinite(max)) max = 80;
      max = Math.max(min, Math.min(100, max));
      min = Math.max(0, Math.min(max, min));
      var step = Math.abs(parseFloat(root.getAttribute('data-step') || '5')) || 5;
      var initial = parseFloat(root.getAttribute('data-value'));
      if (!isFinite(initial)) initial = (min + max) / 2;
      var resetValue = parseFloat(root.getAttribute('data-default'));
      if (!isFinite(resetValue)) resetValue = initial;
      resetValue = clamp(resetValue);

      function clamp(v) { return Math.max(min, Math.min(max, Math.round(v))); }
      var value = clamp(initial);
      var drag = null;

      function paint() {
        root.style.setProperty('--ui-resize', value + '%');
        handle.setAttribute('aria-valuemin', String(Math.round(min)));
        handle.setAttribute('aria-valuemax', String(Math.round(max)));
        handle.setAttribute('aria-valuenow', String(value));
        handle.setAttribute('aria-valuetext', UIKit.locale.t('resizable.value', { value: value }));
      }
      function set(v, opts) {
        opts = opts || {};
        var next = clamp(parseFloat(v));
        if (!isFinite(next)) return value;
        var prev = value;
        value = next;
        paint();
        if (value !== prev) {
          if (opts.input) ctx.emit('input', { value: value });
          if (!opts.silent) ctx.emit('change', { value: value });
        }
        return value;
      }
      function percentFromEvent(e) {
        var r = root.getBoundingClientRect();
        if (direction === 'vertical') return r.height ? ((e.clientY - r.top) / r.height) * 100 : value;
        return r.width ? ((e.clientX - r.left) / r.width) * 100 : value;
      }
      function focusHandle() {
        try { handle.focus({ preventScroll: true }); } catch (e) { try { handle.focus(); } catch (e2) { /* noop */ } }
      }
      function canUse() { return !disabled; }

      if (disabled) {
        handle.setAttribute('aria-disabled', 'true');
        handle.setAttribute('tabindex', '-1');
      } else {
        if (!handle.hasAttribute('tabindex')) handle.setAttribute('tabindex', '0');
        handle.removeAttribute('aria-disabled');
      }

      ctx.on(handle, 'pointerdown', function (e) {
        if (!canUse() || (e.button !== undefined && e.button !== 0)) return;
        e.preventDefault();
        drag = { id: e.pointerId, start: value, moved: false };
        root.classList.add('is-drag');
        try { handle.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
        focusHandle();
      });
      ctx.on(handle, 'pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var next = clamp(percentFromEvent(e));
        if (next !== value) drag.moved = true;
        set(next, { input: true, silent: true });
      });
      function endDrag(e) {
        if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
        var cur = drag;
        drag = null;
        root.classList.remove('is-drag');
        try { handle.releasePointerCapture(cur.id); } catch (err) { /* noop */ }
        if (value !== cur.start) ctx.emit('change', { value: value });
      }
      ctx.on(handle, 'pointerup', endDrag);
      ctx.on(handle, 'pointercancel', endDrag);
      ctx.on(handle, 'dblclick', function () {
        if (canUse()) set(resetValue, {});
      });

      ctx.on(handle, 'keydown', function (e) {
        if (!canUse()) return;
        var delta = 0;
        var s = e.shiftKey ? step * 2 : step;
        if (direction === 'vertical') {
          if (e.key === 'ArrowUp') delta = -s;
          else if (e.key === 'ArrowDown') delta = s;
        } else {
          if (e.key === 'ArrowLeft') delta = -s;
          else if (e.key === 'ArrowRight') delta = s;
        }
        if (e.key === 'Home') { e.preventDefault(); set(min, {}); return; }
        if (e.key === 'End') { e.preventDefault(); set(max, {}); return; }
        if (!delta) return;
        e.preventDefault();
        set(value + delta, {});
      });

      paint();

      return {
        get value() { return value; },
        set: function (v, opts) { return set(v, opts || {}); },
        refresh: paint
      };
    }
  });
})();

/* ── src/primitives/segmented/segmented.js ───────────────────── */
/* ui-kit · Segmented (JS) — жидкий бегунок, клавиатура (radiogroup по WAI-ARIA APG), события.
   Событие: ui:segmented:change { value, index, previous }
   API: UIKit.get(el, 'segmented') → { value, index, set(valueOrIndex), refresh() }
   data-value на корне задаёт начальный выбор по value пункта. Работает без JS (см. CSS). */
(function () {
  'use strict';

  UIKit.define('segmented', {
    selector: '[data-ui-segmented]',
    create: function (root, ctx) {
      var knob = ctx.$('.ui-segmented__knob');
      var knobIn = knob ? knob.querySelector('.ui-segmented__knob-in') : null;
      var items = ctx.$$('.ui-segmented__item');
      if (!items.length) return {};

      root.setAttribute('role', root.getAttribute('role') || 'radiogroup');
      items.forEach(function (it) {
        if (!it.hasAttribute('role')) it.setAttribute('role', 'radio');
      });

      function valueOf(item) {
        return item.getAttribute('data-value') || '';
      }
      function isDisabled(item) { return item.disabled || item.getAttribute('aria-disabled') === 'true'; }

      /* Начальный индекс: data-value на корне → aria-checked="true" → первый доступный */
      var initial = -1;
      var rootValue = root.getAttribute('data-value');
      if (rootValue) {
        items.some(function (it, i) { if (valueOf(it) === rootValue) { initial = i; return true; } return false; });
      }
      if (initial < 0) {
        items.some(function (it, i) { if (it.getAttribute('aria-checked') === 'true') { initial = i; return true; } return false; });
      }
      if (initial < 0 || isDisabled(items[initial])) {
        initial = 0;
        for (var i = 0; i < items.length; i++) { if (!isDisabled(items[i])) { initial = i; break; } }
      }
      var current = initial;
      var pendingInstant = null;

      function clearInstantLater() {
        if (pendingInstant) { pendingInstant(); pendingInstant = null; }
        pendingInstant = UIKit.raf(function () {
          pendingInstant = UIKit.raf(function () {
            pendingInstant = null;
            root.removeAttribute('data-instant');
          });
        });
      }

      function place(index, animate) {
        var item = items[index];
        if (!item || !knob) return;
        if (!animate) root.setAttribute('data-instant', '');
        knob.style.setProperty('--ui-seg-x', item.offsetLeft + 'px');
        knob.style.setProperty('--ui-seg-w', item.offsetWidth + 'px');
        if (!animate) {
          /* принудительный reflow, чтобы transition не поехал от нулевой позиции */
          void knob.offsetWidth;
          clearInstantLater();
        }
      }

      function liquidTokens() {
        var cs = getComputedStyle(root);
        var dur = (cs.getPropertyValue('--ui-dur-liquid') || '').trim();
        var ease = (cs.getPropertyValue('--ui-ease-liquid') || '').trim();
        var ms = /ms$/.test(dur) ? parseFloat(dur) : (/s$/.test(dur) ? parseFloat(dur) * 1000 : 520);
        return { duration: isNaN(ms) ? 520 : ms, easing: ease || 'cubic-bezier(.86,0,.07,1)' };
      }

      function stretch() {
        if (!knobIn || UIKit.motion.reduced) return;
        if (knobIn.__uiAnim) { try { knobIn.__uiAnim.cancel(); } catch (e) { /* noop */ } }
        var t = liquidTokens();
        var anim = knobIn.animate(
          [
            { transform: 'scaleX(1)' },
            { transform: 'scaleX(1.11)', offset: 0.5 },
            { transform: 'scaleX(1)' }
          ],
          { duration: t.duration, easing: t.easing }
        );
        knobIn.__uiAnim = anim;
        anim.onfinish = function () { if (knobIn.__uiAnim === anim) knobIn.__uiAnim = null; };
      }

      function select(index, opts) {
        opts = opts || {};
        index = Math.max(0, Math.min(items.length - 1, index));
        if (isDisabled(items[index])) return;
        var previous = current;
        var changed = index !== current;
        if (changed && !opts.silent) {
          var proceed = ctx.emit('beforechange', { value: valueOf(items[index]), index: index, previous: previous }, { cancelable: true });
          if (!proceed) return;
        }
        current = index;
        items.forEach(function (it, i) {
          var on = i === index;
          it.setAttribute('aria-checked', on ? 'true' : 'false');
          it.setAttribute('tabindex', on ? '0' : '-1');
        });
        place(index, true);
        if (changed) {
          stretch();
          if (opts.focus) items[index].focus();
          if (!opts.silent) {
            ctx.emit('change', { value: valueOf(items[index]), index: index, previous: previous });
          }
        }
      }

      function step(dir) {
        var n = items.length;
        for (var k = 1; k <= n; k++) {
          var i = ((current + dir * k) % n + n) % n;
          if (!isDisabled(items[i])) { select(i, { focus: true }); return; }
        }
      }
      function edge(last) {
        for (var k = 0; k < items.length; k++) {
          var i = last ? items.length - 1 - k : k;
          if (!isDisabled(items[i])) { select(i, { focus: true }); return; }
        }
      }

      items.forEach(function (it, i) {
        ctx.on(it, 'click', function () { select(i); });
        ctx.on(it, 'keydown', function (e) {
          switch (e.key) {
            case 'ArrowRight':
            case 'ArrowDown': e.preventDefault(); step(1); break;
            case 'ArrowLeft':
            case 'ArrowUp': e.preventDefault(); step(-1); break;
            case 'Home': e.preventDefault(); edge(false); break;
            case 'End': e.preventDefault(); edge(true); break;
            default: break;
          }
        });
      });

      /* Начальное состояние (без анимации и без события) */
      items.forEach(function (it, i) {
        it.setAttribute('aria-checked', i === current ? 'true' : 'false');
        it.setAttribute('tabindex', i === current ? '0' : '-1');
      });
      place(current, false);

      /* Перепозиционирование при изменении размеров/шрифтов */
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { place(current, false); });
        ro.observe(root);
        items.forEach(function (it) { ro.observe(it); });
        ctx.own(function () { ro.disconnect(); });
      }
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { if (document.contains(root)) place(current, false); });
      }

      ctx.own(function () {
        if (pendingInstant) { pendingInstant(); pendingInstant = null; }
        root.removeAttribute('data-instant');
        if (!knobIn) return;
        if (knobIn.__uiAnim) { try { knobIn.__uiAnim.cancel(); } catch (e) { /* noop */ } }
        knobIn.__uiAnim = null;
      });

      return {
        get value() { return valueOf(items[current]); },
        get index() { return current; },
        set: function (valueOrIndex) {
          if (typeof valueOrIndex === 'number') { select(valueOrIndex); return; }
          for (var i = 0; i < items.length; i++) {
            if (valueOf(items[i]) === String(valueOrIndex)) { select(i); return; }
          }
        },
        refresh: function () { place(current, false); }
      };
    }
  });
})();

/* ── src/primitives/select/select.js ─────────────────────────── */
/* ui-kit · Select (JS) — кастомный выпадающий список поверх нативного <select class="ui-select">.
   Нативный select остаётся в форме (name/value, required, disabled, reset), но визуально скрыт;
   роль видимого контрола играет триггер role="combobox" (кнопка) + портал-listbox в body.
   Клавиатура: Enter/Space/↑/↓ — открыть; ↑/↓ — движение; Home/End; Enter/Space — выбрать;
   Esc — закрыть; Tab — закрыть и уйти; печать — поиск по первым буквам. Клик вне/скролл/resize — закрыть.
   События: нативный change на select (всплывает) + ui:select:change { value, index, label }.
   API: UIKit.get(el, 'select') → { value, open(), close(), refresh() }. Отключить: data-native="true". */
(function () {
  'use strict';

  UIKit.locale.define({
    'select.label': 'Выбор значения',
    'select.placeholder': 'Выберите…',
    'select.empty': 'Нет вариантов'
  });

  /* Токены материала «стекло», которые переносятся на портал-список из обёртки */
  var GLASS_TOKENS = ['--ui-glass-bg', '--ui-glass-line', '--ui-glass-highlight', '--ui-glass-blur', '--ui-glass-saturate', '--ui-glass-shadow'];

  UIKit.define('select', {
    selector: 'select.ui-select',
    create: function (root, ctx) {
      if (root.getAttribute('data-native') === 'true') return {};

      var wrap = root.closest('.ui-select-wrap');
      if (!wrap) {
        if (!root.parentNode) return {};   /* узел вне DOM — нечего улучшать */
        wrap = document.createElement('div');
        wrap.className = 'ui-select-wrap';
        root.parentNode.insertBefore(wrap, root);
        wrap.appendChild(root);
      }

      var uid = ctx.uid('select');
      var listboxId = uid + '-listbox';
      var triggerId = uid + '-trigger';

      /* ── Триггер ────────────────────────────────────────────────────── */
      var trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'ui-select__trigger';
      trigger.setAttribute('id', triggerId);
      trigger.setAttribute('role', 'combobox');
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', listboxId);
      var valSpan = document.createElement('span');
      valSpan.className = 'ui-select__value';
      trigger.appendChild(valSpan);

      (function linkLabel() {
        var labelEl = null;
        if (root.id) {
          try {
            var esc = window.CSS && window.CSS.escape ? window.CSS.escape(root.id) : root.id;
            labelEl = document.querySelector('label[for="' + esc + '"]');
          } catch (e) { labelEl = null; }
        }
        if (!labelEl) labelEl = root.closest('label');
        if (labelEl) {
          if (!labelEl.id) labelEl.setAttribute('id', uid + '-label');
          trigger.setAttribute('aria-labelledby', labelEl.id);
        } else if (root.getAttribute('aria-label')) {
          trigger.setAttribute('aria-label', root.getAttribute('aria-label'));
        } else {
          trigger.setAttribute('aria-label', UIKit.locale.t('select.label'));
        }
      })();

      var size = root.getAttribute('data-size');
      if (size) trigger.setAttribute('data-size', size);
      wrap.insertBefore(trigger, root.nextSibling);
      wrap.setAttribute('data-enhanced', '');
      root.setAttribute('tabindex', '-1');
      root.setAttribute('aria-hidden', 'true');

      /* ── Всплывающий список ─────────────────────────────────────────── */
      var popup = document.createElement('div');
      popup.className = 'ui-select__popup';
      popup.setAttribute('id', listboxId);
      popup.setAttribute('role', 'listbox');
      if (trigger.hasAttribute('aria-labelledby')) popup.setAttribute('aria-labelledby', trigger.getAttribute('aria-labelledby'));
      popup.hidden = true;
      document.body.appendChild(popup);

      var isOpen = false;
      var items = [];        /* { index, label, disabled, el } — позиция в видимом списке */
      var activePos = -1;
      var typeBuf = '';
      var typeT = 0;
      var closePopoverListeners = null;

      function optionLabel(opt) {
        return String(opt.label || opt.textContent || '').replace(/\s+/g, ' ').trim();
      }
      function isOptDisabled(opt) {
        var parent = opt.parentNode;
        return !!(opt.disabled || (parent && parent.tagName === 'OPTGROUP' && parent.disabled));
      }

      function sync() {
        var opt = root.options[root.selectedIndex];
        var text = opt ? optionLabel(opt) : '';
        var empty = !opt || opt.value === '' || opt.hasAttribute('data-placeholder');
        valSpan.textContent = text || UIKit.locale.t('select.placeholder');
        trigger.setAttribute('data-empty', empty ? 'true' : 'false');
        trigger.disabled = !!root.disabled;
        if (root.getAttribute('aria-invalid') === 'true') trigger.setAttribute('aria-invalid', 'true');
        else trigger.removeAttribute('aria-invalid');
        if (root.required) trigger.setAttribute('aria-required', 'true');
        else trigger.removeAttribute('aria-required');
        if (root.getAttribute('aria-describedby')) trigger.setAttribute('aria-describedby', root.getAttribute('aria-describedby'));
        else trigger.removeAttribute('aria-describedby');
        if (isOpen) {
          items.forEach(function (it) { it.el.setAttribute('aria-selected', it.index === root.selectedIndex ? 'true' : 'false'); });
        }
      }

      /* Тема/акцент контейнера переносятся на портал, чтобы список выглядел так же */
      function mirrorScope() {
        ['data-ui-theme', 'data-ui-accent'].forEach(function (attr) {
          var holder = root.closest('[' + attr + ']');
          if (holder) popup.setAttribute(attr, holder.getAttribute(attr));
          else popup.removeAttribute(attr);
        });
        /* Направление письма портала повторяет обёртку (портал живёт в body вне rtl-поддерева) */
        popup.setAttribute('dir', getComputedStyle(wrap).direction === 'rtl' ? 'rtl' : 'ltr');
        mirrorVariant();
      }

      /* Вариант оформления (glass): атрибут ставится на обёртку/триггер/попап,
         а токены --ui-glass-* с обёртки копируются на портал (он живёт в body) */
      function mirrorVariant() {
        var variant = root.getAttribute('data-variant') || wrap.getAttribute('data-variant') || '';
        if (variant) {
          if (wrap.getAttribute('data-variant') !== variant) wrap.setAttribute('data-variant', variant);
          if (trigger.getAttribute('data-variant') !== variant) trigger.setAttribute('data-variant', variant);
          popup.setAttribute('data-variant', variant);
        } else {
          wrap.removeAttribute('data-variant');
          trigger.removeAttribute('data-variant');
          popup.removeAttribute('data-variant');
        }
        if (variant === 'glass') {
          var cs = getComputedStyle(wrap);
          GLASS_TOKENS.forEach(function (t) {
            var v = cs.getPropertyValue(t).trim();
            if (v) popup.style.setProperty(t, v); else popup.style.removeProperty(t);
          });
        } else {
          GLASS_TOKENS.forEach(function (t) { popup.style.removeProperty(t); });
        }
      }

      function buildList() {
        popup.textContent = '';
        items = [];
        var options = root.options;
        var lastGroup = null;
        var oi = 0;
        for (var i = 0; i < options.length; i++) {
          var opt = options[i];
          if (opt.hidden) continue;
          var parent = opt.parentNode;
          if (parent && parent.tagName === 'OPTGROUP') {
            if (parent !== lastGroup) {
              lastGroup = parent;
              if (parent.label) {
                var gEl = document.createElement('div');
                gEl.className = 'ui-select__group';
                gEl.setAttribute('role', 'presentation');
                gEl.textContent = parent.label;
                popup.appendChild(gEl);
              }
            }
          } else {
            lastGroup = null;
          }
          var el = document.createElement('div');
          el.className = 'ui-select__option';
          el.setAttribute('role', 'option');
          el.setAttribute('id', uid + '-opt-' + oi);
          el.setAttribute('data-index', String(i));
          var dis = isOptDisabled(opt);
          if (dis) el.setAttribute('aria-disabled', 'true');
          el.setAttribute('aria-selected', i === root.selectedIndex ? 'true' : 'false');
          var txt = document.createElement('span');
          txt.className = 'ui-select__option-text';
          txt.textContent = optionLabel(opt) || '\u00a0';
          el.appendChild(txt);
          popup.appendChild(el);
          items.push({ index: i, label: optionLabel(opt), disabled: dis, el: el });
          oi++;
        }
        if (!items.length) {
          var em = document.createElement('div');
          em.className = 'ui-select__empty';
          em.textContent = UIKit.locale.t('select.empty');
          popup.appendChild(em);
        }
      }

      function setActive(pos, scroll) {
        if (!items.length) {
          activePos = -1;
          trigger.removeAttribute('aria-activedescendant');
          return;
        }
        activePos = Math.max(0, Math.min(items.length - 1, pos));
        items.forEach(function (it, k) {
          if (k === activePos) it.el.setAttribute('data-active', 'true');
          else it.el.removeAttribute('data-active');
        });
        var cur = items[activePos];
        trigger.setAttribute('aria-activedescendant', cur.el.getAttribute('id'));
        if (scroll !== false) {
          try { cur.el.scrollIntoView({ block: 'nearest' }); } catch (e) { /* noop */ }
        }
      }

      function enabledAt(from, dir) {
        var n = items.length;
        if (!n) return -1;
        for (var k = 0; k < n; k++) {
          var pos = ((from + dir * k) % n + n) % n;
          if (!items[pos].disabled) return pos;
        }
        return -1;
      }
      function move(dir) {
        if (!items.length) return;
        var start = activePos < 0 ? enabledAt(0, 1) : activePos;
        var pos = dir > 0 ? enabledAt(start + 1, 1) : enabledAt(start - 1, -1);
        if (pos >= 0) setActive(pos);
      }

      function place() {
        var r = trigger.getBoundingClientRect();
        var rtl = getComputedStyle(trigger).direction === 'rtl';
        popup.style.minWidth = Math.max(160, Math.round(r.width)) + 'px';
        popup.style.maxWidth = Math.min(360, window.innerWidth - 16) + 'px';
        popup.style.left = '0px';
        popup.style.right = 'auto';
        popup.style.top = '0px';
        popup.style.bottom = 'auto';
        popup.style.maxHeight = '';
        var pw = popup.offsetWidth;
        var ph = popup.offsetHeight;
        /* LTR — по левому краю триггера (inline-start), RTL — по правому краю (тоже inline-start) */
        var rawLeft = rtl ? r.right - pw : r.left;
        var left = Math.max(8, Math.min(rawLeft, window.innerWidth - pw - 8));
        var below = window.innerHeight - r.bottom - 8;
        var above = r.top - 8;
        var fitsBelow = ph <= below || below >= above;
        var top = fitsBelow ? r.bottom + 6 : r.top - ph - 6;
        if (top < 8) top = 8;
        if (top + ph > window.innerHeight - 8) {
          popup.style.maxHeight = Math.max(120, window.innerHeight - top - 8) + 'px';
        }
        popup.style.left = Math.round(left) + 'px';
        popup.style.top = Math.round(top) + 'px';
        popup.setAttribute('data-placement', fitsBelow ? 'bottom' : 'top');
      }

      function onDocDown(e) {
        if (!isOpen) return;
        if (popup.contains(e.target) || wrap.contains(e.target)) return;
        close(false);
      }
      function onScroll(e) {
        if (!isOpen) return;
        if (e && e.target && e.target.nodeType === 1 && popup.contains(e.target)) return;
        close(false);
      }
      function onResize() { if (isOpen) close(false); }

      function open() {
        sync();
        if (isOpen || root.disabled) return;
        /* Внутри нативного <dialog open> (top layer) портал в body оказался бы под диалогом —
           монтируем список в сам диалог; вне диалога — как обычно в body. */
        var host = root.closest('dialog[open]') || document.body;
        if (popup.parentNode !== host) host.appendChild(popup);
        buildList();
        mirrorScope();
        isOpen = true;
        popup.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        wrap.setAttribute('data-open', 'true');
        var start = -1;
        items.some(function (it, k) { if (it.index === root.selectedIndex) { start = k; return true; } return false; });
        if (start < 0 || items[start].disabled) start = enabledAt(0, 1);
        popup.style.visibility = 'hidden';
        place();
        popup.style.visibility = '';
        setActive(start, false);
        var offDown = UIKit.on(document, 'pointerdown', onDocDown, { capture: true });
        var offScroll = UIKit.on(window, 'scroll', onScroll, { capture: true, passive: true });
        var offResize = UIKit.on(window, 'resize', onResize);
        closePopoverListeners = function () {
          offDown(); offScroll(); offResize();
          closePopoverListeners = null;
        };
      }

      function close(focusTrigger) {
        if (!isOpen) return;
        isOpen = false;
        popup.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        trigger.removeAttribute('aria-activedescendant');
        wrap.removeAttribute('data-open');
        if (closePopoverListeners) closePopoverListeners();
        if (focusTrigger && document.activeElement !== trigger) trigger.focus();
      }

      function choose(pos) {
        var it = items[pos];
        if (!it || it.disabled) return;
        var changed = root.selectedIndex !== it.index;
        root.selectedIndex = it.index;
        sync();
        close(true);
        if (changed) {
          root.dispatchEvent(new Event('change', { bubbles: true }));
          ctx.emit('change', { value: root.value, index: root.selectedIndex, label: it.label });
        }
      }

      /* ── События триггера ───────────────────────────────────────────── */
      ctx.on(trigger, 'pointerenter', function () { if (!isOpen) sync(); });
      ctx.on(trigger, 'focus', function () { if (!isOpen) sync(); });
      ctx.on(trigger, 'click', function () { if (isOpen) close(true); else open(); });
      ctx.on(trigger, 'keydown', function (e) {
        var k = e.key;
        if (k === 'ArrowDown' || k === 'ArrowUp') {
          e.preventDefault();
          if (!isOpen) { open(); return; }
          move(k === 'ArrowDown' ? 1 : -1);
          return;
        }
        if (k === 'Home' || k === 'End') {
          if (!isOpen) return;
          e.preventDefault();
          var pos = k === 'Home' ? enabledAt(0, 1) : enabledAt(-1, -1);
          if (pos >= 0) setActive(pos);
          return;
        }
        if (k === 'Enter' || k === ' ') {
          e.preventDefault();
          if (!isOpen) { open(); return; }
          if (activePos >= 0) choose(activePos);
          return;
        }
        if (k === 'Escape' || k === 'Esc') {
          if (!isOpen) return;
          e.preventDefault();
          close(true);
          return;
        }
        if (k === 'Tab') {
          if (isOpen) close(false);
          return;
        }
        if (isOpen && k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          var now = performance.now();
          if (now - typeT > 600) typeBuf = '';
          typeT = now;
          typeBuf += k.toLowerCase();
          for (var j = 0; j < items.length; j++) {
            if (!items[j].disabled && items[j].label.toLowerCase().indexOf(typeBuf) === 0) { setActive(j); break; }
          }
        }
      });
      ctx.on(trigger, 'blur', function () { if (isOpen) close(false); });

      /* ── События списка ─────────────────────────────────────────────── */
      ctx.on(popup, 'pointerdown', function (e) { e.preventDefault(); });
      ctx.on(popup, 'click', function (e) {
        var el = e.target.closest ? e.target.closest('.ui-select__option') : null;
        if (!el) return;
        for (var k = 0; k < items.length; k++) {
          if (items[k].el === el) { choose(k); return; }
        }
      });
      ctx.on(popup, 'pointermove', function (e) {
        var el = e.target.closest ? e.target.closest('.ui-select__option') : null;
        if (!el) return;
        for (var k = 0; k < items.length; k++) {
          if (items[k].el === el) {
            if (!items[k].disabled && k !== activePos) setActive(k, false);
            return;
          }
        }
      });

      /* ── Синхронизация с нативным select ────────────────────────────── */
      ctx.on(root, 'change', function () { sync(); });
      var form = root.form || root.closest('form');
      if (form) {
        ctx.on(form, 'reset', function () {
          setTimeout(function () { if (document.contains(root)) sync(); }, 0);
        });
      }

      mirrorVariant();
      sync();

      ctx.own(function () {
        if (isOpen) close(false);
        if (closePopoverListeners) closePopoverListeners();
        if (popup.parentNode !== document.body) document.body.appendChild(popup);
        popup.remove();
        trigger.remove();
        wrap.removeAttribute('data-enhanced');
        wrap.removeAttribute('data-open');
        root.removeAttribute('tabindex');
        root.removeAttribute('aria-hidden');
      });

      return {
        get value() { return root.value; },
        open: open,
        close: function () { close(false); },
        refresh: sync
      };
    }
  });
})();

/* ── src/primitives/slider/slider.js ─────────────────────────── */
/* ui-kit · Slider (JS) — ползунок значения и диапазона: drag, клавиатура, ARIA, события.
   Разметка: <div class="ui-slider" data-ui-slider data-min="0" data-max="100" data-value="40" data-step="1"
                   data-label="Комиссия" data-suffix="%"></div>
   Диапазон: добавить data-range и data-value="25,75".
   События: ui:slider:input { value, values } (во время перетаскивания), ui:slider:change { value, values }
   (отпускание указателя или шаг с клавиатуры). API: UIKit.get(el, 'slider') → { value, values, set(v, {silent}), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'slider.label': 'Значение',
    'slider.rangeMin': '{label} — минимум',
    'slider.rangeMax': '{label} — максимум'
  });

  function decimalsOf(n) {
    var s = String(n);
    var i = s.indexOf('.');
    return i === -1 ? 0 : s.length - i - 1;
  }

  UIKit.define('slider', {
    selector: '[data-ui-slider]',
    create: function (root, ctx) {
      var range = root.hasAttribute('data-range');
      var min = parseFloat(root.getAttribute('data-min'));
      if (!isFinite(min)) min = 0;
      var max = parseFloat(root.getAttribute('data-max'));
      if (!isFinite(max) || max <= min) max = min + 100;
      var step = Math.abs(parseFloat(root.getAttribute('data-step') || '1')) || 1;
      var span = max - min;
      var suffix = root.getAttribute('data-suffix') || '';
      var label = root.getAttribute('aria-label') || root.getAttribute('data-label') || UIKit.locale.t('slider.label');
      var dec = Math.max(decimalsOf(step), decimalsOf(min));
      var disabled = root.hasAttribute('data-disabled');

      function snap(v) { return UIKit.util.snapValue(v, min, max, step); }
      function parseValue(raw) {
        return String(raw === null || raw === undefined ? '' : raw).split(/[,\s]+/).map(parseFloat).filter(function (n) { return !isNaN(n); });
      }
      var init = parseValue(root.getAttribute('data-value') !== null ? root.getAttribute('data-value') : (range ? min + ',' + max : min + span / 2));
      var v0 = snap(init.length ? init[0] : (range ? min : min + span / 2));
      var v1 = range ? snap(init.length > 1 ? init[1] : max) : v0;
      if (range && v0 > v1) { var swap = v0; v0 = v1; v1 = swap; }

      /* fmt — машинная запись (точка) для aria-valuenow/min/max; txt — человеческая (запятая) для aria-valuetext */
      function fmt(v) {
        var s = v.toFixed(dec);
        if (dec > 0) s = s.replace(/0+$/, '').replace(/[.,]$/, '');
        return s;
      }
      function txt(v) { return fmt(v).replace('.', ',') + suffix; }

      /* ── Разметка ───────────────────────────────────────────────────── */
      root.textContent = '';
      if (range) root.classList.add('ui-slider--range');
      if (disabled) root.classList.add('is-disabled');
      var track = document.createElement('div');
      track.className = 'ui-slider__track';
      var fill = document.createElement('div');
      fill.className = 'ui-slider__fill';
      track.appendChild(fill);
      var count = range ? 2 : 1;
      var thumbs = [];
      for (var i = 0; i < count; i++) {
        var th = document.createElement('div');
        th.className = 'ui-slider__thumb';
        th.setAttribute('role', 'slider');
        th.setAttribute('tabindex', disabled ? '-1' : '0');
        th.setAttribute('aria-valuemin', fmt(min));
        th.setAttribute('aria-valuemax', fmt(max));
        th.setAttribute('aria-orientation', 'horizontal');
        th.setAttribute('aria-label', range
          ? UIKit.locale.t(i === 0 ? 'slider.rangeMin' : 'slider.rangeMax', { label: label })
          : label);
        th.setAttribute('data-thumb', String(i));
        track.appendChild(th);
        thumbs.push(th);
      }
      root.appendChild(track);

      function currentValues() { return range ? [v0, v1] : [v0]; }
      function result() { return range ? [v0, v1] : v0; }
      function isRtl() { return getComputedStyle(root).direction === 'rtl'; }
      function render() {
        var rtl = isRtl();
        var p0 = (v0 - min) / span;
        var p1 = range ? (v1 - min) / span : p0;
        /* Физические координаты от левого края: в RTL значение 0 — справа, поэтому позиция зеркалируется (1 − p) */
        var x0 = rtl ? 1 - p0 : p0;
        var x1 = rtl ? 1 - p1 : p1;
        var fillStart, fillSpan;
        if (range) {
          fillStart = Math.min(x0, x1);
          fillSpan = Math.abs(x1 - x0);
        } else {
          fillStart = rtl ? 1 - p0 : 0;
          fillSpan = p0;
        }
        fill.style.transform = 'translateX(' + (fillStart * 100).toFixed(3) + '%) scaleX(' + fillSpan.toFixed(4) + ')';
        thumbs[0].style.left = (x0 * 100).toFixed(3) + '%';
        thumbs[0].setAttribute('aria-valuenow', fmt(v0));
        thumbs[0].setAttribute('aria-valuetext', txt(v0));
        if (range) {
          thumbs[1].style.left = (x1 * 100).toFixed(3) + '%';
          thumbs[1].setAttribute('aria-valuenow', fmt(v1));
          thumbs[1].setAttribute('aria-valuetext', txt(v1));
        }
      }
      function emitCommit() {
        var detail = { value: result(), values: currentValues() };
        ctx.emit('input', detail);
        ctx.emit('change', detail);
      }
      function setThumb(idx, next, commit) {
        if (disabled) return false;
        next = snap(next);
        var changed = false;
        if (range) {
          if (idx === 0) { next = Math.min(next, v1); if (next !== v0) { v0 = next; changed = true; } }
          else { next = Math.max(next, v0); if (next !== v1) { v1 = next; changed = true; } }
        } else if (next !== v0) { v0 = next; changed = true; }
        if (changed) {
          render();
          if (commit) emitCommit();
          else ctx.emit('input', { value: result(), values: currentValues() });
        }
        return changed;
      }
      function valueFromX(clientX) {
        var r = track.getBoundingClientRect();
        if (!r.width) return v0;
        var p = isRtl() ? (r.right - clientX) / r.width : (clientX - r.left) / r.width;
        p = Math.max(0, Math.min(1, p));
        return min + p * span;
      }

      /* ── Указатель ──────────────────────────────────────────────────── */
      var drag = null;
      ctx.on(root, 'pointerdown', function (e) {
        if (disabled) return;
        if (e.button !== undefined && e.button !== 0) return;
        var thumbEl = e.target && e.target.closest ? e.target.closest('.ui-slider__thumb') : null;
        var fromX = valueFromX(e.clientX);
        var idx = 0;
        if (range) idx = thumbEl ? parseInt(thumbEl.getAttribute('data-thumb'), 10) : (Math.abs(fromX - v0) <= Math.abs(fromX - v1) ? 0 : 1);
        var th = thumbs[idx];
        drag = { idx: idx, id: e.pointerId, moved: false };
        root.classList.add('is-drag');
        for (var i = 0; i < thumbs.length; i++) thumbs[i].classList.remove('is-active');
        th.classList.add('is-active');
        try { th.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
        try { th.focus({ preventScroll: true }); } catch (err) { /* noop */ }
        if (!thumbEl && setThumb(idx, fromX, false)) drag.moved = true;
        e.preventDefault();
      });
      ctx.on(root, 'pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (setThumb(drag.idx, valueFromX(e.clientX), false)) drag.moved = true;
      });
      function onUp(e) {
        if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
        var cur = drag;
        drag = null;
        root.classList.remove('is-drag');
        for (var i = 0; i < thumbs.length; i++) thumbs[i].classList.remove('is-active');
        try { thumbs[cur.idx].releasePointerCapture(cur.id); } catch (err) { /* noop */ }
        if (cur.moved) emitCommit();
      }
      ctx.on(root, 'pointerup', onUp);
      ctx.on(root, 'pointercancel', onUp);

      /* ── Клавиатура ─────────────────────────────────────────────────── */
      ctx.on(root, 'keydown', function (e) {
        var th = e.target && e.target.closest ? e.target.closest('.ui-slider__thumb') : null;
        if (!th || disabled) return;
        var idx = parseInt(th.getAttribute('data-thumb'), 10) || 0;
        var cur = idx === 0 ? v0 : v1;
        var next = cur;
        var rtl = isRtl();
        switch (e.key) {
          case 'ArrowRight': next = rtl ? cur - step : cur + step; break;
          case 'ArrowLeft': next = rtl ? cur + step : cur - step; break;
          case 'ArrowUp': next = cur + step; break;
          case 'ArrowDown': next = cur - step; break;
          case 'PageUp': next = cur + step * 10; break;
          case 'PageDown': next = cur - step * 10; break;
          case 'Home': next = range && idx === 1 ? v0 : min; break;
          case 'End': next = range && idx === 0 ? v1 : max; break;
          default: return;
        }
        e.preventDefault();
        setThumb(idx, next, true);
      });

      render();

      return {
        get value() { return result(); },
        get values() { return currentValues(); },
        set: function (v, opts) {
          if (range) {
            var arr = Array.isArray(v) ? v : parseValue(v);
            arr = arr.map(parseFloat).filter(function (n) { return !isNaN(n); });
            if (arr.length < 2) return;
            var a = snap(arr[0]), b = snap(arr[1]);
            if (a > b) { var t = a; a = b; b = t; }
            v0 = a; v1 = b;
          } else {
            var n = parseFloat(v);
            if (isNaN(n)) return;
            v0 = snap(n);
          }
          render();
          if (!opts || !opts.silent) emitCommit();
        },
        refresh: render
      };
    }
  });
})();

/* ── src/primitives/stepper/stepper.js ───────────────────────── */
/* ui-kit · Stepper (JS) — числовое поле со счётчиком: кнопки −/+, ввод, клавиатура, границы, ARIA spinbutton.
   Разметка: <div class="ui-stepper" data-ui-stepper data-min="1" data-max="12" data-step="1" data-value="3"
                   data-label="Количество маршрутов" [data-suffix="%"] [data-size="sm"] [data-disabled]></div>
   Событие: ui:stepper:change { value, previous }. API: UIKit.get(el, 'stepper') → { value, set(v, {silent}), stepUp(), stepDown(), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'stepper.label': 'Число',
    'stepper.decrease': 'Уменьшить',
    'stepper.increase': 'Увеличить'
  });

  var ICON_MINUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>';
  var ICON_PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

  function decimalsOf(n) {
    var s = String(n);
    var i = s.indexOf('.');
    return i === -1 ? 0 : s.length - i - 1;
  }

  UIKit.define('stepper', {
    selector: '[data-ui-stepper]',
    create: function (root, ctx) {
      var min = parseFloat(root.getAttribute('data-min'));
      if (isNaN(min)) min = -Infinity;
      var max = parseFloat(root.getAttribute('data-max'));
      if (isNaN(max)) max = Infinity;
      if (max < min) max = min;
      var step = Math.abs(parseFloat(root.getAttribute('data-step') || '1')) || 1;
      var suffix = root.getAttribute('data-suffix') || '';
      var label = root.getAttribute('aria-label') || root.getAttribute('data-label') || UIKit.locale.t('stepper.label');
      var disabled = root.hasAttribute('data-disabled');
      var dec = Math.max(decimalsOf(step), isFinite(min) ? decimalsOf(min) : 0);
      var pow = Math.pow(10, dec + 2);
      var value = parseFloat(root.getAttribute('data-value') !== null ? root.getAttribute('data-value') : (isFinite(min) ? min : 0));
      if (isNaN(value)) value = 0;
      value = clampSnap(value);

      function clampSnap(v) {
        v = Math.max(min, Math.min(max, v));
        var base = isFinite(min) ? min : 0;
        var k = Math.round((v - base) / step);
        v = base + k * step;
        v = Math.max(min, Math.min(max, v));
        return Math.round(v * pow) / pow;
      }
      /* num — машинная запись (точка) для aria-valuenow/min/max; fmt — отображаемая (запятая) */
      function num(v) {
        var s = v.toFixed(Math.min(dec, 6));
        if (dec > 0) s = s.replace(/0+$/, '').replace(/[.,]$/, '');
        return s;
      }
      function fmt(v) { return num(v).replace('.', ','); }
      function parseInput(text) {
        var t = String(text || '').trim().replace(/\s+/g, '').replace(',', '.').replace(/[^\d.+-]/g, '');
        var n = parseFloat(t);
        return isNaN(n) ? null : n;
      }

      /* ── Разметка ───────────────────────────────────────────────────── */
      root.textContent = '';
      var btnDown = document.createElement('button');
      btnDown.type = 'button';
      btnDown.className = 'ui-stepper__btn';
      btnDown.setAttribute('data-step-dir', '-1');
      btnDown.setAttribute('aria-label', UIKit.locale.t('stepper.decrease'));
      btnDown.innerHTML = ICON_MINUS;
      var input = document.createElement('input');
      input.type = 'text';
      input.className = 'ui-stepper__input';
      input.setAttribute('inputmode', dec > 0 ? 'decimal' : 'numeric');
      input.setAttribute('autocomplete', 'off');
      input.setAttribute('spellcheck', 'false');
      input.setAttribute('role', 'spinbutton');
      if (isFinite(min)) input.setAttribute('aria-valuemin', num(min));
      if (isFinite(max)) input.setAttribute('aria-valuemax', num(max));
      input.setAttribute('aria-label', label);
      if (disabled) input.disabled = true;
      var btnUp = document.createElement('button');
      btnUp.type = 'button';
      btnUp.className = 'ui-stepper__btn';
      btnUp.setAttribute('data-step-dir', '1');
      btnUp.setAttribute('aria-label', UIKit.locale.t('stepper.increase'));
      btnUp.innerHTML = ICON_PLUS;
      root.appendChild(btnDown);
      root.appendChild(input);
      if (suffix) {
        var unit = document.createElement('span');
        unit.className = 'ui-stepper__unit';
        unit.setAttribute('aria-hidden', 'true');
        unit.textContent = suffix;
        root.appendChild(unit);
      }
      root.appendChild(btnUp);

      function render() {
        input.value = fmt(value);
        input.setAttribute('aria-valuenow', num(value));
        input.setAttribute('aria-valuetext', fmt(value) + suffix);
        btnDown.disabled = disabled || value <= min;
        btnUp.disabled = disabled || value >= max;
      }
      function commit(next, silent) {
        next = clampSnap(next);
        var previous = value;
        if (next === value) { render(); return false; }
        value = next;
        render();
        if (!silent) ctx.emit('change', { value: value, previous: previous });
        return true;
      }

      ctx.on(btnDown, 'click', function () { commit(value - step, false); });
      ctx.on(btnUp, 'click', function () { commit(value + step, false); });
      ctx.on(input, 'keydown', function (e) {
        if (disabled) return;
        var next = value;
        switch (e.key) {
          case 'ArrowUp': case 'ArrowRight': next = value + step; break;
          case 'ArrowDown': case 'ArrowLeft': next = value - step; break;
          case 'PageUp': next = value + step * 10; break;
          case 'PageDown': next = value - step * 10; break;
          case 'Home': next = isFinite(min) ? min : value; break;
          case 'End': next = isFinite(max) ? max : value; break;
          case 'Enter': {
            e.preventDefault();
            var typed = parseInput(input.value);
            if (typed === null) render(); else commit(typed, false);
            return;
          }
          case 'Escape': e.preventDefault(); render(); return;
          default: return;
        }
        e.preventDefault();
        commit(next, false);
      });
      ctx.on(input, 'blur', function () {
        if (disabled) return;
        var typed = parseInput(input.value);
        if (typed === null) render(); else commit(typed, false);
      });
      ctx.on(input, 'focus', function () { try { input.select(); } catch (e) { /* noop */ } });

      render();

      return {
        get value() { return value; },
        set: function (v, opts) {
          var n = parseFloat(v);
          if (isNaN(n)) return;
          commit(n, !!(opts && opts.silent));
        },
        stepUp: function () { commit(value + step, false); },
        stepDown: function () { commit(value - step, false); },
        refresh: render
      };
    }
  });
})();

/* ── src/primitives/tabs/tabs.js ─────────────────────────────── */
/* ui-kit · Tabs (JS) — вкладки: жидкий бегунок, roving tabindex, клавиатура, события.
   Разметка: <div class="ui-tabs" data-ui-tabs> … .ui-tabs__list > .ui-tabs__tab[data-value] … .ui-tabs__panel[data-tab-panel] … </div>
   Вариант: data-variant="pill" на корне. Начальная вкладка — aria-selected="true" или первая.
   Клавиатура: ←/→ (по кругу), Home/End; активная вкладка следует за фокусом.
   Событие: ui:tabs:change { index, value, previous }. API: UIKit.get(el, 'tabs') → { value, index, select(valueOrIndex), refresh() }. */
(function () {
  'use strict';

  UIKit.define('tabs', {
    selector: '[data-ui-tabs]',
    create: function (root, ctx) {
      var list = ctx.$('.ui-tabs__list') || ctx.$('[role="tablist"]');
      if (!list) return {};
      var tabs = ctx.$$('.ui-tabs__tab');
      if (!tabs.length) return {};
      var panels = ctx.$$('.ui-tabs__panel');
      var indicator = list.querySelector('.ui-tabs__indicator');
      if (!indicator) {
        indicator = document.createElement('span');
        indicator.className = 'ui-tabs__indicator';
        indicator.setAttribute('aria-hidden', 'true');
        list.insertBefore(indicator, list.firstChild);
      }
      list.setAttribute('role', 'tablist');
      var base = ctx.uid('tabs');
      var index = 0;
      var map = [];

      tabs.forEach(function (tab, i) {
        var value = tab.getAttribute('data-value') || String(i);
        if (!tab.getAttribute('data-value')) tab.setAttribute('data-value', value);
        if (!tab.getAttribute('id')) tab.setAttribute('id', base + '-t' + i);
        tab.setAttribute('role', 'tab');
        tab.setAttribute('type', 'button');
        if (tab.getAttribute('aria-selected') === 'true') index = i;
        var panel = null;
        for (var p = 0; p < panels.length; p++) {
          if (panels[p].getAttribute('data-tab-panel') === value) { panel = panels[p]; break; }
        }
        if (!panel && panels[i]) panel = panels[i];
        if (panel) {
          if (!panel.getAttribute('id')) panel.setAttribute('id', base + '-p' + i);
          panel.setAttribute('role', 'tabpanel');
          panel.setAttribute('aria-labelledby', tab.getAttribute('id'));
          panel.setAttribute('tabindex', '0');
          tab.setAttribute('aria-controls', panel.getAttribute('id'));
        }
        map.push(panel);
      });

      function valueAt(i) { return tabs[i] ? tabs[i].getAttribute('data-value') : null; }

      function place() {
        var tab = tabs[index];
        if (!tab) return;
        if (!list.clientWidth) return;
        var lr = list.getBoundingClientRect();
        var tr = tab.getBoundingClientRect();
        var left = tr.left - lr.left - list.clientLeft + list.scrollLeft;
        /* ширина в px + translateX: скругления пилюли не искажаются (в отличие от scaleX) */
        indicator.style.width = tr.width.toFixed(2) + 'px';
        indicator.style.transform = 'translateX(' + left.toFixed(2) + 'px)';
        indicator.setAttribute('data-on', 'true');
      }

      function activate(next, opts) {
        opts = opts || {};
        if (next < 0 || next >= tabs.length || tabs[next].disabled) return;
        var previous = index;
        index = next;
        tabs.forEach(function (tab, i) {
          var on = i === index;
          tab.setAttribute('aria-selected', String(on));
          tab.setAttribute('tabindex', on ? '0' : '-1');
        });
        map.forEach(function (panel, i) {
          if (panel) panel.hidden = i !== index;
        });
        place();
        if (!opts.silent && previous !== index) {
          ctx.emit('change', { index: index, value: valueAt(index), previous: previous });
        }
      }

      function focusAt(i) {
        activate(i);
        tabs[i].focus();
        try { tabs[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* noop */ }
      }
      function move(dir) {
        var n = tabs.length, i = index;
        for (var step = 0; step < n; step++) {
          i = (i + dir + n) % n;
          if (!tabs[i].disabled) break;
        }
        if (tabs[i].disabled) return;
        focusAt(i);
      }
      function edge(dir) {
        var n = tabs.length, i;
        if (dir > 0) {
          for (i = n - 1; i >= 0; i--) if (!tabs[i].disabled) { focusAt(i); return; }
        } else {
          for (i = 0; i < n; i++) if (!tabs[i].disabled) { focusAt(i); return; }
        }
      }

      ctx.on(list, 'click', function (e) {
        var tab = e.target && e.target.closest ? e.target.closest('.ui-tabs__tab') : null;
        if (!tab || !list.contains(tab)) return;
        var i = tabs.indexOf(tab);
        if (i === -1 || tab.disabled) return;
        activate(i);
      });

      ctx.on(list, 'keydown', function (e) {
        var tab = e.target && e.target.closest ? e.target.closest('.ui-tabs__tab') : null;
        if (!tab) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); move(1); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
        else if (e.key === 'Home') { e.preventDefault(); edge(-1); }
        else if (e.key === 'End') { e.preventDefault(); edge(1); }
      });

      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { place(); });
        ro.observe(list);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', place);
      }
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { if (document.contains(root)) place(); });
      }

      activate(index, { silent: true });
      ctx.raf(function () { root.setAttribute('data-ready', ''); place(); });

      return {
        get value() { return valueAt(index); },
        get index() { return index; },
        select: function (v) {
          var i = typeof v === 'number' ? v : tabs.findIndex(function (tab) { return tab.getAttribute('data-value') === String(v); });
          if (i >= 0) activate(i);
        },
        refresh: place
      };
    }
  });
})();

/* ── src/primitives/tag-input/tag-input.js ───────────────────── */
/* ui-kit · TagInput (JS) — поле ввода тегов-чипов: Enter/запятая, Backspace, лимит, дубли, скрытый input.
   Разметка: <div class="ui-tag-input" data-ui-tag-input data-name="skills" data-value="Figma,React" data-max="6"></div>
   Атрибуты: data-value, data-name, data-max, data-separator (по умолчанию «,»), data-placeholder, data-label, data-size, data-disabled.
   Событие: ui:tag-input:change { values }. API: UIKit.get(el, 'tag-input') → { values, add(v), remove(v|i), clear(), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'tag-input.label': 'Теги',
    'tag-input.placeholder': 'Добавить тег…',
    'tag-input.remove': 'Удалить «{tag}»',
    'tag-input.added': 'Тег «{tag}» добавлен',
    'tag-input.removed': 'Тег «{tag}» удалён',
    'tag-input.limit': 'Достигнут лимит тегов: {max}',
    'tag-input.duplicate': 'Тег «{tag}» уже добавлен'
  });

  var X_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  UIKit.define('tag-input', {
    selector: '[data-ui-tag-input]',
    create: function (root, ctx) {
      var disabled = root.hasAttribute('data-disabled') && root.getAttribute('data-disabled') !== 'false';
      var max = Math.max(0, parseInt(root.getAttribute('data-max') || '0', 10) || 0);
      var name = root.getAttribute('data-name') || '';
      var sep = root.getAttribute('data-separator') || ',';
      var label = root.getAttribute('data-label') || UIKit.locale.t('tag-input.label');
      var placeholder = root.getAttribute('data-placeholder') || UIKit.locale.t('tag-input.placeholder');
      var values = [];
      var initial = (root.getAttribute('data-value') || '').split(sep);
      var lower = function (s) { return String(s).trim().toLowerCase(); };
      function indexOfValue(v) {
        var k = lower(v);
        for (var i = 0; i < values.length; i++) if (lower(values[i]) === k) return i;
        return -1;
      }
      initial.forEach(function (raw) {
        var v = String(raw || '').trim();
        if (!v) return;
        if (indexOfValue(v) !== -1) return;
        if (max && values.length >= max) return;
        values.push(v);
      });

      root.textContent = '';
      var control = document.createElement('div');
      control.className = 'ui-tag-input__control';
      var field = document.createElement('input');
      field.type = 'text';
      field.className = 'ui-tag-input__field';
      field.setAttribute('autocomplete', 'off');
      field.setAttribute('autocapitalize', 'off');
      field.setAttribute('spellcheck', 'false');
      field.setAttribute('aria-label', label);
      field.placeholder = placeholder;
      field.disabled = disabled;
      control.appendChild(field);
      root.appendChild(control);

      var hidden = null;
      if (name) {
        hidden = document.createElement('input');
        hidden.type = 'hidden';
        hidden.name = name;
        root.appendChild(hidden);
      }
      var status = document.createElement('span');
      status.className = 'ui-sr-only';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      root.appendChild(status);

      function announce(msg) {
        status.textContent = '';
        status.textContent = msg;
      }
      function sync() {
        if (hidden) hidden.value = values.join(sep);
        root.toggleAttribute('data-full', max > 0 && values.length >= max);
        field.placeholder = max > 0 && values.length >= max ? '' : placeholder;
      }
      function render() {
        Array.prototype.slice.call(control.querySelectorAll('.ui-tag-input__tag')).forEach(function (el) { el.remove(); });
        values.forEach(function (v, i) {
          var tag = document.createElement('span');
          tag.className = 'ui-tag-input__tag';
          var text = document.createElement('span');
          text.className = 'ui-tag-input__text';
          text.textContent = v;
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ui-tag-input__remove';
          btn.setAttribute('data-tag-remove', String(i));
          btn.setAttribute('aria-label', UIKit.locale.t('tag-input.remove', { tag: v }));
          btn.innerHTML = X_ICON;
          btn.disabled = disabled;
          tag.appendChild(text);
          tag.appendChild(btn);
          control.insertBefore(tag, field);
        });
        sync();
      }
      function emitChange() { ctx.emit('change', { values: values.slice() }); }
      function add(raw) {
        if (disabled) return false;
        var v = String(raw === null || raw === undefined ? '' : raw).replace(/\s+/g, ' ').trim();
        if (!v) return false;
        if (indexOfValue(v) !== -1) {
          announce(UIKit.locale.t('tag-input.duplicate', { tag: v }));
          return false;
        }
        if (max && values.length >= max) {
          announce(UIKit.locale.t('tag-input.limit', { max: max }));
          return false;
        }
        values.push(v);
        render();
        emitChange();
        announce(UIKit.locale.t('tag-input.added', { tag: v }));
        return true;
      }
      function removeAt(i) {
        if (disabled || i < 0 || i >= values.length) return false;
        var removed = values.splice(i, 1)[0];
        render();
        emitChange();
        announce(UIKit.locale.t('tag-input.removed', { tag: removed }));
        return true;
      }
      function addMany(text) {
        var parts = String(text || '').split(sep).join('\n').split(/\r?\n/);
        var added = false;
        parts.forEach(function (p) { if (add(p)) added = true; });
        return added;
      }

      ctx.on(field, 'keydown', function (e) {
        if (disabled) return;
        if (e.key === 'Enter' || e.key === sep || (sep === ',' && e.key === ',')) {
          e.preventDefault();
          if (field.value.trim()) {
            if (add(field.value)) field.value = '';
          }
        } else if (e.key === 'Backspace' && !field.value && values.length) {
          e.preventDefault();
          removeAt(values.length - 1);
        }
      });
      ctx.on(field, 'paste', function (e) {
        if (disabled) return;
        var text = e.clipboardData && e.clipboardData.getData ? e.clipboardData.getData('text') : '';
        if (text && (text.indexOf(sep) !== -1 || text.indexOf('\n') !== -1)) {
          e.preventDefault();
          addMany(text);
          field.value = '';
        }
      });
      ctx.on(control, 'click', function (e) {
        if (disabled) return;
        var btn = e.target && e.target.closest ? e.target.closest('[data-tag-remove]') : null;
        if (btn) {
          removeAt(parseInt(btn.getAttribute('data-tag-remove'), 10));
          try { field.focus({ preventScroll: true }); } catch (err) { field.focus(); }
        } else {
          field.focus();
        }
      });

      render();

      return {
        get values() { return values.slice(); },
        add: add,
        remove: function (vOrIndex) {
          if (typeof vOrIndex === 'number') return removeAt(vOrIndex);
          return removeAt(indexOfValue(vOrIndex));
        },
        clear: function () {
          if (disabled || !values.length) return false;
          values = [];
          render();
          emitChange();
          return true;
        },
        refresh: function () { render(); }
      };
    }
  });
})();

/* ── src/primitives/textarea/textarea.js ─────────────────────── */
/* ui-kit · Textarea (JS-улучшение) — авто-рост высоты по содержимому.
   <textarea class="ui-textarea" data-ui-textarea rows="2"></textarea>
   data-auto-grow="false" — отключить. Без JS поле работает как обычная textarea. */
(function () {
  'use strict';

  UIKit.define('textarea', {
    selector: '[data-ui-textarea]',
    create: function (root, ctx) {
      if (root.tagName !== 'TEXTAREA') return {};
      var auto = root.getAttribute('data-auto-grow') !== 'false';

      function resize() {
        if (!auto) return;
        root.style.height = 'auto';
        var h = root.scrollHeight;
        /* если элемент скрыт (display:none), не схлопываем его в 0 */
        root.style.height = h > 0 ? h + 'px' : '';
      }

      ctx.on(root, 'input', resize);
      ctx.on(window, 'resize', resize);
      ctx.own(function () { root.style.height = ''; });

      resize();
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { if (document.contains(root)) resize(); });
      }

      return { resize: resize };
    }
  });
})();

/* ── src/primitives/toggle-group/toggle-group.js ─────────────── */
/* ui-kit · ToggleGroup (JS) — один или несколько выбранных пунктов, roving tabindex для single.
   Разметка:
   <div class="ui-toggle-group" data-ui-toggle-group role="group" aria-label="Вид" [data-multiple] [data-allow-empty]>
     <button type="button" class="ui-toggle ui-toggle-group__item" data-value="grid" aria-pressed="true">Сетка</button>
     <button type="button" class="ui-toggle ui-toggle-group__item" data-value="list" aria-pressed="false">Список</button>
   </div>
   Клавиатура (single): ←/→/↑/↓ — соседний пункт (выбор следует за фокусом), Home/End — крайние; Enter/Space — нативная кнопка.
   Событие: ui:toggle-group:change { value, values } (в single value — строка или null; в multiple value = null, values — массив).
   API: UIKit.get(el, 'toggle-group') → { value, values, set(v, { silent }), refresh() }. */
(function () {
  'use strict';

  UIKit.define('toggle-group', {
    selector: '[data-ui-toggle-group]',
    create: function (root, ctx) {
      var multiple = root.hasAttribute('data-multiple');
      var allowEmpty = root.hasAttribute('data-allow-empty');
      var items = ctx.$$('.ui-toggle-group__item');

      function valueOf(item) { return item ? item.getAttribute('data-value') : null; }
      function isDisabled(item) { return !!item.disabled || item.getAttribute('aria-disabled') === 'true'; }
      function pressedOf(item) { return item.getAttribute('aria-pressed') === 'true'; }
      function setPressed(item, on) {
        item.setAttribute('aria-pressed', String(!!on));
        item.classList.toggle('is-pressed', !!on);
      }
      function values() {
        var out = [];
        items.forEach(function (it) { if (pressedOf(it)) out.push(valueOf(it)); });
        return out;
      }
      function syncTabs() {
        if (multiple) {
          items.forEach(function (it) { it.setAttribute('tabindex', isDisabled(it) ? '-1' : '0'); });
          return;
        }
        var sel = -1;
        for (var i = 0; i < items.length; i++) {
          if (!isDisabled(items[i]) && pressedOf(items[i])) { sel = i; break; }
        }
        if (sel === -1) {
          for (var j = 0; j < items.length; j++) {
            if (!isDisabled(items[j])) { sel = j; break; }
          }
        }
        items.forEach(function (it, k) {
          it.setAttribute('tabindex', isDisabled(it) ? '-1' : (k === sel ? '0' : '-1'));
        });
      }
      function emitChange() {
        var vals = values();
        ctx.emit('change', { value: multiple ? null : (vals[0] === undefined ? null : vals[0]), values: vals });
      }

      function init() {
        items.forEach(function (it) {
          if (it.tagName === 'BUTTON' && !it.hasAttribute('type')) it.setAttribute('type', 'button');
          if (!it.hasAttribute('aria-pressed')) setPressed(it, it.hasAttribute('data-pressed') && it.getAttribute('data-pressed') !== 'false');
        });
        if (!multiple) {
          var active = [];
          items.forEach(function (it, i) { if (!isDisabled(it) && pressedOf(it)) active.push(i); });
          if (!active.length && !allowEmpty) {
            var first = items.findIndex(function (it) { return !isDisabled(it); });
            if (first !== -1) setPressed(items[first], true);
          } else {
            active.forEach(function (idx, n) { if (n > 0) setPressed(items[idx], false); });
          }
        }
        syncTabs();
      }

      function selectItem(item, on, silent) {
        if (!item || isDisabled(item)) return;
        if (multiple) {
          setPressed(item, on);
          syncTabs();
          if (!silent) emitChange();
          return;
        }
        if (on) {
          items.forEach(function (it) { setPressed(it, it === item && !isDisabled(it)); });
          syncTabs();
          if (!silent) emitChange();
        } else if (allowEmpty) {
          setPressed(item, false);
          syncTabs();
          if (!silent) emitChange();
        }
      }

      ctx.on(root, 'click', function (e) {
        var item = e.target && e.target.closest ? e.target.closest('.ui-toggle-group__item') : null;
        if (!item || !root.contains(item) || isDisabled(item)) return;
        if (multiple) selectItem(item, !pressedOf(item), false);
        else if (pressedOf(item)) {
          if (allowEmpty) selectItem(item, false, false);
        } else selectItem(item, true, false);
      });

      ctx.on(root, 'keydown', function (e) {
        if (multiple) return;
        var item = e.target && e.target.closest ? e.target.closest('.ui-toggle-group__item') : null;
        if (!item || !root.contains(item)) return;
        var idx = items.indexOf(item);
        if (idx === -1) return;
        var dir = 0;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') dir = 1;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') dir = -1;
        else if (e.key === 'Home' || e.key === 'End') dir = 0;
        else return;
        e.preventDefault();
        if (e.key === 'Home') {
          var first = items.findIndex(function (it) { return !isDisabled(it); });
          if (first !== -1) { items[first].focus(); selectItem(items[first], true, false); }
          return;
        }
        if (e.key === 'End') {
          var last = -1;
          for (var k = items.length - 1; k >= 0; k--) { if (!isDisabled(items[k])) { last = k; break; } }
          if (last !== -1) { items[last].focus(); selectItem(items[last], true, false); }
          return;
        }
        var next = idx;
        for (var step = 0; step < items.length; step++) {
          next = (next + dir + items.length) % items.length;
          if (!isDisabled(items[next])) break;
        }
        if (!isDisabled(items[next])) {
          items[next].focus();
          selectItem(items[next], true, false);
        }
      });

      init();

      return {
        get value() { return multiple ? null : (values()[0] === undefined ? null : values()[0]); },
        get values() { return values(); },
        set: function (v, opts) {
          var silent = !!(opts && opts.silent);
          if (multiple) {
            var wanted = Array.isArray(v) ? v.map(String) : (v === null || v === undefined ? [] : [String(v)]);
            items.forEach(function (it) { setPressed(it, !isDisabled(it) && wanted.indexOf(valueOf(it)) !== -1); });
          } else if (v === null || v === undefined) {
            if (!allowEmpty) return;
            items.forEach(function (it) { setPressed(it, false); });
          } else {
            var hit = null;
            items.forEach(function (it) { if (valueOf(it) === String(v) && !isDisabled(it)) hit = it; });
            if (!hit) return;
            items.forEach(function (it) { setPressed(it, it === hit); });
          }
          syncTabs();
          if (!silent) emitChange();
        },
        refresh: function () { init(); }
      };
    }
  });
})();

/* ── src/primitives/toggle/toggle.js ─────────────────────────── */
/* ui-kit · Toggle (JS) — переключает aria-pressed по клику, отдаёт событие и API.
   Разметка: <button type="button" class="ui-toggle" data-ui-toggle aria-pressed="false">…</button>
   Событие: ui:toggle:change { pressed, previous }. API: UIKit.get(el, 'toggle') → { pressed, set(v, { silent }), toggle(), refresh() }. */
(function () {
  'use strict';

  UIKit.define('toggle', {
    selector: '[data-ui-toggle]',
    create: function (root, ctx) {
      if (root.tagName === 'BUTTON' && !root.hasAttribute('type')) root.setAttribute('type', 'button');

      function isDisabled() {
        return !!root.disabled || root.getAttribute('aria-disabled') === 'true';
      }
      function current() {
        return root.getAttribute('aria-pressed') === 'true';
      }
      function set(pressed, silent) {
        var next = !!pressed;
        var prev = current();
        root.setAttribute('aria-pressed', String(next));
        root.classList.toggle('is-pressed', next);
        if (next !== prev && !silent) ctx.emit('change', { pressed: next, previous: prev });
        return next;
      }

      /* Начальное состояние: aria-pressed в разметке — приоритетно; data-pressed — сахар для разметки */
      if (!root.hasAttribute('aria-pressed')) {
        root.setAttribute('aria-pressed', root.getAttribute('data-pressed') === 'false' ? 'false' : (root.hasAttribute('data-pressed') ? 'true' : 'false'));
      }
      root.classList.toggle('is-pressed', current());

      ctx.on(root, 'click', function (e) {
        if (isDisabled()) { e.preventDefault(); return; }
        if (root.tagName === 'A') e.preventDefault();
        set(!current(), false);
      });

      return {
        get pressed() { return current(); },
        set: function (v, opts) { return set(v, !!(opts && opts.silent)); },
        toggle: function () {
          if (isDisabled()) return current();
          return set(!current(), false);
        },
        refresh: function () {
          root.classList.toggle('is-pressed', current());
          return current();
        }
      };
    }
  });
})();

/* ── src/primitives/tree-view/tree-view.js ───────────────────── */
/* ui-kit · TreeView (JS) — дерево: roving tabindex, стрелки, Home/End, Enter/Space, сворачивание, single/multiple.
   Разметка: <ul class="ui-tree" data-ui-tree data-label="Файлы" data-selected="src/app" [data-multiple]>
               <li class="ui-tree__item" data-value="src" data-open><span class="ui-tree__label">src</span>
                 <ul class="ui-tree__group">…</ul></li></ul>
   События: ui:tree-view:select { value, values }, ui:tree-view:toggle { value, expanded }.
   API: UIKit.get(el, 'tree-view') → { values, select(v), toggle(v), expand(v, open?), collapseAll(), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'tree-view.label': 'Дерево'
  });

  var CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

  UIKit.define('tree-view', {
    selector: '[data-ui-tree]',
    create: function (root, ctx) {
      var multiple = root.hasAttribute('data-multiple');
      var items = [];
      var selected = new Set();
      var active = null;

      if (!root.hasAttribute('role')) root.setAttribute('role', 'tree');
      if (!root.getAttribute('aria-label') && !root.getAttribute('aria-labelledby')) root.setAttribute('aria-label', root.getAttribute('data-label') || UIKit.locale.t('tree-view.label'));
      if (multiple) root.setAttribute('aria-multiselectable', 'true');

      function norm(v) { return String(v); }
      function itemValue(li) { return li.getAttribute('data-value') || li.getAttribute('data-node') || ''; }
      function groupOf(li) {
        for (var i = 0; i < li.children.length; i++) if (li.children[i].classList.contains('ui-tree__group')) return li.children[i];
        return null;
      }
      function parentItem(li) {
        var p = li.parentNode;
        while (p && p !== root) {
          if (p.classList && p.classList.contains('ui-tree__item')) return p;
          p = p.parentNode;
        }
        return null;
      }
      function isExpanded(li) { return li.getAttribute('aria-expanded') === 'true'; }
      function isVisible(li) {
        var p = parentItem(li);
        while (p) {
          if (p.hasAttribute('aria-expanded') && !isExpanded(p)) return false;
          p = parentItem(p);
        }
        return true;
      }
      function visibleItems() { return items.filter(isVisible); }
      function focusItem(li) {
        if (!li) return;
        active = li;
        items.forEach(function (it) { it.setAttribute('tabindex', it === li ? '0' : '-1'); });
        try { li.focus({ preventScroll: true }); } catch (e) { li.focus(); }
      }
      function setExpanded(li, open, silent) {
        if (!li.hasAttribute('aria-expanded')) return false;
        var next = !!open;
        if (isExpanded(li) === next) return false;
        li.setAttribute('aria-expanded', String(next));
        if (next) li.setAttribute('data-open', ''); else li.removeAttribute('data-open');
        if (!silent) ctx.emit('toggle', { value: itemValue(li), expanded: next });
        return true;
      }
      function applySelection() {
        items.forEach(function (li) {
          li.setAttribute('aria-selected', selected.has(itemValue(li)) ? 'true' : 'false');
        });
      }
      function emitSelect(value) {
        ctx.emit('select', { value: value === undefined ? null : value, values: Array.from(selected) });
      }
      function selectValue(value, toggleMode) {
        var li = items.find(function (it) { return itemValue(it) === norm(value); });
        if (!li) return false;
        var v = itemValue(li);
        if (toggleMode && multiple) {
          if (selected.has(v)) selected.delete(v); else selected.add(v);
        } else if (multiple) {
          selected.add(v);
        } else {
          selected.clear();
          selected.add(v);
        }
        applySelection();
        emitSelect(v);
        return true;
      }
      function activate(li, toggleMode) {
        if (!li) return;
        var v = itemValue(li);
        if (toggleMode && multiple) selectValue(v, true);
        else if (multiple) selectValue(v, true);
        else selectValue(v, false);
      }

      /* ── Разметка: оборачиваем label в .ui-tree__row, добавляем шеврон ── */
      root.querySelectorAll('.ui-tree__item').forEach(function (li) {
        items.push(li);
        li.setAttribute('role', 'treeitem');
        var label = null;
        for (var i = 0; i < li.children.length; i++) {
          var ch = li.children[i];
          if (ch.classList && ch.classList.contains('ui-tree__label')) { label = ch; break; }
        }
        if (!label) {
          label = document.createElement('span');
          label.className = 'ui-tree__label';
          label.textContent = li.getAttribute('data-label') || itemValue(li);
        }
        var group = groupOf(li);
        if (group) {
          group.setAttribute('role', 'group');
          if (!li.hasAttribute('aria-expanded')) li.setAttribute('aria-expanded', li.hasAttribute('data-open') ? 'true' : 'false');
        }
        var row = null;
        for (var j = 0; j < li.children.length; j++) if (li.children[j].classList && li.children[j].classList.contains('ui-tree__row')) row = li.children[j];
        if (!row) {
          row = document.createElement('div');
          row.className = 'ui-tree__row';
          var chev = document.createElement('span');
          chev.className = 'ui-tree__chevron' + (group ? '' : ' ui-tree__chevron--leaf');
          chev.setAttribute('aria-hidden', 'true');
          chev.innerHTML = group ? CHEVRON : '';
          row.appendChild(chev);
          if (label.parentNode === li) li.insertBefore(row, label);
          else row.appendChild(label);
          if (label.parentNode !== row) row.appendChild(label);
          li.insertBefore(row, li.firstChild);
        }
        li.setAttribute('tabindex', '-1');
        if (label.id) li.setAttribute('aria-labelledby', label.id);
        if (!li.getAttribute('aria-selected')) li.setAttribute('aria-selected', 'false');
      });

      (root.getAttribute('data-selected') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (v) {
        if (items.some(function (it) { return itemValue(it) === v; })) selected.add(v);
      });
      applySelection();
      var initial = items.find(function (it) { return selected.has(itemValue(it)) && isVisible(it); }) || items.find(isVisible) || items[0];
      if (initial) {
        items.forEach(function (it) { it.setAttribute('tabindex', it === initial ? '0' : '-1'); });
        active = initial;
      }

      /* ── События мыши ─────────────────────────────────────────────────── */
      ctx.on(root, 'click', function (e) {
        var target = e.target;
        if (!target || !target.closest) return;
        var li = target.closest('.ui-tree__item');
        if (!li || li === root) return;
        var chev = target.closest('.ui-tree__chevron');
        if (chev && li.hasAttribute('aria-expanded')) {
          setExpanded(li, !isExpanded(li));
          focusItem(li);
          return;
        }
        focusItem(li);
        activate(li, multiple || !!(e.ctrlKey || e.metaKey));
      });

      /* ── Клавиатура ───────────────────────────────────────────────────── */
      ctx.on(root, 'keydown', function (e) {
        var li = e.target && e.target.closest ? e.target.closest('.ui-tree__item') : null;
        if (!li) return;
        var vis = visibleItems();
        var idx = vis.indexOf(li);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (idx >= 0 && idx < vis.length - 1) focusItem(vis[idx + 1]);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (idx > 0) focusItem(vis[idx - 1]);
        } else if (e.key === 'Home') {
          e.preventDefault();
          if (vis.length) focusItem(vis[0]);
        } else if (e.key === 'End') {
          e.preventDefault();
          if (vis.length) focusItem(vis[vis.length - 1]);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (li.hasAttribute('aria-expanded')) {
            if (!isExpanded(li)) setExpanded(li, true);
            else {
              var kids = items.filter(function (it) { return parentItem(it) === li && isVisible(it); });
              if (kids.length) focusItem(kids[0]);
            }
          }
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          if (li.hasAttribute('aria-expanded') && isExpanded(li)) setExpanded(li, false);
          else {
            var parent = parentItem(li);
            if (parent) focusItem(parent);
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (li.hasAttribute('aria-expanded')) setExpanded(li, !isExpanded(li));
          activate(li, multiple);
        } else if (e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          activate(li, multiple);
        }
      });

      return {
        get values() { return Array.from(selected); },
        select: function (v) { return selectValue(v, false); },
        toggle: function (v) { return selectValue(v, true); },
        expand: function (v, open) {
          var li = items.find(function (it) { return itemValue(it) === norm(v); });
          if (!li) return false;
          if (open === undefined) return setExpanded(li, !isExpanded(li));
          return setExpanded(li, open);
        },
        collapseAll: function () {
          items.forEach(function (li) { if (li.hasAttribute('aria-expanded')) setExpanded(li, false, true); });
        },
        refresh: function () {
          items.forEach(function (li) { li.setAttribute('aria-selected', selected.has(itemValue(li)) ? 'true' : 'false'); });
        }
      };
    }
  });
})();

/* ── src/effects/dot-field/dot-field.js ──────────────────────── */
/* ui-kit · DotField (JS) — поле точек на canvas.
   Атрибуты: data-gap (14), data-size (1), data-intensity (1), data-pointer ("false" — выключить),
             data-speed (1 — скорость дрейфа), data-ambient ("false" — без медленного потока).
   API: UIKit.get(el, 'dot-field') → { setZones(zones), getZones(), setConfig({...}), refresh() }
   Зоны (координаты в CSS-px канваса):
     { type:'dome', x, y, r, strength }            — светящийся купол
     { type:'spot', x, y, r, strength }            — мягкое пятно
     { type:'box', x, y, w, h, mode, strength, side } — 'corners' (свечение угла) или 'fill' (градиент внутри карточки)
   Геометрия/палитра читаются из токенов; тема и акцент подхватываются по ui:themechange.
   Пауза вне экрана/на скрытой вкладке; при reduced-motion — статичный кадр. */
(function () {
  'use strict';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  UIKit.define('dot-field', {
    selector: '[data-ui-dot-field]',
    create: function (root, ctx) {
      var canvas = document.createElement('canvas');
      canvas.className = 'ui-dot-field__canvas';
      canvas.setAttribute('aria-hidden', 'true');
      root.appendChild(canvas);
      var g = canvas.getContext('2d');
      if (!g) return {};

      var cfg = {
        gap: Math.max(6, parseFloat(root.getAttribute('data-gap') || '14') || 14),
        size: Math.max(0.4, parseFloat(root.getAttribute('data-size') || '1') || 1),
        intensity: Math.max(0, parseFloat(root.getAttribute('data-intensity') || '1') || 1),
        speed: parseFloat(root.getAttribute('data-speed') || '1') || 1,
        pointer: root.getAttribute('data-pointer') !== 'false',
        ambient: root.getAttribute('data-ambient') !== 'false'
      };
      var zones = [];
      var palette = { base: { r: 200, g: 200, b: 200, a: 0.2 }, accent: { r: 140, g: 120, b: 255, a: 1 }, gain: 1 };

      var W = 0, H = 0, dpr = 1;
      var time = 2.4;
      var pointer = { x: -9999, y: -9999 };
      var visible = false;
      var cancelTick = null;
      var reduced = UIKit.motion.reduced;

      function readPalette() {
        var base = ctx.color('--ui-line-strong') || { r: 200, g: 200, b: 200, a: 0.2 };
        var accent = ctx.color('--ui-accent') || { r: 140, g: 120, b: 255, a: 1 };
        var bg = ctx.color('--ui-bg') || { r: 10, g: 10, b: 14, a: 1 };
        var lum = (0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b) / 255;
        palette = {
          base: base,
          accent: accent,
          gain: lum > 0.5 ? 0.9 : 1
        };
      }

      /* Интенсивность света в точке (адаптировано из полей Lumora) */
      function field(x, y, t) {
        var I = 0;
        var i, z, dz, d, inside;
        for (i = 0; i < zones.length; i++) {
          z = zones[i];
          var s = z.strength === undefined ? 1 : z.strength;
          if (z.type === 'dome') {
            var dx = (x - z.x) * 0.8;
            var dy = y - z.y;
            d = Math.sqrt(dx * dx + dy * dy);
            I += (Math.exp(-Math.pow((d - z.r) / 70, 2)) * 1.4 + clamp((z.r + 40 - d) / 240, 0, 1) * 0.9) * s;
          } else if (z.type === 'spot') {
            var q = Math.hypot(x - z.x, y - z.y);
            I += Math.exp(-(q * q) / (2 * (z.r || 140) * (z.r || 140))) * s;
          } else if (z.type === 'box') {
            inside = x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h;
            if (!inside) continue;
            if (z.mode === 'fill') {
              var v = 1 - clamp((y - z.y) / (z.h * 0.6), 0, 1);
              I += v * v * (0.75 + 0.25 * Math.sin(x * 0.012 + t * 0.9) * Math.sin(y * 0.02 - t * 0.7)) * 0.9 * s;
            } else {
              var cxk = z.side === 'left' ? z.x : z.x + z.w;
              var cyk = z.side === 'bottom' ? z.y + z.h : z.y;
              var qq = Math.hypot(x - cxk, y - cyk);
              I += Math.exp(-(qq * qq) / (2 * 150 * 150)) * 1.1 * s;
            }
          }
        }
        if (cfg.ambient) {
          var f = 0.5 + 0.5 * Math.sin(x * 0.0034 + t * 0.45 + Math.sin(y * 0.004 - t * 0.3) * 2.2);
          I *= 0.65 + 0.55 * f;
        }
        if (cfg.pointer && pointer.x > -500) {
          var pd = Math.hypot(x - pointer.x, y - pointer.y);
          I += Math.exp(-(pd * pd) / (2 * 170 * 170)) * 0.42;
        }
        return I * cfg.intensity * palette.gain;
      }

      function draw(t) {
        if (!W || !H) return;
        g.clearRect(0, 0, W, H);
        var gap = cfg.gap;
        var cols = Math.ceil(W / gap);
        var rows = Math.ceil(H / gap);
        var base = palette.base, accent = palette.accent;
        var baseA = base.a === undefined ? 1 : base.a;
        for (var j = 0; j < rows; j++) {
          var y = j * gap + gap / 2;
          for (var i = 0; i < cols; i++) {
            var x = i * gap + gap / 2;
            var I = field(x, y, t);
            if (I < 0.04) continue;
            var v = Math.min(I, 1.05);
            var s = (1 + v * 1.9) * cfg.size;
            var w = Math.min(1, v * 0.7);
            var r = Math.round(base.r + (accent.r - base.r) * w);
            var gr = Math.round(base.g + (accent.g - base.g) * w);
            var b = Math.round(base.b + (accent.b - base.b) * w);
            var a = clamp(baseA * 0.55 + v * 0.8, 0, 1);
            g.fillStyle = 'rgba(' + r + ',' + gr + ',' + b + ',' + a.toFixed(3) + ')';
            g.fillRect(x - s / 2, y - s / 2, s, s);
          }
        }
      }

      function resize() {
        var rect = root.getBoundingClientRect();
        var nextW = Math.max(0, Math.round(rect.width));
        var nextH = Math.max(0, Math.round(rect.height));
        if (!nextW || !nextH) return;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        if (W === nextW && H === nextH && canvas.width === Math.round(nextW * dpr)) return;
        W = nextW;
        H = nextH;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        draw(time);
      }

      function step(dt) {
        time += dt * cfg.speed;
        draw(time);
      }

      function startLoop() {
        if (cancelTick || reduced || !visible) return;
        cancelTick = ctx.ticker.add(step);
      }
      function stopLoop() {
        if (cancelTick) { cancelTick(); cancelTick = null; }
      }

      /* Видимость: тикаем только в зоне экрана */
      var stopVisible = UIKit.visible(root, function (vis) {
        visible = vis;
        if (vis) { startLoop(); draw(time); } else stopLoop();
      }, { threshold: 0.02 });
      ctx.own(stopVisible);

      /* Resize */
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { resize(); });
        ro.observe(root);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', resize);
      }

      /* Указатель */
      function onPointer(e) {
        if (reduced) {
          var r0 = root.getBoundingClientRect();
          var lx = e.clientX - r0.left, ly = e.clientY - r0.top;
          pointer.x = (lx > -240 && lx < r0.width + 240 && ly > -240 && ly < r0.height + 240) ? lx : -9999;
          pointer.y = ly;
          draw(time);
          return;
        }
        var r = root.getBoundingClientRect();
        var x = e.clientX - r.left, y = e.clientY - r.top;
        if (x > -260 && x < r.width + 260 && y > -260 && y < r.height + 260) { pointer.x = x; pointer.y = y; }
        else { pointer.x = -9999; pointer.y = -9999; }
      }
      function onLeave() { pointer.x = -9999; pointer.y = -9999; if (reduced) draw(time); }
      if (cfg.pointer) {
        ctx.on(window, 'pointermove', onPointer, { passive: true });
        ctx.on(document.documentElement, 'pointerleave', onLeave);
      }

      /* Тема/акцент */
      function onTheme() {
        readPalette();
        if (!cancelTick) draw(time);
      }
      ctx.on(document, 'ui:themechange', onTheme);

      readPalette();
      resize();
      draw(time);

      ctx.own(stopLoop);
      ctx.own(function () { canvas.remove(); });

      return {
        setZones: function (next) {
          zones = Array.isArray(next) ? next.slice() : [];
          if (!cancelTick) draw(time);
        },
        getZones: function () { return zones.slice(); },
        setConfig: function (partial) {
          if (!partial) return;
          if (partial.gap !== undefined) cfg.gap = Math.max(6, +partial.gap || 14);
          if (partial.size !== undefined) cfg.size = Math.max(0.4, +partial.size || 1);
          if (partial.intensity !== undefined) cfg.intensity = Math.max(0, +partial.intensity || 0);
          if (partial.speed !== undefined) cfg.speed = +partial.speed || 1;
          if (partial.ambient !== undefined) cfg.ambient = !!partial.ambient;
          if (partial.pointer !== undefined) cfg.pointer = !!partial.pointer;
          stopLoop();
          startLoop();
          draw(time);
        },
        refresh: function () { readPalette(); resize(); draw(time); }
      };
    }
  });
})();

/* ── src/effects/gauge/gauge.js ──────────────────────────────── */
/* ui-kit · Gauge (JS) — кольцевой слайдер: 72 деления, маркер, drag и клавиатура.
   Атрибуты: data-value (0..100), data-min (0), data-max (100), data-step (1), data-suffix ("%"),
             data-label, data-caption, data-animate="false".
   Движение (SPEC 4.5): любое изменение значения анимируется — API set() идёт по
   easeOut (кубический) 520ms: отклик сразу, но заполнение заметно едет всю дистанцию,
   а не «прыгает» за первые 100ms; стрелки клавиатуры — 240ms easeOut,
   PageUp/PageDown — 320ms easeOut, Home/End — 360ms easeOut; перетаскивание следует
   за пальцем/курсором напрямую. Анимации прерываемы: новое значение продолжает путь с текущей позиции.
   Активная дуга всегда окрашена непрерывным градиентом от старта (opacity 0.38) к голове (1.0) — без ступенек
   и обрывов; последние 10 делений помечаются is-head как продолжение градиента. Ореол маркера растягивается
   по скорости движения (как при перетаскивании) и сжимается при торможении.
   Событие ui:gauge:change { value, fraction, percent } летит по ходу анимации и в конце.
   API: UIKit.get(el, 'gauge') → { value, set(value, { animate, duration, easing, silent }), setLabel, setCaption }.
   set(v) анимирует по умолчанию; { animate: false } — мгновенно. */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var CX = 120, CY = 120, R_TICK_OUT = 106, R_TICK_IN = 94, R_HEAD_IN = 89, R_TRACK = 116, R_DISC = 76;

  UIKit.locale.define({
    'gauge.label': 'Значение'
  });

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function el(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }

  UIKit.define('gauge', {
    selector: '[data-ui-gauge]',
    create: function (root, ctx) {
      var uid = ctx.uid('gauge');
      var min = parseFloat(root.getAttribute('data-min') || '0');
      var max = parseFloat(root.getAttribute('data-max') || '100');
      if (!isFinite(min)) min = 0;
      if (!isFinite(max) || max <= min) max = min + 100;
      var step = Math.abs(parseFloat(root.getAttribute('data-step') || '1')) || 1;
      var suffix = root.getAttribute('data-suffix');
      if (suffix === null) suffix = '%';
      var N = 72;
      var value = parseFloat(root.getAttribute('data-value') || '0');
      if (!isFinite(value)) value = min;
      value = clamp(value, min, max);
      var animateIn = root.getAttribute('data-animate') !== 'false' && !UIKit.motion.reduced;
      var reduced = UIKit.motion.reduced;

      /* ── Разметка ───────────────────────────────────────────────────── */
      root.textContent = '';
      var svg = el('svg', {
        'class': 'ui-gauge__svg', viewBox: '0 0 240 240', tabindex: '0',
        role: 'slider', 'aria-valuemin': String(min), 'aria-valuemax': String(max),
        'aria-label': root.getAttribute('aria-label') || UIKit.locale.t('gauge.label')
      });
      var defs = el('defs');
      var grad = el('radialGradient', { id: uid + '-disc', cx: '.38', cy: '.3', r: '.85' });
      grad.appendChild(el('stop', { offset: '0', 'stop-color': 'var(--ui-surface-active)' }));
      grad.appendChild(el('stop', { offset: '.6', 'stop-color': 'var(--ui-surface)' }));
      grad.appendChild(el('stop', { offset: '1', 'stop-color': 'var(--ui-bg-sunken)' }));
      defs.appendChild(grad);
      svg.appendChild(defs);
      svg.appendChild(el('circle', { 'class': 'ui-gauge__track', cx: CX, cy: CY, r: R_TRACK }));
      var gTicks = el('g');
      var ticks = [];
      for (var i = 0; i < N; i++) {
        var a = -Math.PI / 2 + (i / N) * Math.PI * 2;
        var ln = el('line', {
          'class': 'ui-gauge__tick',
          x1: (CX + Math.cos(a) * R_TICK_IN).toFixed(2), y1: (CY + Math.sin(a) * R_TICK_IN).toFixed(2),
          x2: (CX + Math.cos(a) * R_TICK_OUT).toFixed(2), y2: (CY + Math.sin(a) * R_TICK_OUT).toFixed(2)
        });
        gTicks.appendChild(ln);
        ticks.push(ln);
      }
      svg.appendChild(gTicks);
      svg.appendChild(el('circle', { 'class': 'ui-gauge__disc', cx: CX, cy: CY, r: R_DISC, fill: 'url(#' + uid + '-disc)' }));
      var halo = el('circle', { 'class': 'ui-gauge__knob-halo', cx: CX, cy: CY - R_TRACK, r: '11' });
      var dot = el('circle', { 'class': 'ui-gauge__knob-dot', cx: CX, cy: CY - R_TRACK, r: '5.5' });
      svg.appendChild(halo);
      svg.appendChild(dot);
      root.appendChild(svg);

      var center = document.createElement('div');
      center.className = 'ui-gauge__center';
      var labelEl = document.createElement('span');
      labelEl.className = 'ui-gauge__label';
      labelEl.textContent = root.getAttribute('data-label') || '';
      var valueEl = document.createElement('span');
      valueEl.className = 'ui-gauge__value';
      var captionEl = document.createElement('span');
      captionEl.className = 'ui-gauge__caption';
      captionEl.textContent = root.getAttribute('data-caption') || '';
      center.appendChild(labelEl);
      center.appendChild(valueEl);
      center.appendChild(captionEl);
      root.appendChild(center);

      /* ── Отрисовка ──────────────────────────────────────────────────── */
      /* heat (0..1) — скорость движения: 0 в покое, 1 на полном ходу/при drag (растягивает ореол маркера).
         Градиент активной дуги показывается всегда и строится непрерывно по всей длине от старта (opacity 0.38)
         до головы (1.0): никаких скачков и отдельного «шлейфа» с разрывом. Последние HEAD делений дополнительно
         помечаются is-head (для стилей/тестов), их яркость — продолжение того же градиента. */
      var HEAD = 10;
      var shown = value;
      var lastCls = new Array(N);
      var lastOp = new Array(N);
      function paint(v, heat) {
        shown = clamp(v, min, max);
        var frac = (shown - min) / (max - min);
        var lit = frac * N;
        for (var i = 0; i < N; i++) {
          var cls = 'ui-gauge__tick';
          var op = '';
          if (i < lit) {
            var t = lit > 0 ? (i + 0.5) / lit : 1;
            if (t > 1) t = 1;
            cls += ' is-on';
            if (i >= lit - HEAD) cls += ' is-head';
            op = (0.38 + 0.62 * t).toFixed(3);
          }
          if (lastCls[i] !== cls) { ticks[i].setAttribute('class', cls); lastCls[i] = cls; }
          if (lastOp[i] !== op) {
            if (op) ticks[i].setAttribute('opacity', op); else ticks[i].removeAttribute('opacity');
            lastOp[i] = op;
          }
        }
        var a = -Math.PI / 2 + frac * Math.PI * 2;
        var mx = CX + Math.cos(a) * R_TRACK;
        var my = CY + Math.sin(a) * R_TRACK;
        halo.setAttribute('cx', mx.toFixed(2)); halo.setAttribute('cy', my.toFixed(2));
        dot.setAttribute('cx', mx.toFixed(2)); dot.setAttribute('cy', my.toFixed(2));
        var stretch = heat ? clamp(heat, 0, 1) : 0;
        halo.setAttribute('r', (11 + 5 * stretch).toFixed(2));
        valueEl.textContent = Math.round(shown) + suffix;
        svg.setAttribute('aria-valuenow', String(Math.round(shown)));
        svg.setAttribute('aria-valuetext', Math.round(shown) + suffix);
      }

      function emitChange(v) {
        var val = v === undefined ? value : v;
        var frac = (val - min) / (max - min);
        ctx.emit('change', { value: val, fraction: frac, percent: Math.round(frac * 100) });
      }

      /* ── Анимация значения через общий тикер ────────────────────────── */
      var cancelTick = null;
      var anim = null;

      function stopAnim() {
        if (cancelTick) { cancelTick(); cancelTick = null; }
        anim = null;
      }
      function liquidDuration() {
        var cs = getComputedStyle(root);
        var d = (cs.getPropertyValue('--ui-dur-liquid') || '').trim();
        var ms = /ms$/.test(d) ? parseFloat(d) : (/s$/.test(d) ? parseFloat(d) * 1000 : 520);
        return isNaN(ms) || !ms ? 520 : ms;
      }

      function animateTo(target, opts) {
        opts = opts || {};
        stopAnim();
        target = clamp(target, min, max);
        var silent = !!opts.silent;
        var dur = opts.duration !== undefined ? opts.duration : (opts.quick ? 240 : liquidDuration());
        var ease = typeof opts.easing === 'function' ? opts.easing : UIKit.util.easeOut;
        var from = shown;
        if (reduced || Math.abs(target - from) < 1e-4) {
          value = target;
          paint(target, 0);
          if (!silent) emitChange(target);
          return;
        }
        value = target; /* командное (целевое) значение */
        var now = performance.now();
        anim = {
          from: from, to: target, t0: now, dur: Math.max(1, dur), ease: ease, silent: silent,
          lastEmitted: from, lastShown: from, lastTs: now, range: max - min
        };
        cancelTick = ctx.ticker.add(function (dt, ts) {
          if (!anim) return;
          var p = clamp((ts - anim.t0) / anim.dur, 0, 1);
          var v = anim.from + (anim.to - anim.from) * anim.ease(p);
          /* скорость в долях шкалы за секунду → растяжение ореола */
          var dts = (ts - anim.lastTs) / 1000;
          var heat = 0;
          if (dts > 0.0005 && anim.range > 0) heat = clamp(Math.abs(v - anim.lastShown) / dts / anim.range / 2.4, 0, 1);
          anim.lastTs = ts;
          anim.lastShown = v;
          paint(v, heat);
          if (!anim.silent && Math.abs(v - anim.lastEmitted) > 1e-6) {
            anim.lastEmitted = v;
            emitChange(v);
          }
          if (p >= 1) {
            var s = anim.silent;
            var to = anim.to;
            stopAnim();
            value = to;
            paint(to, 0);
            if (!s) emitChange(to);
          }
        });
      }
      ctx.own(stopAnim);

      /* Мгновенная установка (drag / animate:false); heat — растяжение ореола */
      function commit(next, opts) {
        opts = opts || {};
        next = clamp(next, min, max);
        stopAnim();
        value = next;
        paint(next, opts.heat || 0);
        if (!opts.silent) emitChange(next);
      }

      /* ── Указатель: перетаскивание (следует напрямую) ───────────────── */
      var dragging = false, activeId = null;
      function valueFromEvent(e) {
        var r = svg.getBoundingClientRect();
        if (!r.width || !r.height) return value;
        var dx = e.clientX - (r.left + r.width / 2);
        var dy = e.clientY - (r.top + r.height / 2);
        var angle = Math.atan2(dy, dx) + Math.PI / 2; /* 0 — сверху, по часовой */
        var t = ((angle / (Math.PI * 2)) % 1 + 1) % 1;
        return min + t * (max - min);
      }
      function onDown(e) {
        if (e.button !== undefined && e.button !== 0) return;
        stopAnim();
        dragging = true; activeId = e.pointerId;
        root.classList.add('is-drag');
        try { svg.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
        commit(valueFromEvent(e), { heat: 1 });
        e.preventDefault();
      }
      function onMove(e) {
        if (!dragging || e.pointerId !== activeId) return;
        commit(valueFromEvent(e), { heat: 1 });
      }
      function onUp(e) {
        if (!dragging || (e.pointerId !== undefined && e.pointerId !== activeId)) return;
        dragging = false; activeId = null;
        root.classList.remove('is-drag');
        paint(shown, 0);
        try { svg.releasePointerCapture(e.pointerId); } catch (err) { /* noop */ }
      }
      ctx.on(svg, 'pointerdown', onDown);
      ctx.on(svg, 'pointermove', onMove);
      ctx.on(svg, 'pointerup', onUp);
      ctx.on(svg, 'pointercancel', onUp);

      /* ── Клавиатура (плавные шаги, прерываемые повторы) ─────────────── */
      ctx.on(svg, 'keydown', function (e) {
        var delta = 0;
        switch (e.key) {
          case 'ArrowRight': case 'ArrowUp': delta = step; break;
          case 'ArrowLeft': case 'ArrowDown': delta = -step; break;
          case 'PageUp': delta = step * 10; break;
          case 'PageDown': delta = -step * 10; break;
          case 'Home': e.preventDefault(); animateTo(min, { duration: 360, easing: UIKit.util.easeOut }); return;
          case 'End': e.preventDefault(); animateTo(max, { duration: 360, easing: UIKit.util.easeOut }); return;
          default: return;
        }
        e.preventDefault();
        var target = clamp(value + delta, min, max);
        if (Math.abs(delta) >= step * 5) animateTo(target, { duration: 320, easing: UIKit.util.easeOut });
        else animateTo(target, { quick: true });
      });

      /* ── Старт ──────────────────────────────────────────────────────── */
      paint(value);
      if (animateIn) {
        shown = min;
        paint(min);
        var stopVis = UIKit.visible(root, function (vis) {
          if (!vis) return;
          stopVis();
          animateTo(value, { silent: true, duration: 700, easing: UIKit.util.easeOut });
        }, { threshold: 0.25 });
        ctx.own(stopVis);
      }

      return {
        get value() { return value; },
        set: function (v, o) {
          o = o || {};
          var next = clamp(+v, min, max);
          if (isNaN(next)) return;
          if (o.animate === false) commit(next, { silent: !!o.silent });
          else animateTo(next, { silent: !!o.silent, duration: o.duration, easing: o.easing });
        },
        setLabel: function (text) { labelEl.textContent = text || ''; },
        setCaption: function (text) { captionEl.textContent = text || ''; }
      };
    }
  });
})();

/* ── src/effects/globe/globe.js ──────────────────────────────── */
/* ui-kit · Globe (JS) — сфера из точек (адаптировано из Halo Dashboard).
   Атрибуты: data-dots (520), data-speed (0.35 рад/с), data-tilt (0.35), data-radius (.42),
             data-label (для aria-label).
   API: UIKit.get(el, 'globe') → { setSpeed(v), spin(v), refresh() }
   Вращение: перетаскивание мышью/пальцем с инерцией и плавным возвратом к базовой скорости.
   Пауза вне экрана; reduced-motion — статичный кадр, без авто-вращения. */
(function () {
  'use strict';

  UIKit.locale.define({
    'globe.label': 'Глобус'
  });

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mix(a, b, k) { return a + (b - a) * k; }

  UIKit.define('globe', {
    selector: '[data-ui-globe]',
    create: function (root, ctx) {
      var canvas = document.createElement('canvas');
      canvas.className = 'ui-globe__canvas';
      canvas.setAttribute('tabindex', '0');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', root.getAttribute('data-label') || UIKit.locale.t('globe.label'));
      root.appendChild(canvas);
      var g = canvas.getContext('2d');
      if (!g) return {};

      var N = clamp(parseInt(root.getAttribute('data-dots') || '520', 10) || 520, 80, 1600);
      var baseSpeed = parseFloat(root.getAttribute('data-speed') || '0.35');
      if (!isFinite(baseSpeed)) baseSpeed = 0.35;
      var tilt = parseFloat(root.getAttribute('data-tilt') || '0.35');
      if (!isFinite(tilt)) tilt = 0.35;
      var radiusFactor = clamp(parseFloat(root.getAttribute('data-radius') || '0.42') || 0.42, 0.2, 0.49);

      /* Точки сферы (равномерное распределение по Фибоначчи) */
      var GP = [];
      for (var i = 0; i < N; i++) {
        var y = 1 - 2 * (i + 0.5) / N;
        var r = Math.sqrt(Math.max(0, 1 - y * y));
        var a = i * 2.399963;
        GP.push([Math.cos(a) * r, y, Math.sin(a) * r]);
      }

      var W = 0, H = 0, dpr = 1;
      var rot = 0.7, rotV = baseSpeed;
      var dragging = false, dragId = null, dragX = 0, dragRot = 0, dragT = 0;
      var reduced = UIKit.motion.reduced;
      var visible = false;
      var cancelTick = null;
      var enteredAt = 0, enter = reduced ? 1 : 0;
      var palette = { accent: { r: 70, g: 224, b: 164 }, text: { r: 242, g: 243, b: 247 } };

      function readPalette() {
        var a = ctx.color('--ui-accent');
        var t = ctx.color('--ui-text');
        if (a) palette.accent = a;
        if (t) palette.text = t;
      }

      function resize() {
        var rect = root.getBoundingClientRect();
        var w = Math.max(0, Math.round(rect.width)), h = Math.max(0, Math.round(rect.height));
        if (!w || !h) return;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        if (W === w && H === h && canvas.width === Math.round(w * dpr)) return;
        W = w; H = h;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        draw();
      }

      function draw() {
        if (!W || !H) return;
        var size = Math.min(W, H);
        var c = size / 2;
        var R = size * radiusFactor * (0.85 + 0.15 * enter);
        g.clearRect(0, 0, W, H);

        /* Мягкое свечение под сферой */
        var glow = g.createRadialGradient(c - R * 0.25, c - R * 0.3, R * 0.1, c, c, R * 1.15);
        glow.addColorStop(0, 'rgba(' + Math.round(palette.accent.r) + ',' + Math.round(palette.accent.g) + ',' + Math.round(palette.accent.b) + ',' + (0.12 * enter).toFixed(3) + ')');
        glow.addColorStop(1, 'rgba(' + Math.round(palette.accent.r) + ',' + Math.round(palette.accent.g) + ',' + Math.round(palette.accent.b) + ',0)');
        g.fillStyle = glow;
        g.beginPath(); g.arc(c, c, R * 1.15, 0, Math.PI * 2); g.fill();

        /* Точки: группируем по цвету/прозрачности/радиусу (быстрее, как в Halo) */
        var cr = Math.cos(rot), sr = Math.sin(rot);
        var ct = Math.cos(tilt), st = Math.sin(tilt);
        var bright = { r: Math.round(mix(palette.accent.r, palette.text.r, 0.6)), g: Math.round(mix(palette.accent.g, palette.text.g, 0.6)), b: Math.round(mix(palette.accent.b, palette.text.b, 0.6)) };
        var base = { r: Math.round(palette.text.r), g: Math.round(palette.text.g), b: Math.round(palette.text.b) };
        var buckets = new Map();
        for (var i = 0; i < GP.length; i++) {
          var p = GP[i];
          var x = p[0] * cr + p[2] * sr;
          var z = -p[0] * sr + p[2] * cr;
          var y2 = p[1] * ct - z * st;
          var z2 = p[1] * st + z * ct;
          var sc = UIKit.util.easeOut(clamp(enter * 1.6 - ((i % 40) / 40) * 0.6, 0, 1));
          if (sc <= 0.01) continue;
          var alpha = z2 > 0 ? 0.25 + 0.75 * z2 : 0.07;
          alpha = Math.round(alpha * enter * 24) / 24;
          if (alpha <= 0) continue;
          var front = z2 > 0.55;
          var rad = (front ? 2.4 : 1.7) * Math.max(0.72, size / 300);
          var key = (front ? 'b' : 'n') + '|' + alpha.toFixed(3) + '|' + rad.toFixed(2);
          var arr = buckets.get(key);
          if (!arr) { arr = []; buckets.set(key, arr); }
          arr.push(c + x * R * sc, c - y2 * R * sc);
        }
        buckets.forEach(function (pts, key) {
          var parts = key.split('|');
          var col = parts[0] === 'b' ? bright : base;
          var rad = parseFloat(parts[2]);
          g.fillStyle = 'rgba(' + col.r + ',' + col.g + ',' + col.b + ',' + parts[1] + ')';
          g.beginPath();
          for (var j = 0; j < pts.length; j += 2) {
            g.moveTo(pts[j] + rad, pts[j + 1]);
            g.arc(pts[j], pts[j + 1], rad, 0, Math.PI * 2);
          }
          g.fill();
        });
      }

      function step(dt) {
        if (!reduced) {
          if (!dragging) {
            rotV += (baseSpeed - rotV) * (1 - Math.exp(-dt * 1.5));
            rot += rotV * dt;
          }
        }
        if (enter < 1) enter = clamp(enter + dt / 1.1, 0, 1);
        draw();
        if (reduced && enter >= 1) stopLoop();
      }
      function startLoop() {
        if (cancelTick || !visible || reduced) return; /* при reduce — только статичные кадры по событиям */
        cancelTick = ctx.ticker.add(step);
      }
      function stopLoop() { if (cancelTick) { cancelTick(); cancelTick = null; } }
      ctx.own(stopLoop);

      var stopVis = UIKit.visible(root, function (vis) {
        visible = vis;
        if (vis) {
          if (!enteredAt) enteredAt = performance.now();
          startLoop();
          draw();
        } else stopLoop();
      }, { threshold: 0.05 });
      ctx.own(stopVis);

      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { resize(); });
        ro.observe(root);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', resize);
      }

      /* ── Перетаскивание с инерцией ──────────────────────────────────── */
      function onDown(e) {
        if (e.button !== undefined && e.button !== 0) return;
        dragging = true; dragId = e.pointerId;
        dragX = e.clientX; dragRot = rot; dragT = performance.now(); rotV = 0;
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
        if (reduced) { startLoop(); }
        e.preventDefault();
      }
      function onMove(e) {
        if (!dragging || e.pointerId !== dragId) return;
        var R = Math.min(W, H) * radiusFactor;
        if (!R) return;
        var now = performance.now();
        var dtm = Math.max(1, now - dragT) / 1000;
        var prev = rot;
        rot = dragRot + ((e.clientX - dragX) / R) * 1.15;
        rotV = clamp((rot - prev) / dtm, -12, 12);
        dragT = now;
        if (reduced) draw();
        else startLoop();
      }
      function onUp(e) {
        if (!dragging || (e.pointerId !== undefined && e.pointerId !== dragId)) return;
        dragging = false; dragId = null;
        try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* noop */ }
        /* после отпускания скорость плавно вернётся к базовой в step() */
        if (!reduced) startLoop();
        else if (enter >= 1) stopLoop();
      }
      ctx.on(canvas, 'pointerdown', onDown);
      ctx.on(canvas, 'pointermove', onMove);
      ctx.on(canvas, 'pointerup', onUp);
      ctx.on(canvas, 'pointercancel', onUp);

      /* Клавиатура: стрелки вращают по горизонтали (необязательное удобство) */
      ctx.on(canvas, 'keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        rot += e.key === 'ArrowLeft' ? -0.24 : 0.24;
        if (reduced) draw();
      });

      function onTheme() {
        readPalette();
        if (!cancelTick) draw();
      }
      ctx.on(document, 'ui:themechange', onTheme);

      readPalette();
      resize();
      draw();
      ctx.own(function () { canvas.remove(); });

      return {
        setSpeed: function (v) { baseSpeed = +v || 0; if (reduced) return; rotV = baseSpeed; },
        spin: function (v) { rotV = clamp(+v || 0, -12, 12); },
        refresh: function () { readPalette(); draw(); }
      };
    }
  });
})();

/* ── src/effects/glow-chart/glow-chart.js ────────────────────── */
/* ui-kit · GlowChart (JS) — линейный график со свечением, прорисовкой слева направо,
   hover-тултипом и плавной интерполяцией данных (SPEC 4.5, паттерн 5).
   Атрибуты: data-values="0.2,0.35,...", data-labels='["Пн","Вт",…]', data-format="percent|number",
             data-animate="false" (без прорисовки), data-aspect? — через CSS --ui-chart-aspect.
   API: UIKit.get(el, 'glow-chart') → { setValues(values, {animate}), setFormatter(fn), refresh() }
        formatter({ index, fraction, value, norm, label }) → строка для тултипа. */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function el(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }

  UIKit.define('glow-chart', {
    selector: '[data-ui-glow-chart]',
    create: function (root, ctx) {
      var uid = ctx.uid('chart');
      var state = {
        W: 0, H: 0,
        values: [],
        from: [], to: [],
        reveal: 1,
        mixP: 1,
        hover: null, /* нормализованный x 0..1 */
        formatter: null,
        pad: { top: 16, right: 14, bottom: 22, left: 14 }
      };

      /* aria-label на контейнере графика допустим только с ролью: без неё считаем график образом */
      var hadRole = root.hasAttribute('role');
      if (!hadRole && root.hasAttribute('aria-label')) root.setAttribute('role', 'img');
      ctx.own(function () { if (!hadRole && root.getAttribute('role') === 'img') root.removeAttribute('role'); });

      root.textContent = '';
      var svg = el('svg', { 'class': 'ui-chart__svg', viewBox: '0 0 600 200', 'aria-hidden': 'true', focusable: 'false' });
      root.appendChild(svg);
      var tip = document.createElement('div');
      tip.className = 'ui-chart__tip';
      tip.setAttribute('aria-hidden', 'true');
      root.appendChild(tip);

      var defs = el('defs');
      var gradId = uid + '-area';
      var grad = el('linearGradient', { id: gradId, x1: '0', y1: '0', x2: '0', y2: '1' });
      var st1 = el('stop', { offset: '0', 'stop-color': 'var(--ui-accent)', 'stop-opacity': '.28' });
      var st2 = el('stop', { offset: '1', 'stop-color': 'var(--ui-accent)', 'stop-opacity': '0' });
      grad.appendChild(st1); grad.appendChild(st2); defs.appendChild(grad);
      var clipId = uid + '-clip';
      var clip = el('clipPath', { id: clipId });
      var clipRect = el('rect', { x: '0', y: '-30', width: '0', height: '0' });
      clip.appendChild(clipRect); defs.appendChild(clip);
      svg.appendChild(defs);

      var gGrid = el('g');
      var gClip = el('g', { 'clip-path': 'url(#' + clipId + ')' });
      var areaPath = el('path', { fill: 'url(#' + gradId + ')' });
      var glowPath = el('path', { 'class': 'ui-chart__line-glow' });
      var linePath = el('path', { 'class': 'ui-chart__line' });
      gClip.appendChild(areaPath); gClip.appendChild(glowPath); gClip.appendChild(linePath);
      var gHover = el('g', { 'class': 'ui-chart__hover' });
      var hair = el('line', { 'class': 'ui-chart__hair' });
      var halo = el('circle', { 'class': 'ui-chart__dot-halo', r: '11' });
      var dot = el('circle', { 'class': 'ui-chart__dot', r: '4.5' });
      gHover.appendChild(hair); gHover.appendChild(halo); gHover.appendChild(dot);
      svg.appendChild(gGrid); svg.appendChild(gClip); svg.appendChild(gHover);

      /* ── Данные ─────────────────────────────────────────────────────── */
      function parseValues(raw) {
        return String(raw || '').split(/[,\s]+/).map(function (s) { return parseFloat(s.replace(',', '.')); })
          .filter(function (v) { return isFinite(v); }).map(function (v) { return clamp(v, 0, 1); });
      }
      var labels = [];
      try { labels = JSON.parse(root.getAttribute('data-labels') || '[]') || []; } catch (e) { labels = []; }
      state.labels = Array.isArray(labels) ? labels : [];
      var fmtKind = root.getAttribute('data-format') || 'percent';

      function defaultFormatter(info) {
        if (fmtKind === 'number') return info.value.toFixed(2).replace('.', ',');
        return (info.value * 100).toFixed(1).replace('.', ',') + '%';
      }
      if (state.values.length === 0) {
        var initial = parseValues(root.getAttribute('data-values'));
        if (initial.length < 2) initial = [0.25, 0.38, 0.32, 0.5, 0.46, 0.62, 0.58, 0.74];
        state.values = initial;
        state.from = initial.slice();
        state.to = initial.slice();
      }

      /* ── Геометрия ──────────────────────────────────────────────────── */
      function plot() {
        var p = state.pad;
        return { x0: p.left, y0: p.top, w: Math.max(10, state.W - p.left - p.right), h: Math.max(10, state.H - p.top - p.bottom), p: p };
      }
      function pt(i, v, n, pl) {
        return [pl.x0 + (n <= 1 ? 0 : i / (n - 1)) * pl.w, pl.y0 + (1 - v) * pl.h];
      }
      /* Точка на сглаженной кривой (Catmull-Rom → cubic Bézier) по X курсора:
         маркер и тултип лежат ровно на нарисованной линии, а не на хорде между опорными точками */
      function curveYAtX(Q, j, xTarget) {
        var n = Q.length;
        if (n < 2) return Q[0] ? Q[0][1] : 0;
        var p0 = Q[j - 1] || Q[j], p1 = Q[j], p2 = Q[Math.min(n - 1, j + 1)], p3 = Q[Math.min(n - 1, j + 2)] || p2;
        var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
        var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
        function bx(t) { var u = 1 - t; return u * u * u * p1[0] + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * p2[0]; }
        function by(t) { var u = 1 - t; return u * u * u * p1[1] + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * p2[1]; }
        var lo = 0, hi = 1;
        for (var k = 0; k < 18; k++) {
          var mid = (lo + hi) / 2;
          if (bx(mid) < xTarget) lo = mid; else hi = mid;
        }
        return by((lo + hi) / 2);
      }
      function smoothPath(Q) {
        var d = 'M' + Q[0][0].toFixed(2) + ',' + Q[0][1].toFixed(2);
        for (var i = 1; i < Q.length; i++) {
          var p0 = Q[i - 2] || Q[i - 1], p1 = Q[i - 1], p2 = Q[i], p3 = Q[i + 1] || p2;
          var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
          var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
          d += 'C' + c1x.toFixed(2) + ',' + c1y.toFixed(2) + ' ' + c2x.toFixed(2) + ',' + c2y.toFixed(2) + ' ' + p2[0].toFixed(2) + ',' + p2[1].toFixed(2);
        }
        return d;
      }

      function currentValues() {
        var k = state.mixP >= 1 ? 1 : UIKit.util.easeInOut(state.mixP);
        var n = Math.max(state.to.length, state.from.length);
        var out = [];
        for (var i = 0; i < n; i++) {
          var a = state.from[i] === undefined ? state.to[i] : state.from[i];
          var b = state.to[i] === undefined ? a : state.to[i];
          out.push(a + (b - a) * k);
        }
        return out;
      }

      /* ── Отрисовка ──────────────────────────────────────────────────── */
      function render() {
        if (!state.W || !state.H) return;
        var pl = plot();
        var vals = currentValues();
        var n = vals.length;
        var Q = vals.map(function (v, i) { return pt(i, v, n, pl); });
        var d = smoothPath(Q);
        var p = state.reveal;
        var xEnd = pl.x0 + pl.w * p;
        clipRect.setAttribute('width', Math.max(0, pl.w * p).toFixed(2));
        clipRect.setAttribute('height', (state.H + 120).toFixed(2));

        areaPath.setAttribute('d', d + 'L' + Q[n - 1][0].toFixed(2) + ',' + (pl.y0 + pl.h).toFixed(2) + 'L' + Q[0][0].toFixed(2) + ',' + (pl.y0 + pl.h).toFixed(2) + 'Z');
        linePath.setAttribute('d', d);
        glowPath.setAttribute('d', d);

        /* опорные точки внизу (как в Halo) */
        var dots = '';
        var count = 9;
        for (var i = 0; i < count; i++) {
          var gx = pl.x0 + (i / (count - 1)) * pl.w;
          dots += '<circle class="ui-chart__grid-dot" cx="' + gx.toFixed(1) + '" cy="' + (pl.y0 + pl.h + 9).toFixed(1) + '" r="1.6"/>';
        }
        gGrid.innerHTML = dots;

        /* hover */
        var show = state.hover !== null && p >= 0.985;
        gHover.classList.toggle('is-on', show);
        if (show) {
          var hx = clamp(state.hover, 0, 1);
          var fi = hx * (n - 1);
          var j = Math.min(Math.max(0, n - 2), Math.floor(fi));
          if (j < 0) { j = 0; }
          var f = fi - j;
          var px = pl.x0 + hx * pl.w;
          var py = curveYAtX(Q, j, px);
          hair.setAttribute('x1', px.toFixed(1)); hair.setAttribute('y1', pl.y0 - 4);
          hair.setAttribute('x2', px.toFixed(1)); hair.setAttribute('y2', (pl.y0 + pl.h).toFixed(1));
          halo.setAttribute('cx', px.toFixed(1)); halo.setAttribute('cy', py.toFixed(1));
          dot.setAttribute('cx', px.toFixed(1)); dot.setAttribute('cy', py.toFixed(1));
          var val = vals[j] + (vals[Math.min(n - 1, j + 1)] - vals[j]) * f;
          var info = {
            index: fi, fraction: f, value: val, norm: val,
            label: state.labels[Math.round(fi)] || ''
          };
          var text = state.formatter ? String(state.formatter(info)) : defaultFormatter(info);
          tip.textContent = text;
          if (info.label) {
            var sub = document.createElement('span');
            sub.className = 'ui-chart__tip-sub';
            sub.textContent = info.label;
            tip.appendChild(sub);
          }
          var tx = clamp(px, 46, state.W - 46);
          tip.style.right = 'auto';
          tip.style.left = tx.toFixed(1) + 'px';
          tip.style.top = Math.max(30, py - 14).toFixed(1) + 'px';
          tip.classList.add('is-on');
        } else {
          tip.classList.remove('is-on');
        }
        /* линия видимости конца — для отладки не нужна */
        void xEnd;
      }

      /* ── Анимации через общий тикер ─────────────────────────────────── */
      var cancelTick = null;
      var anim = null; /* { type:'reveal'|'mix', t0, dur, ease } */
      var reduce = UIKit.motion.reduced;

      function stopTick() {
        if (cancelTick) { cancelTick(); cancelTick = null; }
      }
      function step(dt, ts) {
        var active = false;
        if (anim) {
          var p = clamp((ts - anim.t0) / anim.dur, 0, 1);
          if (anim.type === 'reveal') state.reveal = anim.ease(p);
          else state.mixP = anim.ease(p);
          if (p >= 1) {
            if (anim.type === 'mix') { state.from = state.to.slice(); state.mixP = 1; }
            if (anim.type === 'reveal') state.reveal = 1;
            anim = null;
          } else active = true;
        }
        render();
        if (!active) stopTick();
      }
      function kick() {
        if (!cancelTick) cancelTick = ctx.ticker.add(step);
      }
      function animate(type, dur, ease) {
        if (reduce) {
          if (type === 'reveal') state.reveal = 1;
          else { state.from = state.to.slice(); state.mixP = 1; }
          render();
          return;
        }
        anim = { type: type, t0: performance.now(), dur: dur, ease: ease || UIKit.util.easeInOut };
        kick();
      }
      ctx.own(stopTick);

      /* ── Размер ─────────────────────────────────────────────────────── */
      function resize() {
        var r = root.getBoundingClientRect();
        var w = Math.round(r.width), h = Math.round(r.height);
        if (!w || !h) return;
        if (w === state.W && h === state.H) return;
        state.W = w; state.H = h;
        svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
        render();
      }
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { resize(); });
        ro.observe(root);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', resize);
      }

      /* ── Указатель ──────────────────────────────────────────────────── */
      function onMove(e) {
        var r = root.getBoundingClientRect();
        if (!r.width) return;
        var pl = plot();
        var x = e.clientX - r.left;
        state.hover = clamp((x - pl.x0) / pl.w, 0, 1);
        if (!cancelTick) render();
      }
      function onLeave() {
        state.hover = null;
        if (!cancelTick) render();
      }
      ctx.on(svg, 'pointermove', onMove);
      ctx.on(svg, 'pointerdown', onMove);
      ctx.on(svg, 'pointerleave', onLeave);
      ctx.on(svg, 'pointercancel', onLeave);

      /* ── Старт ──────────────────────────────────────────────────────── */
      state.reveal = reduce || root.getAttribute('data-animate') === 'false' ? 1 : 0;
      resize();
      render();
      var started = false;
      var stopVis = UIKit.visible(root, function (vis) {
        if (!vis || started) return;
        started = true;
        stopVis();
        if (state.reveal < 1) animate('reveal', 900, UIKit.util.easeOut);
      }, { threshold: 0.2 });
      ctx.own(stopVis);

      return {
        setValues: function (values, o) {
          o = o || {};
          var next = (values || []).map(function (v) { return clamp(+v || 0, 0, 1); });
          if (next.length < 2) return;
          if (o.animate === false || reduce || state.reveal < 1) {
            state.values = next; state.from = next.slice(); state.to = next.slice(); state.mixP = 1;
            render();
            return;
          }
          state.from = currentValues();
          state.to = next;
          state.values = next;
          state.mixP = 0;
          animate('mix', o.duration || 600, UIKit.util.easeInOut);
        },
        setFormatter: function (fn) {
          state.formatter = typeof fn === 'function' ? fn : null;
          render();
        },
        setLabels: function (arr) { state.labels = Array.isArray(arr) ? arr : []; render(); },
        refresh: function () { resize(); render(); }
      };
    }
  });
})();

/* ── src/effects/liquid-glass/liquid-glass.js ────────────────── */
/* ui-kit · LiquidGlass (JS + WebGL2) — шейдер жидкого стекла (адаптировано из Liquid Button).
   Рисует скруглённую форму элемента (пилюля/панель) с преломлением, жидкими бликами,
   акцентной каустикой, свечением за указателем и светящейся кромкой.
   Цвета — из токенов (--ui-surface, --ui-accent, --ui-bg), тема/акцент подхватываются на ui:themechange.
   Без WebGL2 (или при потере контекста) — CSS-фолбэк: data-glass="css".
   API: UIKit.get(el, 'liquid-glass') → { mode: 'webgl'|'css', refresh() }. */
(function () {
  'use strict';

  var VS = [
    '#version 300 es',
    'in vec2 aPos;',
    'void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }'
  ].join('\n');

  var FS = [
    '#version 300 es',
    'precision highp float;',
    'out vec4 o;',
    'uniform vec2 uRes;',
    'uniform float uDpr;',
    'uniform float uTime;',
    'uniform float uRadius;',
    'uniform vec3 uBase;',
    'uniform vec3 uAccent;',
    'uniform vec2 uPointer;',
    'uniform float uHover;',
    'uniform float uLight;',
    'float sdRound(vec2 p, vec2 b, float r){',
    '  vec2 q = abs(p) - b + r;',
    '  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;',
    '}',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float vnoise(vec2 p){',
    '  vec2 i = floor(p); vec2 f = fract(p);',
    '  f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);',
    '}',
    'void main(){',
    '  vec2 p = vec2(gl_FragCoord.x / uDpr, uRes.y - gl_FragCoord.y / uDpr);',
    '  vec2 c = uRes * 0.5;',
    '  vec2 hs = c - 0.5;',
    '  float r = min(uRadius, min(hs.x, hs.y));',
    '  float d = sdRound(p - c, hs, r);',
    '  float inside = smoothstep(1.1, -0.6, d);',
    '  if (inside <= 0.001) { o = vec4(0.0); return; }',
    '  vec2 uv = p / uRes;',
    '  float e = 1.0;',
    '  vec2 n = normalize(vec2(',
    '    sdRound(p + vec2(e, 0.0) - c, hs, r) - sdRound(p - vec2(e, 0.0) - c, hs, r),',
    '    sdRound(p + vec2(0.0, e) - c, hs, r) - sdRound(p - vec2(0.0, e) - c, hs, r)) + 1e-6);',
    '  vec3 col = uBase;',
    '  col += vec3(0.055) * (1.0 - uv.y) * (1.0 - 0.55 * uLight);',
    '  col -= vec3(0.045) * uv.y * (1.0 - 0.4 * uLight);',
    '  float t = uTime;',
    '  float n1 = vnoise(p * 0.011 + vec2(t * 0.24, -t * 0.16));',
    '  float n2 = vnoise(p * 0.019 + vec2(-t * 0.18 + 3.0, t * 0.21 + 7.0));',
    '  float liquid = smoothstep(0.42, 0.86, n1 * 0.65 + n2 * 0.45);',
    '  col += mix(vec3(1.0), uAccent, 0.35) * liquid * mix(0.085, 0.05, uLight);',
    '  float bandPos = 0.5 + 0.5 * sin(t * 0.4);',
    '  float band = smoothstep(0.32, 0.0, abs(uv.x * 0.78 + uv.y * 0.36 - bandPos));',
    '  col += uAccent * band * mix(0.2, 0.09, uLight);',
    '  float pr = max(uRes.y, 1.0) * 0.9;',
    '  vec2 pd = (p - uPointer) / pr;',
    '  float pg = exp(-dot(pd, pd) * 2.4);',
    '  col += mix(vec3(1.0), uAccent, 0.55) * pg * mix(0.16, 0.055, uLight) * (0.7 + 0.5 * uHover);',
    '  vec2 L = normalize(vec2(-0.45, -0.85));',
    '  float li = max(0.0, dot(n, L));',
    '  float rim = smoothstep(2.4, 0.0, abs(d + 1.0));',
    '  float edge = exp(d / mix(4.0, 2.2, uLight));',
    '  float topW = 0.6 + 0.4 * (0.5 - 0.5 * n.y);',
    '  vec3 rimCol = mix(vec3(1.0), uAccent, 0.22 * (1.0 - 0.5 * uHover));',
    '  col += rimCol * rim * mix(0.34, 0.5, uLight) * mix(0.55, 1.0, li) * topW;',
    '  col += rimCol * edge * mix(0.055, 0.045, uLight) * li;',
    '  float bottom = smoothstep(0.6, 1.0, uv.y) * smoothstep(0.0, 0.6, uv.x * (1.0 - uv.x) * 4.0);',
    '  col -= vec3(mix(0.11, 0.055, uLight)) * bottom;',
    '  col += (hash(p + fract(t) * 17.0) - 0.5) * 0.012;',
    '  float a = mix(0.66, 0.74, uLight) + bottom * 0.12 + rim * 0.22;',
    '  a = clamp(a, 0.0, 1.0) * inside;',
    '  col = clamp(col, 0.0, 1.0);',
    '  o = vec4(col * a, a);',
    '}'
  ].join('\n');

  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      var log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      console.warn('[ui-kit] liquid-glass: shader compilation failed —', log);
      return null;
    }
    return sh;
  }

  UIKit.define('liquid-glass', {
    selector: '[data-ui-liquid-glass]',
    create: function (root, ctx) {
      root.setAttribute('data-glass', 'css');
      if (root.getAttribute('data-webgl') === 'false') return { mode: 'css' };

      var canvas = document.createElement('canvas');
      canvas.className = 'ui-liquid-glass__canvas';
      canvas.setAttribute('aria-hidden', 'true');
      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power' });
      } catch (e) { gl = null; }
      if (!gl) return { mode: 'css' };

      var vs = compile(gl, gl.VERTEX_SHADER, VS);
      var fs = compile(gl, gl.FRAGMENT_SHADER, FS);
      var prog = null;
      if (vs && fs) {
        prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          console.warn('[ui-kit] liquid-glass: program link failed —', gl.getProgramInfoLog(prog));
          prog = null;
        }
      }
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      if (!prog) return { mode: 'css' };

      root.insertBefore(canvas, root.firstChild);
      root.setAttribute('data-glass', 'webgl');

      var U = {};
      ['uRes', 'uDpr', 'uTime', 'uRadius', 'uBase', 'uAccent', 'uPointer', 'uHover', 'uLight'].forEach(function (n) {
        U[n] = gl.getUniformLocation(prog, n);
      });
      gl.useProgram(prog);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);

      var state = {
        W: 0, H: 0, dpr: 1, radius: 999,
        time: 1.4, hover: 0, hoverTarget: 0,
        pointer: { x: 0, y: 0, active: false },
        base: [0.06, 0.07, 0.09], accent: [0.56, 0.45, 1], light: 0
      };
      var visible = false, cancelTick = null, destroyed = false;
      var reduced = UIKit.motion.reduced;

      function readTokens() {
        var base = ctx.color('--ui-surface') || { r: 16, g: 17, b: 23 };
        var accent = ctx.color('--ui-accent') || { r: 143, g: 116, b: 255 };
        var bg = ctx.color('--ui-bg') || { r: 7, g: 8, b: 12 };
        state.base = [base.r / 255, base.g / 255, base.b / 255];
        state.accent = [accent.r / 255, accent.g / 255, accent.b / 255];
        var lum = (0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b) / 255;
        state.light = lum > 0.5 ? 1 : 0;
      }

      function draw() {
        if (!state.W || !state.H || gl.isContextLost()) return;
        var ptrX = state.pointer.active ? state.pointer.x : state.W * 0.5;
        var ptrY = state.pointer.active ? state.pointer.y : state.H * 0.32;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(prog);
        gl.uniform2f(U.uRes, state.W, state.H);
        gl.uniform1f(U.uDpr, state.dpr);
        gl.uniform1f(U.uTime, state.time);
        gl.uniform1f(U.uRadius, state.radius);
        gl.uniform3f(U.uBase, state.base[0], state.base[1], state.base[2]);
        gl.uniform3f(U.uAccent, state.accent[0], state.accent[1], state.accent[2]);
        gl.uniform2f(U.uPointer, ptrX, ptrY);
        gl.uniform1f(U.uHover, state.hover);
        gl.uniform1f(U.uLight, state.light);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function resize() {
        if (destroyed) return;
        var rect = root.getBoundingClientRect();
        var w = Math.round(rect.width), h = Math.round(rect.height);
        if (!w || !h) return;
        var dpr = Math.min(2, window.devicePixelRatio || 1);
        var cs = getComputedStyle(root);
        var rad = parseFloat(cs.borderTopLeftRadius) || Math.min(w, h) / 2;
        if (cs.borderTopLeftRadius && cs.borderTopLeftRadius.indexOf('%') !== -1) rad = Math.min(w, h) * parseFloat(cs.borderTopLeftRadius) / 100;
        rad = Math.min(rad, Math.min(w, h) / 2);
        var cw = Math.round(w * dpr), ch = Math.round(h * dpr);
        if (state.W === w && state.H === h && state.dpr === dpr && state.radius === rad && canvas.width === cw && canvas.height === ch) return;
        state.W = w; state.H = h; state.dpr = dpr; state.radius = rad;
        canvas.width = cw; canvas.height = ch;
        draw();
      }

      function step(dt) {
        state.time += dt;
        state.hover = UIKit.motion.follow(state.hover, state.hoverTarget, dt, 8);
        draw();
      }
      function startLoop() {
        if (cancelTick || reduced || !visible || destroyed) return;
        cancelTick = ctx.ticker.add(step);
      }
      function stopLoop() { if (cancelTick) { cancelTick(); cancelTick = null; } }

      var stopVis = UIKit.visible(root, function (vis) {
        visible = vis;
        if (vis) { resize(); startLoop(); }
        else stopLoop();
      }, { threshold: 0.02 });
      ctx.own(stopVis);

      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { resize(); });
        ro.observe(root);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', resize);
      }

      /* Указатель */
      ctx.on(root, 'pointermove', function (e) {
        var r = root.getBoundingClientRect();
        state.pointer.x = e.clientX - r.left;
        state.pointer.y = e.clientY - r.top;
        state.pointer.active = true;
        state.hoverTarget = 1;
        if (reduced) { state.hover = 1; draw(); }
      }, { passive: true });
      ctx.on(root, 'pointerleave', function () {
        state.pointer.active = false;
        state.hoverTarget = 0;
        if (reduced) { state.hover = 0; draw(); }
      });

      /* Тема/акцент */
      ctx.on(document, 'ui:themechange', function () {
        readTokens();
        if (!cancelTick) draw();
      });

      /* Потеря WebGL-контекста → CSS-фолбэк */
      ctx.on(canvas, 'webglcontextlost', function (e) {
        e.preventDefault();
        stopLoop();
        root.setAttribute('data-glass', 'css');
        canvas.remove();
      });

      ctx.own(function () {
        destroyed = true;
        stopLoop();
        try {
          if (!gl.isContextLost()) {
            gl.deleteBuffer(buf);
            gl.deleteProgram(prog);
            var ext = gl.getExtension('WEBGL_lose_context');
            if (ext) ext.loseContext();
          }
        } catch (e) { /* noop */ }
        canvas.remove();
      });

      readTokens();
      resize();
      draw();
      startLoop();

      return {
        get mode() { return canvas.isConnected ? 'webgl' : 'css'; },
        refresh: function () { readTokens(); resize(); draw(); }
      };
    }
  });
})();

/* ── src/effects/odometer/odometer.js ────────────────────────── */
/* ui-kit · Odometer (JS) — механические катушки цифр.
   Атрибуты: data-value (число), data-prefix, data-suffix, data-decimals (0), data-locale (ru-RU),
             data-duration (700ms), data-min-digits (1), data-animate ("true" — въезд от 0 при появлении).
   API: UIKit.get(el, 'odometer') → { value, set(value, { animate, duration, easing }), refresh() }
   Событие: ui:odometer:done { value }. При reduced-motion — мгновенная установка без анимации. */
(function () {
  'use strict';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function digitsOf(n) {
    n = Math.floor(Math.abs(n));
    var d = 0;
    do { d++; n = Math.floor(n / 10); } while (n >= 1);
    return Math.max(1, d);
  }
  function span(cls) {
    var el = document.createElement('span');
    el.className = cls;
    return el;
  }

  UIKit.define('odometer', {
    selector: '[data-ui-odometer]',
    create: function (root, ctx) {
      var opts = {
        prefix: root.getAttribute('data-prefix') || '',
        suffix: root.getAttribute('data-suffix') || '',
        decimals: Math.max(0, parseInt(root.getAttribute('data-decimals') || '0', 10) || 0),
        locale: root.getAttribute('data-locale') || 'ru-RU',
        duration: Math.max(0, parseInt(root.getAttribute('data-duration') || '700', 10) || 700),
        minDigits: Math.max(1, parseInt(root.getAttribute('data-min-digits') || '1', 10) || 1)
      };

      var formatter;
      try {
        formatter = new Intl.NumberFormat(opts.locale, {
          minimumFractionDigits: opts.decimals,
          maximumFractionDigits: opts.decimals
        });
      } catch (e) {
        formatter = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: opts.decimals, maximumFractionDigits: opts.decimals });
      }
      var decimalSep = ',';
      try {
        formatter.formatToParts(1.1).forEach(function (p) { if (p.type === 'decimal') decimalSep = p.value; });
      } catch (e) { /* noop */ }

      /* Разметка: sr-текст + префикс + катушки + дробная часть + суффикс */
      root.textContent = '';
      var sr = span('ui-odometer__sr');
      root.appendChild(sr);
      if (opts.prefix) {
        var pre = span('ui-odometer__affix');
        pre.textContent = opts.prefix;
        pre.setAttribute('aria-hidden', 'true');
        root.appendChild(pre);
      }
      var reels = span('ui-odometer__reels');
      reels.setAttribute('aria-hidden', 'true');
      root.appendChild(reels);
      var pointEl = null, fracEl = null;
      if (opts.decimals > 0) {
        pointEl = span('ui-odometer__point');
        pointEl.textContent = decimalSep;
        pointEl.setAttribute('aria-hidden', 'true');
        fracEl = span('ui-odometer__frac');
        fracEl.setAttribute('aria-hidden', 'true');
        root.appendChild(pointEl);
        root.appendChild(fracEl);
      }
      if (opts.suffix) {
        var post = span('ui-odometer__affix');
        post.textContent = opts.suffix;
        post.setAttribute('aria-hidden', 'true');
        root.appendChild(post);
      }

      /* Катушки по степеням десяти: cols[k], k=0 — единицы (справа) */
      var cols = [];
      function ensureCols(count) {
        while (cols.length < count) {
          var k = cols.length;
          var wrap = span('ui-odometer__col');
          var reel = span('ui-odometer__reel');
          for (var r = 0; r < 2; r++) {
            for (var d = 0; d < 10; d++) {
              var s = document.createElement('span');
              s.textContent = String(d);
              reel.appendChild(s);
            }
          }
          wrap.appendChild(reel);
          reels.insertBefore(wrap, reels.firstChild);
          var sep = null;
          if (k > 0 && k % 3 === 0) {
            sep = document.createElement('i');
            sep.className = 'ui-odometer__sep';
            sep.textContent = '\u2009';
            reels.insertBefore(sep, wrap.nextSibling);
          }
          cols.push({ wrap: wrap, reel: reel, sep: sep, shown: -1 });
        }
      }

      /* Слой выделения/копирования .ui-odometer__sr строится теми же колонками, что и катушки:
         цифра = span шириной 1ch, разделитель групп = .28em — тогда подсветка выделения
         пиксель-в-пиксель совпадает с видимыми цифрами, а копируется форматированная строка. */
      var lastSrKey = '';
      function renderSr(rounded, formatted) {
        var key = opts.prefix + '|' + formatted + '|' + opts.suffix;
        if (key === lastSrKey) return;
        lastSrKey = key;
        sr.textContent = '';
        function add(cls, text) {
          var s = document.createElement('span');
          s.className = cls;
          s.textContent = text;
          sr.appendChild(s);
        }
        if (opts.prefix) add('ui-odometer__sr-affix', opts.prefix);
        var parts = null;
        try { parts = formatter.formatToParts ? formatter.formatToParts(rounded) : null; } catch (e) { parts = null; }
        if (parts) {
          parts.forEach(function (p) {
            if (p.type === 'integer') {
              for (var i = 0; i < p.value.length; i++) add('ui-odometer__sr-col', p.value.charAt(i));
            } else if (p.type === 'group') add('ui-odometer__sr-sep', p.value);
            else if (p.type === 'decimal') add('ui-odometer__sr-point', p.value);
            else if (p.type === 'fraction') add('ui-odometer__sr-frac', p.value);
            else add('ui-odometer__sr-affix', p.value);
          });
        } else {
          for (var i = 0; i < formatted.length; i++) add('ui-odometer__sr-col', formatted.charAt(i));
        }
        if (opts.suffix) add('ui-odometer__sr-affix', opts.suffix);
      }

      /* v — текущее отображаемое значение (может быть дробным во время вращения).
         Цифры всегда чёткие: никаких blur-фильтров на катушках — движение читается
         самим вращением и переносом разрядов. */
      function renderValue(v) {
        v = Math.max(0, v);
        ensureCols(Math.max(opts.minDigits, digitsOf(v)));
        for (var k = 0; k < cols.length; k++) {
          var c = cols[k];
          var pw = Math.pow(10, k);
          var posRaw = k === 0 ? v : Math.floor(v / pw) + clamp((v % pw) - (pw - 1), 0, 1);
          var pos = ((posRaw % 10) + 10) % 10;
          c.reel.style.transform = 'translateY(' + (-pos * 1.1).toFixed(4) + 'em)';

          var show = k === 0 ? 1 : clamp((v - pw * 0.92) / (pw * 0.08), 0, 1);
          if (c.shown !== show) {
            c.shown = show;
            if (k > 0) c.wrap.style.width = show.toFixed(3) + 'ch';
            c.wrap.style.opacity = show <= 0 ? '0' : show < 1 ? show.toFixed(3) : '1';
            if (c.sep) {
              c.sep.style.opacity = show <= 0 ? '0' : show.toFixed(3);
              c.sep.style.width = show <= 0 ? '0' : '';
            }
          }
        }
        var rounded = Math.round(v * 100) / 100;
        var formatted = formatter.format(rounded);
        renderSr(rounded, formatted);
        if (fracEl) {
          var parts = formatted.split(decimalSep);
          fracEl.textContent = parts.length > 1 ? parts[1] : '';
        }
      }

      /* Анимация значения */
      var cancelAnim = null;
      function stopAnim() {
        if (cancelAnim) { cancelAnim(); cancelAnim = null; }
      }
      var current = 0;   /* видимое значение (может быть дробным в середине анимации) */
      var target = 0;    /* логическое (командное) значение: его возвращает API value и от него считают инкременты */

      function set(value, o) {
        o = o || {};
        value = Number(value);
        if (!isFinite(value)) return;
        stopAnim();
        target = value;
        var animate = o.animate !== false && !UIKit.motion.reduced && (o.duration === undefined ? opts.duration : o.duration) > 0;
        var from = current;
        /* Прерывание анимации: едем от текущего видимого положения к точному новому значению;
           повторные set() во время анимации не должны накапливать дробные остатки в target */
        if (!animate || from === value) {
          current = value;
          renderValue(value);
          return;
        }
        var to = value;
        var dur = o.duration === undefined ? opts.duration : o.duration;
        var ease = typeof o.easing === 'function' ? o.easing : UIKit.util.easeOut;
        var t0 = performance.now();
        cancelAnim = ctx.ticker.add(function (dt, ts) {
          var p = clamp((ts - t0) / dur, 0, 1);
          var v = from + (to - from) * ease(p);
          current = v;
          renderValue(v);
          if (p >= 1) {
            stopAnim();
            current = to;
            renderValue(to);
            ctx.emit('done', { value: to });
          }
        });
      }

      /* Начальное значение */
      var raw = root.getAttribute('data-value');
      var initial = raw !== null ? parseFloat(raw) : parseFloat(String(sr.textContent || root.textContent).replace(/[^\d.,-]/g, '').replace(',', '.'));
      if (!isFinite(initial)) initial = 0;
      var animateIn = root.hasAttribute('data-animate') && !UIKit.motion.reduced;
      current = animateIn ? 0 : initial;
      target = initial;
      renderValue(current);

      if (animateIn) {
        var stopVis = UIKit.visible(root, function (visible) {
          if (!visible) return;
          stopVis();
          set(initial);
        }, { threshold: 0.25 });
        ctx.own(stopVis);
      }

      ctx.own(stopAnim);

      return {
        get value() { return target; },
        set: set,
        refresh: function () { renderValue(current); }
      };
    }
  });
})();

/* ── src/effects/reveal/reveal.js ────────────────────────────── */
/* ui-kit · Reveal (JS) — вход элементов при появлении в зоне видимости.
   data-reveal-y (px-число или CSS-длина), data-reveal-blur (px), data-reveal-delay (ms),
   data-reveal-once="false" — проигрывать заново при повторном появлении.
   При prefers-reduced-motion ничего не скрывает и не анимирует. */
(function () {
  'use strict';

  function cssLen(value, unit) {
    if (!value) return '';
    value = String(value).trim();
    return /^-?[\d.]+$/.test(value) ? value + unit : value;
  }

  UIKit.define('reveal', {
    selector: '[data-ui-reveal]',
    create: function (root, ctx) {
      if (UIKit.motion.reduced) return {};

      var y = cssLen(root.getAttribute('data-reveal-y'), 'px');
      var blur = cssLen(root.getAttribute('data-reveal-blur'), 'px');
      var delay = cssLen(root.getAttribute('data-reveal-delay') || root.getAttribute('data-delay'), 'ms');
      if (y) root.style.setProperty('--ui-reveal-y', y);
      if (blur) root.style.setProperty('--ui-reveal-blur', blur);
      if (delay) root.style.setProperty('--ui-reveal-delay', delay);

      var once = root.getAttribute('data-reveal-once') !== 'false';
      var done = false;
      var safety = 0;

      function finish() {
        if (safety) { clearTimeout(safety); safety = 0; }
        if (root.getAttribute('data-reveal-state') === 'in') root.setAttribute('data-reveal-state', 'done');
      }

      function play() {
        if (done) return;
        done = true;
        ctx.raf(function () {
          root.setAttribute('data-reveal-state', 'in');
          /* страховка: transitionend может не прийти (display/скрытие/отмена) */
          safety = setTimeout(finish, 1500);
        });
      }

      function hide() {
        if (safety) { clearTimeout(safety); safety = 0; }
        done = false;
        root.setAttribute('data-reveal-state', 'out');
      }

      ctx.on(root, 'transitionend', function (e) {
        if (e.target === root && e.propertyName === 'opacity') finish();
      });

      var stop = UIKit.visible(root, function (visible) {
        if (visible) play();
        else if (!once && root.getAttribute('data-reveal-state') === 'in') hide();
      }, { threshold: 0.12 });
      ctx.own(stop);
      ctx.own(function () { if (safety) clearTimeout(safety); });

      root.setAttribute('data-reveal-state', 'out');
      return {};
    }
  });
})();

/* ── src/blocks/chart/chart.js ───────────────────────────────── */
/* ui-kit · Chart (JS) — SVG-график area / bar / line: оси, сетка, легенда, тултип, клавиатура, скрытая таблица.
   Разметка: <div class="ui-chart" data-ui-chart data-type="area|bar|line" data-title="…" data-desc="…"
                  data-labels="Пн,Вт,Ср" data-series='[{"name":"TVL","data":[12,18,15],"tone":"accent"}]'
                  data-prefix="$" data-unit="%" data-compact="true" data-legend="true" data-height="260"></div>
   Одна серия: data-values="12,18,15" data-series-name="TVL". Тона: accent · info · success · warning · danger.
   Наведение/касание — тултип у точки; клавиатура на области графика: ←/→/Home/End — точки, Esc — скрыть тултип.
   Событие: ui:chart:point { index, label, values }. API: UIKit.get(el, 'chart') → { setData(data), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'chart.label': 'График',
    'chart.noData': 'Нет данных для отображения',
    'chart.series': 'Значение',
    'chart.hint': 'Используйте стрелки ←/→ для просмотра значений'
  });

  var NS = 'http://www.w3.org/2000/svg';
  var TONES = {
    accent: 'var(--ui-accent)',
    info: 'var(--ui-info)',
    success: 'var(--ui-success)',
    warning: 'var(--ui-warning)',
    danger: 'var(--ui-danger)'
  };
  var TONE_ORDER = ['accent', 'info', 'success', 'warning', 'danger'];

  function svg(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function parseList(raw) {
    return String(raw === null || raw === undefined ? '' : raw).split(',').map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 0; });
  }
  function toNum(v) {
    if (typeof v === 'number') return v;
    if (v === null || v === undefined) return NaN;
    var s = String(v).trim().replace(/\s+/g, '').replace(',', '.');
    if (!s) return NaN;
    var n = Number(s);
    return isFinite(n) ? n : NaN;
  }
  function niceCeil(v) {
    if (!(v > 0)) return 1;
    var exp = Math.floor(Math.log10(v));
    var f = v / Math.pow(10, exp);
    var nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
    return nice * Math.pow(10, exp);
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function truncate(s, n) { s = String(s === null || s === undefined ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  UIKit.define('chart', {
    selector: '[data-ui-chart]',
    create: function (root, ctx) {
      if (!root.classList.contains('ui-chart')) root.classList.add('ui-chart');
      var type = root.getAttribute('data-type');
      if (type !== 'bar' && type !== 'line') type = 'area';
      root.setAttribute('data-type', type);

      var state = {
        labels: [],
        series: [],
        title: root.getAttribute('data-title') || '',
        desc: root.getAttribute('data-desc') || '',
        prefix: root.getAttribute('data-prefix') || '',
        unit: root.getAttribute('data-unit') || '',
        compact: root.getAttribute('data-compact') === 'true',
        legend: root.getAttribute('data-legend') !== 'false',
        height: parseInt(root.getAttribute('data-height') || '0', 10)
      };
      if (state.height > 0) root.style.setProperty('--ui-chart-h', state.height + 'px');
      var active = -1;
      var geo = null;

      function normalizeSeries(list) {
        return (Array.isArray(list) ? list : []).map(function (s, i) {
          s = s || {};
          return {
            name: String(s.name !== undefined ? s.name : UIKit.locale.t('chart.series') + ' ' + (i + 1)),
            tone: TONES[s.tone] ? s.tone : TONE_ORDER[i % TONE_ORDER.length],
            data: (Array.isArray(s.data) ? s.data : []).map(toNum)
          };
        }).filter(function (s) { return s.data.length > 0; });
      }
      function parseInitial() {
        state.labels = parseList(root.getAttribute('data-labels'));
        var series = [];
        var raw = root.getAttribute('data-series');
        if (raw) {
          try {
            var parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) series = parsed;
          } catch (e) { series = []; }
        }
        if (!series.length) {
          var vals = parseList(root.getAttribute('data-values')).map(toNum);
          if (vals.length) series = [{ name: root.getAttribute('data-series-name') || UIKit.locale.t('chart.series'), data: vals }];
        }
        state.series = normalizeSeries(series);
        ensureLabels();
      }
      function ensureLabels() {
        var max = 0;
        state.series.forEach(function (s) { if (s.data.length > max) max = s.data.length; });
        if (!state.labels.length) {
          for (var i = 0; i < max; i++) state.labels.push(String(i + 1));
        }
      }

      /* ── Каркас ──────────────────────────────────────────────────────── */
      root.textContent = '';
      var head = el('div', 'ui-chart__head');
      var headText = el('div', 'ui-chart__head-text');
      var titleEl = el('div', 'ui-chart__title');
      var descEl = el('p', 'ui-chart__desc');
      headText.appendChild(titleEl);
      headText.appendChild(descEl);
      head.appendChild(headText);
      root.appendChild(head);

      var legendEl = el('div', 'ui-chart__legend');
      legendEl.setAttribute('role', 'list');
      root.appendChild(legendEl);

      var plot = el('div', 'ui-chart__plot');
      plot.setAttribute('tabindex', '0');
      plot.setAttribute('role', 'group');
      var svgEl = svg('svg', { 'class': 'ui-chart__svg', role: 'img' });
      plot.appendChild(svgEl);
      var emptyEl = el('div', 'ui-chart__empty', UIKit.locale.t('chart.noData'));
      emptyEl.hidden = true;
      plot.appendChild(emptyEl);
      var tooltip = el('div', 'ui-chart__tooltip');
      tooltip.setAttribute('data-open', 'false');
      tooltip.setAttribute('role', 'status');
      tooltip.setAttribute('aria-live', 'polite');
      plot.appendChild(tooltip);
      root.appendChild(plot);

      var table = el('table', 'ui-sr-only ui-chart__table');
      root.appendChild(table);

      function syncHead() {
        var has = !!(state.title || state.desc);
        head.hidden = !has;
        titleEl.textContent = state.title;
        titleEl.hidden = !state.title;
        descEl.textContent = state.desc;
        descEl.hidden = !state.desc;
        root.setAttribute('role', root.getAttribute('role') || 'group');
        var a = UIKit.locale.t('chart.label') + (state.title ? ': ' + state.title : '') + '. ' + UIKit.locale.t('chart.hint');
        root.setAttribute('aria-label', a);
        plot.setAttribute('aria-label', a);
        svgEl.setAttribute('aria-label', state.title || UIKit.locale.t('chart.label'));
      }
      function formatValue(v) {
        if (v === null || v === undefined || !isFinite(v)) return '—';
        var nf = state.compact && Math.abs(v) >= 1000
          ? new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 })
          : new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
        return state.prefix + nf.format(v) + state.unit;
      }
      function syncLegend() {
        legendEl.textContent = '';
        var show = state.legend && (state.series.length > 1 || root.getAttribute('data-legend') === 'true');
        legendEl.hidden = !show;
        if (!show) return;
        state.series.forEach(function (s) {
          var item = el('span', 'ui-chart__legend-item');
          item.setAttribute('role', 'listitem');
          item.style.setProperty('--ui-tone', TONES[s.tone] || TONES.accent);
          item.appendChild(el('span', 'ui-chart__legend-dot'));
          item.appendChild(document.createTextNode(s.name));
          legendEl.appendChild(item);
        });
      }
      function syncTable() {
        table.textContent = '';
        var cap = el('caption', null, state.title || UIKit.locale.t('chart.label'));
        table.appendChild(cap);
        var thead = document.createElement('thead');
        var tr = document.createElement('tr');
        var th0 = el('th', null, root.getAttribute('data-x-label') || UIKit.locale.t('chart.label'));
        th0.setAttribute('scope', 'col');
        tr.appendChild(th0);
        state.series.forEach(function (s) {
          var th = el('th', null, s.name);
          th.setAttribute('scope', 'col');
          tr.appendChild(th);
        });
        thead.appendChild(tr);
        table.appendChild(thead);
        var tbody = document.createElement('tbody');
        state.labels.forEach(function (label, i) {
          var row = document.createElement('tr');
          var th = el('th', null, label);
          th.setAttribute('scope', 'row');
          row.appendChild(th);
          state.series.forEach(function (s) {
            row.appendChild(el('td', null, formatValue(s.data[i])));
          });
          tbody.appendChild(row);
        });
        table.appendChild(tbody);
      }

      function hidePoint() {
        if (active < 0 && !root.hasAttribute('data-hover')) return;
        active = -1;
        root.removeAttribute('data-hover');
        plot.removeAttribute('data-hover');
        tooltip.setAttribute('data-open', 'false');
        var bars = svgEl.querySelectorAll('.ui-chart__bar.is-active');
        Array.prototype.forEach.call(bars, function (b) { b.classList.remove('is-active'); });
      }
      function buildTooltip(label, index) {
        tooltip.textContent = '';
        tooltip.appendChild(el('div', 'ui-chart__tooltip-label', label));
        var values = [];
        state.series.forEach(function (s) {
          var val = s.data[index];
          values.push({ name: s.name, value: isFinite(val) ? val : null });
          var row = el('div', 'ui-chart__tooltip-row');
          var name = el('span', 'ui-chart__tooltip-name');
          name.style.setProperty('--ui-tone', TONES[s.tone] || TONES.accent);
          name.appendChild(el('span', 'ui-chart__tooltip-dot'));
          name.appendChild(document.createTextNode(s.name));
          row.appendChild(name);
          row.appendChild(el('span', 'ui-chart__tooltip-val', formatValue(val)));
          tooltip.appendChild(row);
        });
        return values;
      }
      function showPoint(index, emit) {
        if (!geo || !geo.labels.length) return;
        index = clamp(index, 0, geo.labels.length - 1);
        var changed = index !== active;
        active = index;
        root.setAttribute('data-hover', 'true');
        plot.setAttribute('data-hover', 'true');
        var label = geo.labels[index];
        var x = geo.xFor(index);
        var yTop = null;
        var dots = geo.hoverDots || [];
        dots.forEach(function (d) {
          var val = state.series[d.series].data[index];
          if (isFinite(val)) {
            var y = geo.yFor(val);
            d.el.setAttribute('cx', String(x));
            d.el.setAttribute('cy', String(y));
            d.el.style.opacity = '';
            if (yTop === null || y < yTop) yTop = y;
          } else {
            d.el.style.opacity = '0';
          }
        });
        if (geo.guide) {
          geo.guide.setAttribute('x1', String(x));
          geo.guide.setAttribute('x2', String(x));
          geo.guide.setAttribute('y1', String(geo.padT));
          geo.guide.setAttribute('y2', String(geo.padT + geo.plotH));
        }
        if (geo.band) {
          var bandW = geo.plotW / Math.max(1, geo.labels.length);
          geo.band.setAttribute('x', String(geo.padL + index * bandW));
          geo.band.setAttribute('y', String(geo.padT));
          geo.band.setAttribute('width', String(bandW));
          geo.band.setAttribute('height', String(geo.plotH));
        }
        var bars = svgEl.querySelectorAll('.ui-chart__bar');
        Array.prototype.forEach.call(bars, function (b) {
          b.classList.toggle('is-active', Number(b.getAttribute('data-index')) === index);
        });
        var values = buildTooltip(label, index);
        tooltip.setAttribute('data-open', 'true');
        var tw = tooltip.offsetWidth || 140;
        var th = tooltip.offsetHeight || 60;
        var tx = clamp(x - tw / 2, 4, Math.max(4, geo.W - tw - 4));
        var ty = yTop !== null ? clamp(yTop - th - 12, 4, Math.max(4, geo.H - th - 4)) : 8;
        tooltip.style.right = 'auto';
        tooltip.style.left = Math.round(tx) + 'px';
        tooltip.style.top = Math.round(ty) + 'px';
        if (emit !== false && changed) {
          ctx.emit('point', {
            index: index,
            label: label,
            values: values
          });
        }
      }

      function render() {
        hidePoint();
        var W = Math.round(plot.clientWidth) || 640;
        var H = Math.round(plot.clientHeight) || 260;
        syncHead();
        syncLegend();
        syncTable();
        while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);
        geo = null;
        var hasData = state.labels.length > 0 && state.series.length > 0 && state.series.some(function (s) {
          return s.data.some(function (v) { return isFinite(v); });
        });
        svgEl.hidden = !hasData;
        emptyEl.hidden = hasData;
        if (!hasData) {
          tooltip.setAttribute('data-open', 'false');
          return;
        }
        var maxVal = 0;
        state.series.forEach(function (s) {
          s.data.forEach(function (v) { if (isFinite(v) && v > maxVal) maxVal = v; });
        });
        var max = niceCeil(maxVal);
        var padL = 48, padR = 12, padT = 14, padB = 28;
        var plotW = Math.max(40, W - padL - padR);
        var plotH = Math.max(40, H - padT - padB);
        var n = state.labels.length;
        var slotW = plotW / Math.max(1, n);

        function yFor(v) { return padT + plotH - (clamp(v, 0, max) / max) * plotH; }
        function xFor(i) {
          if (type === 'bar') return padL + (i + 0.5) * slotW;
          return padL + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
        }

        /* Оси и сетка */
        var gGrid = svg('g', { 'class': 'ui-chart__grid' });
        for (var t = 0; t <= 4; t++) {
          var tv = (max / 4) * t;
          var gy = yFor(tv);
          gGrid.appendChild(svg('line', {
            'class': t === 0 ? 'ui-chart__axis-line' : 'ui-chart__grid-line',
            x1: padL, x2: padL + plotW, y1: gy, y2: gy
          }));
          var tl = svg('text', { 'class': 'ui-chart__tick', x: padL - 8, y: gy + 3.5, 'text-anchor': 'end' });
          tl.textContent = formatValue(tv);
          gGrid.appendChild(tl);
        }
        svgEl.appendChild(gGrid);

        /* Подписи X */
        var gX = svg('g', { 'class': 'ui-chart__xaxis' });
        var stepX = Math.max(1, Math.ceil(n / (W < 480 ? 5 : 9)));
        var shownLast = -1;
        for (var i = 0; i < n; i += stepX) {
          appendXLabel(i);
          shownLast = i;
        }
        if (shownLast !== n - 1 && (n - 1 - shownLast) >= Math.ceil(stepX / 2)) appendXLabel(n - 1);
        function appendXLabel(idx) {
          var xx = clamp(xFor(idx), padL + 12, padL + plotW - 12);
          var tx = svg('text', { 'class': 'ui-chart__xlabel', x: xx, y: H - 9, 'text-anchor': 'middle' });
          tx.textContent = truncate(state.labels[idx], 14);
          gX.appendChild(tx);
        }
        svgEl.appendChild(gX);

        /* Серии */
        var hoverDots = [];
        var guide = null;
        var band = null;
        if (type === 'bar') {
          band = svg('rect', { 'class': 'ui-chart__hover-band', rx: '6' });
          svgEl.appendChild(band);
          guide = null;
        } else {
          guide = svg('line', { 'class': 'ui-chart__hover-guide' });
          svgEl.appendChild(guide);
        }

        if (type === 'bar') {
          var count = state.series.length;
          var groupW = slotW * 0.64;
          var rawBar = groupW / count;
          var barW = Math.max(2, rawBar - 2);
          state.series.forEach(function (s, si) {
            var g = svg('g', { 'class': 'ui-chart__series' });
            g.style.setProperty('--ui-tone', TONES[s.tone] || TONES.accent);
            for (var idx = 0; idx < n; idx++) {
              var val = s.data[idx];
              if (!isFinite(val)) continue;
              var bx = padL + idx * slotW + (slotW - groupW) / 2 + si * rawBar + 1;
              var by = yFor(val);
              var bh = Math.max(0, padT + plotH - by);
              var rect = svg('rect', {
                'class': 'ui-chart__bar',
                x: bx.toFixed(2), y: by.toFixed(2), width: barW.toFixed(2), height: bh.toFixed(2),
                rx: String(Math.min(4, barW / 2)),
                'data-index': String(idx)
              });
              g.appendChild(rect);
            }
            svgEl.appendChild(g);
          });
        } else {
          state.series.forEach(function (s) {
            var pts = [];
            for (var idx = 0; idx < n; idx++) {
              var val = s.data[idx];
              if (!isFinite(val)) continue;
              pts.push({ x: xFor(idx), y: yFor(val), i: idx });
            }
            if (!pts.length) return;
            var g = svg('g', { 'class': 'ui-chart__series' });
            g.style.setProperty('--ui-tone', TONES[s.tone] || TONES.accent);
            var d = pts.map(function (p, k) { return (k ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2); }).join(' ');
            if (type === 'area') {
              var baseY = (padT + plotH).toFixed(2);
              var areaD = d + ' L' + pts[pts.length - 1].x.toFixed(2) + ' ' + baseY + ' L' + pts[0].x.toFixed(2) + ' ' + baseY + ' Z';
              g.appendChild(svg('path', { 'class': 'ui-chart__area', d: areaD }));
            }
            g.appendChild(svg('path', { 'class': 'ui-chart__line-glow', d: d }));
            g.appendChild(svg('path', { 'class': 'ui-chart__line', d: d }));
            if (pts.length <= 16) {
              pts.forEach(function (p) {
                g.appendChild(svg('circle', { 'class': 'ui-chart__dot', cx: p.x.toFixed(2), cy: p.y.toFixed(2), r: '2.8' }));
              });
            }
            svgEl.appendChild(g);
          });
          /* Точки-маркеры для тултипа */
          state.series.forEach(function (s, si) {
            var c = svg('circle', { 'class': 'ui-chart__hover-dot', cx: '0', cy: '0', r: '4.5' });
            c.style.setProperty('--ui-tone', TONES[s.tone] || TONES.accent);
            svgEl.appendChild(c);
            hoverDots.push({ el: c, series: si });
          });
        }

        geo = {
          W: W, H: H, padL: padL, padR: padR, padT: padT, padB: padB, plotW: plotW, plotH: plotH,
          labels: state.labels, slotW: slotW,
          yFor: yFor, xFor: xFor,
          guide: guide, band: band, hoverDots: hoverDots
        };
      }

      function indexFromX(clientX) {
        if (!geo) return -1;
        var rect = plot.getBoundingClientRect();
        var x = clientX - rect.left;
        var n = geo.labels.length;
        if (!n) return -1;
        if (type === 'bar') {
          return clamp(Math.floor((x - geo.padL) / geo.slotW), 0, n - 1);
        }
        if (n === 1) return 0;
        return clamp(Math.round(((x - geo.padL) / geo.plotW) * (n - 1)), 0, n - 1);
      }
      function stepPoint(dir) {
        if (!geo || !geo.labels.length) return;
        var n = geo.labels.length;
        var next;
        if (dir === 'home') next = 0;
        else if (dir === 'end') next = n - 1;
        else next = active < 0 ? 0 : clamp(active + dir, 0, n - 1);
        showPoint(next);
      }

      ctx.on(plot, 'pointermove', function (e) {
        if (!geo) return;
        var idx = indexFromX(e.clientX);
        if (idx !== active) showPoint(idx);
      });
      ctx.on(plot, 'pointerdown', function (e) {
        if (!geo) return;
        var idx = indexFromX(e.clientX);
        if (idx >= 0) showPoint(idx);
      });
      ctx.on(plot, 'pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        hidePoint();
      });
      ctx.on(plot, 'keydown', function (e) {
        if (!geo) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); stepPoint(1); return; }
        if (e.key === 'ArrowLeft') { e.preventDefault(); stepPoint(-1); return; }
        if (e.key === 'Home') { e.preventDefault(); stepPoint('home'); return; }
        if (e.key === 'End') { e.preventDefault(); stepPoint('end'); return; }
        if (e.key === 'Escape' || e.key === 'Esc') { if (active >= 0) { e.preventDefault(); hidePoint(); } }
      });
      ctx.on(plot, 'blur', function () {
        ctx.raf(function () { if (document.activeElement !== plot) hidePoint(); });
      });
      ctx.on(document, 'pointerdown', function (e) {
        if (active >= 0 && !plot.contains(e.target)) hidePoint();
      }, true);

      var ro = null;
      if (window.ResizeObserver) {
        var lastW = 0, lastH = 0;
        ro = new ResizeObserver(function () {
          var w = Math.round(plot.clientWidth), h = Math.round(plot.clientHeight);
          if (w === lastW && h === lastH) return;
          lastW = w; lastH = h;
          ctx.raf(render);
        });
        ro.observe(plot);
        ctx.own(function () { ro.disconnect(); });
      }

      parseInitial();
      render();
      ctx.raf(function () { if (ro) { var w = Math.round(plot.clientWidth), h = Math.round(plot.clientHeight); if (w && h) render(); } });

      return {
        setData: function (d) {
          d = d || {};
          if (d.type && (d.type === 'bar' || d.type === 'line' || d.type === 'area')) {
            type = d.type;
            root.setAttribute('data-type', type);
          }
          if (d.title !== undefined) state.title = String(d.title || '');
          if (d.desc !== undefined) state.desc = String(d.desc || '');
          if (d.prefix !== undefined) state.prefix = String(d.prefix || '');
          if (d.unit !== undefined) state.unit = String(d.unit || '');
          if (d.compact !== undefined) state.compact = !!d.compact;
          if (d.legend !== undefined) state.legend = !!d.legend;
          if (Array.isArray(d.labels)) state.labels = d.labels.map(String);
          if (Array.isArray(d.series)) state.series = normalizeSeries(d.series);
          ensureLabels();
          render();
        },
        refresh: render
      };
    }
  });
})();

/* ── src/blocks/code-block/code-block.js ─────────────────────── */
/* ui-kit · CodeBlock (JS) — шапка (язык/заголовок), нумерация строк, копирование с фолбэком, live-статус.
   Разметка: <div class="ui-code" data-ui-code-block data-language="JS" data-title="Подключение">
                <pre><code>…</code></pre>
              </div>
   События: ui:code-block:copy { code }, ui:code-block:error { code, error }.
   API: UIKit.get(el, 'code-block') → { copy() → Promise<boolean>, code }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'code-block.label': 'Код',
    'code-block.copy': 'Копировать',
    'code-block.copied': 'Скопировано',
    'code-block.error': 'Не удалось скопировать',
    'code-block.copyLabel': 'Копировать код в буфер обмена'
  });

  var ICON_COPY = '<svg class="ui-code__icon-copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
  var ICON_CHECK = '<svg class="ui-code__icon-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  UIKit.define('code-block', {
    selector: '[data-ui-code-block]',
    create: function (root, ctx) {
      if (!root.classList.contains('ui-code')) root.classList.add('ui-code');
      var pre = ctx.$('pre');
      var createdPre = false;
      var createdCode = false;
      var code = null;

      if (!pre) {
        pre = document.createElement('pre');
        createdPre = true;
        code = document.createElement('code');
        createdCode = true;
        code.textContent = root.textContent || '';
        pre.appendChild(code);
        root.textContent = '';
        root.appendChild(pre);
      } else {
        code = pre.querySelector('code');
        if (!code) {
          code = document.createElement('code');
          createdCode = true;
          while (pre.firstChild) code.appendChild(pre.firstChild);
          pre.appendChild(code);
        }
      }

      var hadPreClass = pre.classList.contains('ui-code__pre');
      var hadTabindex = pre.hasAttribute('tabindex');
      pre.classList.add('ui-code__pre');
      /* Длинные строки прокручиваются по горизонтали — регион должен быть достижим с клавиатуры */
      if (!hadTabindex) pre.setAttribute('tabindex', '0');
      var langText = root.getAttribute('data-language') || '';
      var titleText = root.getAttribute('data-title') || '';

      /* Нормализация: один ведущий и хвостовые переводы строк не показываем и не копируем */
      var raw = String(code.textContent || '').replace(/^\r?\n/, '').replace(/\r\n/g, '\n').replace(/\n+$/, '');
      if (code.textContent !== raw) code.textContent = raw;

      /* ── Шапка ─────────────────────────────────────────────────────── */
      var head = document.createElement('div');
      head.className = 'ui-code__head';
      var meta = document.createElement('span');
      meta.className = 'ui-code__meta';
      var langEl = document.createElement('span');
      langEl.className = 'ui-code__lang';
      langEl.textContent = langText || (titleText ? '' : UIKit.locale.t('code-block.label'));
      if (!langEl.textContent) langEl.hidden = true;
      meta.appendChild(langEl);
      var titleEl = null;
      if (titleText) {
        titleEl = document.createElement('span');
        titleEl.className = 'ui-code__title';
        titleEl.textContent = titleText;
        meta.appendChild(titleEl);
      }
      head.appendChild(meta);

      var copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'ui-code__copy';
      copyBtn.setAttribute('data-code-copy', '');
      copyBtn.setAttribute('aria-label', UIKit.locale.t('code-block.copyLabel'));
      copyBtn.innerHTML = ICON_COPY + ICON_CHECK;
      var copyText = document.createElement('span');
      copyText.className = 'ui-code__copy-text';
      copyText.setAttribute('data-code-copy-text', '');
      copyText.textContent = UIKit.locale.t('code-block.copy');
      copyBtn.appendChild(copyText);
      head.appendChild(copyBtn);
      root.insertBefore(head, root.firstChild);

      /* ── Тело: жёлоб нумерации + pre ──────────────────────────────── */
      var body = document.createElement('div');
      body.className = 'ui-code__body';
      pre.parentNode.insertBefore(body, pre);
      var gutter = document.createElement('span');
      gutter.className = 'ui-code__gutter';
      gutter.setAttribute('aria-hidden', 'true');
      var showNumbers = root.getAttribute('data-line-numbers') !== 'false';
      var lines = raw.split('\n');
      var numbers = [];
      for (var i = 0; i < lines.length; i++) numbers.push(String(i + 1));
      gutter.textContent = numbers.join('\n');
      gutter.hidden = !showNumbers;
      body.appendChild(gutter);
      body.appendChild(pre);

      /* ── Live-статус ──────────────────────────────────────────────── */
      var statusEl = document.createElement('span');
      statusEl.className = 'ui-code__status ui-sr-only';
      statusEl.setAttribute('role', 'status');
      statusEl.setAttribute('aria-live', 'polite');
      root.appendChild(statusEl);

      var hadRole = root.hasAttribute('role');
      var hadAriaLabel = root.hasAttribute('aria-label');
      if (!hadRole) root.setAttribute('role', 'group');
      if (!hadAriaLabel) root.setAttribute('aria-label', titleText || langText || UIKit.locale.t('code-block.label'));

      var resetTimer = 0;
      function resetCopied() {
        if (resetTimer) { clearTimeout(resetTimer); resetTimer = 0; }
        copyBtn.setAttribute('data-copied', 'false');
        copyText.textContent = UIKit.locale.t('code-block.copy');
      }
      function markCopied() {
        if (resetTimer) clearTimeout(resetTimer);
        copyBtn.setAttribute('data-copied', 'true');
        copyText.textContent = UIKit.locale.t('code-block.copied');
        statusEl.textContent = UIKit.locale.t('code-block.copied');
        resetTimer = setTimeout(function () {
          resetTimer = 0;
          copyBtn.setAttribute('data-copied', 'false');
          copyText.textContent = UIKit.locale.t('code-block.copy');
          statusEl.textContent = '';
        }, 1800);
      }
      function markError() {
        if (resetTimer) { clearTimeout(resetTimer); resetTimer = 0; }
        copyBtn.setAttribute('data-copied', 'false');
        copyText.textContent = UIKit.locale.t('code-block.copy');
        statusEl.textContent = UIKit.locale.t('code-block.error');
      }
      function fallbackCopy(text) {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.setAttribute('aria-hidden', 'true');
        ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;pointer-events:none;';
        document.body.appendChild(ta);
        var ok = false;
        try {
          ta.select();
          if (ta.setSelectionRange) ta.setSelectionRange(0, text.length);
          ok = document.execCommand('copy');
        } catch (e) { ok = false; }
        if (ta.parentNode) ta.parentNode.removeChild(ta);
        return ok;
      }
      function currentCode() { return String(code.textContent || ''); }
      function copy() {
        var text = currentCode();
        function success() {
          markCopied();
          ctx.emit('copy', { code: text });
          return true;
        }
        function failure(err) {
          markError();
          ctx.emit('error', { code: text, error: err ? String(err) : '' });
          return false;
        }
        var promise = null;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try { promise = navigator.clipboard.writeText(text); } catch (e) { promise = null; }
        }
        if (promise && typeof promise.then === 'function') {
          return promise.then(function () { return success(); }, function (err) {
            return fallbackCopy(text) ? success() : failure(err);
          });
        }
        return Promise.resolve(fallbackCopy(text) ? success() : failure('clipboard-unavailable'));
      }

      ctx.on(copyBtn, 'click', function () { copy(); });

      ctx.own(function () {
        if (resetTimer) clearTimeout(resetTimer);
        if (head.parentNode) head.remove();
        if (statusEl.parentNode) statusEl.remove();
        if (body.parentNode) {
          if (pre.parentNode === body) body.parentNode.insertBefore(pre, body);
          body.remove();
        }
        if (!hadPreClass) pre.classList.remove('ui-code__pre');
        if (!hadTabindex) pre.removeAttribute('tabindex');
        if (createdCode) {
          while (code.firstChild) pre.appendChild(code.firstChild);
          code.remove();
        }
        if (createdPre) pre.remove();
        if (!hadRole) root.removeAttribute('role');
        if (!hadAriaLabel) root.removeAttribute('aria-label');
      });

      return {
        copy: copy,
        get code() { return currentCode(); }
      };
    }
  });
})();

/* ── src/blocks/command-palette/command-palette.js ───────────── */
/* ui-kit · CommandPalette (JS) — командная палитра: ⌘K / Ctrl+K, поиск, группы, клавиатура, focus trap.
   Разметка: <div class="ui-cmd" data-ui-command-palette hidden> … [data-cmd-input] … [data-cmd-list] … </div>
   Команды: api.setCommands([{ id, label, group, keywords, hint, icon, run }]); icon — SVG-строка (необязательно).
   Открытие: ⌘K/Ctrl+K (data-hotkey="false" — выключить) или клик по [data-cmd-open]; Esc/фон/команда — закрыть.
   События: ui:command-palette:open {}, :close { reason }, :run { id, label, index }. API: { open(), close(), toggle(), setCommands(list), isOpen }. */
(function () {
  'use strict';

  var FALLBACK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  UIKit.locale.define({
    'command-palette.label': 'Командная палитра',
    'command-palette.list': 'Команды',
    'command-palette.defaultGroup': 'Команды',
    'command-palette.emptyTitle': 'Ничего не найдено',
    'command-palette.emptyText': 'Попробуйте другой запрос — например, «портфель» или «тариф».'
  });

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function norm(s) {
    return String(s === null || s === undefined ? '' : s).toLowerCase().replace(/\u0451/g, '\u0435').replace(/\s+/g, ' ').trim();
  }

  UIKit.define('command-palette', {
    selector: '[data-ui-command-palette]',
    create: function (root, ctx) {
      var dialog = ctx.$('.ui-cmd__dialog');
      var input = ctx.$('[data-cmd-input]');
      var listEl = ctx.$('[data-cmd-list]');
      if (!dialog || !input || !listEl) return {};
      var backdrop = ctx.$('.ui-cmd__backdrop');
      if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.className = 'ui-cmd__backdrop';
        backdrop.setAttribute('aria-hidden', 'true');
        root.insertBefore(backdrop, dialog);
      }
      if (!dialog.hasAttribute('role')) dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      if (!dialog.hasAttribute('aria-label') && !dialog.hasAttribute('aria-labelledby')) dialog.setAttribute('aria-label', UIKit.locale.t('command-palette.label'));
      if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');
      var base = ctx.uid('cmd');
      if (!listEl.getAttribute('id')) listEl.setAttribute('id', base + '-list');
      if (!listEl.hasAttribute('role')) listEl.setAttribute('role', 'listbox');
      if (!listEl.hasAttribute('aria-label')) listEl.setAttribute('aria-label', UIKit.locale.t('command-palette.list'));
      input.setAttribute('role', 'combobox');
      input.setAttribute('aria-expanded', 'false');
      input.setAttribute('aria-controls', listEl.getAttribute('id'));
      input.setAttribute('aria-autocomplete', 'list');
      input.setAttribute('autocomplete', 'off');
      input.setAttribute('spellcheck', 'false');

      var commands = [];
      var visible = [];
      var active = -1;
      var open = false, hideTimer = 0, releaseTrap = null, releaseInert = null, opener = null;
      var hotkey = root.getAttribute('data-hotkey');
      if (hotkey === null) hotkey = 'k';
      var api;

      function query() {
        var q = norm(input.value);
        if (!q) return commands.slice();
        var parts = q.split(' ');
        return commands.filter(function (c) {
          var hay = norm(c.label + ' ' + c.group + ' ' + (c.keywords || ''));
          for (var i = 0; i < parts.length; i++) if (hay.indexOf(parts[i]) === -1) return false;
          return true;
        });
      }

      function setActive(i, scroll) {
        var nodes = Array.prototype.slice.call(listEl.querySelectorAll('.ui-cmd__item'));
        if (!nodes.length) { active = -1; input.removeAttribute('aria-activedescendant'); return; }
        active = ((i % nodes.length) + nodes.length) % nodes.length;
        nodes.forEach(function (n, idx) {
          var on = idx === active;
          n.classList.toggle('is-active', on);
          n.setAttribute('aria-selected', String(on));
        });
        var cur = nodes[active];
        input.setAttribute('aria-activedescendant', cur.getAttribute('id'));
        if (scroll && cur.scrollIntoView) { try { cur.scrollIntoView({ block: 'nearest' }); } catch (e) { /* noop */ } }
      }

      function render() {
        var items = query();
        visible = items;
        if (items.length && (active < 0 || active >= items.length)) active = 0;
        var html = '';
        var lastGroup = null;
        items.forEach(function (c, i) {
          var group = c.group || UIKit.locale.t('command-palette.defaultGroup');
          if (group !== lastGroup) {
            html += '<div class="ui-cmd__group" role="presentation">' + esc(group) + '</div>';
            lastGroup = group;
          }
          html += '<div class="ui-cmd__item" role="option" data-cmd-index="' + i + '" aria-selected="false">' +
            '<span class="ui-cmd__icon" aria-hidden="true">' + (c.icon ? c.icon : FALLBACK_ICON) + '</span>' +
            '<span class="ui-cmd__label">' + esc(c.label) + '</span>' +
            (c.hint ? '<kbd class="ui-kbd ui-cmd__hint" data-size="sm">' + esc(c.hint) + '</kbd>' : '') +
          '</div>';
        });
        if (!items.length) {
          active = -1;
          input.removeAttribute('aria-activedescendant');
          html = '<div class="ui-cmd__empty"><span class="ui-cmd__empty-title">' + esc(UIKit.locale.t('command-palette.emptyTitle')) +
            '</span><span class="ui-cmd__empty-text">' + esc(UIKit.locale.t('command-palette.emptyText')) + '</span></div>';
        }
        listEl.innerHTML = html;
        listEl.scrollTop = 0;
        /* id для aria-activedescendant — через DOM API (динамические, без статических id в строках) */
        Array.prototype.forEach.call(listEl.querySelectorAll('.ui-cmd__item'), function (n, i) {
          n.setAttribute('id', base + '-o' + i);
        });
        if (items.length) setActive(active, false);
      }

      function openFn(source) {
        clearTimeout(hideTimer);
        if (open) return;
        opener = source && source.focus ? source : document.activeElement;
        open = true;
        root.hidden = false;
        root.setAttribute('data-open', 'false');
        input.setAttribute('aria-expanded', 'true');
        input.value = '';
        active = 0;
        render();
        UIKit.overlays.lockScroll();
        releaseInert = UIKit.overlays.inertBackground(root);
        ctx.raf(function () { if (open) root.setAttribute('data-open', 'true'); });
        releaseTrap = UIKit.overlays.trapFocus(dialog, { returnTo: opener, initial: input });
        try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
        ctx.emit('open', {});
      }
      function closeFn(reason, restore) {
        if (!open) return;
        open = false;
        root.setAttribute('data-open', 'false');
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
        if (releaseInert) { releaseInert(); releaseInert = null; }
        if (releaseTrap) { releaseTrap(restore !== false); releaseTrap = null; }
        UIKit.overlays.unlockScroll();
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () { if (!open) root.hidden = true; }, UIKit.motion.reduced ? 0 : 220);
        ctx.emit('close', { reason: reason || 'api' });
      }
      function run(cmd) {
        if (!cmd) return;
        var index = commands.indexOf(cmd);
        if (cmd.keepOpen !== true) closeFn('run', true);
        ctx.emit('run', { id: cmd.id || null, label: cmd.label, index: index });
        if (typeof cmd.run === 'function') {
          try { cmd.run({ api: api, close: function () { closeFn('run', true); } }); }
          catch (e) { console.error('[ui-kit] command-palette: command failed (' + (cmd.label || cmd.id || '?') + '):', e); }
        }
      }

      ctx.on(input, 'input', function () { active = 0; render(); });
      ctx.on(input, 'keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1, true); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1, true); }
        else if (e.key === 'Enter') {
          e.preventDefault();
          if (active >= 0 && visible[active]) run(visible[active]);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          closeFn('escape', true);
        }
      });
      ctx.on(listEl, 'click', function (e) {
        var item = e.target && e.target.closest ? e.target.closest('[data-cmd-index]') : null;
        if (!item || !listEl.contains(item)) return;
        var idx = parseInt(item.getAttribute('data-cmd-index'), 10);
        if (visible[idx]) run(visible[idx]);
      });
      ctx.on(listEl, 'pointermove', function (e) {
        var item = e.target && e.target.closest ? e.target.closest('[data-cmd-index]') : null;
        if (!item) return;
        var idx = parseInt(item.getAttribute('data-cmd-index'), 10);
        if (idx !== active) setActive(idx, false);
      });
      ctx.on(backdrop, 'click', function () { closeFn('backdrop', true); });

      if (hotkey && hotkey !== 'false') {
        ctx.on(document, 'keydown', function (e) {
          if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
          if (String(e.key).toLowerCase() !== String(hotkey).toLowerCase()) return;
          e.preventDefault();
          if (open) closeFn('hotkey', true); else openFn(document.activeElement);
        });
      }
      ctx.on(document, 'click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-cmd-open]') : null;
        if (!t) return;
        e.preventDefault();
        openFn(t);
      });

      ctx.own(function () {
        clearTimeout(hideTimer);
        if (releaseInert) { releaseInert(); releaseInert = null; }
        if (open) {
          if (releaseTrap) { releaseTrap(false); releaseTrap = null; }
          UIKit.overlays.unlockScroll();
          open = false;
        }
      });

      api = {
        open: function (source) { openFn(source || document.activeElement); },
        close: function () { closeFn('api', true); },
        toggle: function () { if (open) closeFn('api', true); else openFn(document.activeElement); },
        setCommands: function (list) {
          commands = (Array.isArray(list) ? list : []).map(function (c) {
            c = c || {};
            return {
              id: c.id !== undefined ? c.id : null,
              label: String(c.label || c.title || ''),
              group: c.group || UIKit.locale.t('command-palette.defaultGroup'),
              keywords: c.keywords || '',
              hint: c.hint || '',
              icon: c.icon || '',
              keepOpen: !!c.keepOpen,
              run: typeof c.run === 'function' ? c.run : null
            };
          }).filter(function (c) { return !!c.label; });
          if (open) { active = 0; render(); }
        },
        get isOpen() { return open; },
        get commands() { return commands.slice(); }
      };
      return api;
    }
  });
})();

/* ── src/blocks/confirm/confirm.js ───────────────────────────── */
/* ui-kit · Confirm (JS) — диалог подтверждения поверх Modal.
   API: UIKit.confirm({ title, text, confirmLabel, cancelLabel, tone: 'danger' | 'primary' }) → Promise<boolean>
   Декларативный триггер: <button data-ui-confirm data-confirm-title="Удалить маршрут?" data-confirm-text="…"
     data-confirm-ok="Удалить" data-confirm-cancel="Отмена" data-confirm-tone="danger">Удалить</button>
   События на триггере: ui:confirm:accept {}, ui:confirm:cancel {}.
   Фокус по умолчанию — на «Отмене» (безопасное действие); Escape/backdrop = отмена. */
(function () {
  'use strict';

  var seq = 0;

  UIKit.locale.define({
    'confirm.label': 'Подтверждение',
    'confirm.title': 'Подтвердить действие?',
    'confirm.ok': 'Подтвердить',
    'confirm.cancel': 'Отмена'
  });

  function confirmDialog(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var n = ++seq;
      var wrap = document.createElement('div');
      wrap.className = 'ui-modal ui-confirm';
      wrap.setAttribute('data-ui-modal', '');
      wrap.setAttribute('data-size', 'sm');
      wrap.hidden = true;
      wrap.innerHTML =
        '<div class="ui-modal__backdrop" aria-hidden="true"></div>' +
        '<div class="ui-modal__panel" role="alertdialog" aria-modal="true" tabindex="-1">' +
          '<div class="ui-modal__head"><div>' +
            '<h2 class="ui-modal__title"></h2>' +
            '<p class="ui-modal__desc"></p>' +
          '</div></div>' +
          '<div class="ui-modal__foot">' +
            '<button type="button" class="ui-btn" data-variant="secondary" data-confirm-cancel></button>' +
            '<button type="button" class="ui-btn" data-confirm-ok></button>' +
          '</div>' +
        '</div>';

      var panel = wrap.querySelector('.ui-modal__panel');
      var titleEl = wrap.querySelector('.ui-modal__title');
      var descEl = wrap.querySelector('.ui-modal__desc');
      var cancelBtn = wrap.querySelector('[data-confirm-cancel]');
      var okBtn = wrap.querySelector('[data-confirm-ok]');

      if (opts.title) {
        titleEl.textContent = opts.title;
        titleEl.setAttribute('id', 'ui-confirm-title-' + n);
        panel.setAttribute('aria-labelledby', titleEl.getAttribute('id'));
      } else {
        titleEl.remove();
      }
      if (opts.text) {
        descEl.textContent = opts.text;
        descEl.setAttribute('id', 'ui-confirm-desc-' + n);
        panel.setAttribute('aria-describedby', descEl.getAttribute('id'));
      } else {
        descEl.remove();
      }
      if (!opts.title && !opts.text) panel.setAttribute('aria-label', opts.confirmLabel || UIKit.locale.t('confirm.label'));

      cancelBtn.textContent = opts.cancelLabel || UIKit.locale.t('confirm.cancel');
      cancelBtn.setAttribute('autofocus', '');
      okBtn.textContent = opts.confirmLabel || UIKit.locale.t('confirm.ok');
      okBtn.setAttribute('data-variant', opts.tone === 'danger' ? 'danger' : 'primary');

      document.body.appendChild(wrap);
      UIKit.mount(wrap);
      var modal = UIKit.get(wrap, 'modal');
      var settled = false;
      function settle(ok) {
        if (settled) return;
        settled = true;
        resolve(ok);
      }
      UIKit.on(okBtn, 'click', function () { settle(true); modal.close('confirm'); });
      UIKit.on(cancelBtn, 'click', function () { settle(false); modal.close('cancel'); });
      UIKit.on(wrap, 'ui:modal:close', function (e) {
        if (e.target !== wrap) return;
        settle(false);
        setTimeout(function () { UIKit.destroy(wrap); wrap.remove(); }, 0);
      });
      modal.open(opts.trigger || document.activeElement);
    });
  }

  UIKit.confirm = confirmDialog;

  UIKit.define('confirm', {
    selector: '[data-ui-confirm]',
    create: function (root, ctx) {
      function ask(extra) {
        var o = Object.assign({
          title: root.getAttribute('data-confirm-title') || UIKit.locale.t('confirm.title'),
          text: root.getAttribute('data-confirm-text') || '',
          confirmLabel: root.getAttribute('data-confirm-ok') || UIKit.locale.t('confirm.ok'),
          cancelLabel: root.getAttribute('data-confirm-cancel') || UIKit.locale.t('confirm.cancel'),
          tone: root.getAttribute('data-confirm-tone') || ''
        }, extra || {});
        return confirmDialog(o).then(function (ok) {
          ctx.emit(ok ? 'accept' : 'cancel', {});
          return ok;
        });
      }
      ctx.on(root, 'click', function (e) {
        if (root.tagName === 'A') e.preventDefault();
        ask({ trigger: root });
      });
      return {
        open: function () { return ask({}); },
        ask: ask
      };
    }
  });
})();

/* ── src/blocks/context-menu/context-menu.js ─────────────────── */
/* ui-kit · ContextMenu (JS) — меню по правому клику/Shift+F10: портал в body, позиция у курсора, roving focus.
   Разметка: <div class="ui-context-menu" data-ui-context-menu>
                <div class="ui-context-menu__area" tabindex="0">…</div>
                <div class="ui-context-menu__menu" data-context-menu role="menu" aria-label="…" hidden>
                  <button type="button" class="ui-context-menu__item" role="menuitem" data-value="open"><span class="ui-context-menu__item-label">Открыть</span><span class="ui-context-menu__hint">↵</span></button>
                  …
                </div>
              </div>
   Клавиатура: контекстная клавиша / Shift+F10 — открыть; ↑/↓/Home/End + typeahead; Enter/Space — выбрать; Esc/Tab — закрыть.
   События: ui:context-menu:open { x, y }, ui:context-menu:select { index, value, label }, ui:context-menu:close { reason }.
   API: UIKit.get(el, 'context-menu') → { open(x, y), close(), isOpen }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'context-menu.label': 'Контекстное меню'
  });

  var ITEM = '.ui-context-menu__item';

  UIKit.define('context-menu', {
    selector: '[data-ui-context-menu]',
    create: function (root, ctx) {
      var area = ctx.$('.ui-context-menu__area') || root;
      var menu = ctx.$('.ui-context-menu__menu') || ctx.$('[data-context-menu]');
      if (!menu) return {};
      if (area === root && !root.hasAttribute('tabindex')) root.setAttribute('tabindex', '0');
      if (!area.classList.contains('ui-context-menu__area') && area !== root) area.classList.add('ui-context-menu__area');
      if (!menu.classList.contains('ui-context-menu__menu')) menu.classList.add('ui-context-menu__menu');
      menu.setAttribute('role', 'menu');
      if (!menu.hasAttribute('aria-label') && !menu.hasAttribute('aria-labelledby')) menu.setAttribute('aria-label', UIKit.locale.t('context-menu.label'));
      if (!menu.hasAttribute('tabindex')) menu.setAttribute('tabindex', '-1');

      var home = menu.parentNode;
      var open = false;
      var hideTimer = 0;
      var opener = null;
      var buffer = '';
      var bufferTimer = 0;

      function allItems() { return Array.prototype.slice.call(menu.querySelectorAll(ITEM)); }
      function isDisabled(it) { return !!it.disabled || it.getAttribute('aria-disabled') === 'true'; }
      function enabledItems() { return allItems().filter(function (it) { return !isDisabled(it); }); }
      function focusEl(el) {
        if (!el) return;
        try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) { /* noop */ } }
      }
      function clearActive() {
        allItems().forEach(function (it) { it.classList.remove('is-active'); });
      }
      function setActiveItem(item) {
        clearActive();
        if (item) item.classList.add('is-active');
        focusEl(item);
      }
      function focusIndex(list, idx) {
        if (!list.length) return;
        var at = ((idx % list.length) + list.length) % list.length;
        setActiveItem(list[at]);
      }
      function moveFocus(dir) {
        var list = enabledItems();
        if (!list.length) return;
        var cur = list.indexOf(document.activeElement);
        focusIndex(list, cur === -1 ? (dir > 0 ? 0 : list.length - 1) : cur + dir);
      }
      function itemLabel(it) {
        var lab = it.querySelector('.ui-context-menu__item-label');
        if (lab) return (lab.textContent || '').replace(/\s+/g, ' ').trim();
        var hint = it.querySelector('.ui-context-menu__hint');
        var text = it.textContent || '';
        if (hint && hint.textContent) text = text.replace(hint.textContent, ' ');
        return text.replace(/\s+/g, ' ').trim();
      }
      function mirrorScope() {
        ['data-ui-theme', 'data-ui-accent'].forEach(function (attr) {
          var holder = root.closest('[' + attr + ']');
          if (holder) menu.setAttribute(attr, holder.getAttribute(attr));
          else menu.removeAttribute(attr);
        });
        /* Портал в body: направление письма берём у области, к которой относится меню */
        var dir = getComputedStyle(area || root).direction === 'rtl' ? 'rtl' : 'ltr';
        menu.setAttribute('dir', dir);
      }
      function position(x, y) {
        menu.style.left = '0px';
        menu.style.right = 'auto';
        menu.style.top = '0px';
        menu.style.bottom = 'auto';
        var w = menu.offsetWidth;
        var h = menu.offsetHeight;
        var vw = window.innerWidth;
        var vh = window.innerHeight;
        var pad = 8;
        var rtl = menu.getAttribute('dir') === 'rtl';
        /* RTL: правый край меню (inline-start) у точки вызова, меню раскрывается влево */
        var rawLeft = rtl ? x - w : x;
        var left = Math.max(pad, Math.min(rawLeft, vw - w - pad));
        var top = Math.max(pad, Math.min(y, vh - h - pad));
        menu.style.left = Math.round(left) + 'px';
        menu.style.top = Math.round(top) + 'px';
      }
      function openFn(x, y, source) {
        clearTimeout(hideTimer);
        opener = source && source.focus ? source : document.activeElement;
        open = true;
        root.setAttribute('data-open', 'true');
        mirrorScope();
        if (menu.parentNode !== document.body) document.body.appendChild(menu);
        menu.hidden = false;
        menu.setAttribute('data-open', 'false');
        position(x, y);
        clearActive();
        var list = enabledItems();
        if (list.length) setActiveItem(list[0]);
        else focusEl(menu);
        ctx.raf(function () { if (open) menu.setAttribute('data-open', 'true'); });
        ctx.emit('open', { x: x, y: y });
      }
      function closeFn(reason, restoreFocus) {
        if (!open) return;
        open = false;
        clearTimeout(bufferTimer);
        buffer = '';
        root.removeAttribute('data-open');
        menu.setAttribute('data-open', 'false');
        clearActive();
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () {
          hideTimer = 0;
          if (open) return;
          menu.hidden = true;
          if (home && menu.parentNode === document.body) home.appendChild(menu);
        }, UIKit.motion.reduced ? 0 : 160);
        if (restoreFocus && opener && opener.focus) {
          try { opener.focus({ preventScroll: true }); } catch (e) { try { opener.focus(); } catch (e2) { /* noop */ } }
        }
        ctx.emit('close', { reason: reason || 'api' });
      }
      function openFromPoint(x, y, source) {
        if (open) closeFn('reopen', false);
        openFn(x, y, source);
      }
      function openFromElement(el) {
        var r = (el || area).getBoundingClientRect();
        openFromPoint(r.left + 8, r.top + 8, el || area);
      }

      /* Правая кнопка мыши */
      ctx.on(root, 'contextmenu', function (e) {
        if (menu.contains(e.target)) return;
        e.preventDefault();
        var source = e.target && e.target.closest ? (e.target.closest('[tabindex],button,a,input,textarea,select') || area) : area;
        openFromPoint(e.clientX, e.clientY, source);
      });
      /* Клавиатура на области/корне */
      ctx.on(root, 'keydown', function (e) {
        if (menu.contains(e.target)) return;
        var isKey = e.key === 'ContextMenu' || (e.shiftKey && (e.key === 'F10' || e.code === 'F10'));
        if (!isKey) return;
        e.preventDefault();
        openFromElement(e.target && e.target !== root ? e.target : area);
      });

      /* Клавиатура внутри меню */
      ctx.on(menu, 'keydown', function (e) {
        var k = e.key;
        if (k === 'ArrowDown') { e.preventDefault(); moveFocus(1); return; }
        if (k === 'ArrowUp') { e.preventDefault(); moveFocus(-1); return; }
        if (k === 'Home') { e.preventDefault(); focusIndex(enabledItems(), 0); return; }
        if (k === 'End') { e.preventDefault(); focusIndex(enabledItems(), -1); return; }
        if (k === 'Escape' || k === 'Esc') { e.preventDefault(); e.stopPropagation(); closeFn('escape', true); return; }
        if (k === 'Tab') { e.preventDefault(); closeFn('tab', true); return; }
        if (k === 'Enter' || k === ' ') {
          var cur = document.activeElement && document.activeElement.closest ? document.activeElement.closest(ITEM) : null;
          if (cur && menu.contains(cur) && !isDisabled(cur)) {
            e.preventDefault();
            selectItem(cur);
          }
          return;
        }
        if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          buffer += k.toLowerCase().replace(/\u0451/g, '\u0435');
          clearTimeout(bufferTimer);
          bufferTimer = setTimeout(function () { buffer = ''; }, 500);
          var list = enabledItems();
          if (!list.length) return;
          e.preventDefault();
          var idx = list.indexOf(document.activeElement);
          for (var step = 1; step <= list.length; step++) {
            var cand = list[(idx + step + list.length) % list.length];
            var text = itemLabel(cand).toLowerCase().replace(/\u0451/g, '\u0435');
            if (text.indexOf(buffer) === 0) { setActiveItem(cand); break; }
          }
        }
      });

      function selectItem(item) {
        if (!item || isDisabled(item)) return;
        var items = allItems();
        var index = items.indexOf(item);
        var label = itemLabel(item);
        var value = item.getAttribute('data-value') || label;
        closeFn('select', true);
        ctx.emit('select', { index: index, value: value, label: label });
      }

      ctx.on(menu, 'click', function (e) {
        var item = e.target && e.target.closest ? e.target.closest(ITEM) : null;
        if (!item || !menu.contains(item) || isDisabled(item)) return;
        selectItem(item);
      });
      ctx.on(menu, 'pointermove', function (e) {
        var item = e.target && e.target.closest ? e.target.closest(ITEM) : null;
        if (!item || !menu.contains(item) || isDisabled(item) || document.activeElement === item) return;
        setActiveItem(item);
      });
      ctx.on(document, 'pointerdown', function (e) {
        if (!open) return;
        if (menu.contains(e.target)) return;
        closeFn('outside', false);
      }, true);
      ctx.on(window, 'resize', function () { if (open) closeFn('resize', false); });
      ctx.on(window, 'scroll', function (e) {
        if (!open) return;
        if (e.target && e.target !== document && menu.contains(e.target)) return;
        closeFn('scroll', false);
      }, true);
      ctx.on(menu, 'focusout', function (e) {
        if (!open) return;
        var to = e.relatedTarget;
        if (to && menu.contains(to)) return;
        if (!to) return;
        closeFn('blur', false);
      });

      ctx.own(function () {
        clearTimeout(hideTimer);
        clearTimeout(bufferTimer);
        if (open) {
          open = false;
          root.removeAttribute('data-open');
        }
        if (home && menu.parentNode === document.body) home.appendChild(menu);
        menu.hidden = true;
      });

      return {
        open: function (x, y) {
          if (typeof x === 'number' && typeof y === 'number') openFromPoint(x, y, area);
          else openFromElement(area);
        },
        close: function () { closeFn('api', false); },
        get isOpen() { return open; }
      };
    }
  });
})();

/* ── src/blocks/dashboard/dashboard.js ───────────────────────── */
/* ui-kit · Dashboard (JS) — анимация и поведение финансового дашборда Halo.
   Порт dashboard/component/dashboard.js под конвенции кита: только токены (SVG/CSS),
   общий тикер, Gauge и Globe как отдельные эффекты, адаптив (fit ≥1024px / scroll <1024px),
   reduced-motion → статичные финальные состояния.
   События: ui:dashboard:nav { index, label }, ui:dashboard:period { index, label }, ui:dashboard:stake { percent }.
   API: UIKit.get(el, 'dashboard') → { setPeriod(i), setPeriods(list), highlight(zone), layout(), period }.
   Зоны highlight: 'tvl' | 'chart' | 'health' | 'pools' | 'stake' | 'route' | null. */
(function () {
  'use strict';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function eo(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 5); }
  function eio(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function S(n, f) { var out = []; for (var i = 0; i < n; i++) out.push(f(i / (n - 1), i)); return out; }
  var NEVER = -1e9;

  var NF0 = null, NF1 = null;
  try {
    NF0 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
    NF1 = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  } catch (e) { /* noop */ }
  function fmt0(v) { return NF0 ? NF0.format(v) : String(Math.round(v)); }
  function fmt1(v) { return NF1 ? NF1.format(v) : (+v).toFixed(1); }

  var NAMES = ['Aqua', 'Delta', 'Lyra', 'Nova', 'Orbit', 'Vela'];
  var CALLS = [[4, 'Aqua', '+2,1%'], [10, 'Nova', '+4,8%'], [15, 'Vela', '+1,2%']];
  var RN = [[22, 100, 'N'], [192, 36, 'A'], [192, 100, 'D'], [192, 164, 'L'], [362, 100, 'U']];
  var RP = [[1, 'Aqua 42%'], [2, 'Delta 35%'], [3, 'Lyra 23%']];
  var UP = S(12, function (x, i) { return i === 8 ? 0.5 : 1; });

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  var DEFAULT_PERIODS = [
    {
      sub: 'Рост 1,8% за сутки', tvl: 4702114, pct: 1.8, routes: 112, apy: 7.1,
      pts: S(18, function (x, i) { return 0.5 + 0.1 * Math.sin(i * 1.9) + 0.06 * x + 0.04 * Math.sin(i * 4.1); }),
      pil: [0.48, 0.58, 0.34, 0.8, 0.52, 0.66],
      pv: ['$1,1 млн', '$1,4 млн', '$0,7 млн', '$2,2 млн', '$1,3 млн', '$1,7 млн']
    },
    {
      sub: 'Рост 12,6% за неделю', tvl: 4820316, pct: 12.6, routes: 128, apy: 7.4,
      pts: S(18, function (x, i) { return 0.34 + 0.3 * x + 0.08 * Math.sin(i * 1.3) + 0.03 * Math.sin(i * 2.9); }),
      pil: [0.52, 0.64, 0.38, 0.86, 0.58, 0.72],
      pv: ['$1,2 млн', '$1,6 млн', '$0,8 млн', '$2,4 млн', '$1,4 млн', '$1,9 млн']
    },
    {
      sub: 'Рост 21,4% за месяц', tvl: 5412880, pct: 21.4, routes: 164, apy: 8.1,
      pts: S(18, function (x, i) { return 0.2 + 0.62 * x * x + 0.06 * Math.sin(i * 0.9 + 1); }),
      pil: [0.66, 0.48, 0.58, 0.92, 0.74, 0.84],
      pv: ['$1,7 млн', '$1,1 млн', '$1,4 млн', '$2,9 млн', '$2,0 млн', '$2,5 млн']
    },
    {
      sub: 'Рост 148% за год', tvl: 5412880, pct: 148, routes: 164, apy: 8.4,
      pts: S(18, function (x, i) { return 0.08 + 0.78 * Math.pow(x, 1.6) + 0.05 * Math.sin(i * 1.7); }),
      pil: [0.7, 0.56, 0.62, 0.96, 0.8, 0.88],
      pv: ['$1,9 млн', '$1,3 млн', '$1,6 млн', '$3,1 млн', '$2,2 млн', '$2,7 млн']
    }
  ];

  function normalize(list) {
    if (!Array.isArray(list) || !list.length) return DEFAULT_PERIODS.map(clone);
    return list.map(function (o, i) {
      var d = DEFAULT_PERIODS[Math.min(i, DEFAULT_PERIODS.length - 1)];
      o = o || {};
      var pts = Array.isArray(o.pts) && o.pts.length > 1 ? o.pts.map(Number).filter(function (n) { return isFinite(n); }) : null;
      var pil = Array.isArray(o.pil) && o.pil.length ? o.pil.map(function (v) { var n = +v; return isFinite(n) ? clamp(n, 0, 1) : 0.5; }) : null;
      return {
        sub: o.sub !== undefined ? String(o.sub) : d.sub,
        tvl: isFinite(+o.tvl) ? +o.tvl : d.tvl,
        pct: isFinite(+o.pct) ? +o.pct : d.pct,
        routes: isFinite(+o.routes) ? +o.routes : d.routes,
        apy: isFinite(+o.apy) ? +o.apy : d.apy,
        pts: pts && pts.length > 1 ? pts : d.pts.slice(),
        pil: pil || d.pil.slice(),
        pv: Array.isArray(o.pv) && o.pv.length ? o.pv.map(String) : d.pv.slice()
      };
    });
  }

  function smoothPath(Q) {
    var d = 'M' + Q[0][0].toFixed(2) + ',' + Q[0][1].toFixed(2);
    for (var i = 1; i < Q.length; i++) {
      var p0 = Q[i - 2] || Q[i - 1], p1 = Q[i - 1], p2 = Q[i], p3 = Q[i + 1] || p2;
      d += 'C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(2) + ',' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(2) + ' ' +
        (p2[0] - (p3[0] - p1[0]) / 6).toFixed(2) + ',' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(2) + ' ' +
        p2[0].toFixed(2) + ',' + p2[1].toFixed(2);
    }
    return d;
  }

  UIKit.define('dashboard', {
    selector: '[data-ui-dashboard]',
    create: function (root, ctx) {
      var canvas = ctx.$('.ui-dashboard__canvas');
      var viewport = ctx.$('.ui-dashboard__viewport');
      if (!canvas || !viewport) return {};
      var uid = ctx.uid('dash');
      var reduce = UIKit.motion.reduced;
      var now = function () { return performance.now() / 1000; };

      var cache = {};
      function D(name) {
        if (!(name in cache)) cache[name] = ctx.$('[data-d="' + name + '"]');
        return cache[name];
      }
      var st = D('tvlN'), sp = D('tvlP'), hs1 = D('hs1'), hs2 = D('hs2'), perfSub = D('perfSub');
      var chart = D('chart'), callsBox = D('calls'), hp = D('hp'), upBox = D('up'), pilsBox = D('pils');
      var route = D('route'), rnodes = D('rnodes'), cF = D('cF'), navs = D('navs'), navOn = D('navOn');
      var perBox = D('per'), perOn = D('perOn'), m1 = D('m1'), m2 = D('m2'), mA = D('mA'), orbit = D('orbit');
      var tvlEl = D('tvl'), gaugeEl = D('gauge');

      var P = normalize(DEFAULT_PERIODS);
      var initPer = parseInt(root.getAttribute('data-period') || '1', 10);
      if (!isFinite(initPer)) initPer = 1;
      var per = clamp(initPer, 0, P.length - 1), perFrom = per, tPer = NEVER;
      var nav = 0, navFrom = 0, tNav = NEVER;
      var ptsFrom = P[per].pts.slice(), pilFrom = P[per].pil.slice();
      var numFrom = { tvl: P[per].tvl, pct: P[per].pct, routes: P[per].routes, apy: P[per].apy };

      var lock = 0.58;
      if (gaugeEl) {
        var gApi = UIKit.get(gaugeEl, 'gauge');
        if (gApi) lock = clamp(gApi.value / 100, 0, 1);
        else { var gAttr = parseFloat(gaugeEl.getAttribute('data-value') || '58'); if (isFinite(gAttr)) lock = clamp(gAttr / 100, 0, 1); }
      }

      /* ── Создание вспомогательных узлов ──────────────────────────────── */
      var upEls = [];
      if (upBox) {
        for (var ui = 0; ui < 12; ui++) {
          var ub = document.createElement('i');
          if (UP[ui] < 1) ub.className = 'is-light';
          upBox.appendChild(ub);
          upEls.push(ub);
        }
      }

      var callEls = [];
      if (callsBox) {
        CALLS.forEach(function (c) {
          var el = document.createElement('div');
          el.className = 'ui-dashboard__call';
          el.innerHTML = c[1] + ' <b>' + c[2] + '</b>';
          callsBox.appendChild(el);
          callEls.push(el);
        });
      }

      var pilEls = [], pvEls = [], nlEls = [];
      if (pilsBox) {
        NAMES.forEach(function (name, i) {
          var pil = document.createElement('div');
          pil.className = 'ui-dashboard__pil';
          pil.style.left = (36 + i * 64) + 'px';
          pilsBox.appendChild(pil);
          var pv = document.createElement('div');
          pv.className = 'ui-dashboard__pv';
          pv.style.left = (36 + i * 64) + 'px';
          pilsBox.appendChild(pv);
          var nl = document.createElement('div');
          nl.className = 'ui-dashboard__nl';
          nl.style.left = (36 + i * 64) + 'px';
          nl.textContent = name;
          pilsBox.appendChild(nl);
          pilEls.push(pil); pvEls.push(pv); nlEls.push(nl);
        });
      }
      var pHov = -1;
      pilEls.forEach(function (p, i) {
        ctx.on(p, 'pointerenter', function () { pHov = i; });
        ctx.on(p, 'pointerleave', function () { if (pHov === i) pHov = -1; });
      });

      /* Маршрут: svg + узлы */
      var rpaths = [];
      RP.forEach(function (r) {
        var a = RN[0], b = RN[r[0]], o = RN[4];
        rpaths.push('M' + a[0] + ',' + a[1] + 'C' + (a[0] + 90) + ',' + a[1] + ' ' + (b[0] - 90) + ',' + b[1] + ' ' + b[0] + ',' + b[1]);
        rpaths.push('M' + b[0] + ',' + b[1] + 'C' + (b[0] + 90) + ',' + b[1] + ' ' + (o[0] - 90) + ',' + o[1] + ' ' + o[0] + ',' + o[1]);
      });
      var rpE = [], rhE = [], puE = [], plen = [];
      if (route) {
        route.innerHTML =
          rpaths.map(function (d) { return '<path d="' + d + '" fill="none" stroke="var(--ui-line-strong)" stroke-width="1.6"/>'; }).join('') +
          rpaths.map(function (d) { return '<path d="' + d + '" fill="none" stroke="var(--ui-accent)" stroke-width="2" stroke-linecap="round"/>'; }).join('') +
          Array.from({ length: 12 }, function () { return '<circle r="3" fill="var(--ui-text)"/>'; }).join('');
        var kids = Array.prototype.slice.call(route.children);
        rpE = kids.slice(0, 6);
        rhE = kids.slice(6, 12);
        puE = kids.slice(12);
        plen = rpE.map(function (e) { return e.getTotalLength ? e.getTotalLength() : 0; });
      }
      var rnE = [];
      if (rnodes) {
        rnodes.innerHTML =
          RN.map(function (n, i) {
            return '<div class="ui-dashboard__node' + (i === 0 || i === 4 ? ' is-end' : '') + '" style="left:' + (24 + n[0]) + 'px;top:' + (84 + n[1]) + 'px">' + n[2] + '</div>';
          }).join('') +
          RP.map(function (r, k) {
            var j = r[0];
            return '<div class="ui-dashboard__node-label" style="left:' + (24 + RN[j][0] - 40) + 'px;top:' + (84 + RN[j][1] + (k === 0 ? -46 : 24)) + 'px">' + r[1] + '</div>';
          }).join('');
        rnE = Array.prototype.slice.call(rnodes.querySelectorAll('.ui-dashboard__node'));
      }

      var navBtns = navs ? Array.prototype.slice.call(navs.querySelectorAll('button')) : [];
      var perBtns = perBox ? Array.prototype.slice.call(perBox.querySelectorAll('button')) : [];
      var gnEls = [D('gn1'), D('gn2')];

      /* ── Кэширующие помощники DOM ────────────────────────────────────── */
      function putText(el, text) {
        if (!el) return;
        if (el.__uiT !== text) { el.__uiT = text; el.textContent = text; }
      }
      function putHTML(el, html) {
        if (!el) return;
        if (el.__uiH !== html) { el.__uiH = html; el.innerHTML = html; }
      }
      function setStyle(el, o, x, y, b, s) {
        var key = o.toFixed(3) + '|' + x.toFixed(1) + '|' + y.toFixed(1) + '|' + b.toFixed(2) + '|' + s.toFixed(3);
        if (el.__uiS === key) return;
        el.__uiS = key;
        el.style.opacity = o.toFixed(3);
        el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
        el.style.filter = b > 0.05 ? 'blur(' + b.toFixed(2) + 'px)' : 'none';
      }

      /* ── График (SVG, токены через CSS-переменные) ───────────────────── */
      var chartSig = '';
      var hx = null;
      var gradId = uid + '-area', blurId = uid + '-blur';
      var chartPlot = null;
      if (chart) {
        /* defs создаём один раз через DOM API (динамические id из ctx.uid) */
        var SVGNS = 'http://www.w3.org/2000/svg';
        var defs = document.createElementNS(SVGNS, 'defs');
        var grad = document.createElementNS(SVGNS, 'linearGradient');
        grad.setAttribute('id', gradId);
        grad.setAttribute('x1', '0'); grad.setAttribute('y1', '0'); grad.setAttribute('x2', '0'); grad.setAttribute('y2', '1');
        var stop1 = document.createElementNS(SVGNS, 'stop');
        stop1.setAttribute('offset', '0'); stop1.setAttribute('stop-color', 'var(--ui-accent)'); stop1.setAttribute('stop-opacity', '.26');
        var stop2 = document.createElementNS(SVGNS, 'stop');
        stop2.setAttribute('offset', '1'); stop2.setAttribute('stop-color', 'var(--ui-accent)'); stop2.setAttribute('stop-opacity', '0');
        grad.appendChild(stop1); grad.appendChild(stop2);
        var flt = document.createElementNS(SVGNS, 'filter');
        flt.setAttribute('id', blurId);
        flt.setAttribute('x', '-10%'); flt.setAttribute('y', '-50%'); flt.setAttribute('width', '120%'); flt.setAttribute('height', '200%');
        var fblur = document.createElementNS(SVGNS, 'feGaussianBlur');
        fblur.setAttribute('stdDeviation', '6');
        flt.appendChild(fblur);
        defs.appendChild(grad); defs.appendChild(flt);
        chart.appendChild(defs);
        chartPlot = document.createElementNS(SVGNS, 'g');
        chart.appendChild(chartPlot);

        ctx.on(chart, 'pointermove', function (e) {
          var r = chart.getBoundingClientRect();
          if (!r.width) return;
          hx = clamp((e.clientX - r.left) / r.width * 856, 0, 856);
        });
        ctx.on(chart, 'pointerleave', function () { hx = null; });
      }
      function drawChart(pts, prog, value) {
        if (!chart) return;
        var sig = pts.map(function (v) { return v.toFixed(4); }).join(',') + '|' + prog.toFixed(4) + '|' + (hx === null ? '' : hx.toFixed(1)) + '|' + Math.round(value);
        if (sig === chartSig) return;
        chartSig = sig;
        var w = 856, h = 200, n = pts.length;
        var Q = pts.map(function (v, i) { return [i / (n - 1) * w, h - 12 - v * (h - 48)]; });
        var last = prog * (n - 1), k = Math.floor(last);
        var cut = Q.slice(0, k + 1);
        if (k < n - 1) {
          var f = last - k;
          cut.push([lerp(Q[k][0], Q[k + 1][0], f), lerp(Q[k][1], Q[k + 1][1], f)]);
        }
        var d = cut.length > 1 ? smoothPath(cut) : '';
        var end = cut[cut.length - 1];
        var g = '';
        for (var gi = 0; gi <= 8; gi++) g += '<circle cx="' + (gi * w / 8).toFixed(1) + '" cy="' + (h - 4) + '" r="1.6" fill="var(--ui-line-strong)"/>';
        var tip = '';
        if (hx !== null && prog >= 1) {
          var x = clamp(hx, 0, w), fi = x / w * (n - 1), j = Math.min(n - 2, Math.floor(fi)), fy = lerp(Q[j][1], Q[j + 1][1], fi - j), fv = lerp(pts[j], pts[j + 1], fi - j);
          var val = '$' + fmt0(value * (0.8 + 0.25 * fv));
          tip = '<line x1="' + x.toFixed(1) + '" y1="0" x2="' + x.toFixed(1) + '" y2="' + h + '" stroke="var(--ui-line-strong)"/>' +
            '<circle cx="' + x.toFixed(1) + '" cy="' + fy.toFixed(1) + '" r="10" fill="var(--ui-accent-soft)"/>' +
            '<circle cx="' + x.toFixed(1) + '" cy="' + fy.toFixed(1) + '" r="5" fill="var(--ui-text)"/>' +
            '<g transform="translate(' + Math.min(x + 14, w - 128).toFixed(1) + ',' + Math.max(fy - 46, 2).toFixed(1) + ')">' +
              '<rect width="120" height="32" rx="16" fill="var(--ui-bg-elev-1)" stroke="var(--ui-line-strong)"/>' +
              '<text x="16" y="21" fill="var(--ui-text)" font-size="14" font-family="var(--ui-font-sans)">' + val + '</text>' +
            '</g>';
        }
        if (chartPlot) {
          chartPlot.innerHTML = g +
            (d ? '<path d="' + d + 'L' + end[0].toFixed(2) + ',' + h + 'L0,' + h + 'Z" fill="url(#' + gradId + ')"/>' : '') +
            (d ? '<path d="' + d + '" fill="none" stroke="var(--ui-accent)" stroke-width="6" opacity=".45" filter="url(#' + blurId + ')"/>' : '') +
            (d ? '<path d="' + d + '" fill="none" stroke="var(--ui-text)" stroke-width="2.2" stroke-linecap="round" opacity=".92"/>' : '') +
            CALLS.map(function (c) {
              var p = Q[c[0]];
              if (prog * (n - 1) < c[0]) return '';
              return '<line x1="' + p[0] + '" y1="' + (p[1] - 8) + '" x2="' + p[0] + '" y2="' + Math.max(18, p[1] - 64) + '" stroke="var(--ui-line-strong)" stroke-dasharray="2 4"/>' +
                '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="var(--ui-bg)" stroke="var(--ui-accent)" stroke-width="2"/>';
            }).join('') + tip;
        }

        CALLS.forEach(function (c, i) {
          var el = callEls[i];
          if (!el) return;
          var p = Q[c[0]];
          var v = eo(clamp((prog * (n - 1) - c[0]) * 1.4, 0, 1));
          el.style.left = (24 + p[0] - 40) + 'px';
          el.style.top = (84 + Math.max(18, p[1] - 64) - 30) + 'px';
          el.style.opacity = String(v * (hx !== null && Math.abs(hx - p[0]) < 60 ? 0.25 : 1));
          el.style.transform = 'translateY(' + ((1 - v) * 8).toFixed(1) + 'px)';
        });
      }

      /* ── Периоды и навигация ─────────────────────────────────────────── */
      function cur() {
        var k = eio(seg(now(), tPer, tPer + (reduce ? 0 : 0.7)));
        var p = P[per];
        return {
          k: k,
          pts: p.pts.map(function (v, i) { return lerp(ptsFrom[i] === undefined ? v : ptsFrom[i], v, k); }),
          pil: p.pil.map(function (v, i) { return lerp(pilFrom[i] === undefined ? v : pilFrom[i], v, k); }),
          tvl: lerp(numFrom.tvl, p.tvl, k),
          pct: lerp(numFrom.pct, p.pct, k),
          routes: lerp(numFrom.routes, p.routes, k),
          apy: lerp(numFrom.apy, p.apy, k)
        };
      }
      function syncAria() {
        navBtns.forEach(function (b, i) { b.setAttribute('aria-selected', String(i === nav)); });
        perBtns.forEach(function (b, i) { b.setAttribute('aria-selected', String(i === per)); });
      }
      syncAria();

      function periodLabel(i) {
        var b = perBtns[i];
        return b ? b.textContent.trim() : String(i);
      }
      function setPeriod(i) {
        i = clamp(i | 0, 0, P.length - 1);
        if (i === per) return;
        var c = cur();
        ptsFrom = c.pts; pilFrom = c.pil;
        numFrom = { tvl: c.tvl, pct: c.pct, routes: c.routes, apy: c.apy };
        perFrom = per; per = i; tPer = now();
        perBtns.forEach(function (b, k) { b.setAttribute('aria-selected', String(k === per)); });
        ctx.emit('period', { index: i, label: periodLabel(i) });
      }
      function setPeriods(list) {
        P = normalize(list);
        per = clamp(per, 0, P.length - 1);
        perFrom = per;
        ptsFrom = P[per].pts.slice(); pilFrom = P[per].pil.slice();
        numFrom = { tvl: P[per].tvl, pct: P[per].pct, routes: P[per].routes, apy: P[per].apy };
        tPer = NEVER; chartSig = '';
        syncAria();
      }
      navBtns.forEach(function (b, i) {
        ctx.on(b, 'click', function () {
          if (i === nav) return;
          navFrom = lerp(navFrom, nav, eio(seg(now(), tNav, tNav + (reduce ? 0 : 0.45))));
          nav = i; tNav = now();
          syncAria();
          ctx.emit('nav', { index: i, label: b.textContent.trim() });
        });
      });
      perBtns.forEach(function (b, i) {
        ctx.on(b, 'click', function () { setPeriod(i); });
      });

      /* ── Стейкинг: Gauge → APY / награды ─────────────────────────────── */
      if (gaugeEl) {
        ctx.on(root, 'ui:gauge:change', function (e) {
          if (e.target !== gaugeEl) return;
          lock = clamp(e.detail.value / 100, 0, 1);
          ctx.emit('stake', { percent: Math.round(lock * 100) });
        });
      }

      /* ── Маршрут: фокус ──────────────────────────────────────────────── */
      var focT = 0, foc = 0, flow = 0;
      if (cF) {
        ctx.on(cF, 'pointerenter', function () { focT = 1; });
        ctx.on(cF, 'pointerleave', function () { focT = 0; });
      }

      /* ── Кадр ────────────────────────────────────────────────────────── */
      var tA = NEVER, visible = false, cancelTick = null, orbA = 0.9;
      function orbitMarkup(gv, a0) {
        var ox = 130, oy = 130, rx = 118, ry = 40, tl = -0.35;
        var h = '<ellipse cx="' + ox + '" cy="' + oy + '" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="var(--ui-line-strong)" transform="rotate(' + (tl * 57.2958).toFixed(1) + ' ' + ox + ' ' + oy + ')" opacity="' + gv.toFixed(3) + '"/>';
        [a0, a0 + Math.PI].forEach(function (a, k) {
          var x = Math.cos(a) * rx, y = Math.sin(a) * ry;
          var X = ox + x * Math.cos(tl) - y * Math.sin(tl), Y = oy + x * Math.sin(tl) + y * Math.cos(tl);
          var front = Math.sin(a) > 0;
          h += '<circle cx="' + X.toFixed(1) + '" cy="' + Y.toFixed(1) + '" r="' + (front ? 5 : 3) + '" fill="' + (front ? 'var(--ui-accent)' : 'var(--ui-text-muted)') + '" opacity="' + gv.toFixed(3) + '"/>';
          var lab = gnEls[k];
          if (lab) {
            /* не даём чипам вылезать за пределы карточки (432px) */
            var lx = Math.max(10, Math.min(432 - 126, 176 + X - 60));
            var ly = Math.max(58, Math.min(268, 44 + Y - 40));
            lab.style.left = lx.toFixed(1) + 'px';
            lab.style.top = ly.toFixed(1) + 'px';
            lab.style.opacity = String(gv * (front ? 1 : 0.35));
            lab.style.zIndex = front ? '2' : '0';
          }
        });
        return h;
      }

      var cardEls = [D('cA'), D('cC'), D('cD'), D('cE'), D('cF')];
      var apyEl = D('apy'), rwEl = D('rw');

      function frame(dt, ts) {
        dt = dt || 0;
        var tn = (ts || performance.now()) / 1000;
        var t = reduce ? 9 : (tA === NEVER ? 0 : tn - tA);

        if (reduce) foc = focT;
        else foc += (focT - foc) * (1 - Math.exp(-dt * 6));
        if (cF) cF.classList.toggle('is-hot', foc > 0.08);
        if (!reduce) {
          flow += dt * (0.35 + foc * 0.5);
          orbA += dt * 0.6;
          if (m1) m1.style.transform = 'translate(' + (Math.sin(tn * 0.4) * 40).toFixed(1) + 'px,' + (Math.cos(tn * 0.3) * 30).toFixed(1) + 'px)';
          if (m2) m2.style.transform = 'translate(' + (Math.cos(tn * 0.35) * 50).toFixed(1) + 'px,' + (Math.sin(tn * 0.45) * 30).toFixed(1) + 'px)';
          if (mA) mA.style.transform = 'translate(' + (Math.sin(tn * 0.5) * 60).toFixed(1) + 'px,' + (Math.cos(tn * 0.4) * 20).toFixed(1) + 'px)';
        }

        var c = cur();

        /* Навигация (бегунок) */
        var nv = lerp(navFrom, nav, eio(seg(tn, tNav, tNav + (reduce ? 0 : 0.45))));
        if (navOn) navOn.style.transform = 'translateX(' + (nv * 112).toFixed(2) + 'px)';

        /* Шапка: TVL, дельта, метрики */
        var intro = eo(seg(t, 0.8, 2.4));
        putText(st, '$' + fmt0(c.tvl * intro));
        putHTML(sp, '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>+' + fmt1(c.pct) + '%');
        putText(hs1, String(Math.round(c.routes)));
        putText(hs2, fmt1(c.apy) + '%');

        /* Карточки: каскадное появление */
        cardEls.forEach(function (el, i) {
          if (!el) return;
          var v = eo(seg(t, 0.6 + i * 0.12, 1.4 + i * 0.12));
          setStyle(el, v, 0, (1 - v) * 40, (1 - v) * 8, 0.97 + v * 0.03);
        });

        /* График */
        putText(perfSub, P[per].sub);
        drawChart(c.pts, eio(seg(t, 1.0, 2.8)), c.tvl);

        /* Период: бегунок */
        if (perOn) perOn.style.transform = 'translateX(' + (lerp(perFrom, per, c.k) * 54.5).toFixed(2) + 'px)';

        /* Здоровье сети */
        putText(hp, fmt1(98.2 * eo(seg(t, 1.2, 2.6))) + '%');
        var gv = eo(seg(t, 1.0, 2.4));
        if (orbit) {
          orbit.style.opacity = String(gv);
          var om = orbitMarkup(gv, orbA);
          if (orbit.__uiO !== om) { orbit.__uiO = om; orbit.innerHTML = om; }
        }
        upEls.forEach(function (e, i) {
          var v = eo(seg(t, 1.4 + i * 0.04, 1.8 + i * 0.04));
          e.style.opacity = v.toFixed(3);
          e.style.transform = 'scaleY(' + (0.3 + 0.7 * v).toFixed(3) + ')';
        });

        /* Столбцы ликвидности */
        var pvList = P[per].pv || [];
        pilEls.forEach(function (p, i) {
          var v = eo(seg(t, 1.2 + i * 0.08, 2.1 + i * 0.08));
          var hv = c.pil[i] === undefined ? 0 : c.pil[i];
          var on = i === pHov;
          p.style.height = (hv * 170 * v).toFixed(1) + 'px';
          p.style.filter = on ? 'brightness(1.6)' : '';
          if (pvEls[i]) {
            pvEls[i].style.bottom = (28 + hv * 170 * v + 12).toFixed(1) + 'px';
            putText(pvEls[i], pvList[i] === undefined ? '' : pvList[i]);
            pvEls[i].style.opacity = v.toFixed(3);
            pvEls[i].style.color = on ? 'var(--ui-text)' : '';
          }
          if (nlEls[i]) nlEls[i].style.color = on ? 'var(--ui-text)' : '';
        });

        /* Стейкинг: APY и награды следуют за Gauge */
        var dv = eo(seg(t, 1.3, 2.6));
        putText(apyEl, fmt1(lerp(6.2, 9.8, lock) * dv) + '%');
        putText(rwEl, '$' + fmt0(lock * 31760 * dv));

        /* Маршрут: прорисовка линий и поток частиц */
        var rv = eo(seg(t, 1.4, 2.8));
        rhE.forEach(function (e, i) {
          var ln = plen[i] || 0;
          e.style.strokeDasharray = String(ln);
          e.style.strokeDashoffset = String(ln * (1 - clamp(rv * 2 - (i % 2), 0, 1)));
          e.style.opacity = (0.35 + 0.65 * foc).toFixed(3);
        });
        puE.forEach(function (el, k) {
          var pi = k % 6;
          var len = plen[pi] || 0;
          if (!len || !rpE[pi]) return;
          var ph = (flow + k * 0.37) % 1;
          var pt = rpE[pi].getPointAtLength(len * ph);
          el.setAttribute('cx', pt.x.toFixed(2));
          el.setAttribute('cy', pt.y.toFixed(2));
          el.setAttribute('opacity', (rv * (0.4 + 0.6 * Math.sin(ph * Math.PI)) * (k < 6 || foc > 0.1 ? 1 : 0)).toFixed(3));
        });
        rnE.forEach(function (e, i) {
          var v = eo(seg(t, 1.5 + i * 0.1, 2.2 + i * 0.1));
          setStyle(e, v, 0, 0, 0, (0.6 + 0.4 * v) * (1 + foc * 0.08 * (i === 2 ? 1 : 0)));
        });
      }

      function startTick() {
        if (cancelTick || !visible) return;
        cancelTick = ctx.ticker.add(frame);
      }
      function stopTick() {
        if (cancelTick) { cancelTick(); cancelTick = null; }
      }
      ctx.own(stopTick);

      var started = false;
      var stopVis = UIKit.visible(root, function (vis) {
        visible = vis;
        if (vis) {
          if (!started) { started = true; if (!reduce) tA = now(); }
          startTick();
        } else stopTick();
      }, { threshold: 0.15 });
      ctx.own(stopVis);

      /* ── Адаптив: fit ≥ 1024px, внутренний скролл < 1024px ───────────── */
      var fitMin = parseFloat(root.getAttribute('data-fit-min') || '1024');
      if (!isFinite(fitMin) || fitMin < 480) fitMin = 1024;
      function layout() {
        var w = root.clientWidth;
        if (!w) return;
        if (w >= fitMin) {
          root.setAttribute('data-layout', 'fit');
          var s = w / 1440;
          canvas.style.transform = 'scale(' + s.toFixed(5) + ')';
          viewport.style.height = Math.round(880 * s) + 'px';
        } else {
          root.setAttribute('data-layout', 'scroll');
          canvas.style.transform = '';
          viewport.style.height = '';
        }
      }
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { layout(); });
        ro.observe(root);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', layout);
      }
      layout();

      /* ── Подсветка зон (для ассистента/промптов) ─────────────────────── */
      function zoneEl(zone) {
        switch (zone) {
          case 'tvl': return tvlEl;
          case 'chart': return D('cA');
          case 'health': return D('cC');
          case 'pools': return D('cD');
          case 'stake': return D('cE');
          case 'route': return cF;
          default: return null;
        }
      }
      var ZONES = ['tvl', 'chart', 'health', 'pools', 'stake', 'route'];
      function highlight(zone) {
        if (ZONES.indexOf(zone) === -1) zone = null;
        ZONES.forEach(function (z) {
          var el = zoneEl(z);
          if (el) el.classList.toggle('is-hl', z === zone);
        });
        if (zone && root.getAttribute('data-layout') === 'scroll') {
          var target = zoneEl(zone);
          if (target) {
            var card = target.closest ? target.closest('.ui-dashboard__card') : null;
            var el = card || target;
            var x = el.offsetLeft || 0;
            try { viewport.scrollTo({ left: Math.max(0, x - 24), behavior: reduce ? 'auto' : 'smooth' }); }
            catch (e) { viewport.scrollLeft = Math.max(0, x - 24); }
          }
        }
      }

      frame(0, performance.now());

      return {
        setPeriod: setPeriod,
        setPeriods: setPeriods,
        highlight: highlight,
        layout: layout,
        get period() { return per; }
      };
    }
  });
})();

/* ── src/blocks/data-table/data-table.js ─────────────────────── */
/* ui-kit · DataTable (JS) — сортировка, выбор строк, пагинация (встроенный Pagination), EmptyState и Skeleton-загрузка.
   Разметка: <div class="ui-data-table" data-ui-data-table data-page-size="5" data-selectable data-sort="apy:desc">
                <table class="ui-table" data-table-el>
                  <thead><tr><th data-sortable data-key="pool">Пул</th><th data-sortable data-key="apy" data-sort-type="number">APY</th>…</tr></thead>
                  <tbody><tr data-row-key="nova"><td data-label="Пул">Nova</td><td data-label="APY" data-sort-value="7.4">7,4%</td>…</tr></tbody>
                </table>
              </div>
   Сортировка: клик по кнопке в th[data-sortable] — цикл asc → desc → none; aria-sort на th; данные для числа — из data-sort-value или текста.
   Выбор: data-selectable; чекбоксы в шапке (select-all с indeterminate) и строках; data-selected="id1,id2" — начальный выбор.
   События: ui:data-table:sort { key, dir }, ui:data-table:select { selected }, ui:data-table:page { page, pages }, ui:data-table:export { filename, rows, csv }.
   API: { selected, page, pages, sort, setPage(n), setPageSize(n), setLoading(bool), clearSelection(), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'data-table.selected': 'Выбрано: {count}',
    'data-table.clear': 'Сбросить выбор',
    'data-table.empty': 'Нет данных',
    'data-table.loading': 'Загрузка данных…',
    'data-table.selectAll': 'Выбрать все строки',
    'data-table.selectRow': 'Выбрать строку {name}',
    'data-table.sort': 'Сортировать: {label}',
    'data-table.pages': 'Страницы таблицы',
    'data-table.range': 'Показано {from}–{to} из {total}'
  });

  var SORT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="ui-data-table__sort-up" d="M8 10l4-4 4 4"/><path class="ui-data-table__sort-down" d="M8 14l4 4 4-4"/></svg>';
  var CHECKBOX_HTML = '<span aria-hidden="true"></span>';

  UIKit.define('data-table', {
    selector: '[data-ui-data-table]',
    create: function (root, ctx) {
      var table = ctx.$('table') || ctx.$('[data-table-el]');
      if (!table || !table.tHead || !table.tBodies.length) return {};
      var theadRow = table.tHead.rows[0];
      var tbody = table.tBodies[0];
      var pageSize = Math.max(1, parseInt(root.getAttribute('data-page-size') || '5', 10) || 5);
      var selectable = root.hasAttribute('data-selectable') && root.getAttribute('data-selectable') !== 'false';
      var selected = new Set();
      (root.getAttribute('data-selected') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (id) { selected.add(id); });
      var page = 1;
      var sort = { key: null, dir: null };
      var rows = [];
      var headers = [];
      var emptyRow = null;
      var loadingEl = null;
      var syncingPager = false;

      function num(v) {
        var n = parseFloat(String(v === null || v === undefined ? '' : v).replace(/\s+/g, '').replace(',', '.'));
        return isFinite(n) ? n : 0;
      }
      function truncate(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

      /* ── DOM-каркас: панель выбора, поверхность со скроллом, подвал ──── */
      var origParent = table.parentNode;
      var bar = ctx.$('.ui-data-table__bar');
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'ui-data-table__bar';
        bar.hidden = !selectable;
        var sum = document.createElement('span');
        sum.className = 'ui-data-table__summary';
        sum.setAttribute('data-table-summary', '');
        sum.setAttribute('role', 'status');
        sum.setAttribute('aria-live', 'polite');
        bar.appendChild(sum);
        if (selectable) {
          var clearBtn = document.createElement('button');
          clearBtn.type = 'button';
          clearBtn.className = 'ui-btn ui-data-table__clear';
          clearBtn.setAttribute('data-variant', 'ghost');
          clearBtn.setAttribute('data-size', 'sm');
          clearBtn.setAttribute('data-table-clear', '');
          clearBtn.textContent = UIKit.locale.t('data-table.clear');
          bar.appendChild(clearBtn);
        }
        root.insertBefore(bar, root.firstChild);
      }
      var summaryEl = bar.querySelector('[data-table-summary]');
      var clearBtn = bar.querySelector('[data-table-clear]');

      var surface = ctx.$('.ui-data-table__surface');
      if (!surface) {
        surface = document.createElement('div');
        surface.className = 'ui-data-table__surface';
        if (origParent) origParent.insertBefore(surface, table);
        var scroll = document.createElement('div');
        scroll.className = 'ui-data-table__scroll';
        scroll.appendChild(table);
        surface.appendChild(scroll);
      }
      var scrollEl = surface.querySelector('.ui-data-table__scroll');

      var foot = ctx.$('.ui-data-table__foot');
      var nav = null, pager = null;
      if (!foot) {
        foot = document.createElement('div');
        foot.className = 'ui-data-table__foot';
        var rangeEl = document.createElement('span');
        rangeEl.className = 'ui-data-table__range';
        rangeEl.setAttribute('data-table-range', '');
        var pagesEl = document.createElement('div');
        pagesEl.className = 'ui-data-table__pages';
        nav = document.createElement('nav');
        nav.className = 'ui-pagination';
        nav.setAttribute('data-ui-pagination', '');
        nav.setAttribute('data-pages', '1');
        nav.setAttribute('data-page', '1');
        nav.setAttribute('aria-label', UIKit.locale.t('data-table.pages'));
        pagesEl.appendChild(nav);
        foot.appendChild(rangeEl);
        foot.appendChild(pagesEl);
        root.appendChild(foot);
        UIKit.mount(nav);
        pager = UIKit.get(nav, 'pagination');
      } else {
        nav = foot.querySelector('[data-ui-pagination]');
        pager = nav ? UIKit.get(nav, 'pagination') : null;
      }
      var rangeEl = foot.querySelector('[data-table-range]');
      var pagesWrap = nav ? nav.parentElement : null;

      /* ── Заголовки: сортировка ─────────────────────────────────────── */
      function readHeaders() {
        var list = Array.prototype.slice.call(theadRow.cells);
        headers = list.map(function (th) {
          var existingBtn = th.querySelector('.ui-data-table__sort');
          var label;
          if (existingBtn) label = (existingBtn.querySelector('.ui-data-table__sort-label') || existingBtn).textContent.trim();
          else label = (th.textContent || '').replace(/\s+/g, ' ').trim();
          return {
            el: th,
            index: list.indexOf(th),
            key: th.getAttribute('data-key') || ('col-' + list.indexOf(th)),
            sortable: th.hasAttribute('data-sortable'),
            type: th.getAttribute('data-sort-type') === 'number' ? 'number' : 'text',
            label: label || th.getAttribute('data-key') || ''
          };
        });
      }
      function ensureSortButtons() {
        headers.forEach(function (h) {
          if (!h.sortable || h.el.hasAttribute('data-sort-ready')) return;
          h.el.classList.add('ui-data-table__th--sortable');
          var labelSpan = document.createElement('span');
          labelSpan.className = 'ui-data-table__sort-label';
          while (h.el.firstChild) labelSpan.appendChild(h.el.firstChild);
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ui-data-table__sort';
          btn.setAttribute('data-sort-key', h.key);
          btn.setAttribute('aria-label', UIKit.locale.t('data-table.sort', { label: h.label }));
          var icon = document.createElement('span');
          icon.className = 'ui-data-table__sort-icon';
          icon.setAttribute('aria-hidden', 'true');
          icon.innerHTML = SORT_ICON;
          btn.appendChild(labelSpan);
          btn.appendChild(icon);
          h.el.appendChild(btn);
          h.el.setAttribute('data-sort-ready', '');
          h.el.setAttribute('aria-sort', 'none');
        });
      }
      function headerByKey(key) {
        for (var i = 0; i < headers.length; i++) if (headers[i].key === key) return headers[i];
        return null;
      }
      function parseInitialSort() {
        var raw = root.getAttribute('data-sort');
        if (!raw) return;
        var parts = raw.split(':');
        var h = headerByKey(parts[0]);
        if (h && h.sortable) {
          sort = { key: h.key, dir: parts[1] === 'desc' ? 'desc' : 'asc' };
        }
      }
      function syncSortAria() {
        headers.forEach(function (h) {
          if (!h.sortable) return;
          var val = 'none';
          if (sort.key === h.key && sort.dir) val = sort.dir === 'asc' ? 'ascending' : 'descending';
          h.el.setAttribute('aria-sort', val);
        });
      }

      /* ── Строки и выбор ────────────────────────────────────────────── */
      function headerCheck() { return theadRow.querySelector('[data-table-select-all]'); }
      function ensureSelectionCells() {
        if (!selectable) return;
        if (!headerCheck()) {
          var th = document.createElement('th');
          th.className = 'ui-data-table__check';
          th.setAttribute('scope', 'col');
          th.setAttribute('data-generated', 'select');
          var lab = document.createElement('label');
          lab.className = 'ui-checkbox ui-data-table__check-label';
          var inp = document.createElement('input');
          inp.type = 'checkbox';
          inp.setAttribute('data-table-select-all', '');
          inp.setAttribute('aria-label', UIKit.locale.t('data-table.selectAll'));
          lab.appendChild(inp);
          lab.insertAdjacentHTML('beforeend', CHECKBOX_HTML);
          th.appendChild(lab);
          theadRow.insertBefore(th, theadRow.firstChild);
          headers = []; /* перечитаем индексы */
        }
      }
      function readRows() {
        var list = Array.prototype.slice.call(tbody.querySelectorAll('tr')).filter(function (tr) {
          return tr.getAttribute('data-generated') !== 'empty';
        });
        rows = list.map(function (tr, i) {
          var id = tr.getAttribute('data-row-key') || String(i);
          tr.setAttribute('data-row-key', id);
          if (selectable && !tr.querySelector('td.ui-data-table__check')) {
            var td = document.createElement('td');
            td.className = 'ui-data-table__check';
            td.setAttribute('data-generated', 'select');
            var lab = document.createElement('label');
            lab.className = 'ui-checkbox ui-data-table__check-label';
            var inp = document.createElement('input');
            inp.type = 'checkbox';
            inp.setAttribute('data-table-select', '');
            var firstDataCell = null;
            for (var c = 0; c < tr.cells.length; c++) {
              if (!tr.cells[c].classList.contains('ui-data-table__check')) { firstDataCell = tr.cells[c]; break; }
            }
            var name = firstDataCell ? (firstDataCell.textContent || '').trim() : id;
            inp.setAttribute('aria-label', UIKit.locale.t('data-table.selectRow', { name: truncate(name, 40) }));
            lab.appendChild(inp);
            lab.insertAdjacentHTML('beforeend', CHECKBOX_HTML);
            td.appendChild(lab);
            tr.insertBefore(td, tr.firstChild);
          }
          if (selectable) {
            var cb = tr.querySelector('[data-table-select]');
            if (cb) cb.checked = selected.has(id);
            tr.classList.toggle('is-selected', selected.has(id));
          }
          return { el: tr, id: id, orig: i };
        });
        /* если выбранных id больше нет в таблице — убираем */
        Array.from(selected).forEach(function (id) {
          if (!rows.some(function (r) { return r.id === id; })) selected.delete(id);
        });
      }
      function rowById(id) {
        for (var i = 0; i < rows.length; i++) if (rows[i].id === id) return rows[i];
        return null;
      }
      function syncSelectionUI() {
        if (!selectable) return;
        var all = headerCheck();
        var total = rows.length;
        var count = 0;
        rows.forEach(function (r) {
          var cb = r.el.querySelector('[data-table-select]');
          var on = selected.has(r.id);
          if (on) count++;
          if (cb) cb.checked = on;
          r.el.classList.toggle('is-selected', on);
        });
        if (all) {
          all.checked = total > 0 && count === total;
          all.indeterminate = count > 0 && count < total;
        }
        if (summaryEl) summaryEl.innerHTML = UIKit.locale.t('data-table.selected', { count: '<b>' + count + '</b>' });
        if (summaryEl && !summaryEl.querySelector('b')) summaryEl.textContent = UIKit.locale.t('data-table.selected', { count: count });
        if (clearBtn) clearBtn.hidden = count === 0;
      }
      function emitSelect() {
        ctx.emit('select', { selected: Array.from(selected) });
      }

      /* ── Сортировка ─────────────────────────────────────────────────── */
      function sortValue(row, h) {
        var direct = h.el.cellIndex;
        var cell = row.el.cells[direct >= 0 ? direct : h.index];
        if (!cell) return h.type === 'number' ? 0 : '';
        if (h.type === 'number') {
          var raw = cell.getAttribute('data-sort-value');
          return num(raw !== null ? raw : cell.textContent);
        }
        var txt = cell.getAttribute('data-sort-value');
        return String(txt !== null ? txt : cell.textContent).trim().toLowerCase();
      }
      function currentOrder() {
        var arr = rows.slice();
        arr.sort(function (a, b) {
          if (!sort.key || !sort.dir) return a.orig - b.orig;
          var h = headerByKey(sort.key);
          if (!h) return a.orig - b.orig;
          var va = sortValue(a, h), vb = sortValue(b, h);
          var c = h.type === 'number' ? (va - vb) : String(va).localeCompare(String(vb), 'ru');
          if (c === 0) return a.orig - b.orig;
          return sort.dir === 'desc' ? -c : c;
        });
        return arr;
      }
      function applySort() {
        syncSortAria();
        var ordered = currentOrder();
        rows.forEach(function (r) { if (r.el.parentNode === tbody) tbody.removeChild(r.el); });
        ordered.forEach(function (r) { tbody.appendChild(r.el); });
        if (emptyRow) tbody.appendChild(emptyRow);
      }
      function cycleSort(key) {
        var h = headerByKey(key);
        if (!h || !h.sortable) return;
        if (sort.key !== key) sort = { key: key, dir: 'asc' };
        else if (sort.dir === 'asc') sort = { key: key, dir: 'desc' };
        else sort = { key: null, dir: null };
        page = 1;
        applySort();
        renderRows();
        ctx.emit('sort', { key: sort.key, dir: sort.dir });
      }

      /* ── Пагинация и рендер строк ──────────────────────────────────── */
      function pagesCount() { return Math.max(1, Math.ceil(rows.length / pageSize)); }
      function ensureEmptyRow() {
        if (!emptyRow) {
          emptyRow = document.createElement('tr');
          emptyRow.className = 'ui-data-table__empty-row';
          emptyRow.setAttribute('data-generated', 'empty');
          var td = document.createElement('td');
          var cols = Math.max(1, theadRow.cells.length);
          td.colSpan = cols;
          var wrap = document.createElement('div');
          wrap.className = 'ui-data-table__empty';
          var empty = document.createElement('div');
          empty.className = 'ui-empty';
          empty.setAttribute('data-size', 'sm');
          var title = document.createElement('div');
          title.className = 'ui-empty__title';
          title.textContent = root.getAttribute('data-empty-title') || UIKit.locale.t('data-table.empty');
          empty.appendChild(title);
          var text = root.getAttribute('data-empty-text');
          if (text) {
            var p = document.createElement('p');
            p.className = 'ui-empty__text';
            p.textContent = text;
            empty.appendChild(p);
          }
          wrap.appendChild(empty);
          td.appendChild(wrap);
          emptyRow.appendChild(td);
        }
        emptyRow.firstChild.colSpan = Math.max(1, theadRow.cells.length);
        tbody.appendChild(emptyRow);
      }
      function syncPager() {
        var pages = pagesCount();
        if (!nav || !pager) return;
        syncingPager = true;
        pager.setPages(pages);
        if (pager.page !== page) pager.set(page);
        syncingPager = false;
        nav.hidden = pages <= 1 && rows.length <= pageSize;
      }
      function renderRows() {
        var total = rows.length;
        var pages = pagesCount();
        page = Math.max(1, Math.min(pages, page));
        var start = (page - 1) * pageSize;
        var end = Math.min(total, start + pageSize);
        var ordered = currentOrder();
        ordered.forEach(function (r, i) {
          r.el.hidden = !(i >= start && i < end);
        });
        if (!total) {
          ensureEmptyRow();
          emptyRow.hidden = false;
        } else if (emptyRow) {
          emptyRow.hidden = true;
        }
        if (foot) foot.hidden = total === 0;
        if (rangeEl) {
          rangeEl.textContent = total
            ? UIKit.locale.t('data-table.range', { from: start + 1, to: end, total: total })
            : UIKit.locale.t('data-table.empty');
        }
        syncPager();
        syncSelectionUI();
      }

      /* ── Загрузка ──────────────────────────────────────────────────── */
      function ensureLoading() {
        if (loadingEl) return loadingEl;
        loadingEl = document.createElement('div');
        loadingEl.className = 'ui-data-table__loading';
        loadingEl.setAttribute('data-generated', 'loading');
        loadingEl.setAttribute('role', 'status');
        loadingEl.setAttribute('aria-live', 'polite');
        loadingEl.hidden = true;
        var sr = document.createElement('span');
        sr.className = 'ui-sr-only';
        sr.textContent = UIKit.locale.t('data-table.loading');
        loadingEl.appendChild(sr);
        surface.appendChild(loadingEl);
        return loadingEl;
      }
      /* Скелетон повторяет структуру таблицы: шапка + строки, колонки — по пропорциям шапки */
      function buildLoadingSkeleton() {
        if (!loadingEl) return;
        Array.prototype.slice.call(loadingEl.querySelectorAll('[data-generated="sk"]')).forEach(function (n) { n.remove(); });
        var cells = Array.prototype.slice.call(theadRow.cells);
        var widths = cells.map(function (c) { return c.getBoundingClientRect().width || 100; });
        var total = widths.reduce(function (a, b) { return a + b; }, 0) || 1;
        var tracks = widths.map(function (w) {
          var fr = Math.max(0.4, Math.round((w / total) * 100) / 10);
          return 'minmax(0, ' + fr + 'fr)';
        }).join(' ');
        loadingEl.style.setProperty('--ui-data-table-cols', tracks);
        var visibleRowsEls = rows.filter(function (r) { return r.el && !r.el.hidden; });
        var headH = Math.round(theadRow.getBoundingClientRect().height) || 40;
        var rowH = visibleRowsEls.length ? Math.round(visibleRowsEls[0].el.getBoundingClientRect().height) : 44;
        rowH = Math.max(40, Math.min(96, rowH));
        loadingEl.style.setProperty('--ui-data-table-head-h', headH + 'px');
        loadingEl.style.setProperty('--ui-data-table-row-h', rowH + 'px');
        function makeCell(th) {
          var cell = document.createElement('span');
          cell.className = 'ui-data-table__loading-cell' + (th && th.classList.contains('ui-data-table__check') ? ' ui-data-table__loading-check' : '');
          var sk = document.createElement('span');
          sk.className = 'ui-skeleton';
          cell.appendChild(sk);
          return cell;
        }
        var head = document.createElement('div');
        head.className = 'ui-data-table__loading-head';
        head.setAttribute('data-generated', 'sk');
        head.setAttribute('aria-hidden', 'true');
        cells.forEach(function (th) { head.appendChild(makeCell(th)); });
        loadingEl.appendChild(head);
        var rowsN = Math.max(3, Math.min(6, visibleRowsEls.length || pageSize || 4));
        for (var r = 0; r < rowsN; r++) {
          var row = document.createElement('div');
          row.className = 'ui-data-table__loading-row';
          row.setAttribute('data-generated', 'sk');
          row.setAttribute('aria-hidden', 'true');
          cells.forEach(function (th) { row.appendChild(makeCell(th)); });
          loadingEl.appendChild(row);
        }
      }
      function setLoading(on) {
        var loading = !!on;
        root.setAttribute('aria-busy', String(loading));
        root.classList.toggle('is-loading', loading);
        var el = ensureLoading();
        if (loading) buildLoadingSkeleton();
        el.hidden = !loading;
        if (scrollEl) {
          if (loading) scrollEl.setAttribute('inert', '');
          else scrollEl.removeAttribute('inert');
        }
      }

      /* ── События ───────────────────────────────────────────────────── */
      ctx.on(root, 'click', function (e) {
        var sortBtn = e.target && e.target.closest ? e.target.closest('.ui-data-table__sort') : null;
        if (sortBtn && root.contains(sortBtn)) {
          e.preventDefault();
          cycleSort(sortBtn.getAttribute('data-sort-key'));
          return;
        }
        if (clearBtn && (e.target === clearBtn || clearBtn.contains(e.target))) {
          e.preventDefault();
          clearSelection(true);
        }
      });
      ctx.on(tbody, 'change', function (e) {
        var cb = e.target;
        if (!selectable || !cb || !cb.hasAttribute('data-table-select')) return;
        var tr = cb.closest('tr');
        var row = null;
        for (var i = 0; i < rows.length; i++) if (rows[i].el === tr) row = rows[i];
        if (!row) return;
        if (cb.checked) selected.add(row.id); else selected.delete(row.id);
        syncSelectionUI();
        emitSelect();
      });
      ctx.on(theadRow, 'change', function (e) {
        var cb = e.target;
        if (!selectable || !cb || !cb.hasAttribute('data-table-select-all')) return;
        if (cb.checked) rows.forEach(function (r) { selected.add(r.id); });
        else selected.clear();
        syncSelectionUI();
        emitSelect();
      });
      if (nav) {
        ctx.on(nav, 'ui:pagination:change', function (e) {
          if (e.target !== nav || syncingPager) return;
          page = e.detail && e.detail.page ? e.detail.page : 1;
          renderRows();
          ctx.emit('page', { page: page, pages: pagesCount() });
        });
      }

      function clearSelection(emit) {
        if (!selected.size) return;
        selected.clear();
        syncSelectionUI();
        if (emit !== false) emitSelect();
      }

      /* ── Инициализация ─────────────────────────────────────────────── */
      if (selectable) ensureSelectionCells();
      readHeaders();
      ensureSortButtons();
      parseInitialSort();
      readRows();
      applySort();
      syncSelectionUI();
      renderRows();
      if (root.getAttribute('data-loading') === 'true') setLoading(true);

      ctx.own(function () {
        if (loadingEl && loadingEl.parentNode) loadingEl.remove();
        if (nav && nav.__ui) UIKit.destroy(nav);
        if (foot && foot.parentNode) foot.remove();
        if (bar && bar.parentNode) bar.remove();
        /* вернуть таблицу на место и убрать сгенерированное */
        if (surface && surface.parentNode) {
          if (origParent) origParent.insertBefore(table, surface);
          surface.remove();
        }
        if (selectable) {
          Array.prototype.forEach.call(table.querySelectorAll('[data-generated="select"]'), function (n) { n.remove(); });
        }
        headers.forEach(function (h) {
          if (!h.sortable) return;
          var btn = h.el.querySelector('.ui-data-table__sort');
          if (btn) {
            var lab = btn.querySelector('.ui-data-table__sort-label');
            if (lab) { while (lab.firstChild) h.el.appendChild(lab.firstChild); }
            btn.remove();
          }
          h.el.classList.remove('ui-data-table__th--sortable');
          h.el.removeAttribute('aria-sort');
          h.el.removeAttribute('data-sort-ready');
        });
        if (emptyRow && emptyRow.parentNode) emptyRow.remove();
        rows.forEach(function (r) { r.el.hidden = false; r.el.classList.remove('is-selected'); });
        root.removeAttribute('aria-busy');
        root.classList.remove('is-loading');
      });

      return {
        get selected() { return Array.from(selected); },
        get page() { return page; },
        get pages() { return pagesCount(); },
        get sort() { return { key: sort.key, dir: sort.dir }; },
        setPage: function (n) {
          n = parseInt(n, 10);
          if (isNaN(n)) return;
          page = Math.max(1, Math.min(pagesCount(), n));
          renderRows();
          ctx.emit('page', { page: page, pages: pagesCount() });
        },
        setPageSize: function (n) {
          n = parseInt(n, 10);
          if (isNaN(n) || n < 1) return;
          pageSize = n;
          page = 1;
          renderRows();
          ctx.emit('page', { page: page, pages: pagesCount() });
        },
        setLoading: setLoading,
        clearSelection: function () { clearSelection(true); },
        /* Экспорт всех строк (в текущем порядке сортировки) в CSV: RFC 4180-экранирование, BOM для Excel,
           скачивание через Blob + <a download>; возвращает CSV-строку и эмитит ui:data-table:export. */
        exportCSV: function (filename) {
          var cols = Array.prototype.slice.call(theadRow.cells).filter(function (th) { return !th.classList.contains('ui-data-table__check'); });
          function cellText(el) { return String(el && el.textContent || '').replace(/\s+/g, ' ').trim(); }
          function escCsv(v) {
            v = String(v === null || v === undefined ? '' : v);
            return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
          }
          var lines = [cols.map(function (th) { return escCsv(cellText(th)); }).join(',')];
          rows.forEach(function (r) {
            var cells = Array.prototype.slice.call(r.el.cells).filter(function (td) { return !td.classList.contains('ui-data-table__check'); });
            lines.push(cells.map(function (td) { return escCsv(cellText(td)); }).join(','));
          });
          var csv = lines.join('\r\n') + '\r\n';
          var base = filename || root.getAttribute('data-export-name') || 'table';
          var name = /\.csv$/i.test(base) ? base : base + '.csv';
          var blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = name;
          a.style.display = 'none';
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 0);
          ctx.emit('export', { filename: name, rows: lines.length - 1, csv: csv });
          return csv;
        },
        refresh: function () {
          if (selectable) ensureSelectionCells();
          readHeaders();
          ensureSortButtons();
          readRows();
          applySort();
          renderRows();
        }
      };
    }
  });
})();

/* ── src/blocks/date-picker/date-picker.js ───────────────────── */
/* ui-kit · DatePicker (JS) — поле даты/периода + портальный попап с компонентом Calendar.
   Разметка: <div class="ui-date-picker" data-ui-date-picker data-mode="single|range" data-value="2026-12-23"
                  data-name="date" data-locale="ru-RU" data-week-start="1" data-min="…" data-max="…">
                <div class="ui-date-picker__control">
                  <input class="ui-date-picker__input" data-date-picker-input type="text" aria-label="Дата">
                </div>
              </div>
   Клавиатура: Enter/Space/ArrowDown на поле — открыть; внутри календаря — стрелки/PageUp/PageDown/Enter; Esc — закрыть.
   События: ui:date-picker:open {}, ui:date-picker:close { reason }, ui:date-picker:change { value, values, formatted, source }.
   API: UIKit.get(el, 'date-picker') → { value, values, open(), close(), toggle(), set(v, { silent }), clear(opts), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'date-picker.label': 'Дата',
    'date-picker.placeholder': 'Выберите дату',
    'date-picker.placeholderRange': 'Выберите период',
    'date-picker.toggle': 'Открыть календарь',
    'date-picker.clear': 'Очистить'
  });

  var CAL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>';
  var CLEAR_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function pad2(n) { return UIKit.util.pad2(n); }
  function parseISO(s) { return UIKit.util.parseISODate(s); }
  function formatIso(iso, locale) {
    var d = parseISO(iso);
    if (!d) return '';
    try { return new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d); }
    catch (e) { return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.' + d.getFullYear(); }
  }

  UIKit.define('date-picker', {
    selector: '[data-ui-date-picker]',
    create: function (root, ctx) {
      var input = ctx.$('[data-date-picker-input]') || ctx.$('.ui-date-picker__input');
      if (!input) return {};
      var range = root.getAttribute('data-mode') === 'range' || root.hasAttribute('data-range');
      var locale = root.getAttribute('data-locale') || 'ru-RU';
      var clearable = root.getAttribute('data-clearable') !== 'false';
      var disabled = root.hasAttribute('data-disabled') && root.getAttribute('data-disabled') !== 'false';
      var base = ctx.uid('datepicker');

      var control = ctx.$('.ui-date-picker__control') || input.parentElement;
      if (!control || !control.classList.contains('ui-date-picker__control')) {
        control = document.createElement('div');
        control.className = 'ui-date-picker__control';
        if (input.parentNode) input.parentNode.insertBefore(control, input);
        control.appendChild(input);
      }
      input.setAttribute('type', 'text');
      input.setAttribute('readonly', '');
      input.setAttribute('autocomplete', 'off');
      if (!input.hasAttribute('placeholder')) {
        input.setAttribute('placeholder', UIKit.locale.t(range ? 'date-picker.placeholderRange' : 'date-picker.placeholder'));
      }
      if (!input.hasAttribute('aria-label') && !input.hasAttribute('aria-labelledby')) {
        input.setAttribute('aria-label', root.getAttribute('data-label') || UIKit.locale.t('date-picker.label'));
      }
      /* aria-haspopup/aria-expanded живут на кнопке-триггере (ниже): на текстовом input без role="combobox" они запрещены */

      /* Скрытый input для формы */
      var formName = root.getAttribute('data-name') || input.getAttribute('name') || '';
      if (input.getAttribute('name') && formName) input.removeAttribute('name');
      var valueInput = ctx.$('[data-date-picker-value]');
      var madeValueInput = false;
      if (!valueInput && formName) {
        valueInput = document.createElement('input');
        valueInput.type = 'hidden';
        valueInput.setAttribute('data-date-picker-value', '');
        valueInput.setAttribute('name', formName);
        root.appendChild(valueInput);
        madeValueInput = true;
      }

      /* Кнопки toggle / clear */
      var toggleBtn = ctx.$('[data-date-picker-toggle]');
      var madeToggle = false;
      if (!toggleBtn) {
        toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'ui-date-picker__toggle';
        toggleBtn.setAttribute('data-date-picker-toggle', '');
        toggleBtn.innerHTML = CAL_ICON;
        control.appendChild(toggleBtn);
        madeToggle = true;
      }
      toggleBtn.setAttribute('aria-label', toggleBtn.getAttribute('aria-label') || UIKit.locale.t('date-picker.toggle'));
      toggleBtn.setAttribute('aria-haspopup', 'dialog');
      toggleBtn.setAttribute('aria-controls', base + '-popup');
      if (!toggleBtn.hasAttribute('aria-expanded')) toggleBtn.setAttribute('aria-expanded', 'false');

      var clearBtn = null;
      var madeClear = false;
      if (clearable) {
        clearBtn = ctx.$('[data-date-picker-clear]');
        if (!clearBtn) {
          clearBtn = document.createElement('button');
          clearBtn.type = 'button';
          clearBtn.className = 'ui-date-picker__clear';
          clearBtn.setAttribute('data-date-picker-clear', '');
          clearBtn.innerHTML = CLEAR_ICON;
          control.appendChild(clearBtn);
          madeClear = true;
        }
        clearBtn.setAttribute('aria-label', clearBtn.getAttribute('aria-label') || UIKit.locale.t('date-picker.clear'));
      }
      if (disabled) {
        input.disabled = true;
        toggleBtn.disabled = true;
        if (clearBtn) clearBtn.disabled = true;
      }

      /* Попап + Calendar */
      var popup = document.createElement('div');
      popup.className = 'ui-date-picker__popup';
      popup.setAttribute('id', base + '-popup');
      popup.setAttribute('role', 'dialog');
      popup.setAttribute('aria-label', root.getAttribute('aria-label') || input.getAttribute('aria-label') || UIKit.locale.t('date-picker.label'));
      popup.hidden = true;
      popup.setAttribute('data-open', 'false');
      var calEl = document.createElement('div');
      calEl.className = 'ui-calendar';
      calEl.setAttribute('data-ui-calendar', '');
      if (range) calEl.setAttribute('data-range', '');
      ['data-value', 'data-min', 'data-max', 'data-locale', 'data-week-start', 'data-today', 'data-month'].forEach(function (attr) {
        if (root.hasAttribute(attr)) calEl.setAttribute(attr, root.getAttribute(attr));
      });
      if (!calEl.hasAttribute('data-locale')) calEl.setAttribute('data-locale', locale);
      popup.appendChild(calEl);
      root.appendChild(popup);
      UIKit.mount(calEl);
      var calApi = UIKit.get(calEl, 'calendar');

      var open = false;
      var hideTimer = 0;
      var lastValue = calApi ? calApi.value : '';
      var home = popup.parentNode;

      function values() { return calApi ? calApi.values : []; }
      function syncDisplay() {
        var vals = values();
        var text = '';
        if (vals.length === 2) text = formatIso(vals[0], locale) + ' — ' + formatIso(vals[1], locale);
        else if (vals.length === 1) text = formatIso(vals[0], locale) + (range ? ' — …' : '');
        input.value = text;
        if (text) input.title = text; else input.removeAttribute('title');
        if (clearBtn) clearBtn.hidden = vals.length === 0;
        if (valueInput) valueInput.value = vals.join(',');
        root.setAttribute('data-value', vals.join(','));
      }
      function emitChange(source) {
        var vals = values();
        var value = vals.join(',');
        if (value === lastValue) return;
        lastValue = value;
        ctx.emit('change', { value: value, values: vals, formatted: input.value, source: source || 'select' });
      }
      function mirrorScope() {
        ['data-ui-theme', 'data-ui-accent'].forEach(function (attr) {
          var holder = root.closest('[' + attr + ']');
          if (holder) popup.setAttribute(attr, holder.getAttribute(attr));
          else popup.removeAttribute(attr);
        });
      }
      function place() {
        if (!open) return;
        UIKit.overlays.place(popup, control, { side: 'bottom', align: 'start', gap: 6 });
      }
      function focusCalendar() {
        if (!calApi) return;
        var day = popup.querySelector('.ui-calendar__day[tabindex="0"]');
        if (day) {
          try { day.focus({ preventScroll: true }); } catch (e) { try { day.focus(); } catch (e2) { /* noop */ } }
        }
      }
      function openFn(reason) {
        if (open || disabled || !calApi) return;
        clearTimeout(hideTimer);
        open = true;
        root.setAttribute('data-open', 'true');
        toggleBtn.setAttribute('aria-expanded', 'true');
        mirrorScope();
        if (popup.parentNode !== document.body) document.body.appendChild(popup);
        popup.hidden = false;
        popup.setAttribute('data-open', 'false');
        place();
        ctx.raf(function () { if (open) { popup.setAttribute('data-open', 'true'); place(); } });
        focusCalendar();
        ctx.emit('open', { reason: reason || 'api' });
      }
      function closeFn(reason, restoreFocus) {
        if (!open) return;
        open = false;
        root.removeAttribute('data-open');
        toggleBtn.setAttribute('aria-expanded', 'false');
        popup.setAttribute('data-open', 'false');
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () {
          hideTimer = 0;
          if (open) return;
          popup.hidden = true;
          if (home && popup.parentNode === document.body) home.appendChild(popup);
        }, UIKit.motion.reduced ? 0 : 180);
        if (restoreFocus) { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }
        ctx.emit('close', { reason: reason || 'api' });
      }
      function clearValue(source, opts) {
        opts = opts || {};
        if (!calApi) return;
        calApi.clear({ silent: true });
        syncDisplay();
        if (!opts.silent) emitChange(source || 'clear');
      }

      /* ── События календаря ──────────────────────────────────────────── */
      ctx.on(calEl, 'ui:calendar:change', function (e) {
        if (e.target !== calEl) return;
        var vals = (e.detail && e.detail.values) || [];
        syncDisplay();
        emitChange('select');
        if (vals.length === 2 || (!range && vals.length === 1)) closeFn('select', true);
      });

      /* ── События поля ───────────────────────────────────────────────── */
      ctx.on(input, 'click', function () { if (!open) openFn('input'); });
      ctx.on(input, 'keydown', function (e) {
        if (open) return;
        if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openFn('keyboard');
        }
      });
      ctx.on(toggleBtn, 'pointerdown', function (e) { e.preventDefault(); });
      ctx.on(toggleBtn, 'click', function (e) {
        e.preventDefault();
        if (disabled) return;
        if (open) closeFn('toggle', true);
        else openFn('toggle');
      });
      if (clearBtn) {
        ctx.on(clearBtn, 'pointerdown', function (e) { e.preventDefault(); });
        ctx.on(clearBtn, 'click', function (e) {
          e.preventDefault();
          if (disabled) return;
          if (open) closeFn('clear', true);
          clearValue('clear', {});
          try { input.focus({ preventScroll: true }); } catch (err) { input.focus(); }
        });
      }
      function onFocusOut(e) {
        if (!open) return;
        var to = e.relatedTarget;
        /* relatedTarget=null бывает при перерисовке сетки календаря (фокус вернётся в попап) —
           не закрываем; клик вне и Esc обрабатываются отдельно */
        if (!to) return;
        if (root.contains(to) || popup.contains(to)) return;
        closeFn('blur', false);
      }
      ctx.on(root, 'focusout', onFocusOut);
      ctx.on(popup, 'focusout', onFocusOut);
      ctx.on(document, 'pointerdown', function (e) {
        if (!open) return;
        if (root.contains(e.target) || popup.contains(e.target)) return;
        closeFn('outside', false);
      }, true);
      ctx.on(document, 'keydown', function (e) {
        if (!open || e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        closeFn('escape', true);
      }, true);
      ctx.on(window, 'resize', function () { if (open) place(); });
      ctx.on(window, 'scroll', function () { if (open) place(); }, true);

      ctx.own(function () {
        clearTimeout(hideTimer);
        if (popup.parentNode) popup.remove();
        if (madeToggle) toggleBtn.remove();
        if (madeClear && clearBtn) clearBtn.remove();
        if (madeValueInput && valueInput) valueInput.remove();
        input.removeAttribute('readonly');
      });

      syncDisplay();

      return {
        get value() { return values().join(','); },
        get values() { return values(); },
        open: function () { openFn('api'); },
        close: function () { closeFn('api', false); },
        toggle: function () { if (open) closeFn('toggle', false); else openFn('toggle'); },
        set: function (v, opts) {
          opts = opts || {};
          if (!calApi) return;
          calApi.set(v, { silent: true });
          syncDisplay();
          if (!opts.silent) emitChange('api');
        },
        clear: function (opts) { clearValue('api', opts || {}); },
        refresh: function () { if (calApi) { calApi.refresh(); syncDisplay(); } }
      };
    }
  });
})();

/* ── src/blocks/drawer/drawer.js ─────────────────────────────── */
/* ui-kit · Drawer (JS) — выдвижная панель: right | left | bottom, focus trap, Escape, свайп.
   Разметка: <div class="ui-drawer" data-ui-drawer data-side="right|left|bottom" hidden> … .ui-drawer__panel … </div>
   Открытие: API open(trigger?) или [data-drawer-open="id"] при наличии id у .ui-drawer.
   Закрытие: [data-drawer-close], backdrop, Escape, свайп к краю (touch/pen); data-static="true" отключает backdrop/Escape.
   События: ui:drawer:open {}, ui:drawer:beforeclose { reason } (cancelable), ui:drawer:close { reason }.
   API: UIKit.get(el, 'drawer') → { open(trigger?), close(reason?), isOpen }. */
(function () {
  'use strict';

  var CLOSE_MS = 260;

  UIKit.define('drawer', {
    selector: '[data-ui-drawer]',
    create: function (root, ctx) {
      var panel = ctx.$('.ui-drawer__panel');
      if (!panel) return {};
      var backdrop = ctx.$('.ui-drawer__backdrop');
      if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.className = 'ui-drawer__backdrop';
        backdrop.setAttribute('aria-hidden', 'true');
        root.insertBefore(backdrop, panel);
      }
      var side = root.getAttribute('data-side');
      if (side !== 'left' && side !== 'bottom') side = 'right';
      root.setAttribute('data-side', side);
      if (!panel.hasAttribute('role')) panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
      if (!panel.hasAttribute('aria-label') && !panel.hasAttribute('aria-labelledby')) {
        var titleEl = panel.querySelector('.ui-drawer__title');
        if (titleEl) {
          if (!titleEl.getAttribute('id')) titleEl.setAttribute('id', ctx.uid('drawer-title'));
          panel.setAttribute('aria-labelledby', titleEl.getAttribute('id'));
        }
      }
      root.setAttribute('data-open', 'false');
      var rootId = root.getAttribute('id');
      var open = false, releaseTrap = null, releaseInert = null, closeTimer = 0, opener = null;

      function openFn(trigger) {
        if (open) return;
        clearTimeout(closeTimer);
        closeTimer = 0;
        opener = trigger || document.activeElement;
        open = true;
        root.hidden = false;
        root.setAttribute('data-open', 'false');
        panel.style.transform = '';
        UIKit.overlays.lockScroll();
        releaseInert = UIKit.overlays.inertBackground(root);
        ctx.raf(function () { if (open) root.setAttribute('data-open', 'true'); });
        releaseTrap = UIKit.overlays.trapFocus(panel, { returnTo: opener });
        ctx.emit('open', {});
      }
      function close(reason) {
        reason = reason || 'api';
        if (!open) return;
        var proceed = ctx.emit('beforeclose', { reason: reason }, { cancelable: true });
        if (!proceed) return;
        open = false;
        root.setAttribute('data-open', 'false');
        panel.style.transform = '';
        if (releaseInert) { releaseInert(); releaseInert = null; }
        if (releaseTrap) { releaseTrap(true); releaseTrap = null; }
        UIKit.overlays.unlockScroll();
        clearTimeout(closeTimer);
        closeTimer = setTimeout(function () {
          closeTimer = 0;
          if (open) return;
          root.hidden = true;
          ctx.emit('close', { reason: reason });
        }, UIKit.motion.reduced ? 0 : CLOSE_MS);
      }

      ctx.on(backdrop, 'click', function () {
        if (root.getAttribute('data-static') === 'true') return;
        close('backdrop');
      });
      ctx.on(root, 'click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-drawer-close]') : null;
        if (t && root.contains(t)) close('close');
      });
      ctx.on(document, 'keydown', function (e) {
        if (!open || e.key !== 'Escape' || e.defaultPrevented) return;
        if (root.getAttribute('data-static') === 'true') return;
        e.preventDefault();
        close('escape');
      });
      if (rootId) {
        ctx.on(document, 'click', function (e) {
          var t = e.target && e.target.closest ? e.target.closest('[data-drawer-open]') : null;
          if (!t || t.getAttribute('data-drawer-open') !== rootId) return;
          e.preventDefault();
          openFn(t);
        });
      }

      /* Свайп к краю (touch/pen): тянем панель за собой и закрываем за порогом */
      var drag = null;
      function onDragStart(e) {
        if (!open || e.pointerType === 'mouse') return;
        var t = e.target;
        if (t && t.closest && t.closest('input, textarea, select, button, a, [contenteditable="true"], [data-no-drag]')) return;
        if (side === 'bottom') {
          var body = panel.querySelector('.ui-drawer__body');
          if (body && body.scrollTop > 0) return;
        }
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), delta: 0 };
        panel.classList.add('is-dragging');
        try { panel.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      }
      function onDragMove(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        var d = side === 'bottom' ? dy : (side === 'right' ? dx : -dx);
        d = Math.max(0, d);
        drag.delta = d;
        panel.style.transform = side === 'bottom' ? 'translateY(' + d + 'px)' : 'translateX(' + (side === 'right' ? d : -d) + 'px)';
      }
      function onDragEnd(e) {
        if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
        var cur = drag;
        drag = null;
        panel.classList.remove('is-dragging');
        try { panel.releasePointerCapture(cur.id); } catch (err) { /* noop */ }
        var dt = Math.max(1, performance.now() - cur.t);
        panel.style.transform = '';
        if (cur.delta > 90 || cur.delta / dt > 0.55) close('swipe');
      }
      ctx.on(panel, 'pointerdown', onDragStart);
      ctx.on(panel, 'pointermove', onDragMove);
      ctx.on(panel, 'pointerup', onDragEnd);
      ctx.on(panel, 'pointercancel', onDragEnd);

      ctx.own(function () {
        clearTimeout(closeTimer);
        if (releaseInert) { releaseInert(); releaseInert = null; }
        if (open) {
          if (releaseTrap) { releaseTrap(false); releaseTrap = null; }
          UIKit.overlays.unlockScroll();
          open = false;
        }
      });

      return {
        open: openFn,
        close: close,
        get isOpen() { return open; }
      };
    }
  });
})();

/* ── src/blocks/dropdown-menu/dropdown-menu.js ───────────────── */
/* ui-kit · DropdownMenu (JS) — меню действий у триггера: портал в body, roving focus, клавиатура, typeahead.
   Разметка: <div data-ui-dropdown data-placement="bottom-end"> [data-dropdown-trigger] + .ui-dropdown[data-dropdown-menu] </div>
   Атрибуты: data-placement (bottom-end по умолчанию; bottom-start | top-end | top-start | right | left),
             data-value у пункта, data-tone="danger", disabled у пункта.
   События: ui:dropdown-menu:open {}, ui:dropdown-menu:close { reason }, ui:dropdown-menu:select { index, value, label }.
   API: UIKit.get(el, 'dropdown-menu') → { open(), close(), toggle(), isOpen }. */
(function () {
  'use strict';

  var ITEM = '.ui-dropdown__item, [data-dropdown-item]';

  UIKit.locale.define({
    'dropdown-menu.label': 'Меню'
  });

  UIKit.define('dropdown-menu', {
    selector: '[data-ui-dropdown]',
    create: function (root, ctx) {
      var trigger = ctx.$('[data-dropdown-trigger]');
      var menu = ctx.$('[data-dropdown-menu]');
      if (!trigger || !menu) return {};
      var placement = (root.getAttribute('data-placement') || 'bottom-end').split('-');
      var side = placement[0] || 'bottom';
      var align = placement[1] || 'end';
      var home = menu.parentNode;
      var open = false, hideTimer = 0, buffer = '', bufferTimer = 0;

      if (!menu.getAttribute('id')) menu.setAttribute('id', ctx.uid('menu'));
      if (!menu.hasAttribute('role')) menu.setAttribute('role', 'menu');
      if (!menu.hasAttribute('tabindex')) menu.setAttribute('tabindex', '-1');
      if (!menu.getAttribute('aria-label') && !menu.getAttribute('aria-labelledby')) {
        menu.setAttribute('aria-label', trigger.getAttribute('aria-label') || (trigger.textContent || '').trim() || UIKit.locale.t('dropdown-menu.label'));
      }
      trigger.setAttribute('aria-haspopup', 'menu');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', menu.getAttribute('id'));

      function allItems() { return Array.prototype.slice.call(menu.querySelectorAll(ITEM)); }
      function enabledItems() {
        return allItems().filter(function (it) { return !it.disabled && it.getAttribute('aria-disabled') !== 'true'; });
      }
      function focusEl(el) {
        if (!el) return;
        try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
      }
      function focusAt(list, idx) {
        if (!list.length) return;
        focusEl(list[((idx % list.length) + list.length) % list.length]);
      }
      function move(dir) {
        var list = enabledItems();
        if (!list.length) return;
        var cur = list.indexOf(document.activeElement);
        focusAt(list, cur === -1 ? (dir > 0 ? 0 : list.length - 1) : cur + dir);
      }
      function position() {
        UIKit.overlays.place(menu, trigger, { side: side, align: align, gap: 6 });
      }
      function openFn(focusLast) {
        clearTimeout(hideTimer);
        if (open) return;
        open = true;
        if (menu.parentNode !== document.body) document.body.appendChild(menu);
        menu.hidden = false;
        menu.setAttribute('data-open', 'false');
        trigger.setAttribute('aria-expanded', 'true');
        position();
        ctx.raf(function () { if (open) menu.setAttribute('data-open', 'true'); });
        var list = enabledItems();
        if (list.length) focusAt(list, focusLast ? list.length - 1 : 0);
        else focusEl(menu);
        ctx.emit('open', {});
      }
      function closeFn(reason, restore) {
        if (!open) return;
        open = false;
        menu.setAttribute('data-open', 'false');
        trigger.setAttribute('aria-expanded', 'false');
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () {
          if (open) return;
          menu.hidden = true;
          if (home && menu.parentNode === document.body) home.appendChild(menu);
        }, UIKit.motion.reduced ? 0 : 170);
        if (restore) focusEl(trigger);
        ctx.emit('close', { reason: reason || 'api' });
      }

      /* Триггер */
      ctx.on(trigger, 'click', function (e) {
        e.preventDefault();
        if (open) closeFn('trigger', true); else openFn(false);
      });
      ctx.on(trigger, 'keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); if (open) move(1); else openFn(false); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (open) move(-1); else openFn(true); }
        else if (e.key === 'Escape' && open) { e.preventDefault(); closeFn('escape', true); }
      });

      /* Клавиатура внутри меню */
      ctx.on(menu, 'keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
        else if (e.key === 'Home') { e.preventDefault(); focusAt(enabledItems(), 0); }
        else if (e.key === 'End') { e.preventDefault(); focusAt(enabledItems(), -1); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeFn('escape', true); }
        else if (e.key === 'Tab') { e.preventDefault(); closeFn('tab', true); }
        else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          buffer += e.key.toLowerCase().replace(/\u0451/g, '\u0435');
          clearTimeout(bufferTimer);
          bufferTimer = setTimeout(function () { buffer = ''; }, 500);
          var list = enabledItems();
          if (!list.length) return;
          e.preventDefault();
          var cur = list.indexOf(document.activeElement);
          for (var step = 1; step <= list.length; step++) {
            var cand = list[(cur + step + list.length) % list.length];
            var text = (cand.textContent || '').trim().toLowerCase().replace(/\u0451/g, '\u0435');
            if (text.indexOf(buffer) === 0) { focusEl(cand); break; }
          }
        }
      });

      /* Выбор пункта */
      ctx.on(menu, 'click', function (e) {
        var it = e.target && e.target.closest ? e.target.closest(ITEM) : null;
        if (!it || !menu.contains(it) || it.disabled || it.getAttribute('aria-disabled') === 'true') return;
        var list = allItems();
        var index = list.indexOf(it);
        var labelEl = it.querySelector('span');
        var label = ((labelEl ? labelEl.textContent : it.textContent) || '').replace(/\s+/g, ' ').trim();
        var value = it.getAttribute('data-value') || label;
        closeFn('select', true);
        ctx.emit('select', { index: index, value: value, label: label });
      });
      ctx.on(menu, 'pointermove', function (e) {
        var it = e.target && e.target.closest ? e.target.closest(ITEM) : null;
        if (!it || it.disabled || it.getAttribute('aria-disabled') === 'true' || document.activeElement === it) return;
        focusEl(it);
      });

      ctx.on(document, 'pointerdown', function (e) {
        if (!open || menu.contains(e.target) || trigger.contains(e.target)) return;
        closeFn('outside', false);
      }, true);
      ctx.on(window, 'resize', function () { if (open) position(); });
      ctx.on(window, 'scroll', function () { if (open) position(); }, true);

      ctx.own(function () {
        clearTimeout(hideTimer);
        clearTimeout(bufferTimer);
        if (home && menu.parentNode === document.body) home.appendChild(menu);
      });

      return {
        open: function () { openFn(false); },
        close: function () { closeFn('api', true); },
        toggle: function () { if (open) closeFn('trigger', true); else openFn(false); },
        get isOpen() { return open; }
      };
    }
  });
})();

/* ── src/blocks/header/header.js ─────────────────────────────── */
/* ui-kit · Header (JS) — мобильное меню шапки: панель из ссылок .ui-header__nav.
   Разметка: <header class="ui-header" data-ui-header> … [data-header-toggle] … (панель [data-header-panel] опциональна).
   JS создаёт .ui-header__panel с клонами ссылок навигации, связывает aria-controls/aria-expanded,
   открывает/закрывает по клику, закрывает по клику на ссылку/вне, Esc и при ширине > 900px.
   События: ui:header:open {}, ui:header:close {}. API: UIKit.get(el, 'header') → { open(), close(), toggle(), isOpen }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'header.open': 'Открыть меню',
    'header.close': 'Закрыть меню'
  });

  UIKit.define('header', {
    selector: '[data-ui-header]',
    create: function (root, ctx) {
      var toggle = ctx.$('[data-header-toggle]');
      if (!toggle) return {};
      var nav = ctx.$('.ui-header__nav');
      var panel = ctx.$('[data-header-panel]');
      if (!panel) {
        panel = document.createElement('div');
        panel.className = 'ui-header__panel';
        panel.setAttribute('data-header-panel', '');
        if (nav) {
          Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
            var c = document.createElement('a');
            c.className = 'ui-header__panel-link';
            c.setAttribute('href', a.getAttribute('href') || '#');
            c.textContent = (a.textContent || '').trim();
            if (a.hasAttribute('aria-current')) c.setAttribute('aria-current', a.getAttribute('aria-current'));
            if (a.getAttribute('target')) c.setAttribute('target', a.getAttribute('target'));
            panel.appendChild(c);
          });
        }
        if (!panel.children.length) return {};
        root.appendChild(panel);
      }
      if (!panel.getAttribute('id')) panel.setAttribute('id', ctx.uid('header-menu'));
      panel.hidden = true;
      panel.setAttribute('data-open', 'false');
      toggle.setAttribute('aria-controls', panel.getAttribute('id'));
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('type', 'button');
      var lblOpen = toggle.getAttribute('aria-label') || UIKit.locale.t('header.open');
      var lblClose = toggle.getAttribute('data-label-close') || UIKit.locale.t('header.close');
      var open = false;
      var timer = 0;

      function openFn() {
        clearTimeout(timer);
        if (open) return;
        open = true;
        panel.hidden = false;
        panel.setAttribute('data-open', 'false');
        toggle.setAttribute('aria-expanded', 'true');
        toggle.setAttribute('aria-label', lblClose);
        ctx.raf(function () { if (open) panel.setAttribute('data-open', 'true'); });
        ctx.emit('open', {});
      }
      function closeFn(restoreFocus) {
        if (!open) return;
        open = false;
        panel.setAttribute('data-open', 'false');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', lblOpen);
        clearTimeout(timer);
        timer = setTimeout(function () { if (!open) panel.hidden = true; }, UIKit.motion.reduced ? 0 : 220);
        if (restoreFocus) {
          try { toggle.focus({ preventScroll: true }); } catch (e) { toggle.focus(); }
        }
        ctx.emit('close', {});
      }

      ctx.on(toggle, 'click', function (e) {
        e.preventDefault();
        if (open) closeFn(true); else openFn();
      });
      ctx.on(panel, 'click', function (e) {
        var a = e.target && e.target.closest ? e.target.closest('a') : null;
        if (a) closeFn(false);
      });
      ctx.on(document, 'pointerdown', function (e) {
        if (!open || root.contains(e.target)) return;
        closeFn(false);
      }, true);
      ctx.on(document, 'keydown', function (e) {
        if (open && e.key === 'Escape') {
          e.preventDefault();
          closeFn(true);
        }
      });
      if (window.matchMedia) {
        var mq = window.matchMedia('(min-width: 901px)');
        ctx.on(mq, 'change', function () { if (mq.matches && open) closeFn(false); });
      }
      ctx.own(function () { clearTimeout(timer); });

      return {
        open: openFn,
        close: function () { closeFn(false); },
        toggle: function () { if (open) closeFn(false); else openFn(); },
        get isOpen() { return open; }
      };
    }
  });
})();

/* ── src/blocks/hover-card/hover-card.js ─────────────────────── */
/* ui-kit · HoverCard (JS) — богатая карточка по наведению/фокусу: портал в body, «мост» до панели, задержки.
   Разметка: <div class="ui-hover-card" data-ui-hover-card data-side="bottom" data-align="start" data-delay="240" data-close-delay="120">
                <a class="ui-hover-card__trigger" href="#" data-hover-card-trigger>@nova</a>
                <div class="ui-hover-card__panel" data-hover-card-panel hidden>…</div>
              </div>
   События: ui:hover-card:open { reason }, ui:hover-card:close { reason }. API: { open(), close(), isOpen }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'hover-card.label': 'Подробнее'
  });

  UIKit.define('hover-card', {
    selector: '[data-ui-hover-card]',
    create: function (root, ctx) {
      var trigger = ctx.$('[data-hover-card-trigger]') || ctx.$('.ui-hover-card__trigger');
      var panel = ctx.$('[data-hover-card-panel]') || ctx.$('.ui-hover-card__panel');
      if (!trigger || !panel) return {};

      var side = root.getAttribute('data-side') || 'bottom';
      var align = root.getAttribute('data-align') || 'start';
      var delay = parseFloat(root.getAttribute('data-delay') || '240');
      if (!isFinite(delay) || delay < 0) delay = 240;
      var closeDelay = parseFloat(root.getAttribute('data-close-delay') || '120');
      if (!isFinite(closeDelay) || closeDelay < 0) closeDelay = 120;

      if (!trigger.classList.contains('ui-hover-card__trigger')) trigger.classList.add('ui-hover-card__trigger');
      if (!panel.classList.contains('ui-hover-card__panel')) panel.classList.add('ui-hover-card__panel');
      if (!panel.getAttribute('id')) panel.setAttribute('id', ctx.uid('hover-card'));
      var panelId = panel.getAttribute('id');
      trigger.setAttribute('aria-controls', panelId);
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-expanded', 'false');
      panel.setAttribute('role', panel.getAttribute('role') || 'dialog');
      if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
      if (!panel.hasAttribute('aria-label') && !panel.hasAttribute('aria-labelledby')) {
        var triggerText = (trigger.textContent || '').replace(/\s+/g, ' ').trim();
        panel.setAttribute('aria-label', triggerText || UIKit.locale.t('hover-card.label'));
      }

      var home = panel.parentNode;
      var open = false;
      var showTimer = 0;
      var hideTimer = 0;
      var suppressFocus = false;

      function mirrorScope() {
        ['data-ui-theme', 'data-ui-accent'].forEach(function (attr) {
          var holder = root.closest('[' + attr + ']');
          if (holder) panel.setAttribute(attr, holder.getAttribute(attr));
          else panel.removeAttribute(attr);
        });
      }
      function place() {
        if (!open) return;
        UIKit.overlays.place(panel, trigger, { side: side, align: align, gap: 8 });
      }
      function openFn(reason) {
        clearTimeout(showTimer); showTimer = 0;
        clearTimeout(hideTimer); hideTimer = 0;
        if (open) return;
        open = true;
        root.setAttribute('data-open', 'true');
        trigger.setAttribute('aria-expanded', 'true');
        mirrorScope();
        if (panel.parentNode !== document.body) document.body.appendChild(panel);
        panel.hidden = false;
        panel.setAttribute('data-open', 'false');
        place();
        ctx.raf(function () { if (open) { panel.setAttribute('data-open', 'true'); place(); } });
        ctx.emit('open', { reason: reason || 'api' });
      }
      function closeFn(reason, restoreFocus) {
        clearTimeout(showTimer); showTimer = 0;
        if (!open) return;
        open = false;
        root.removeAttribute('data-open');
        trigger.setAttribute('aria-expanded', 'false');
        panel.setAttribute('data-open', 'false');
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () {
          hideTimer = 0;
          if (open) return;
          panel.hidden = true;
          if (home && panel.parentNode === document.body) home.appendChild(panel);
        }, UIKit.motion.reduced ? 0 : 140);
        if (restoreFocus) {
          var alreadyFocused = document.activeElement === trigger;
          if (!alreadyFocused) suppressFocus = true;
          try { trigger.focus({ preventScroll: true }); } catch (e) { try { trigger.focus(); } catch (e2) { /* noop */ } }
          if (!alreadyFocused) ctx.raf(function () { suppressFocus = false; });
        }
        ctx.emit('close', { reason: reason || 'api' });
      }
      function scheduleOpen(reason) {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
        hideTimer = 0;
        if (open) return;
        if (UIKit.motion.reduced || delay === 0) { openFn(reason); return; }
        showTimer = setTimeout(function () { showTimer = 0; openFn(reason); }, delay);
      }
      function scheduleClose(reason) {
        clearTimeout(showTimer); showTimer = 0;
        if (!open) return;
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () { hideTimer = 0; if (open) closeFn(reason, false); }, UIKit.motion.reduced ? 0 : closeDelay);
      }
      function cancelScheduledClose() {
        clearTimeout(hideTimer); hideTimer = 0;
      }

      /* Триггер: наведение и фокус */
      ctx.on(trigger, 'pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        scheduleOpen('hover');
      });
      ctx.on(trigger, 'pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        scheduleClose('hover');
      });
      ctx.on(trigger, 'focusin', function () {
        if (suppressFocus) { suppressFocus = false; return; }
        cancelScheduledClose(); clearTimeout(showTimer); showTimer = 0; openFn('focus');
      });
      ctx.on(trigger, 'focusout', function (e) {
        var to = e.relatedTarget;
        if (to && (trigger.contains(to) || panel.contains(to))) return;
        scheduleClose('focus');
      });
      /* Tab с триггера при открытой карточке ведёт в первый интерактивный элемент панели */
      ctx.on(trigger, 'keydown', function (e) {
        if (!open || e.key !== 'Tab' || e.shiftKey) return;
        var f = UIKit.overlays.focusables(panel);
        if (!f.length) return;
        e.preventDefault();
        cancelScheduledClose();
        try { f[0].focus({ preventScroll: true }); } catch (err) { f[0].focus(); }
      });

      /* Панель: «мост» для курсора и фокуса */
      ctx.on(panel, 'pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        cancelScheduledClose();
      });
      ctx.on(panel, 'pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        scheduleClose('hover');
      });
      ctx.on(panel, 'focusin', function () { cancelScheduledClose(); });
      ctx.on(panel, 'focusout', function (e) {
        var to = e.relatedTarget;
        if (to && (trigger.contains(to) || panel.contains(to))) return;
        scheduleClose('focus');
      });

      ctx.on(document, 'pointerdown', function (e) {
        if (!open) return;
        if (root.contains(e.target) || panel.contains(e.target)) return;
        closeFn('outside', false);
      }, true);
      ctx.on(document, 'keydown', function (e) {
        if (!open || e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        closeFn('escape', true);
      }, true);
      ctx.on(window, 'resize', function () { if (open) place(); });
      ctx.on(window, 'scroll', function (e) {
        if (!open) return;
        if (e.target && e.target !== document && panel.contains(e.target)) return;
        place();
      }, true);

      ctx.own(function () {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
        if (open) {
          open = false;
          root.removeAttribute('data-open');
          trigger.setAttribute('aria-expanded', 'false');
        }
        if (home && panel.parentNode === document.body) home.appendChild(panel);
        panel.hidden = true;
      });

      return {
        open: function () { openFn('api'); },
        close: function () { closeFn('api', false); },
        get isOpen() { return open; }
      };
    }
  });
})();

/* ── src/blocks/menubar/menubar.js ───────────────────────────── */
/* ui-kit · Menubar (JS) — панель меню приложения: roving focus, открытие/переключение меню, выбор пунктов.
   Разметка: <div class="ui-menubar" data-ui-menubar role="menubar" aria-label="Меню приложения">
                <div class="ui-menubar__menu">
                  <button type="button" class="ui-menubar__trigger" role="menuitem" data-menubar-trigger>Файл</button>
                  <div class="ui-menubar__dropdown" role="menu" data-menubar-dropdown hidden>
                    <button type="button" class="ui-menubar__item" role="menuitem" data-value="new"><span class="ui-menubar__item-label">Новый портфель</span><span class="ui-menubar__shortcut">⌘N</span></button>
                    …
                  </div>
                </div>
              </div>
   События: ui:menubar:open { index }, ui:menubar:select { menu, index, value, label }, ui:menubar:close { reason }.
   API: UIKit.get(el, 'menubar') → { open(i), close(), isOpen, index }. */
(function () {
  'use strict';

  var ITEM = '.ui-menubar__item';

  UIKit.define('menubar', {
    selector: '[data-ui-menubar]',
    create: function (root, ctx) {
      var menus = ctx.$$('.ui-menubar__menu');
      if (!menus.length) return {};

      var triggers = [];
      var dropdowns = [];
      var hideTimers = [];
      var base = ctx.uid('menubar');
      var openIndex = -1;
      var activeTop = 0;

      menus.forEach(function (menu, i) {
        var tr = menu.querySelector('.ui-menubar__trigger') || menu.querySelector('[data-menubar-trigger]');
        var dd = menu.querySelector('.ui-menubar__dropdown') || menu.querySelector('[data-menubar-dropdown]');
        triggers.push(tr);
        dropdowns.push(dd);
        if (!tr || !dd) return;
        if (tr.tagName === 'BUTTON' && !tr.hasAttribute('type')) tr.setAttribute('type', 'button');
        if (!dd.getAttribute('id')) dd.setAttribute('id', base + '-m' + i);
        tr.setAttribute('role', 'menuitem');
        tr.setAttribute('aria-haspopup', 'menu');
        tr.setAttribute('aria-expanded', 'false');
        tr.setAttribute('aria-controls', dd.getAttribute('id'));
        dd.setAttribute('role', 'menu');
        if (!dd.hasAttribute('tabindex')) dd.setAttribute('tabindex', '-1');
        dd.hidden = true;
        dd.setAttribute('data-open', 'false');
        ctx.$$(ITEM, dd).forEach(function (it) {
          it.setAttribute('role', 'menuitem');
          it.setAttribute('tabindex', '-1');
          if (it.tagName === 'BUTTON' && !it.hasAttribute('type')) it.setAttribute('type', 'button');
        });
      });

      if (!root.hasAttribute('role')) root.setAttribute('role', 'menubar');

      function triggerAt(i) { return triggers[i] || null; }
      function dropdownAt(i) { return dropdowns[i] || null; }
      function isDisabled(it) { return !it || !!it.disabled || it.getAttribute('aria-disabled') === 'true'; }
      function itemsOf(i) {
        var dd = dropdownAt(i);
        return dd ? Array.prototype.slice.call(dd.querySelectorAll(ITEM)) : [];
      }
      function enabledItems(i) { return itemsOf(i).filter(function (it) { return !isDisabled(it); }); }
      function focusEl(el) {
        if (!el) return;
        try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) { /* noop */ } }
      }
      function syncTopTabs() {
        triggers.forEach(function (tr, i) {
          if (!tr) return;
          tr.setAttribute('tabindex', i === activeTop && !isDisabled(tr) ? '0' : '-1');
        });
      }
      function setItemActive(it) {
        itemsOf(openIndex >= 0 ? openIndex : -1).forEach(function (x) { x.classList.remove('is-active'); });
        if (it) it.classList.add('is-active');
      }
      function itemLabel(it) {
        var lab = it.querySelector('.ui-menubar__item-label');
        if (lab) return (lab.textContent || '').replace(/\s+/g, ' ').trim();
        var sc = it.querySelector('.ui-menubar__shortcut');
        var text = it.textContent || '';
        if (sc && sc.textContent) text = text.replace(sc.textContent, ' ');
        return text.replace(/\s+/g, ' ').trim();
      }
      function focusItem(i, which) {
        var list = enabledItems(i);
        if (!list.length) {
          var dd = dropdownAt(i);
          if (dd) focusEl(dd);
          return;
        }
        var at = 0;
        if (which === 'last') at = list.length - 1;
        else if (typeof which === 'number') at = ((which % list.length) + list.length) % list.length;
        setItemActive(list[at]);
        focusEl(list[at]);
      }
      function clearHide(i) {
        if (hideTimers[i]) { clearTimeout(hideTimers[i]); hideTimers[i] = 0; }
      }
      function closeState(i) {
        var tr = triggerAt(i), dd = dropdownAt(i);
        if (!tr || !dd) return;
        tr.setAttribute('aria-expanded', 'false');
        dd.setAttribute('data-open', 'false');
        var menu = menus[i];
        if (menu) menu.classList.remove('is-open');
        clearHide(i);
        hideTimers[i] = setTimeout(function () {
          hideTimers[i] = 0;
          if (openIndex !== i) dd.hidden = true;
        }, UIKit.motion.reduced ? 0 : 150);
      }
      function closeFn(reason, restoreFocus) {
        if (openIndex < 0) return;
        var prev = openIndex;
        openIndex = -1;
        closeState(prev);
        if (restoreFocus) {
          activeTop = prev;
          syncTopTabs();
          focusEl(triggerAt(prev));
        }
        ctx.emit('close', { reason: reason || 'api' });
      }
      function openFn(i, reason, focusWhich) {
        var tr = triggerAt(i), dd = dropdownAt(i);
        if (!tr || !dd || isDisabled(tr)) return;
        if (openIndex === i) {
          if (focusWhich !== undefined && focusWhich !== null) focusItem(i, focusWhich);
          return;
        }
        if (openIndex >= 0) {
          var prev = openIndex;
          openIndex = -1;
          closeState(prev);
          ctx.emit('close', { reason: 'switch' });
        }
        clearHide(i);
        openIndex = i;
        activeTop = i;
        syncTopTabs();
        dd.hidden = false;
        dd.setAttribute('data-open', 'false');
        tr.setAttribute('aria-expanded', 'true');
        if (menus[i]) menus[i].classList.add('is-open');
        ctx.raf(function () { if (openIndex === i) dd.setAttribute('data-open', 'true'); });
        if (focusWhich !== undefined && focusWhich !== null) {
          ctx.raf(function () { if (openIndex === i) focusItem(i, focusWhich); });
        }
        ctx.emit('open', { index: i, reason: reason || 'api' });
      }
      function moveTopFocus(from, delta) {
        var n = menus.length;
        var idx = from;
        if (idx < 0) idx = 0;
        for (var step = 0; step < n; step++) {
          idx = (idx + delta + n) % n;
          if (triggerAt(idx) && !isDisabled(triggerAt(idx))) break;
        }
        var tr = triggerAt(idx);
        if (!tr || isDisabled(tr)) return;
        activeTop = idx;
        syncTopTabs();
        if (openIndex >= 0) openFn(idx, 'keyboard', 0);
        else focusEl(tr);
      }
      function selectItem(menuIdx, item) {
        if (!item || isDisabled(item)) return;
        var items = itemsOf(menuIdx);
        var index = items.indexOf(item);
        var label = itemLabel(item);
        var value = item.getAttribute('data-value') || label;
        closeFn('select', true);
        ctx.emit('select', { menu: menuIdx, index: index, value: value, label: label });
      }

      /* Клик по триггеру / hover при открытом меню */
      ctx.on(root, 'click', function (e) {
        var tr = e.target && e.target.closest ? e.target.closest('.ui-menubar__trigger') : null;
        if (tr && root.contains(tr)) {
          var idx = triggers.indexOf(tr);
          if (idx === -1) return;
          e.preventDefault();
          if (openIndex === idx) closeFn('toggle', true);
          else openFn(idx, 'click', 0);
          return;
        }
        var item = e.target && e.target.closest ? e.target.closest(ITEM) : null;
        if (item && openIndex >= 0) {
          var dd = dropdownAt(openIndex);
          if (dd && dd.contains(item)) selectItem(openIndex, item);
        }
      });
      ctx.on(root, 'pointerover', function (e) {
        if (openIndex < 0) return;
        if (e.pointerType === 'touch') return;
        var tr = e.target && e.target.closest ? e.target.closest('.ui-menubar__trigger') : null;
        if (!tr || !root.contains(tr)) return;
        var idx = triggers.indexOf(tr);
        if (idx === -1 || idx === openIndex || isDisabled(tr)) return;
        openFn(idx, 'hover', null);
      });
      ctx.on(root, 'pointermove', function (e) {
        if (openIndex < 0) return;
        var dd = dropdownAt(openIndex);
        if (!dd || !dd.contains(e.target)) return;
        var item = e.target.closest ? e.target.closest(ITEM) : null;
        if (!item || isDisabled(item)) return;
        if (document.activeElement !== item) {
          setItemActive(item);
          focusEl(item);
        }
      });

      /* Клавиатура */
      ctx.on(root, 'keydown', function (e) {
        var t = e.target;
        var tr = t && t.closest ? t.closest('.ui-menubar__trigger') : null;
        if (tr && root.contains(tr)) {
          var idx = triggers.indexOf(tr);
          if (idx === -1) return;
          activeTop = idx;
          var rtlTop = getComputedStyle(root).direction === 'rtl';
          if (e.key === 'ArrowRight') { e.preventDefault(); moveTopFocus(idx, rtlTop ? -1 : 1); return; }
          if (e.key === 'ArrowLeft') { e.preventDefault(); moveTopFocus(idx, rtlTop ? 1 : -1); return; }
          if (e.key === 'Home') { e.preventDefault(); var f = -1; triggers.forEach(function (x, i) { if (f === -1 && x && !isDisabled(x)) f = i; }); if (f >= 0) { activeTop = f; syncTopTabs(); if (openIndex >= 0) openFn(f, 'keyboard', 0); else focusEl(triggerAt(f)); } return; }
          if (e.key === 'End') { e.preventDefault(); var l = -1; for (var i = triggers.length - 1; i >= 0; i--) { if (triggers[i] && !isDisabled(triggers[i])) { l = i; break; } } if (l >= 0) { activeTop = l; syncTopTabs(); if (openIndex >= 0) openFn(l, 'keyboard', 0); else focusEl(triggerAt(l)); } return; }
          if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowUp') {
            e.preventDefault();
            openFn(idx, 'keyboard', e.key === 'ArrowUp' ? 'last' : 0);
            return;
          }
          if (e.key === 'Escape' && openIndex >= 0) { e.preventDefault(); e.stopPropagation(); closeFn('escape', true); return; }
          return;
        }
        var dd = openIndex >= 0 ? dropdownAt(openIndex) : null;
        if (dd && dd.contains(t)) {
          var list = enabledItems(openIndex);
          if (!list.length) {
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeFn('escape', true); }
            return;
          }
          var cur = list.indexOf(document.activeElement);
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            focusItem(openIndex, cur === -1 ? 0 : cur + 1);
            return;
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            focusItem(openIndex, cur === -1 ? 'last' : cur - 1);
            return;
          }
          if (e.key === 'Home') { e.preventDefault(); focusItem(openIndex, 0); return; }
          if (e.key === 'End') { e.preventDefault(); focusItem(openIndex, 'last'); return; }
          var rtlDd = getComputedStyle(root).direction === 'rtl';
          if (e.key === 'ArrowRight') { e.preventDefault(); moveTopFocus(openIndex, rtlDd ? -1 : 1); return; }
          if (e.key === 'ArrowLeft') { e.preventDefault(); moveTopFocus(openIndex, rtlDd ? 1 : -1); return; }
          if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); e.stopPropagation(); closeFn('escape', true); return; }
          if (e.key === 'Tab') { e.preventDefault(); closeFn('tab', true); return; }
          if (e.key === 'Enter' || e.key === ' ') {
            var item = document.activeElement && document.activeElement.closest ? document.activeElement.closest(ITEM) : null;
            if (item && dd.contains(item) && !isDisabled(item)) {
              e.preventDefault();
              selectItem(openIndex, item);
            }
          }
        }
      });

      ctx.on(document, 'pointerdown', function (e) {
        if (openIndex < 0) return;
        if (root.contains(e.target)) return;
        closeFn('outside', false);
      }, true);
      ctx.on(root, 'focusout', function (e) {
        if (openIndex < 0) return;
        var to = e.relatedTarget;
        if (to && root.contains(to)) return;
        if (!to) return;
        closeFn('blur', false);
      });

      ctx.own(function () {
        hideTimers.forEach(function (t) { if (t) clearTimeout(t); });
        hideTimers = [];
        if (openIndex >= 0) {
          var prev = openIndex;
          openIndex = -1;
          closeState(prev);
        }
      });

      syncTopTabs();

      return {
        get isOpen() { return openIndex >= 0; },
        get index() { return openIndex; },
        open: function (i) {
          i = parseInt(i, 10);
          if (!isNaN(i) && triggerAt(i)) openFn(i, 'api', 0);
        },
        close: function () { closeFn('api', false); }
      };
    }
  });
})();

/* ── src/blocks/message-scroller/message-scroller.js ─────────── */
/* ui-kit · MessageScroller (JS) — автопрокрутка ленты сообщений к низу, кнопка «К новым сообщениям».
   Разметка: <div class="ui-message-scroller" data-ui-message-scroller style="--ui-scroller-h: 440px">
                <div class="ui-message-scroller__viewport" data-scroller-viewport>
                  <div class="ui-message-scroller__content" data-scroller-content role="log" aria-live="polite">…</div>
                </div>
              </div>
   События/API/атрибуты — см. message-scroller.css. */
(function () {
  'use strict';

  UIKit.locale.define({
    'message-scroller.label': 'Лента сообщений',
    'message-scroller.jump': 'К новым сообщениям'
  });

  var JUMP_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="M6 13l6 6 6-6"/></svg>';

  UIKit.define('message-scroller', {
    selector: '[data-ui-message-scroller]',
    create: function (root, ctx) {
      if (!root.classList.contains('ui-message-scroller')) root.classList.add('ui-message-scroller');
      var viewport = ctx.$('[data-scroller-viewport]') || ctx.$('.ui-message-scroller__viewport');
      var content = ctx.$('[data-scroller-content]') || ctx.$('.ui-message-scroller__content');

      /* Если разметка упрощённая — создаём viewport/content и переносим содержимое */
      if (!viewport) {
        viewport = document.createElement('div');
        viewport.className = 'ui-message-scroller__viewport';
        viewport.setAttribute('data-scroller-viewport', '');
        if (!content) {
          content = document.createElement('div');
          content.className = 'ui-message-scroller__content';
          content.setAttribute('data-scroller-content', '');
          while (root.firstChild) content.appendChild(root.firstChild);
          viewport.appendChild(content);
        } else {
          content.parentNode.insertBefore(viewport, content);
          viewport.appendChild(content);
        }
        root.appendChild(viewport);
      } else if (!content) {
        content = ctx.$('[data-scroller-content]') || ctx.$('.ui-message-scroller__content');
        if (!content) {
          content = document.createElement('div');
          content.className = 'ui-message-scroller__content';
          content.setAttribute('data-scroller-content', '');
          while (viewport.firstChild) content.appendChild(viewport.firstChild);
          viewport.appendChild(content);
        }
      }

      var threshold = Math.max(0, parseInt(root.getAttribute('data-threshold') || '48', 10) || 48);
      var atBottom = true;
      var following = root.getAttribute('data-start') !== 'top';
      var rafScheduled = false;
      var scrollRaf = false;
      var smoothPending = false;

      /* Доступность: viewport фокусируем для клавиатурной прокрутки, content — live-лог */
      if (!viewport.hasAttribute('tabindex')) viewport.setAttribute('tabindex', '0');
      if (!content.hasAttribute('role')) content.setAttribute('role', 'log');
      if (!content.hasAttribute('aria-live')) content.setAttribute('aria-live', 'polite');
      if (!content.hasAttribute('aria-relevant')) content.setAttribute('aria-relevant', 'additions text');
      if (!viewport.getAttribute('aria-label') && !content.getAttribute('aria-label')) {
        content.setAttribute('aria-label', UIKit.locale.t('message-scroller.label'));
      }

      /* Кнопка «К новым сообщениям» */
      var jump = ctx.$('[data-scroller-jump]');
      if (!jump) {
        jump = document.createElement('button');
        jump.type = 'button';
        jump.className = 'ui-message-scroller__jump';
        jump.setAttribute('data-scroller-jump', '');
        jump.innerHTML = JUMP_ICON;
        var jumpLabel = document.createElement('span');
        jumpLabel.setAttribute('data-scroller-jump-label', '');
        jump.appendChild(jumpLabel);
        root.appendChild(jump);
      }
      var jumpLabelEl = jump.querySelector('[data-scroller-jump-label]') || jump;
      jumpLabelEl.textContent = root.getAttribute('data-jump-label') || UIKit.locale.t('message-scroller.jump');
      jump.setAttribute('aria-label', jumpLabelEl.textContent);
      jump.hidden = true;

      function distance() {
        return viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
      }
      function computeAtBottom() {
        return distance() <= threshold + 1;
      }
      function syncUI(emit) {
        var next = computeAtBottom();
        var changed = next !== atBottom;
        atBottom = next;
        root.setAttribute('data-at-bottom', String(atBottom));
        root.classList.toggle('is-following', following);
        jump.hidden = atBottom;
        if (atBottom) jump.setAttribute('data-has-new', 'false');
        if (changed && emit !== false) ctx.emit('atbottom', { atBottom: atBottom });
      }
      function pinBottom() {
        viewport.scrollTop = viewport.scrollHeight;
        syncUI(true);
      }
      function scheduleFollow() {
        if (rafScheduled) return;
        rafScheduled = true;
        ctx.raf(function () {
          rafScheduled = false;
          if (following) pinBottom();
          else syncUI(true);
        });
      }

      function scrollToBottom(opts) {
        opts = opts || {};
        following = true;
        var smooth = opts.smooth === true && !ctx.reduced();
        jump.setAttribute('data-has-new', 'false');
        if (!smooth) {
          pinBottom();
          return;
        }
        var top = viewport.scrollHeight;
        if (typeof viewport.scrollTo === 'function') {
          viewport.scrollTo({ top: top, behavior: 'smooth' });
        } else {
          viewport.scrollTop = top;
        }
        smoothPending = true;
        atBottom = true;
        root.setAttribute('data-at-bottom', 'true');
        jump.hidden = true;
        root.classList.add('is-following');
        ctx.emit('atbottom', { atBottom: true });
        if (ctx.reduced()) {
          /* без анимации scrollTo мгновенный — сбрасываем флаг сразу */
          ctx.raf(function () { if (computeAtBottom()) smoothPending = false; });
        }
      }
      function scrollTo(target, opts) {
        opts = opts || {};
        var smooth = opts.smooth !== false && !ctx.reduced();
        var top = null;
        if (typeof target === 'number') {
          top = target;
        } else {
          var node = target;
          if (typeof target === 'string') node = content.querySelector(target) || ctx.$(target);
          if (node && node.getBoundingClientRect) {
            top = node.getBoundingClientRect().top - viewport.getBoundingClientRect().top + viewport.scrollTop;
          }
        }
        if (top === null || isNaN(top)) return;
        var behavior = smooth ? 'smooth' : 'auto';
        if (typeof viewport.scrollTo === 'function') viewport.scrollTo({ top: top, behavior: behavior });
        else viewport.scrollTop = top;
        if (!smooth) {
          following = computeAtBottom();
          syncUI(true);
        } else {
          following = false;
          syncUI(true);
        }
      }

      ctx.on(viewport, 'scroll', function () {
        if (scrollRaf) return;
        scrollRaf = true;
        ctx.raf(function () {
          scrollRaf = false;
          var next = computeAtBottom();
          if (smoothPending) {
            if (next) { smoothPending = false; following = true; syncUI(true); }
            return;
          }
          following = next;
          if (!atBottom) jump.setAttribute('data-has-new', 'false');
          syncUI(true);
        });
      }, { passive: true });

      ctx.on(jump, 'click', function () {
        jump.setAttribute('data-has-new', 'false');
        scrollToBottom({ smooth: true });
        try { viewport.focus({ preventScroll: true }); } catch (e) { /* noop */ }
      });

      /* Новые узлы и стриминг текста: следим, если пользователь внизу */
      var mo = new MutationObserver(function () {
        if (following) {
          scheduleFollow();
        } else {
          if (distance() > threshold) jump.setAttribute('data-has-new', 'true');
          syncUI(true);
        }
      });
      mo.observe(content, { childList: true, subtree: true, characterData: true });
      ctx.own(function () { mo.disconnect(); });

      /* Изменение размеров контейнера/контента */
      var ro = null;
      if (window.ResizeObserver) {
        ro = new ResizeObserver(function () {
          if (following) {
            viewport.scrollTop = viewport.scrollHeight;
          }
          syncUI(true);
        });
        ro.observe(viewport);
        ro.observe(content);
        ctx.own(function () { ro.disconnect(); });
      }

      function refresh() {
        if (following) pinBottom();
        else syncUI(true);
      }

      /* Стартовое состояние */
      if (following) pinBottom();
      else {
        viewport.scrollTop = 0;
        syncUI(true);
      }

      ctx.own(function () {
        if (jump && jump.parentNode === root) jump.remove();
        root.removeAttribute('data-at-bottom');
        root.classList.remove('is-following');
      });

      return {
        scrollToBottom: scrollToBottom,
        scrollTo: scrollTo,
        refresh: refresh,
        get isAtBottom() { return computeAtBottom(); },
        get following() { return following; }
      };
    }
  });
})();

/* ── src/blocks/modal/modal.js ───────────────────────────────── */
/* ui-kit · Modal (JS) — модальное окно: focus trap, Escape, возврат фокуса, блокировка прокрутки.
   Разметка: <div class="ui-modal" data-ui-modal hidden> … .ui-modal__panel (role="dialog") … </div>
   Открытие: API open(trigger?) или декларативно [data-modal-open="id"] при наличии id у .ui-modal.
   Закрытие: [data-modal-close], backdrop, Escape (data-static="true" отключает backdrop/Escape), close(reason).
   События: ui:modal:open {}, ui:modal:beforeclose { reason } (cancelable), ui:modal:close { reason }.
   API: UIKit.get(el, 'modal') → { open(trigger?), close(reason?), isOpen }. */
(function () {
  'use strict';

  var CLOSE_MS = 260;

  UIKit.define('modal', {
    selector: '[data-ui-modal]',
    create: function (root, ctx) {
      var panel = ctx.$('.ui-modal__panel');
      if (!panel) return {};
      var backdrop = ctx.$('.ui-modal__backdrop');
      if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.className = 'ui-modal__backdrop';
        backdrop.setAttribute('aria-hidden', 'true');
        root.insertBefore(backdrop, panel);
      }
      if (!panel.hasAttribute('role')) panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
      if (!panel.hasAttribute('aria-label') && !panel.hasAttribute('aria-labelledby')) {
        var titleEl = panel.querySelector('.ui-modal__title');
        if (titleEl) {
          if (!titleEl.getAttribute('id')) titleEl.setAttribute('id', ctx.uid('modal-title'));
          panel.setAttribute('aria-labelledby', titleEl.getAttribute('id'));
        }
      }
      root.setAttribute('data-open', 'false');
      var rootId = root.getAttribute('id');
      var open = false, releaseTrap = null, releaseInert = null, closeTimer = 0, opener = null;

      function openFn(trigger) {
        if (open) return;
        clearTimeout(closeTimer);
        closeTimer = 0;
        opener = trigger || document.activeElement;
        open = true;
        root.hidden = false;
        root.setAttribute('data-open', 'false');
        UIKit.overlays.lockScroll();
        releaseInert = UIKit.overlays.inertBackground(root);
        ctx.raf(function () { if (open) root.setAttribute('data-open', 'true'); });
        releaseTrap = UIKit.overlays.trapFocus(panel, { returnTo: opener });
        ctx.emit('open', {});
      }
      function close(reason) {
        reason = reason || 'api';
        if (!open) return;
        var proceed = ctx.emit('beforeclose', { reason: reason }, { cancelable: true });
        if (!proceed) return;
        open = false;
        root.setAttribute('data-open', 'false');
        if (releaseInert) { releaseInert(); releaseInert = null; }
        if (releaseTrap) { releaseTrap(true); releaseTrap = null; }
        UIKit.overlays.unlockScroll();
        clearTimeout(closeTimer);
        closeTimer = setTimeout(function () {
          closeTimer = 0;
          if (open) return;
          root.hidden = true;
          ctx.emit('close', { reason: reason });
        }, UIKit.motion.reduced ? 0 : CLOSE_MS);
      }

      ctx.on(backdrop, 'click', function () {
        if (root.getAttribute('data-static') === 'true') return;
        close('backdrop');
      });
      ctx.on(root, 'click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-modal-close]') : null;
        if (t && root.contains(t)) close('close');
      });
      ctx.on(document, 'keydown', function (e) {
        if (!open || e.key !== 'Escape' || e.defaultPrevented) return;
        if (root.getAttribute('data-static') === 'true') return;
        e.preventDefault();
        close('escape');
      });
      if (rootId) {
        ctx.on(document, 'click', function (e) {
          var t = e.target && e.target.closest ? e.target.closest('[data-modal-open]') : null;
          if (!t || t.getAttribute('data-modal-open') !== rootId) return;
          e.preventDefault();
          openFn(t);
        });
      }
      ctx.own(function () {
        clearTimeout(closeTimer);
        if (releaseInert) { releaseInert(); releaseInert = null; }
        if (open) {
          if (releaseTrap) { releaseTrap(false); releaseTrap = null; }
          UIKit.overlays.unlockScroll();
          open = false;
        }
      });

      return {
        open: openFn,
        close: close,
        get isOpen() { return open; }
      };
    }
  });
})();

/* ── src/blocks/navigation-menu/navigation-menu.js ───────────── */
/* ui-kit · NavigationMenu (JS) — мега-меню: hover/click, задержка закрытия, клавиатура ←/→, ↓, Esc.
   Разметка: <nav class="ui-navigation-menu" data-ui-navigation-menu aria-label="…">
                <ul class="ui-navigation-menu__list">
                  <li class="ui-navigation-menu__item">
                    <button type="button" class="ui-navigation-menu__trigger" data-nav-trigger>Продукт …</button>
                    <div class="ui-navigation-menu__panel" data-nav-panel hidden>…ссылки…</div>
                  </li>
                  <li class="ui-navigation-menu__item"><a class="ui-navigation-menu__trigger" href="#pricing">Тарифы</a></li>
                </ul>
              </nav>
   Наведение открывает панель; уход с пункта/меню закрывает с задержкой data-close-delay (180ms).
   События: ui:navigation-menu:open { index }, ui:navigation-menu:close { reason }.
   API: UIKit.get(el, 'navigation-menu') → { open(i), close(), isOpen, index }. */
(function () {
  'use strict';

  UIKit.define('navigation-menu', {
    selector: '[data-ui-navigation-menu]',
    create: function (root, ctx) {
      var triggers = ctx.$$('.ui-navigation-menu__trigger');
      if (!triggers.length) return {};
      var panels = triggers.map(function (tr) {
        var item = tr.closest('.ui-navigation-menu__item') || tr.parentElement;
        return item ? (item.querySelector('.ui-navigation-menu__panel') || item.querySelector('[data-nav-panel]')) : null;
      });
      var closeDelay = parseFloat(root.getAttribute('data-close-delay') || '180');
      if (!isFinite(closeDelay) || closeDelay < 0) closeDelay = 180;
      var base = ctx.uid('navmenu');
      var openIndex = -1;
      var openedBy = '';
      var hideTimers = [];
      var closeTimer = 0;
      var modalHover = !!window.matchMedia && !window.matchMedia('(max-width: 768px)').matches;

      triggers.forEach(function (tr, i) {
        var panel = panels[i];
        if (!tr.getAttribute('id')) tr.setAttribute('id', base + '-t' + i);
        if (!panel) return;
        if (!panel.getAttribute('id')) panel.setAttribute('id', base + '-p' + i);
        if (tr.tagName === 'BUTTON' && !tr.hasAttribute('type')) tr.setAttribute('type', 'button');
        tr.setAttribute('aria-controls', panel.getAttribute('id'));
        tr.setAttribute('aria-expanded', 'false');
        if (!tr.hasAttribute('aria-haspopup')) tr.setAttribute('aria-haspopup', 'true');
        panel.hidden = true;
        panel.setAttribute('data-open', 'false');
      });

      function triggerOf(i) { return triggers[i] || null; }
      function panelOf(i) { return panels[i] || null; }
      function clearHideTimer(i) {
        if (hideTimers[i]) { clearTimeout(hideTimers[i]); hideTimers[i] = 0; }
      }
      function clearCloseTimer() {
        if (closeTimer) { clearTimeout(closeTimer); closeTimer = 0; }
      }
      function setOpenState(i, on) {
        var tr = triggerOf(i), panel = panelOf(i);
        if (!tr || !panel) return;
        if (on) {
          clearHideTimer(i);
          panel.hidden = false;
          panel.setAttribute('data-open', 'false');
          tr.setAttribute('aria-expanded', 'true');
          tr.setAttribute('data-open', 'true');
          var item = tr.closest('.ui-navigation-menu__item');
          if (item) item.classList.add('is-open');
          ctx.raf(function () { if (openIndex === i && !panel.hidden) panel.setAttribute('data-open', 'true'); });
        } else {
          tr.setAttribute('aria-expanded', 'false');
          tr.removeAttribute('data-open');
          var it = tr.closest('.ui-navigation-menu__item');
          if (it) it.classList.remove('is-open');
          panel.setAttribute('data-open', 'false');
          clearHideTimer(i);
          hideTimers[i] = setTimeout(function () {
            hideTimers[i] = 0;
            if (openIndex !== i) panel.hidden = true;
          }, UIKit.motion.reduced ? 0 : 160);
        }
      }
      function closeFn(reason, restoreFocus) {
        if (openIndex < 0) return;
        var prev = openIndex;
        openIndex = -1;
        openedBy = '';
        clearCloseTimer();
        setOpenState(prev, false);
        root.removeAttribute('data-open');
        if (restoreFocus) {
          var tr = triggerOf(prev);
          if (tr) { try { tr.focus({ preventScroll: true }); } catch (e) { try { tr.focus(); } catch (e2) { /* noop */ } } }
        }
        ctx.emit('close', { reason: reason || 'api' });
      }
      function openFn(i, reason, focusPanel) {
        var tr = triggerOf(i), panel = panelOf(i);
        if (!tr || !panel || tr.disabled) return;
        clearCloseTimer();
        if (openIndex === i) {
          if (focusPanel) focusFirst(i);
          return;
        }
        if (openIndex >= 0) {
          var prev = openIndex;
          setOpenState(prev, false);
          ctx.emit('close', { reason: 'switch' });
        }
        openIndex = i;
        openedBy = reason || 'api';
        root.setAttribute('data-open', 'true');
        setOpenState(i, true);
        if (focusPanel) {
          ctx.raf(function () { if (openIndex === i) focusFirst(i); });
        }
        ctx.emit('open', { index: i, reason: reason || 'api' });
      }
      function focusFirst(i) {
        var panel = panelOf(i);
        if (!panel) return;
        var list = UIKit.overlays.focusables(panel);
        var target = list[0];
        if (!target) target = panel;
        try { target.focus({ preventScroll: true }); } catch (e) { try { target.focus(); } catch (e2) { /* noop */ } }
      }
      function scheduleClose(reason) {
        clearCloseTimer();
        if (openIndex < 0) return;
        closeTimer = setTimeout(function () {
          closeTimer = 0;
          if (openIndex >= 0) closeFn(reason || 'hover', false);
        }, UIKit.motion.reduced ? 0 : closeDelay);
      }

      function moveTrigger(from, dir, openIfOpen) {
        var n = triggers.length;
        var idx = from;
        for (var step = 0; step < n; step++) {
          idx = (idx + dir + n) % n;
          if (!triggers[idx].disabled) break;
        }
        var target = triggers[idx];
        if (!target || target.disabled) return;
        if (openIfOpen && openIndex >= 0) {
          if (panelOf(idx)) openFn(idx, 'keyboard', true);
          else {
            closeFn('keyboard', false);
            try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
          }
        } else {
          try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
        }
      }

      ctx.on(root, 'pointerover', function (e) {
        if (!modalHover) return;
        if (e.pointerType === 'touch') return;
        if (!root.contains(e.target)) return;
        clearCloseTimer();
        var tr = e.target && e.target.closest ? e.target.closest('.ui-navigation-menu__trigger') : null;
        if (!tr) return;
        var idx = triggers.indexOf(tr);
        if (idx === -1 || !panelOf(idx) || tr.disabled) return;
        if (openIndex !== idx) openFn(idx, 'hover', false);
      });
      ctx.on(root, 'pointerout', function (e) {
        if (!modalHover) return;
        if (e.pointerType === 'touch') return;
        var to = e.relatedTarget;
        if (to && root.contains(to)) return;
        scheduleClose('hover');
      });
      ctx.on(root, 'pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        clearCloseTimer();
      });
      ctx.on(root, 'pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        scheduleClose('hover');
      });

      ctx.on(root, 'click', function (e) {
        var tr = e.target && e.target.closest ? e.target.closest('.ui-navigation-menu__trigger') : null;
        if (tr && root.contains(tr)) {
          var idx = triggers.indexOf(tr);
          if (idx === -1 || !panelOf(idx)) return;
          e.preventDefault();
          if (openIndex === idx) {
            /* Меню могло открыться наведением — первый клик оставляет его открытым,
               повторный клик закрывает */
            if (openedBy === 'hover') { openedBy = 'click'; return; }
            closeFn('toggle', true);
          } else openFn(idx, 'click', false);
          return;
        }
        var link = e.target && e.target.closest ? e.target.closest('.ui-navigation-menu__link') : null;
        if (link && root.contains(link) && openIndex >= 0) closeFn('select', false);
      });

      ctx.on(root, 'keydown', function (e) {
        var t = e.target;
        var tr = t && t.closest ? t.closest('.ui-navigation-menu__trigger') : null;
        if (tr && root.contains(tr)) {
          var idx = triggers.indexOf(tr);
          var rtl = getComputedStyle(root).direction === 'rtl';
          if (e.key === 'ArrowRight') { e.preventDefault(); moveTrigger(idx, rtl ? -1 : 1, true); return; }
          if (e.key === 'ArrowLeft') { e.preventDefault(); moveTrigger(idx, rtl ? 1 : -1, true); return; }
          if ((e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') && panelOf(idx)) {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              openFn(idx, 'keyboard', true);
            }
            /* Enter/Space: нативная кнопка вызовет click → click-обработчик откроет/закроет */
            return;
          }
          if (e.key === 'Escape' && openIndex >= 0) { e.preventDefault(); e.stopPropagation(); closeFn('escape', true); return; }
          return;
        }
        var inPanel = t && t.closest ? t.closest('.ui-navigation-menu__panel') : null;
        if (inPanel && root.contains(inPanel)) {
          if (e.key === 'Escape' && openIndex >= 0) {
            e.preventDefault();
            e.stopPropagation();
            closeFn('escape', true);
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            var focusables = UIKit.overlays.focusables(inPanel);
            if (!focusables.length) return;
            var cur = focusables.indexOf(document.activeElement);
            if (cur === -1) return;
            e.preventDefault();
            var next = (cur + (e.key === 'ArrowDown' ? 1 : -1) + focusables.length) % focusables.length;
            try { focusables[next].focus({ preventScroll: true }); } catch (err) { focusables[next].focus(); }
          }
        }
      });

      ctx.on(root, 'focusout', function (e) {
        if (openIndex < 0) return;
        var to = e.relatedTarget;
        if (to && root.contains(to)) return;
        if (!to) return;
        closeFn('blur', false);
      });
      ctx.on(document, 'pointerdown', function (e) {
        if (openIndex < 0) return;
        if (root.contains(e.target)) return;
        closeFn('outside', false);
      }, true);

      ctx.own(function () {
        clearCloseTimer();
        hideTimers.forEach(function (t) { if (t) clearTimeout(t); });
        hideTimers = [];
        if (openIndex >= 0) {
          var prev = openIndex;
          openIndex = -1;
          openedBy = '';
          setOpenState(prev, false);
          root.removeAttribute('data-open');
        }
      });

      return {
        get isOpen() { return openIndex >= 0; },
        get index() { return openIndex; },
        open: function (i) {
          i = parseInt(i, 10);
          if (!isNaN(i) && triggerOf(i) && panelOf(i)) openFn(i, 'api', false);
        },
        close: function () { closeFn('api', false); }
      };
    }
  });
})();

/* ── src/blocks/popover/popover.js ───────────────────────────── */
/* ui-kit · Popover (JS) — поповер с произвольным контентом.
   Разметка: <div data-ui-popover data-placement="bottom-start|bottom-end|top-start|top-end|right|left">
                <button type="button" data-popover-trigger aria-haspopup="dialog" aria-expanded="false">…</button>
                <div class="ui-popover" data-popover-panel hidden>…</div>
              </div>
   Атрибуты: data-placement (по умолчанию bottom-start), data-width="sm|md" у панели.
   Поведение: клик по триггеру открывает/закрывает; клик вне, Escape (фокус возвращается на триггер),
   уход фокуса Tab наружу и повторный клик закрывают. На время открытия панель в body (position: fixed).
   События: ui:popover:open {}, ui:popover:close { reason }. API: { open(), close(), toggle(), isOpen }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'popover.label': 'Поповер'
  });

  UIKit.define('popover', {
    selector: '[data-ui-popover]',
    create: function (root, ctx) {
      var trigger = ctx.$('[data-popover-trigger]');
      var panel = ctx.$('[data-popover-panel]');
      if (!trigger || !panel) return {};
      var placement = (root.getAttribute('data-placement') || 'bottom-start').split('-');
      var side = placement[0] || 'bottom';
      var align = placement[1] || 'start';
      var home = panel.parentNode;
      var open = false, hideTimer = 0;
      var panelId = panel.getAttribute('id') || ctx.uid('pop');
      panel.setAttribute('id', panelId);
      trigger.setAttribute('aria-controls', panelId);
      trigger.setAttribute('aria-expanded', 'false');
      if (!trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'dialog');
      if (!panel.hasAttribute('role')) panel.setAttribute('role', 'dialog');
      if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
      if (!panel.getAttribute('aria-label') && !panel.getAttribute('aria-labelledby')) {
        panel.setAttribute('aria-label', trigger.textContent.trim() || UIKit.locale.t('popover.label'));
      }

      function position() {
        UIKit.overlays.place(panel, trigger, { side: side, align: align, gap: 6 });
      }
      function onKey(e) {
        if (!open || e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        closeFn('escape', true);
      }
      function onDocDown(e) {
        if (!open || panel.contains(e.target) || trigger.contains(e.target)) return;
        closeFn('outside', false);
      }
      function onDocFocus(e) {
        if (!open || panel.contains(e.target) || trigger.contains(e.target)) return;
        closeFn('blur', false);
      }
      ctx.on(document, 'pointerdown', onDocDown, true);
      ctx.on(document, 'keydown', onKey, true);
      ctx.on(document, 'focusin', onDocFocus, true);

      function openFn(focusFirst) {
        clearTimeout(hideTimer);
        if (open) return;
        open = true;
        if (panel.parentNode !== document.body) document.body.appendChild(panel);
        panel.hidden = false;
        panel.setAttribute('data-open', 'false');
        trigger.setAttribute('aria-expanded', 'true');
        position();
        ctx.raf(function () { if (open) panel.setAttribute('data-open', 'true'); });
        if (focusFirst !== false) {
          var f = UIKit.overlays.focusables(panel)[0] || panel;
          UIKit.overlays.focus(f);
        }
        ctx.emit('open', {});
      }
      function closeFn(reason, restoreFocus) {
        if (!open) return;
        open = false;
        panel.setAttribute('data-open', 'false');
        trigger.setAttribute('aria-expanded', 'false');
        hideTimer = setTimeout(function () {
          hideTimer = 0;
          if (open) return;
          panel.hidden = true;
          if (home && panel.parentNode === document.body) home.appendChild(panel);
        }, UIKit.motion.reduced ? 0 : 180);
        if (restoreFocus) UIKit.overlays.focus(trigger);
        ctx.emit('close', { reason: reason || 'api' });
      }

      ctx.on(trigger, 'click', function (e) {
        e.preventDefault();
        if (open) closeFn('trigger', true); else openFn(true);
      });
      ctx.on(window, 'resize', function () { if (open) position(); });
      ctx.on(window, 'scroll', function () { if (open) position(); }, true);

      ctx.own(function () {
        clearTimeout(hideTimer);
        if (home && panel.parentNode === document.body) home.appendChild(panel);
      });

      return {
        open: function () { openFn(true); },
        close: function () { closeFn('api', true); },
        toggle: function () { if (open) closeFn('trigger', true); else openFn(true); },
        get isOpen() { return open; }
      };
    }
  });
})();

/* ── src/blocks/pricing/pricing.js ───────────────────────────── */
/* ui-kit · Pricing (JS) — тарифы: рендер карточек из данных, период (Segmented), одометр цен,
   выбор тарифа, фон DotField с зонами подсветки карточек.
   Разметка: <section class="ui-pricing" data-ui-pricing>…шапка + [data-pricing-grid]… (см. showcase/demos/pricing.js).
   События: ui:pricing:period { period:'monthly'|'yearly', index }, ui:pricing:select { index, plan, period, price }.
   API: UIKit.get(el, 'pricing') → { period, selected, plans, setPeriod('monthly'|'yearly'), setPlans(list), select(i), refreshZones() }. */
(function () {
  'use strict';

  var DEFAULT_PLANS = [
    {
      name: 'Старт', desc: 'Для первых идей и личных проектов', monthly: 19, yearly: 182,
      features: ['2 000 кредитов ассистента', '3 активных проекта', 'Экспорт в HD', 'Шаблоны сообщества', 'Поддержка по email', 'Коммерческая лицензия']
    },
    {
      name: 'Про', desc: 'Для тех, кто запускает каждую неделю', monthly: 39, yearly: 374, featured: true, badge: 'Популярный',
      features: ['6 000 кредитов ассистента', 'Неограниченно проектов', 'Экспорт 4K без водяного знака', 'Бренд-киты и шрифты', 'Приоритетная очередь', 'Коммерческая лицензия']
    },
    {
      name: 'Масштаб', desc: 'Для команд с большими объёмами', monthly: 149, yearly: 1430,
      features: ['30 000 кредитов ассистента', '10 командных мест', 'Экспорт 8K и ProRes', 'Общие библиотеки', 'Персональный менеджер', 'SSO и журнал аудита']
    }
  ];

  var NF = null;
  try { NF = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }); } catch (e) { /* noop */ }
  function fmtInt(n) { return NF ? NF.format(n) : String(Math.round(n)); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  function normalizePlans(list) {
    if (!Array.isArray(list) || !list.length) return DEFAULT_PLANS.map(clone);
    return list.map(function (o, i) {
      var d = DEFAULT_PLANS[Math.min(i, DEFAULT_PLANS.length - 1)];
      o = o || {};
      var monthly = +o.monthly; if (!isFinite(monthly) || monthly < 0) monthly = d.monthly;
      var yearly = +o.yearly; if (!isFinite(yearly) || yearly < 0) yearly = d.yearly;
      return {
        name: o.name !== undefined ? String(o.name) : d.name,
        desc: o.desc !== undefined ? String(o.desc) : d.desc,
        monthly: monthly,
        yearly: yearly,
        featured: !!o.featured,
        badge: o.badge ? String(o.badge) : '',
        features: Array.isArray(o.features) ? o.features.map(String) : d.features.slice()
      };
    });
  }

  UIKit.define('pricing', {
    selector: '[data-ui-pricing]',
    create: function (root, ctx) {
      var grid = ctx.$('[data-pricing-grid]');
      if (!grid) return {};
      var segEl = ctx.$('[data-ui-segmented]');
      var bgEl = ctx.$('[data-ui-dot-field]');

      var plans = normalizePlans(DEFAULT_PLANS);
      var period = root.getAttribute('data-period') === 'yearly' ? 'yearly' : 'monthly';
      var selected = -1;
      var initSel = parseInt(root.getAttribute('data-selected') || '-1', 10);
      if (isFinite(initSel) && initSel >= 0 && initSel < plans.length) selected = initSel;
      root.setAttribute('data-period', period);

      function priceOf(p) { return period === 'yearly' ? p.yearly : p.monthly; }

      function cardHTML(p, i) {
        var value = priceOf(p);
        var isSel = i === selected;
        var features = (p.features || []).map(function (f, j) {
          return '<li' + (j < 2 ? ' class="is-hl"' : '') + '><i class="ui-pricing__check" aria-hidden="true"></i><span>' + esc(f) + '</span></li>';
        }).join('');
        var perMonth = (p.yearly / 12).toFixed(2).replace('.', ',');
        return '<article class="ui-pricing__card ui-reveal' + (p.featured ? ' is-featured' : '') + '" data-index="' + i + '"' +
            (isSel ? ' data-selected="true"' : '') +
            ' data-ui-reveal data-reveal-y="28" data-reveal-blur="6" data-reveal-delay="' + (i * 80) + '">' +
          '<div class="ui-pricing__frame" aria-hidden="true"></div>' +
          '<div class="ui-pricing__top">' +
            '<h3 class="ui-pricing__name">' + esc(p.name) + '</h3>' +
            (p.badge ? '<span class="ui-pricing__badge">' + esc(p.badge) + '</span>' : '') +
          '</div>' +
          '<p class="ui-pricing__desc">' + esc(p.desc) + '</p>' +
          '<div class="ui-pricing__price">' +
            '<span class="ui-odometer ui-pricing__num" data-ui-odometer data-prefix="$" data-value="' + value + '" data-duration="900">$' + fmtInt(value) + '</span>' +
            '<span class="ui-pricing__per" aria-hidden="true">' +
              '<span class="ui-pricing__per-item ui-pricing__per--m">/ мес</span>' +
              '<span class="ui-pricing__per-item ui-pricing__per--y">/ год</span>' +
            '</span>' +
          '</div>' +
          '<p class="ui-pricing__sub">' +
            '<span class="ui-pricing__sub-item ui-pricing__sub--m">Оплата ежемесячно · отмена в любой момент</span>' +
            '<span class="ui-pricing__sub-item ui-pricing__sub--y">≈ $' + perMonth + ' в месяц при оплате за год</span>' +
          '</p>' +
          '<button type="button" class="ui-btn ui-pricing__cta" data-variant="' + (p.featured ? 'primary' : 'secondary') + '" data-block data-plan="' + i + '" aria-pressed="' + (isSel ? 'true' : 'false') + '">' +
            (isSel ? 'Выбран' : 'Выбрать тариф') +
          '</button>' +
          '<ul class="ui-pricing__features">' + features + '</ul>' +
        '</article>';
      }

      function render() {
        grid.innerHTML = plans.map(cardHTML).join('');
        ctx.raf(function () { updateZones(); });
      }

      /* ── Период (Segmented) ─────────────────────────────────────────── */
      function applyPeriod(next, opts) {
        next = next === 'yearly' ? 'yearly' : 'monthly';
        if (next === period) return;
        period = next;
        root.setAttribute('data-period', period);
        var cards = grid.querySelectorAll('.ui-pricing__card');
        cards.forEach(function (card, i) {
          var p = plans[i];
          if (!p) return;
          var odEl = card.querySelector('[data-ui-odometer]');
          var api = odEl && UIKit.get(odEl, 'odometer');
          var target = period === 'yearly' ? p.yearly : p.monthly;
          if (api) api.set(target, { duration: 900, easing: UIKit.util.easeInOutQuint });
        });
        if (!opts || opts.emit !== false) {
          ctx.emit('period', { period: period, index: period === 'yearly' ? 1 : 0 });
        }
      }

      ctx.on(root, 'ui:segmented:change', function (e) {
        if (segEl && e.target !== segEl) return;
        applyPeriod(e.detail && e.detail.value === 'yearly' ? 'yearly' : 'monthly');
      });

      /* ── Выбор тарифа ───────────────────────────────────────────────── */
      function select(i) {
        i = i | 0;
        if (i < 0 || i >= plans.length || i === selected) return;
        selected = i;
        var cards = grid.querySelectorAll('.ui-pricing__card');
        cards.forEach(function (card, k) {
          var on = k === i;
          if (on) card.setAttribute('data-selected', 'true');
          else card.removeAttribute('data-selected');
          var btn = card.querySelector('.ui-pricing__cta');
          if (btn) {
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            btn.textContent = on ? 'Выбран' : 'Выбрать тариф';
          }
        });
        var p = plans[i];
        ctx.emit('select', { index: i, plan: p.name, period: period, price: priceOf(p) });
      }

      ctx.on(grid, 'click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-plan]') : null;
        if (!btn || !grid.contains(btn)) return;
        var i = parseInt(btn.getAttribute('data-plan'), 10);
        if (isFinite(i)) select(i);
      });

      /* ── Фон DotField: подсветка карточек ───────────────────────────── */
      var bgApi = null;
      function updateZones() {
        if (!bgEl) return;
        if (!bgApi) bgApi = UIKit.get(bgEl, 'dot-field');
        if (!bgApi) return;
        var cards = grid.querySelectorAll('.ui-pricing__card');
        var zones = [];
        /* Купол света вокруг шапки: точки видны даже там, где нет карточек */
        var rw = root.clientWidth, rh = root.clientHeight;
        var head = ctx.$('.ui-pricing__head');
        if (rw && rh) {
          var hy = head ? head.offsetTop + head.offsetHeight * 0.5 : rh * 0.14;
          zones.push({ type: 'dome', x: rw * 0.5, y: hy, r: Math.min(rw * 0.36, 240), strength: 0.85 });
        }
        cards.forEach(function (card, i) {
          if (!card.offsetWidth) return;
          var featured = card.classList.contains('is-featured');
          var box = {
            type: 'box',
            x: card.offsetLeft,
            y: card.offsetTop,
            w: card.offsetWidth,
            h: card.offsetHeight,
            strength: 1,
            mode: featured ? 'fill' : 'corners',
            side: i === 0 ? 'right' : 'left'
          };
          zones.push(box);
        });
        bgApi.setZones(zones);
      }

      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { updateZones(); });
        ro.observe(root);
        ro.observe(grid);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', updateZones);
      }
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { if (document.contains(root)) updateZones(); });
      }

      /* ── API ────────────────────────────────────────────────────────── */
      function setPlans(list) {
        plans = normalizePlans(list);
        if (selected >= plans.length) selected = -1;
        render();
      }

      render();

      return {
        get period() { return period; },
        get selected() { return selected; },
        get plans() { return plans; },
        setPeriod: function (p) {
          var segApi = segEl && UIKit.get(segEl, 'segmented');
          if (segApi) segApi.set(p === 'yearly' ? 'yearly' : 'monthly');
          else applyPeriod(p);
        },
        setPlans: setPlans,
        select: select,
        refreshZones: updateZones
      };
    }
  });
})();

/* ── src/blocks/prompt-bar/prompt-bar.js ─────────────────────── */
/* ui-kit · PromptBar + PlanCard (JS) — реальный ввод, симуляция записи голоса, состояния, план.
   Разметка: <form class="ui-prompt" data-ui-prompt-bar novalidate>… (см. showcase/demos/prompt-bar.js)
   Состояния: idle → recording (кнопка с микрофоном; таймер + волна) → idle/sending.
   Отправка: Enter (без Shift) или кнопка. Событие ui:prompt-bar:submit { text, source } (cancelable).
   Если приложение не отменило submit — поле очищается, состояние sending; приложение обязано
   вызвать api.setBusy(false) (или api.setBusy(true/false)) по завершении обработки.
   События: ui:prompt-bar:statechange { state }, ui:prompt-bar:submit, ui:prompt-bar:recordstart,
            ui:prompt-bar:recordend { text, simulated }, ui:prompt-bar:attach {}, ui:prompt-bar:planshow { title },
            ui:prompt-bar:planhide {}.
   API: value, setValue, focus, setBusy(bool), startRecording, stopRecording, showPlan(opts), hidePlan, state. */
(function () {
  'use strict';

  UIKit.locale.define({
    'prompt-bar.recording': 'Идёт запись. Нажмите ещё раз, чтобы завершить.',
    'prompt-bar.recorded': 'Запись завершена.',
    'prompt-bar.recordEmpty': 'Запись завершена — текст не распознан.',
    'prompt-bar.sent': 'Запрос отправлен, ожидайте ответа.'
  });

  var MAX_INPUT_H = 148;

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  UIKit.define('prompt-bar', {
    selector: '[data-ui-prompt-bar]',
    create: function (root, ctx) {
      var input = ctx.$('[data-prompt-input]');
      var micBtn = ctx.$('[data-prompt-action="mic"]');
      var attachBtn = ctx.$('[data-prompt-action="attach"]');
      var wave = ctx.$('[data-prompt-wave]');
      var recTime = ctx.$('[data-prompt-rec-time]');
      var planEl = ctx.$('[data-prompt-plan]');
      var statusEl = ctx.$('[data-prompt-status]');
      var sendBtn = ctx.$('[data-prompt-send]') || ctx.$('button[type="submit"]');
      if (!input) return {};

      /* Полоски волны записи */
      if (wave && !wave.children.length) {
        for (var i = 0; i < 30; i++) {
          var bar = document.createElement('i');
          bar.style.setProperty('--ui-prompt-i', String(i));
          wave.appendChild(bar);
        }
      }

      var state = 'idle';
      var lastSource = null;
      var recStart = 0;
      var timerCancel = null;
      var planTimer = 0;

      function setState(next) {
        if (next === state) return;
        state = next;
        root.setAttribute('data-state', next);
        if (sendBtn) sendBtn.disabled = next === 'sending';
        input.readOnly = next === 'sending';
        if (micBtn) micBtn.setAttribute('aria-pressed', String(next === 'recording'));
        ctx.emit('statechange', { state: next });
      }

      function autoGrow() {
        /* Высоту задаёт только содержимое: переносящийся placeholder (на узких экранах)
           не должен раздувать пустое поле — иначе бар «прыгает» при вводе текста */
        var ph = input.placeholder;
        input.style.height = 'auto';
        if (ph) input.placeholder = '';
        var h = input.scrollHeight;
        if (ph) input.placeholder = ph;
        if (!h) { input.style.height = ''; return; }
        var clamped = Math.min(h, MAX_INPUT_H);
        input.style.height = clamped + 'px';
        input.style.overflowY = h > MAX_INPUT_H ? 'auto' : 'hidden';
      }

      function announce(text) {
        if (statusEl) statusEl.textContent = text;
      }

      /* ── Запись (симуляция) ─────────────────────────────────────────── */
      function tickTimer() {
        var s = Math.max(0, Math.floor((performance.now() - recStart) / 1000));
        var mm = Math.floor(s / 60);
        var ss = s % 60;
        if (recTime) recTime.textContent = mm + ':' + (ss < 10 ? '0' : '') + ss;
      }
      function startRecording() {
        if (state === 'sending' || state === 'recording') return;
        recStart = performance.now();
        lastSource = 'voice';
        setState('recording');
        announce(UIKit.locale.t('prompt-bar.recording'));
        ctx.emit('recordstart', {});
        if (timerCancel) timerCancel();
        tickTimer();
        timerCancel = ctx.ticker.add(tickTimer);
      }
      function stopRecording() {
        if (state !== 'recording') return;
        if (timerCancel) { timerCancel(); timerCancel = null; }
        var transcript = root.getAttribute('data-transcript') || '';
        var fromSample = false;
        if (!input.value.trim() && transcript) {
          input.value = transcript;
          fromSample = true;
          lastSource = 'voice';
          autoGrow();
        }
        setState('idle');
        var text = input.value.trim();
        if (recTime) recTime.textContent = '0:00';
        announce(text ? UIKit.locale.t('prompt-bar.recorded') : UIKit.locale.t('prompt-bar.recordEmpty'));
        ctx.emit('recordend', { text: text, simulated: fromSample });
        input.focus();
        try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) { /* noop */ }
      }

      /* ── Отправка ───────────────────────────────────────────────────── */
      function submit() {
        if (state === 'sending') return;
        if (state === 'recording') stopRecording();
        var text = input.value.trim();
        if (!text) { input.focus(); return; }
        var source = lastSource || 'text';
        var proceed = ctx.emit('submit', { text: text, source: source }, { cancelable: true });
        if (!proceed) return;
        input.value = '';
        lastSource = null;
        input.style.height = '';
        input.style.overflowY = 'hidden';
        setState('sending');
        announce(UIKit.locale.t('prompt-bar.sent'));
      }

      /* ── План (PlanCard) ────────────────────────────────────────────── */
      function showPlan(opts) {
        opts = opts || {};
        if (!planEl) return;
        if (planTimer) { clearTimeout(planTimer); planTimer = 0; }
        if (!planEl.hasAttribute('aria-live')) planEl.setAttribute('aria-live', 'polite');
        var items = Array.isArray(opts.items) ? opts.items : [];
        var html = '';
        var idx = 0;
        if (opts.eyebrow) {
          html += '<div class="ui-plan-card__eyebrow" style="--ui-plan-i:' + idx + '">' + esc(opts.eyebrow) + '</div>';
          idx++;
        }
        if (opts.title) {
          html += '<div class="ui-plan-card__title" style="--ui-plan-i:' + idx + '">' + esc(opts.title) + '</div>';
          idx++;
        }
        html += '<div class="ui-plan-card__list">' + items.map(function (it) {
          it = it || {};
          var row = '<div class="ui-plan-card__row" style="--ui-plan-i:' + idx + '">';
          if (it.meta) row += '<span class="ui-plan-card__meta">' + esc(it.meta) + '</span>';
          row += '<span class="ui-plan-card__text">' + esc(it.text || it.label || '') + '</span>';
          if (it.note) row += '<span class="ui-plan-card__note">' + esc(it.note) + '</span>';
          row += '</div>';
          idx++;
          return row;
        }).join('') + '</div>';
        planEl.innerHTML = html;
        planEl.hidden = false;
        planEl.setAttribute('data-open', 'false');
        void planEl.offsetWidth;
        ctx.raf(function () { planEl.setAttribute('data-open', 'true'); });
        ctx.emit('planshow', { title: opts.title || '' });
      }
      function hidePlan() {
        if (!planEl || planEl.hidden) return;
        planEl.setAttribute('data-open', 'false');
        if (planTimer) clearTimeout(planTimer);
        planTimer = setTimeout(function () {
          planTimer = 0;
          if (planEl.getAttribute('data-open') !== 'true') planEl.hidden = true;
        }, UIKit.motion.reduced ? 0 : 460);
        ctx.emit('planhide', {});
      }

      /* ── Слушатели ──────────────────────────────────────────────────── */
      ctx.on(root, 'submit', function (e) { e.preventDefault(); submit(); });
      ctx.on(input, 'input', function () { lastSource = null; autoGrow(); });
      ctx.on(input, 'keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          submit();
        }
      });
      if (micBtn) ctx.on(micBtn, 'click', function () {
        if (state === 'recording') stopRecording(); else startRecording();
      });
      if (attachBtn) ctx.on(attachBtn, 'click', function () { ctx.emit('attach', {}); });
      if (sendBtn && sendBtn.getAttribute('type') !== 'submit') ctx.on(sendBtn, 'click', function () { submit(); });

      root.setAttribute('data-state', state);
      autoGrow();
      /* Адаптивность: при смене ширины (поворот экрана, ресайз) и после загрузки шрифтов
         пересчитываем высоту — иначе перенесённый текст остаётся обрезанным */
      if (window.ResizeObserver) {
        var lastW = 0;
        var ro = new ResizeObserver(function () {
          var w = input.clientWidth;
          if (Math.abs(w - lastW) < 0.5) return;
          lastW = w;
          autoGrow();
        });
        ro.observe(input);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', autoGrow);
      }
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { if (document.contains(root)) autoGrow(); });
      }

      ctx.own(function () {
        if (timerCancel) timerCancel();
        if (planTimer) clearTimeout(planTimer);
        input.style.height = '';
        input.style.overflowY = '';
        input.readOnly = false;
      });

      return {
        get value() { return input.value; },
        get state() { return state; },
        setValue: function (text) {
          input.value = text === null || text === undefined ? '' : String(text);
          lastSource = null;
          autoGrow();
        },
        focus: function () { input.focus(); },
        setBusy: function (busy) {
          if (busy) {
            if (state === 'recording') stopRecording();
            setState('sending');
          } else if (state === 'sending') {
            setState('idle');
          }
        },
        startRecording: startRecording,
        stopRecording: stopRecording,
        showPlan: showPlan,
        hidePlan: hidePlan
      };
    }
  });
})();

/* ── src/blocks/sidebar/sidebar.js ───────────────────────────── */
/* ui-kit · Sidebar (JS) — off-canvas на мобильных: backdrop, focus trap, scroll lock, Esc.
   Разметка: <aside class="ui-sidebar" data-ui-sidebar> с id (например app-sidebar) … [data-sidebar-close] … </aside>
   Переключатель: <button data-sidebar-toggle="app-sidebar">…</button> (значение = id сайдбара).
   API: UIKit.get(el, 'sidebar') → { open(), close(), toggle(), isOpen }. События: ui:sidebar:open {}, ui:sidebar:close {}. */
(function () {
  'use strict';

  UIKit.define('sidebar', {
    selector: '[data-ui-sidebar]',
    create: function (root, ctx) {
      var mq = window.matchMedia ? window.matchMedia('(max-width: 900px)') : { matches: false };
      var rootId = root.getAttribute('id');
      var backdrop = document.createElement('div');
      backdrop.className = 'ui-sidebar__backdrop';
      backdrop.setAttribute('aria-hidden', 'true');
      document.body.appendChild(backdrop);

      var open = false, releaseTrap = null, releaseInert = null, locked = false, opener = null;

      function lockMobile() {
        if (locked) return;
        UIKit.overlays.lockScroll();
        locked = true;
        releaseInert = UIKit.overlays.inertBackground(root);
        releaseTrap = UIKit.overlays.trapFocus(root, { returnTo: opener, initial: function () { return root.querySelector('[aria-current="page"]') || root; } });
      }
      function unlockMobile(restoreFocus) {
        if (releaseInert) { releaseInert(); releaseInert = null; }
        if (releaseTrap) { releaseTrap(restoreFocus !== false); releaseTrap = null; }
        if (locked) { UIKit.overlays.unlockScroll(); locked = false; }
      }

      function openFn(trigger) {
        if (open) return;
        opener = trigger || document.activeElement;
        open = true;
        root.setAttribute('data-open', 'true');
        if (mq.matches) {
          backdrop.setAttribute('data-open', 'true');
          lockMobile();
        }
        ctx.emit('open', {});
      }
      function closeFn(restoreFocus) {
        if (!open) return;
        open = false;
        root.removeAttribute('data-open');
        backdrop.removeAttribute('data-open');
        unlockMobile(restoreFocus);
        ctx.emit('close', {});
      }

      ctx.on(root, 'click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-sidebar-close]') : null;
        if (t && root.contains(t)) { closeFn(true); return; }
        var a = e.target && e.target.closest ? e.target.closest('a.ui-sidebar__link, button.ui-sidebar__link') : null;
        if (a && root.contains(a) && mq.matches && open) closeFn(false);
      });
      ctx.on(backdrop, 'click', function () { if (open) closeFn(false); });
      ctx.on(document, 'keydown', function (e) {
        if (open && mq.matches && e.key === 'Escape' && !e.defaultPrevented) {
          e.preventDefault();
          closeFn(true);
        }
      });
      if (rootId) {
        ctx.on(document, 'click', function (e) {
          var t = e.target && e.target.closest ? e.target.closest('[data-sidebar-toggle]') : null;
          if (!t || t.getAttribute('data-sidebar-toggle') !== rootId) return;
          e.preventDefault();
          if (open) closeFn(true); else openFn(t);
        });
      }
      ctx.on(mq, 'change', function () {
        if (!mq.matches && open) closeFn(false);
        else if (mq.matches && open && !locked) {
          backdrop.setAttribute('data-open', 'true');
          lockMobile();
        }
      });

      ctx.own(function () {
        unlockMobile(false);
        backdrop.remove();
      });

      return {
        open: function () { openFn(document.activeElement); },
        close: function () { closeFn(false); },
        toggle: function () { if (open) closeFn(false); else openFn(document.activeElement); },
        get isOpen() { return open; }
      };
    }
  });
})();

/* ── src/blocks/toast/toast.js ───────────────────────────────── */
/* ui-kit · Toast (JS) — всплывающие уведомления: глобальный UIKit.toast + декларативные триггеры.
   UIKit.toast.show({ tone, title, text, duration, action }) → { el, close() }; UIKit.toast.closeAll(tone?)
   Тоны: neutral (по умолчанию) · info · success · warning · danger. duration: 4200ms, 0 — не закрывать само.
   Триггер: <button data-ui-toast data-tone="success" data-title="Сохранено" data-text="…" data-duration="4000" data-action="Отменить">.
   Тост: role="status" (danger → role="alert"), авто-скрытие с паузой на hover/focus, полоса прогресса.
   События (всплывают): ui:toast:show { tone, title, text }, ui:toast:close { reason, tone }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'toast.region': 'Уведомления',
    'toast.close': 'Закрыть уведомление'
  });

  var REGION = null;
  var CLOSE_MS = 240;
  var TONES = ['neutral', 'info', 'success', 'warning', 'danger'];
  var ICONS = {
    neutral: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/></svg>',
    success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 2.5 20h19L12 4zM12 10v4M12 17h.01"/></svg>',
    danger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/></svg>'
  };

  function region() {
    if (REGION && REGION.isConnected) return REGION;
    REGION = document.createElement('div');
    REGION.className = 'ui-toast-region';
    REGION.setAttribute('role', 'region');
    REGION.setAttribute('aria-label', UIKit.locale.t('toast.region'));
    document.body.appendChild(REGION);
    return REGION;
  }

  function show(opts) {
    if (typeof opts === 'string') opts = { title: opts };
    opts = opts || {};
    var tone = TONES.indexOf(opts.tone) !== -1 ? opts.tone : 'neutral';
    var title = opts.title ? String(opts.title) : '';
    var text = opts.text ? String(opts.text) : '';
    var duration = opts.duration === undefined ? 4200 : Number(opts.duration);
    if (isNaN(duration) || duration < 0) duration = 4200;
    var action = opts.action && opts.action.label ? opts.action : null;
    var reduced = UIKit.motion.reduced;

    var el = document.createElement('div');
    el.className = 'ui-toast';
    el.setAttribute('data-tone', tone);
    el.setAttribute('data-open', 'false');
    el.setAttribute('role', tone === 'danger' ? 'alert' : 'status');

    var icon = document.createElement('span');
    icon.className = 'ui-toast__icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = ICONS[tone] || ICONS.neutral;
    el.appendChild(icon);

    var body = document.createElement('div');
    body.className = 'ui-toast__body';
    if (title) {
      var t = document.createElement('div');
      t.className = 'ui-toast__title';
      t.textContent = title;
      body.appendChild(t);
    }
    if (text) {
      var x = document.createElement('div');
      x.className = 'ui-toast__text';
      x.textContent = text;
      body.appendChild(x);
    }
    el.appendChild(body);

    if (action) {
      var act = document.createElement(action.href ? 'a' : 'button');
      if (action.href) act.setAttribute('href', action.href);
      else act.setAttribute('type', 'button');
      act.className = 'ui-toast__action';
      act.textContent = action.label;
      UIKit.on(act, 'click', function (e) {
        if (typeof action.onClick === 'function') action.onClick(e);
        if (!action.href) e.preventDefault();
        if (action.keepOpen !== true) close('action');
      });
      el.appendChild(act);
    }

    var xBtn = document.createElement('button');
    xBtn.setAttribute('type', 'button');
    xBtn.className = 'ui-toast__close';
    xBtn.setAttribute('aria-label', UIKit.locale.t('toast.close'));
    xBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    el.appendChild(xBtn);

    if (duration > 0) {
      el.style.setProperty('--ui-toast-dur', duration + 'ms');
      var bar = document.createElement('span');
      bar.className = 'ui-toast__bar';
      bar.setAttribute('aria-hidden', 'true');
      el.appendChild(bar);
    }

    var closed = false, timer = 0, remaining = duration, startedAt = 0;
    function arm(ms) {
      if (closed || ms <= 0) return;
      startedAt = performance.now();
      timer = setTimeout(function () { close('timeout'); }, ms);
    }
    function pause() {
      if (!timer) return;
      clearTimeout(timer);
      timer = 0;
      remaining -= performance.now() - startedAt;
    }
    function resume() {
      if (closed || timer || remaining <= 0) return;
      arm(remaining);
    }
    function close(reason) {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      timer = 0;
      el.setAttribute('data-open', 'false');
      UIKit.emit(el, 'ui:toast:close', { reason: reason || 'api', tone: tone });
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
        if (REGION && !REGION.children.length) { REGION.remove(); REGION = null; }
      }, reduced ? 0 : CLOSE_MS);
    }
    el.__toastClose = close;

    UIKit.on(xBtn, 'click', function () { close('close'); });
    UIKit.on(el, 'pointerenter', pause);
    UIKit.on(el, 'pointerleave', resume);
    UIKit.on(el, 'focusin', pause);
    UIKit.on(el, 'focusout', function (e) { if (!el.contains(e.relatedTarget)) resume(); });

    region().appendChild(el);
    if (duration > 0) arm(duration);
    UIKit.raf(function () { if (!closed) el.setAttribute('data-open', 'true'); });
    UIKit.emit(el, 'ui:toast:show', { tone: tone, title: title, text: text });
    return {
      el: el,
      close: function () { close('api'); }
    };
  }

  function closeAll(tone) {
    if (!REGION) return;
    Array.prototype.slice.call(REGION.children).forEach(function (c) {
      if (tone && c.getAttribute('data-tone') !== tone) return;
      if (typeof c.__toastClose === 'function') c.__toastClose('closeall');
    });
  }

  UIKit.toast = { show: show, closeAll: closeAll };

  UIKit.define('toast', {
    selector: '[data-ui-toast]',
    create: function (root, ctx) {
      function ask(extra) {
        var o = Object.assign({}, extra || {});
        if (o.tone === undefined) o.tone = root.getAttribute('data-tone') || 'neutral';
        if (o.title === undefined) o.title = root.getAttribute('data-title') || '';
        if (o.text === undefined) o.text = root.getAttribute('data-text') || '';
        if (o.duration === undefined && root.hasAttribute('data-duration')) o.duration = parseFloat(root.getAttribute('data-duration'));
        if (o.action === undefined && root.getAttribute('data-action')) o.action = { label: root.getAttribute('data-action') };
        return show(o);
      }
      ctx.on(root, 'click', function (e) {
        if (root.tagName === 'A') e.preventDefault();
        ask();
      });
      return { show: ask };
    }
  });
})();

/* ── src/blocks/tooltip/tooltip.js ───────────────────────────── */
/* ui-kit · Tooltip (JS) — всплывающая подсказка на триггере [data-ui-tooltip].
   Атрибуты: data-ui-tooltip (текст; псевдоним data-tooltip), data-tooltip-side (top|bottom|left|right, по умолчанию top),
             data-tooltip-delay (ms при наведении; при фокусе с клавиатуры — сразу).
   Слой .ui-tooltip (role="tooltip", динамический id + aria-describedby на триггере) живёт в body.
   События: ui:tooltip:show {}, ui:tooltip:hide {}. API: UIKit.get(el, 'tooltip') → { show(), hide(), isOpen }. */
(function () {
  'use strict';

  UIKit.define('tooltip', {
    selector: '[data-ui-tooltip]',
    create: function (root, ctx) {
      var text = root.getAttribute('data-ui-tooltip') || root.getAttribute('data-tooltip') || '';
      if (!text) return {};
      var side = root.getAttribute('data-tooltip-side') || 'top';
      var delay = parseFloat(root.getAttribute('data-tooltip-delay') || '260');
      if (isNaN(delay) || delay < 0) delay = 260;

      var tip = document.createElement('div');
      tip.className = 'ui-tooltip';
      tip.setAttribute('role', 'tooltip');
      tip.setAttribute('data-side', side);
      tip.setAttribute('data-open', 'false');
      tip.hidden = true;
      tip.textContent = text;
      tip.setAttribute('id', ctx.uid('tip'));
      document.body.appendChild(tip);
      var tipId = tip.getAttribute('id');
      var prevDescribed = root.getAttribute('aria-describedby') || '';
      root.setAttribute('aria-describedby', (prevDescribed ? prevDescribed + ' ' : '') + tipId);

      var open = false, showTimer = 0, hideTimer = 0;

      function place() {
        UIKit.overlays.place(tip, root, { side: side, align: 'center', gap: 8 });
      }
      function showNow() {
        showTimer = 0;
        if (open) return;
        open = true;
        tip.hidden = false;
        place();
        ctx.raf(function () { if (open) tip.setAttribute('data-open', 'true'); });
        ctx.emit('show', {});
      }
      function show(immediate) {
        clearTimeout(hideTimer);
        hideTimer = 0;
        if (open) return;
        if (immediate || UIKit.motion.reduced) { showNow(); return; }
        if (!showTimer) showTimer = setTimeout(showNow, delay);
      }
      function hide() {
        if (showTimer) { clearTimeout(showTimer); showTimer = 0; }
        if (!open) return;
        open = false;
        tip.setAttribute('data-open', 'false');
        hideTimer = setTimeout(function () {
          hideTimer = 0;
          if (!open) tip.hidden = true;
        }, UIKit.motion.reduced ? 0 : 170);
        ctx.emit('hide', {});
      }

      ctx.on(root, 'pointerenter', function (e) { if (e.pointerType !== 'touch') show(false); });
      ctx.on(root, 'pointerleave', hide);
      ctx.on(root, 'pointerdown', hide);
      ctx.on(root, 'focusin', function () { show(true); });
      ctx.on(root, 'focusout', hide);
      ctx.on(document, 'keydown', function (e) { if (e.key === 'Escape' && open) hide(); });
      ctx.on(window, 'scroll', function () { if (open) place(); }, true);
      ctx.on(window, 'resize', function () { if (open) place(); });

      ctx.own(function () {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
        if (prevDescribed) root.setAttribute('aria-describedby', prevDescribed);
        else root.removeAttribute('aria-describedby');
        tip.remove();
      });

      return {
        show: function () { show(true); },
        hide: hide,
        get isOpen() { return open; }
      };
    }
  });
})();
