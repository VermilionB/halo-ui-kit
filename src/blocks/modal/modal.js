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
