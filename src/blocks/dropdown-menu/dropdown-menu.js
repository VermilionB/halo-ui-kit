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
