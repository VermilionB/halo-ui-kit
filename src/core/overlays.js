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
