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
