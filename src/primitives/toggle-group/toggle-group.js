/* ui-kit · ToggleGroup (JS) — один или несколько выбранных пунктов, roving tabindex для single.
   Разметка:
   <div class="ui-toggle-group" data-ui-toggle-group role="group" aria-label="Вид" [data-multiple] [data-allow-empty]>
     <button type="button" class="ui-toggle ui-toggle-group__item" data-value="grid" aria-pressed="true">Сетка</button>
     <button type="button" class="ui-toggle ui-toggle-group__item" data-value="list" aria-pressed="false">Список</button>
   </div>
   Клавиатура (single): ←/→/↑/↓ — соседний пункт (выбор следует за фокусом), Home/End — крайние; Enter/Space — нативная кнопка.
   Событие: ui:toggle-group:change { value, values } (в single value — строка или null; в multiple value = null, values — массив).
   API: UIKit.get(el, 'toggle-group') → { value, values, set(v, { silent }), refresh() }. */
(function () {
  'use strict';

  UIKit.define('toggle-group', {
    selector: '[data-ui-toggle-group]',
    create: function (root, ctx) {
      var multiple = root.hasAttribute('data-multiple');
      var allowEmpty = root.hasAttribute('data-allow-empty');
      var items = ctx.$$('.ui-toggle-group__item');

      function valueOf(item) { return item ? item.getAttribute('data-value') : null; }
      function isDisabled(item) { return !!item.disabled || item.getAttribute('aria-disabled') === 'true'; }
      function pressedOf(item) { return item.getAttribute('aria-pressed') === 'true'; }
      function setPressed(item, on) {
        item.setAttribute('aria-pressed', String(!!on));
        item.classList.toggle('is-pressed', !!on);
      }
      function values() {
        var out = [];
        items.forEach(function (it) { if (pressedOf(it)) out.push(valueOf(it)); });
        return out;
      }
      function syncTabs() {
        if (multiple) {
          items.forEach(function (it) { it.setAttribute('tabindex', isDisabled(it) ? '-1' : '0'); });
          return;
        }
        var sel = -1;
        for (var i = 0; i < items.length; i++) {
          if (!isDisabled(items[i]) && pressedOf(items[i])) { sel = i; break; }
        }
        if (sel === -1) {
          for (var j = 0; j < items.length; j++) {
            if (!isDisabled(items[j])) { sel = j; break; }
          }
        }
        items.forEach(function (it, k) {
          it.setAttribute('tabindex', isDisabled(it) ? '-1' : (k === sel ? '0' : '-1'));
        });
      }
      function emitChange() {
        var vals = values();
        ctx.emit('change', { value: multiple ? null : (vals[0] === undefined ? null : vals[0]), values: vals });
      }

      function init() {
        items.forEach(function (it) {
          if (it.tagName === 'BUTTON' && !it.hasAttribute('type')) it.setAttribute('type', 'button');
          if (!it.hasAttribute('aria-pressed')) setPressed(it, it.hasAttribute('data-pressed') && it.getAttribute('data-pressed') !== 'false');
        });
        if (!multiple) {
          var active = [];
          items.forEach(function (it, i) { if (!isDisabled(it) && pressedOf(it)) active.push(i); });
          if (!active.length && !allowEmpty) {
            var first = items.findIndex(function (it) { return !isDisabled(it); });
            if (first !== -1) setPressed(items[first], true);
          } else {
            active.forEach(function (idx, n) { if (n > 0) setPressed(items[idx], false); });
          }
        }
        syncTabs();
      }

      function selectItem(item, on, silent) {
        if (!item || isDisabled(item)) return;
        if (multiple) {
          setPressed(item, on);
          syncTabs();
          if (!silent) emitChange();
          return;
        }
        if (on) {
          items.forEach(function (it) { setPressed(it, it === item && !isDisabled(it)); });
          syncTabs();
          if (!silent) emitChange();
        } else if (allowEmpty) {
          setPressed(item, false);
          syncTabs();
          if (!silent) emitChange();
        }
      }

      ctx.on(root, 'click', function (e) {
        var item = e.target && e.target.closest ? e.target.closest('.ui-toggle-group__item') : null;
        if (!item || !root.contains(item) || isDisabled(item)) return;
        if (multiple) selectItem(item, !pressedOf(item), false);
        else if (pressedOf(item)) {
          if (allowEmpty) selectItem(item, false, false);
        } else selectItem(item, true, false);
      });

      ctx.on(root, 'keydown', function (e) {
        if (multiple) return;
        var item = e.target && e.target.closest ? e.target.closest('.ui-toggle-group__item') : null;
        if (!item || !root.contains(item)) return;
        var idx = items.indexOf(item);
        if (idx === -1) return;
        var dir = 0;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') dir = 1;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') dir = -1;
        else if (e.key === 'Home' || e.key === 'End') dir = 0;
        else return;
        e.preventDefault();
        if (e.key === 'Home') {
          var first = items.findIndex(function (it) { return !isDisabled(it); });
          if (first !== -1) { items[first].focus(); selectItem(items[first], true, false); }
          return;
        }
        if (e.key === 'End') {
          var last = -1;
          for (var k = items.length - 1; k >= 0; k--) { if (!isDisabled(items[k])) { last = k; break; } }
          if (last !== -1) { items[last].focus(); selectItem(items[last], true, false); }
          return;
        }
        var next = idx;
        for (var step = 0; step < items.length; step++) {
          next = (next + dir + items.length) % items.length;
          if (!isDisabled(items[next])) break;
        }
        if (!isDisabled(items[next])) {
          items[next].focus();
          selectItem(items[next], true, false);
        }
      });

      init();

      return {
        get value() { return multiple ? null : (values()[0] === undefined ? null : values()[0]); },
        get values() { return values(); },
        set: function (v, opts) {
          var silent = !!(opts && opts.silent);
          if (multiple) {
            var wanted = Array.isArray(v) ? v.map(String) : (v === null || v === undefined ? [] : [String(v)]);
            items.forEach(function (it) { setPressed(it, !isDisabled(it) && wanted.indexOf(valueOf(it)) !== -1); });
          } else if (v === null || v === undefined) {
            if (!allowEmpty) return;
            items.forEach(function (it) { setPressed(it, false); });
          } else {
            var hit = null;
            items.forEach(function (it) { if (valueOf(it) === String(v) && !isDisabled(it)) hit = it; });
            if (!hit) return;
            items.forEach(function (it) { setPressed(it, it === hit); });
          }
          syncTabs();
          if (!silent) emitChange();
        },
        refresh: function () { init(); }
      };
    }
  });
})();
