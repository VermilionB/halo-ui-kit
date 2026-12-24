/* ui-kit · showcase/showcase.js — роутер витрины (hash-based), навигация, тема/акцент, копирование кода. */
(function () {
  'use strict';

  var manifest = window.UIKIT_MANIFEST || { groups: [] };
  var demos = (window.UIKIT_DEMOS = window.UIKIT_DEMOS || {});
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  var navEl = $('#sc-nav');
  var pageEl = $('#sc-page');
  var crumbsEl = $('#sc-crumbs');
  var mainEl = $('#sc-main');
  var sidebar = $('#sc-sidebar');
  var backdrop = $('#sc-backdrop');
  var burger = $('#sc-burger');
  var searchInput = $('#sc-search');
  var searchClear = $('#sc-search-clear');
  var searchKbd = $('#sc-search-kbd');
  var searchStatus = $('#sc-search-status');

  var items = [];
  manifest.groups.forEach(function (g) {
    (g.items || []).forEach(function (it) { items.push(Object.assign({ group: g }, it)); });
  });
  var byId = {};
  items.forEach(function (it) { byId[it.id] = it; });

  /* ── Публичные хелперы для демо ─────────────────────────────────────── */
  var cleanups = [];
  window.SC = {
    esc: esc,
    onCleanup: function (fn) { if (typeof fn === 'function') cleanups.push(fn); },
    /* Пример: живое превью + блок кода с кнопкой «Скопировать» */
    example: function (previewHtml, code, opts) {
      opts = opts || {};
      var cls = 'sc-example__preview' + (opts.dots ? ' is-dots' : '') + (opts.col ? ' is-col' : '');
      return '<div class="sc-example">' +
        (previewHtml ? '<div class="' + cls + '">' + previewHtml + '</div>' : '') +
        '<div class="sc-example__bar"><pre class="sc-example__code" tabindex="0"><code>' + esc(code) + '</code></pre>' +
        '<button type="button" class="ui-btn sc-copy" data-variant="secondary" data-size="sm" data-copy>Скопировать</button></div></div>';
    },
    /* Секция страницы: заголовок, описание, тело (тело можно не передавать) */
    section: function (title, desc, body) {
      return '<section class="sc-sec"><h2 class="sc-sec__title">' + esc(title) + '</h2>' +
        (desc ? '<p class="sc-sec__desc">' + desc + '</p>' : '') +
        '<div class="sc-sec__body">' + (body === undefined || body === null ? '' : body) + '</div></section>';
    },
    /* Значение CSS-токена через пробный элемент (для демо движения и т.п.) */
    tokenValue: function (cssProp, token) {
      var p = document.createElement('span');
      p.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;';
      p.style[cssProp] = 'var(' + token + ')';
      document.body.appendChild(p);
      var v = getComputedStyle(p)[cssProp];
      p.remove();
      return v;
    }
  };

  /* ── Набор иконок для примеров (24×24, stroke 1.8, currentColor) ────── */
  var ICONS = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    'arrow-left': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    'arrow-up-right': '<path d="M7 17 17 7M7 7h10v10"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    heart: '<path d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10z"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7zM10 20a2 2 0 0 0 4 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 8l9 6 9-6"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    sparkles: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    alert: '<path d="M12 4 2.5 20h19L12 4zM12 10v4M12 17h.01"/>',
    chart: '<path d="M4 19h16M7 16v-4M12 16V7M17 16v-7"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1" fill="currentColor" stroke="none"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h10"/>'
  };
  SC.icon = function (name, cls) {
    return '<svg class="ui-icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  };
  SC.iconPath = ICONS;

  /* ── Навигация и поиск по компонентам ──────────────────────────────── */
  /* Нормализация и совпадение — чистые функции кита (UIKit.util.normalizeSearch / matchesQuery, тесты в tests/pure.test.mjs) */
  function normSearch(s) { return UIKit.util.normalizeSearch(s); }
  function matchesQuery(hay, q) { return UIKit.util.matchesQuery(hay, q); }
  function buildNav() {
    navEl.innerHTML = manifest.groups.map(function (g) {
      return '<div class="sc-nav__group" data-group="' + esc(g.id) + '"><div class="sc-nav__title">' + esc(g.title) + '</div><ul>' +
        (g.items || []).map(function (it) {
          var ready = it.status === 'ready';
          var chip = ready
            ? '<span class="sc-nav__dot" aria-hidden="true"></span>'
            : '<span class="sc-nav__w" title="Запланировано: волна ' + (it.wave || '—') + '">в' + (it.wave || '•') + '</span>';
          var hay = normSearch([it.title, it.id, it.summary || '', g.title].join(' '));
          return '<li data-search="' + esc(hay) + '"><a class="sc-nav__link' + (ready ? '' : ' is-planned') + '" href="#/' + it.id + '" data-id="' + it.id + '">' +
            '<span class="sc-nav__label">' + esc(it.title) + '</span>' + chip + '</a></li>';
        }).join('') + '</ul></div>';
    }).join('') +
      '<div class="sc-nav__empty" data-sc-empty hidden><b>Ничего не найдено</b><small>Попробуйте «кнопка», «таблица» или «чат»</small></div>';
    applyFilter();
  }
  function applyFilter() {
    if (!searchInput || !navEl) return;
    var q = normSearch(searchInput.value);
    var total = 0;
    Array.prototype.forEach.call(navEl.querySelectorAll('.sc-nav__group'), function (g) {
      var shown = 0;
      Array.prototype.forEach.call(g.querySelectorAll('li'), function (li) {
        var hit = matchesQuery(li.getAttribute('data-search') || '', q);
        li.hidden = !hit;
        if (hit) shown++;
      });
      g.hidden = shown === 0;
      total += shown;
    });
    var empty = navEl.querySelector('[data-sc-empty]');
    if (empty) empty.hidden = total > 0;
    if (searchClear) searchClear.hidden = !q;
    if (searchKbd) searchKbd.hidden = !!q;
    if (searchStatus) searchStatus.textContent = q ? (total ? 'Найдено: ' + total : 'Ничего не найдено') : '';
  }
  function clearSearch(focus) {
    if (!searchInput) return;
    searchInput.value = '';
    applyFilter();
    if (focus) searchInput.focus();
  }
  function firstVisibleLink() {
    return navEl ? navEl.querySelector('.sc-nav__group:not([hidden]) li:not([hidden]) .sc-nav__link') : null;
  }
  if (searchInput) {
    searchInput.addEventListener('input', applyFilter);
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') {
        e.preventDefault();
        if (searchInput.value) clearSearch(true); else searchInput.blur();
      } else if (e.key === 'ArrowDown' || e.key === 'Enter') {
        var first = firstVisibleLink();
        if (first) { e.preventDefault(); first.focus(); }
      }
    });
  }
  if (searchClear) {
    searchClear.addEventListener('click', function () { clearSearch(true); });
  }
  var brandLink = $('.sc-brand');
  if (brandLink) brandLink.addEventListener('click', function () { clearSearch(false); });

  /* ── Тема и акцент ──────────────────────────────────────────────────── */
  function syncControls() {
    var theme = UIKit.theme.get();
    var accent = UIKit.accent.get();
    $$('[data-theme-value]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-value') === theme));
    });
    $$('[data-accent-value]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-accent-value') === accent));
    });
  }
  $$('[data-theme-value]').forEach(function (b) {
    b.addEventListener('click', function () { UIKit.theme.set(b.getAttribute('data-theme-value')); });
  });
  $$('[data-accent-value]').forEach(function (b) {
    b.addEventListener('click', function () { UIKit.accent.set(b.getAttribute('data-accent-value')); });
  });
  document.addEventListener('ui:themechange', syncControls);

  /* ── Мобильное меню ─────────────────────────────────────────────────── */
  function setMenu(open) {
    sidebar.classList.toggle('is-open', open);
    backdrop.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }
  burger.addEventListener('click', function () { setMenu(!sidebar.classList.contains('is-open')); });
  backdrop.addEventListener('click', function () { setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sidebar.classList.contains('is-open')) {
      setMenu(false);
      burger.focus();
    }
  });
  /* «/» — быстрый фокус в поиск по компонентам (когда пользователь не печатает в поле) */
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || !searchInput) return;
    var t = e.target;
    var tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    e.preventDefault();
    if (sidebar && window.innerWidth <= 1023 && !sidebar.classList.contains('is-open')) setMenu(true);
    searchInput.focus();
    searchInput.select();
  });

  /* ── Копирование кода ───────────────────────────────────────────────── */
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-copy]') : null;
    if (!btn) return;
    var box = btn.closest('.sc-example');
    var codeEl = box ? box.querySelector('.sc-example__code') : null;
    if (!codeEl) return;
    var text = codeEl.textContent;
    var label = btn.textContent;
    function done(ok) {
      btn.textContent = ok ? 'Скопировано ✓' : 'Не удалось';
      btn.classList.toggle('is-done', !!ok);
      setTimeout(function () { btn.textContent = label; btn.classList.remove('is-done'); }, 1600);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(legacyCopy(text)); });
    } else {
      done(legacyCopy(text));
    }
  });

  /* ── Ленивая загрузка демо: при первом заходе на страницу подключаем showcase/demos/<id>.js ── */
  var demoWaiters = {};
  var demoFailed = {};
  function loadDemo(id, cb) {
    if (typeof demos[id] === 'function') { cb(true); return; }
    if (demoFailed[id]) { cb(false); return; }
    if (demoWaiters[id]) { demoWaiters[id].push(cb); return; }
    demoWaiters[id] = [cb];
    var s = document.createElement('script');
    s.src = 'demos/' + id + '.js';
    s.async = true;
    function done(okLoad) {
      if (!okLoad) demoFailed[id] = true;
      var list = demoWaiters[id] || [];
      delete demoWaiters[id];
      list.forEach(function (fn) { try { fn(okLoad); } catch (e) { console.error(e); } });
    }
    s.onload = function () { done(typeof demos[id] === 'function'); };
    s.onerror = function () { done(false); };
    document.head.appendChild(s);
  }

  /* ── Роутер ─────────────────────────────────────────────────────────── */
  function currentId() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return byId[h] ? h : 'intro';
  }

  function render() {
    var id = currentId();
    var it = byId[id];

    cleanups.splice(0).forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
    setMenu(false);

    $$('.sc-nav__link').forEach(function (a) {
      if (a.getAttribute('data-id') === id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    crumbsEl.innerHTML = '<span>' + esc(it.group.title) + '</span><i aria-hidden="true">/</i><b>' + esc(it.title) + '</b>';
    document.title = it.title + ' · ui-kit';

    pageEl.innerHTML = '';
    var head = document.createElement('header');
    head.className = 'sc-page-head';
    head.innerHTML =
      '<div class="ui-text-overline ui-text-accent">' + esc(it.group.title) + '</div>' +
      '<h1 class="ui-text-h1">' + esc(it.title) + '</h1>' +
      (it.summary ? '<p class="ui-text-lead">' + esc(it.summary) + '</p>' : '');
    pageEl.appendChild(head);

    var body = document.createElement('div');
    body.className = 'sc-page-body';
    pageEl.appendChild(body);

    var fn = demos[id];
    if (it.status === 'ready' && typeof fn !== 'function') {
      if (!demoFailed[id]) {
        body.innerHTML = '<div class="sc-placeholder"><p class="ui-text-muted">Загрузка…</p></div>';
        loadDemo(id, function () { if (currentId() === id) render(); });
      } else {
        body.innerHTML = '<div class="sc-placeholder"><h2 class="ui-text-h3">Не удалось загрузить демо</h2><p class="ui-text-muted">Проверьте наличие showcase/demos/' + esc(id) + '.js</p></div>';
      }
    } else if (it.status === 'ready' && typeof fn === 'function') {
      try { fn(body, it); }
      catch (e) {
        console.error('[showcase] демо «' + id + '»:', e);
        body.innerHTML = '<div class="sc-placeholder"><h2 class="ui-text-h3">Ошибка демо</h2><p class="ui-text-muted">' + esc(e.message) + '</p></div>';
      }
    } else if (it.status === 'planned') {
      body.innerHTML =
        '<div class="sc-placeholder">' +
          '<div class="sc-placeholder__badge">Волна ' + (it.wave || '—') + '</div>' +
          '<h2 class="ui-text-h3">Компонент запланирован</h2>' +
          '<p class="ui-text-muted">' + esc(it.summary || '') + '</p>' +
          '<p class="ui-text-body-sm ui-text-dim">Появится в витрине после реализации соответствующей волны SPEC.</p>' +
          '<a class="ui-btn" data-variant="secondary" href="#/intro">← К обзору</a>' +
        '</div>';
    } else {
      body.innerHTML = '<div class="sc-placeholder"><h2 class="ui-text-h3">Страница не готова</h2></div>';
    }

    window.scrollTo(0, 0);
    mainEl.focus({ preventScroll: true });
  }

  buildNav();
  syncControls();
  if (!location.hash) history.replaceState(null, '', '#/intro');
  window.addEventListener('hashchange', render);
  /* Первый рендер — после boot ядра (DOMContentLoaded), чтобы авто-монтирование
     компонентов из демо-разметки сработало до первых rAF-колбэков демо. */
  UIKit.ready(render);
})();
