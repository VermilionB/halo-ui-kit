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
