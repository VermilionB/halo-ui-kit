/* ui-kit · Menubar (JS) — панель меню приложения: roving focus, открытие/переключение меню, выбор пунктов.
   Разметка: <div class="ui-menubar" data-ui-menubar role="menubar" aria-label="Меню приложения">
                <div class="ui-menubar__menu">
                  <button type="button" class="ui-menubar__trigger" role="menuitem" data-menubar-trigger>Файл</button>
                  <div class="ui-menubar__dropdown" role="menu" data-menubar-dropdown hidden>
                    <button type="button" class="ui-menubar__item" role="menuitem" data-value="new"><span class="ui-menubar__item-label">Новый портфель</span><span class="ui-menubar__shortcut">⌘N</span></button>
                    …
                  </div>
                </div>
              </div>
   События: ui:menubar:open { index }, ui:menubar:select { menu, index, value, label }, ui:menubar:close { reason }.
   API: UIKit.get(el, 'menubar') → { open(i), close(), isOpen, index }. */
(function () {
  'use strict';

  var ITEM = '.ui-menubar__item';

  UIKit.define('menubar', {
    selector: '[data-ui-menubar]',
    create: function (root, ctx) {
      var menus = ctx.$$('.ui-menubar__menu');
      if (!menus.length) return {};

      var triggers = [];
      var dropdowns = [];
      var hideTimers = [];
      var base = ctx.uid('menubar');
      var openIndex = -1;
      var activeTop = 0;

      menus.forEach(function (menu, i) {
        var tr = menu.querySelector('.ui-menubar__trigger') || menu.querySelector('[data-menubar-trigger]');
        var dd = menu.querySelector('.ui-menubar__dropdown') || menu.querySelector('[data-menubar-dropdown]');
        triggers.push(tr);
        dropdowns.push(dd);
        if (!tr || !dd) return;
        if (tr.tagName === 'BUTTON' && !tr.hasAttribute('type')) tr.setAttribute('type', 'button');
        if (!dd.getAttribute('id')) dd.setAttribute('id', base + '-m' + i);
        tr.setAttribute('role', 'menuitem');
        tr.setAttribute('aria-haspopup', 'menu');
        tr.setAttribute('aria-expanded', 'false');
        tr.setAttribute('aria-controls', dd.getAttribute('id'));
        dd.setAttribute('role', 'menu');
        if (!dd.hasAttribute('tabindex')) dd.setAttribute('tabindex', '-1');
        dd.hidden = true;
        dd.setAttribute('data-open', 'false');
        ctx.$$(ITEM, dd).forEach(function (it) {
          it.setAttribute('role', 'menuitem');
          it.setAttribute('tabindex', '-1');
          if (it.tagName === 'BUTTON' && !it.hasAttribute('type')) it.setAttribute('type', 'button');
        });
      });

      if (!root.hasAttribute('role')) root.setAttribute('role', 'menubar');

      function triggerAt(i) { return triggers[i] || null; }
      function dropdownAt(i) { return dropdowns[i] || null; }
      function isDisabled(it) { return !it || !!it.disabled || it.getAttribute('aria-disabled') === 'true'; }
      function itemsOf(i) {
        var dd = dropdownAt(i);
        return dd ? Array.prototype.slice.call(dd.querySelectorAll(ITEM)) : [];
      }
      function enabledItems(i) { return itemsOf(i).filter(function (it) { return !isDisabled(it); }); }
      function focusEl(el) {
        if (!el) return;
        try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) { /* noop */ } }
      }
      function syncTopTabs() {
        triggers.forEach(function (tr, i) {
          if (!tr) return;
          tr.setAttribute('tabindex', i === activeTop && !isDisabled(tr) ? '0' : '-1');
        });
      }
      function setItemActive(it) {
        itemsOf(openIndex >= 0 ? openIndex : -1).forEach(function (x) { x.classList.remove('is-active'); });
        if (it) it.classList.add('is-active');
      }
      function itemLabel(it) {
        var lab = it.querySelector('.ui-menubar__item-label');
        if (lab) return (lab.textContent || '').replace(/\s+/g, ' ').trim();
        var sc = it.querySelector('.ui-menubar__shortcut');
        var text = it.textContent || '';
        if (sc && sc.textContent) text = text.replace(sc.textContent, ' ');
        return text.replace(/\s+/g, ' ').trim();
      }
      function focusItem(i, which) {
        var list = enabledItems(i);
        if (!list.length) {
          var dd = dropdownAt(i);
          if (dd) focusEl(dd);
          return;
        }
        var at = 0;
        if (which === 'last') at = list.length - 1;
        else if (typeof which === 'number') at = ((which % list.length) + list.length) % list.length;
        setItemActive(list[at]);
        focusEl(list[at]);
      }
      function clearHide(i) {
        if (hideTimers[i]) { clearTimeout(hideTimers[i]); hideTimers[i] = 0; }
      }
      function closeState(i) {
        var tr = triggerAt(i), dd = dropdownAt(i);
        if (!tr || !dd) return;
        tr.setAttribute('aria-expanded', 'false');
        dd.setAttribute('data-open', 'false');
        var menu = menus[i];
        if (menu) menu.classList.remove('is-open');
        clearHide(i);
        hideTimers[i] = setTimeout(function () {
          hideTimers[i] = 0;
          if (openIndex !== i) dd.hidden = true;
        }, UIKit.motion.reduced ? 0 : 150);
      }
      function closeFn(reason, restoreFocus) {
        if (openIndex < 0) return;
        var prev = openIndex;
        openIndex = -1;
        closeState(prev);
        if (restoreFocus) {
          activeTop = prev;
          syncTopTabs();
          focusEl(triggerAt(prev));
        }
        ctx.emit('close', { reason: reason || 'api' });
      }
      function openFn(i, reason, focusWhich) {
        var tr = triggerAt(i), dd = dropdownAt(i);
        if (!tr || !dd || isDisabled(tr)) return;
        if (openIndex === i) {
          if (focusWhich !== undefined && focusWhich !== null) focusItem(i, focusWhich);
          return;
        }
        if (openIndex >= 0) {
          var prev = openIndex;
          openIndex = -1;
          closeState(prev);
          ctx.emit('close', { reason: 'switch' });
        }
        clearHide(i);
        openIndex = i;
        activeTop = i;
        syncTopTabs();
        dd.hidden = false;
        dd.setAttribute('data-open', 'false');
        tr.setAttribute('aria-expanded', 'true');
        if (menus[i]) menus[i].classList.add('is-open');
        ctx.raf(function () { if (openIndex === i) dd.setAttribute('data-open', 'true'); });
        if (focusWhich !== undefined && focusWhich !== null) {
          ctx.raf(function () { if (openIndex === i) focusItem(i, focusWhich); });
        }
        ctx.emit('open', { index: i, reason: reason || 'api' });
      }
      function moveTopFocus(from, delta) {
        var n = menus.length;
        var idx = from;
        if (idx < 0) idx = 0;
        for (var step = 0; step < n; step++) {
          idx = (idx + delta + n) % n;
          if (triggerAt(idx) && !isDisabled(triggerAt(idx))) break;
        }
        var tr = triggerAt(idx);
        if (!tr || isDisabled(tr)) return;
        activeTop = idx;
        syncTopTabs();
        if (openIndex >= 0) openFn(idx, 'keyboard', 0);
        else focusEl(tr);
      }
      function selectItem(menuIdx, item) {
        if (!item || isDisabled(item)) return;
        var items = itemsOf(menuIdx);
        var index = items.indexOf(item);
        var label = itemLabel(item);
        var value = item.getAttribute('data-value') || label;
        closeFn('select', true);
        ctx.emit('select', { menu: menuIdx, index: index, value: value, label: label });
      }

      /* Клик по триггеру / hover при открытом меню */
      ctx.on(root, 'click', function (e) {
        var tr = e.target && e.target.closest ? e.target.closest('.ui-menubar__trigger') : null;
        if (tr && root.contains(tr)) {
          var idx = triggers.indexOf(tr);
          if (idx === -1) return;
          e.preventDefault();
          if (openIndex === idx) closeFn('toggle', true);
          else openFn(idx, 'click', 0);
          return;
        }
        var item = e.target && e.target.closest ? e.target.closest(ITEM) : null;
        if (item && openIndex >= 0) {
          var dd = dropdownAt(openIndex);
          if (dd && dd.contains(item)) selectItem(openIndex, item);
        }
      });
      ctx.on(root, 'pointerover', function (e) {
        if (openIndex < 0) return;
        if (e.pointerType === 'touch') return;
        var tr = e.target && e.target.closest ? e.target.closest('.ui-menubar__trigger') : null;
        if (!tr || !root.contains(tr)) return;
        var idx = triggers.indexOf(tr);
        if (idx === -1 || idx === openIndex || isDisabled(tr)) return;
        openFn(idx, 'hover', null);
      });
      ctx.on(root, 'pointermove', function (e) {
        if (openIndex < 0) return;
        var dd = dropdownAt(openIndex);
        if (!dd || !dd.contains(e.target)) return;
        var item = e.target.closest ? e.target.closest(ITEM) : null;
        if (!item || isDisabled(item)) return;
        if (document.activeElement !== item) {
          setItemActive(item);
          focusEl(item);
        }
      });

      /* Клавиатура */
      ctx.on(root, 'keydown', function (e) {
        var t = e.target;
        var tr = t && t.closest ? t.closest('.ui-menubar__trigger') : null;
        if (tr && root.contains(tr)) {
          var idx = triggers.indexOf(tr);
          if (idx === -1) return;
          activeTop = idx;
          var rtlTop = getComputedStyle(root).direction === 'rtl';
          if (e.key === 'ArrowRight') { e.preventDefault(); moveTopFocus(idx, rtlTop ? -1 : 1); return; }
          if (e.key === 'ArrowLeft') { e.preventDefault(); moveTopFocus(idx, rtlTop ? 1 : -1); return; }
          if (e.key === 'Home') { e.preventDefault(); var f = -1; triggers.forEach(function (x, i) { if (f === -1 && x && !isDisabled(x)) f = i; }); if (f >= 0) { activeTop = f; syncTopTabs(); if (openIndex >= 0) openFn(f, 'keyboard', 0); else focusEl(triggerAt(f)); } return; }
          if (e.key === 'End') { e.preventDefault(); var l = -1; for (var i = triggers.length - 1; i >= 0; i--) { if (triggers[i] && !isDisabled(triggers[i])) { l = i; break; } } if (l >= 0) { activeTop = l; syncTopTabs(); if (openIndex >= 0) openFn(l, 'keyboard', 0); else focusEl(triggerAt(l)); } return; }
          if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowUp') {
            e.preventDefault();
            openFn(idx, 'keyboard', e.key === 'ArrowUp' ? 'last' : 0);
            return;
          }
          if (e.key === 'Escape' && openIndex >= 0) { e.preventDefault(); e.stopPropagation(); closeFn('escape', true); return; }
          return;
        }
        var dd = openIndex >= 0 ? dropdownAt(openIndex) : null;
        if (dd && dd.contains(t)) {
          var list = enabledItems(openIndex);
          if (!list.length) {
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeFn('escape', true); }
            return;
          }
          var cur = list.indexOf(document.activeElement);
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            focusItem(openIndex, cur === -1 ? 0 : cur + 1);
            return;
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            focusItem(openIndex, cur === -1 ? 'last' : cur - 1);
            return;
          }
          if (e.key === 'Home') { e.preventDefault(); focusItem(openIndex, 0); return; }
          if (e.key === 'End') { e.preventDefault(); focusItem(openIndex, 'last'); return; }
          var rtlDd = getComputedStyle(root).direction === 'rtl';
          if (e.key === 'ArrowRight') { e.preventDefault(); moveTopFocus(openIndex, rtlDd ? -1 : 1); return; }
          if (e.key === 'ArrowLeft') { e.preventDefault(); moveTopFocus(openIndex, rtlDd ? 1 : -1); return; }
          if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); e.stopPropagation(); closeFn('escape', true); return; }
          if (e.key === 'Tab') { e.preventDefault(); closeFn('tab', true); return; }
          if (e.key === 'Enter' || e.key === ' ') {
            var item = document.activeElement && document.activeElement.closest ? document.activeElement.closest(ITEM) : null;
            if (item && dd.contains(item) && !isDisabled(item)) {
              e.preventDefault();
              selectItem(openIndex, item);
            }
          }
        }
      });

      ctx.on(document, 'pointerdown', function (e) {
        if (openIndex < 0) return;
        if (root.contains(e.target)) return;
        closeFn('outside', false);
      }, true);
      ctx.on(root, 'focusout', function (e) {
        if (openIndex < 0) return;
        var to = e.relatedTarget;
        if (to && root.contains(to)) return;
        if (!to) return;
        closeFn('blur', false);
      });

      ctx.own(function () {
        hideTimers.forEach(function (t) { if (t) clearTimeout(t); });
        hideTimers = [];
        if (openIndex >= 0) {
          var prev = openIndex;
          openIndex = -1;
          closeState(prev);
        }
      });

      syncTopTabs();

      return {
        get isOpen() { return openIndex >= 0; },
        get index() { return openIndex; },
        open: function (i) {
          i = parseInt(i, 10);
          if (!isNaN(i) && triggerAt(i)) openFn(i, 'api', 0);
        },
        close: function () { closeFn('api', false); }
      };
    }
  });
})();
