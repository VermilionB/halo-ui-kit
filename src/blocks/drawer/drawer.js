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
