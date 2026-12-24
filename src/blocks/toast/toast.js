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
