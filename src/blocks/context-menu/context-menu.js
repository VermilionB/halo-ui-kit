/* ui-kit · ContextMenu (JS) — меню по правому клику/Shift+F10: портал в body, позиция у курсора, roving focus.
   Разметка: <div class="ui-context-menu" data-ui-context-menu>
                <div class="ui-context-menu__area" tabindex="0">…</div>
                <div class="ui-context-menu__menu" data-context-menu role="menu" aria-label="…" hidden>
                  <button type="button" class="ui-context-menu__item" role="menuitem" data-value="open"><span class="ui-context-menu__item-label">Открыть</span><span class="ui-context-menu__hint">↵</span></button>
                  …
                </div>
              </div>
   Клавиатура: контекстная клавиша / Shift+F10 — открыть; ↑/↓/Home/End + typeahead; Enter/Space — выбрать; Esc/Tab — закрыть.
   События: ui:context-menu:open { x, y }, ui:context-menu:select { index, value, label }, ui:context-menu:close { reason }.
   API: UIKit.get(el, 'context-menu') → { open(x, y), close(), isOpen }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'context-menu.label': 'Контекстное меню'
  });

  var ITEM = '.ui-context-menu__item';

  UIKit.define('context-menu', {
    selector: '[data-ui-context-menu]',
    create: function (root, ctx) {
      var area = ctx.$('.ui-context-menu__area') || root;
      var menu = ctx.$('.ui-context-menu__menu') || ctx.$('[data-context-menu]');
      if (!menu) return {};
      if (area === root && !root.hasAttribute('tabindex')) root.setAttribute('tabindex', '0');
      if (!area.classList.contains('ui-context-menu__area') && area !== root) area.classList.add('ui-context-menu__area');
      if (!menu.classList.contains('ui-context-menu__menu')) menu.classList.add('ui-context-menu__menu');
      menu.setAttribute('role', 'menu');
      if (!menu.hasAttribute('aria-label') && !menu.hasAttribute('aria-labelledby')) menu.setAttribute('aria-label', UIKit.locale.t('context-menu.label'));
      if (!menu.hasAttribute('tabindex')) menu.setAttribute('tabindex', '-1');

      var home = menu.parentNode;
      var open = false;
      var hideTimer = 0;
      var opener = null;
      var buffer = '';
      var bufferTimer = 0;

      function allItems() { return Array.prototype.slice.call(menu.querySelectorAll(ITEM)); }
      function isDisabled(it) { return !!it.disabled || it.getAttribute('aria-disabled') === 'true'; }
      function enabledItems() { return allItems().filter(function (it) { return !isDisabled(it); }); }
      function focusEl(el) {
        if (!el) return;
        try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) { /* noop */ } }
      }
      function clearActive() {
        allItems().forEach(function (it) { it.classList.remove('is-active'); });
      }
      function setActiveItem(item) {
        clearActive();
        if (item) item.classList.add('is-active');
        focusEl(item);
      }
      function focusIndex(list, idx) {
        if (!list.length) return;
        var at = ((idx % list.length) + list.length) % list.length;
        setActiveItem(list[at]);
      }
      function moveFocus(dir) {
        var list = enabledItems();
        if (!list.length) return;
        var cur = list.indexOf(document.activeElement);
        focusIndex(list, cur === -1 ? (dir > 0 ? 0 : list.length - 1) : cur + dir);
      }
      function itemLabel(it) {
        var lab = it.querySelector('.ui-context-menu__item-label');
        if (lab) return (lab.textContent || '').replace(/\s+/g, ' ').trim();
        var hint = it.querySelector('.ui-context-menu__hint');
        var text = it.textContent || '';
        if (hint && hint.textContent) text = text.replace(hint.textContent, ' ');
        return text.replace(/\s+/g, ' ').trim();
      }
      function mirrorScope() {
        ['data-ui-theme', 'data-ui-accent'].forEach(function (attr) {
          var holder = root.closest('[' + attr + ']');
          if (holder) menu.setAttribute(attr, holder.getAttribute(attr));
          else menu.removeAttribute(attr);
        });
        /* Портал в body: направление письма берём у области, к которой относится меню */
        var dir = getComputedStyle(area || root).direction === 'rtl' ? 'rtl' : 'ltr';
        menu.setAttribute('dir', dir);
      }
      function position(x, y) {
        menu.style.left = '0px';
        menu.style.right = 'auto';
        menu.style.top = '0px';
        menu.style.bottom = 'auto';
        var w = menu.offsetWidth;
        var h = menu.offsetHeight;
        var vw = window.innerWidth;
        var vh = window.innerHeight;
        var pad = 8;
        var rtl = menu.getAttribute('dir') === 'rtl';
        /* RTL: правый край меню (inline-start) у точки вызова, меню раскрывается влево */
        var rawLeft = rtl ? x - w : x;
        var left = Math.max(pad, Math.min(rawLeft, vw - w - pad));
        var top = Math.max(pad, Math.min(y, vh - h - pad));
        menu.style.left = Math.round(left) + 'px';
        menu.style.top = Math.round(top) + 'px';
      }
      function openFn(x, y, source) {
        clearTimeout(hideTimer);
        opener = source && source.focus ? source : document.activeElement;
        open = true;
        root.setAttribute('data-open', 'true');
        mirrorScope();
        if (menu.parentNode !== document.body) document.body.appendChild(menu);
        menu.hidden = false;
        menu.setAttribute('data-open', 'false');
        position(x, y);
        clearActive();
        var list = enabledItems();
        if (list.length) setActiveItem(list[0]);
        else focusEl(menu);
        ctx.raf(function () { if (open) menu.setAttribute('data-open', 'true'); });
        ctx.emit('open', { x: x, y: y });
      }
      function closeFn(reason, restoreFocus) {
        if (!open) return;
        open = false;
        clearTimeout(bufferTimer);
        buffer = '';
        root.removeAttribute('data-open');
        menu.setAttribute('data-open', 'false');
        clearActive();
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () {
          hideTimer = 0;
          if (open) return;
          menu.hidden = true;
          if (home && menu.parentNode === document.body) home.appendChild(menu);
        }, UIKit.motion.reduced ? 0 : 160);
        if (restoreFocus && opener && opener.focus) {
          try { opener.focus({ preventScroll: true }); } catch (e) { try { opener.focus(); } catch (e2) { /* noop */ } }
        }
        ctx.emit('close', { reason: reason || 'api' });
      }
      function openFromPoint(x, y, source) {
        if (open) closeFn('reopen', false);
        openFn(x, y, source);
      }
      function openFromElement(el) {
        var r = (el || area).getBoundingClientRect();
        openFromPoint(r.left + 8, r.top + 8, el || area);
      }

      /* Правая кнопка мыши */
      ctx.on(root, 'contextmenu', function (e) {
        if (menu.contains(e.target)) return;
        e.preventDefault();
        var source = e.target && e.target.closest ? (e.target.closest('[tabindex],button,a,input,textarea,select') || area) : area;
        openFromPoint(e.clientX, e.clientY, source);
      });
      /* Клавиатура на области/корне */
      ctx.on(root, 'keydown', function (e) {
        if (menu.contains(e.target)) return;
        var isKey = e.key === 'ContextMenu' || (e.shiftKey && (e.key === 'F10' || e.code === 'F10'));
        if (!isKey) return;
        e.preventDefault();
        openFromElement(e.target && e.target !== root ? e.target : area);
      });

      /* Клавиатура внутри меню */
      ctx.on(menu, 'keydown', function (e) {
        var k = e.key;
        if (k === 'ArrowDown') { e.preventDefault(); moveFocus(1); return; }
        if (k === 'ArrowUp') { e.preventDefault(); moveFocus(-1); return; }
        if (k === 'Home') { e.preventDefault(); focusIndex(enabledItems(), 0); return; }
        if (k === 'End') { e.preventDefault(); focusIndex(enabledItems(), -1); return; }
        if (k === 'Escape' || k === 'Esc') { e.preventDefault(); e.stopPropagation(); closeFn('escape', true); return; }
        if (k === 'Tab') { e.preventDefault(); closeFn('tab', true); return; }
        if (k === 'Enter' || k === ' ') {
          var cur = document.activeElement && document.activeElement.closest ? document.activeElement.closest(ITEM) : null;
          if (cur && menu.contains(cur) && !isDisabled(cur)) {
            e.preventDefault();
            selectItem(cur);
          }
          return;
        }
        if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          buffer += k.toLowerCase().replace(/\u0451/g, '\u0435');
          clearTimeout(bufferTimer);
          bufferTimer = setTimeout(function () { buffer = ''; }, 500);
          var list = enabledItems();
          if (!list.length) return;
          e.preventDefault();
          var idx = list.indexOf(document.activeElement);
          for (var step = 1; step <= list.length; step++) {
            var cand = list[(idx + step + list.length) % list.length];
            var text = itemLabel(cand).toLowerCase().replace(/\u0451/g, '\u0435');
            if (text.indexOf(buffer) === 0) { setActiveItem(cand); break; }
          }
        }
      });

      function selectItem(item) {
        if (!item || isDisabled(item)) return;
        var items = allItems();
        var index = items.indexOf(item);
        var label = itemLabel(item);
        var value = item.getAttribute('data-value') || label;
        closeFn('select', true);
        ctx.emit('select', { index: index, value: value, label: label });
      }

      ctx.on(menu, 'click', function (e) {
        var item = e.target && e.target.closest ? e.target.closest(ITEM) : null;
        if (!item || !menu.contains(item) || isDisabled(item)) return;
        selectItem(item);
      });
      ctx.on(menu, 'pointermove', function (e) {
        var item = e.target && e.target.closest ? e.target.closest(ITEM) : null;
        if (!item || !menu.contains(item) || isDisabled(item) || document.activeElement === item) return;
        setActiveItem(item);
      });
      ctx.on(document, 'pointerdown', function (e) {
        if (!open) return;
        if (menu.contains(e.target)) return;
        closeFn('outside', false);
      }, true);
      ctx.on(window, 'resize', function () { if (open) closeFn('resize', false); });
      ctx.on(window, 'scroll', function (e) {
        if (!open) return;
        if (e.target && e.target !== document && menu.contains(e.target)) return;
        closeFn('scroll', false);
      }, true);
      ctx.on(menu, 'focusout', function (e) {
        if (!open) return;
        var to = e.relatedTarget;
        if (to && menu.contains(to)) return;
        if (!to) return;
        closeFn('blur', false);
      });

      ctx.own(function () {
        clearTimeout(hideTimer);
        clearTimeout(bufferTimer);
        if (open) {
          open = false;
          root.removeAttribute('data-open');
        }
        if (home && menu.parentNode === document.body) home.appendChild(menu);
        menu.hidden = true;
      });

      return {
        open: function (x, y) {
          if (typeof x === 'number' && typeof y === 'number') openFromPoint(x, y, area);
          else openFromElement(area);
        },
        close: function () { closeFn('api', false); },
        get isOpen() { return open; }
      };
    }
  });
})();
