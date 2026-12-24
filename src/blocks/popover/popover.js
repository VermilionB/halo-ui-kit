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
