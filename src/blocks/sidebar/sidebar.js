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
