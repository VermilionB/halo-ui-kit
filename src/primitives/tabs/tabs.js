/* ui-kit · Tabs (JS) — вкладки: жидкий бегунок, roving tabindex, клавиатура, события.
   Разметка: <div class="ui-tabs" data-ui-tabs> … .ui-tabs__list > .ui-tabs__tab[data-value] … .ui-tabs__panel[data-tab-panel] … </div>
   Вариант: data-variant="pill" на корне. Начальная вкладка — aria-selected="true" или первая.
   Клавиатура: ←/→ (по кругу), Home/End; активная вкладка следует за фокусом.
   Событие: ui:tabs:change { index, value, previous }. API: UIKit.get(el, 'tabs') → { value, index, select(valueOrIndex), refresh() }. */
(function () {
  'use strict';

  UIKit.define('tabs', {
    selector: '[data-ui-tabs]',
    create: function (root, ctx) {
      var list = ctx.$('.ui-tabs__list') || ctx.$('[role="tablist"]');
      if (!list) return {};
      var tabs = ctx.$$('.ui-tabs__tab');
      if (!tabs.length) return {};
      var panels = ctx.$$('.ui-tabs__panel');
      var indicator = list.querySelector('.ui-tabs__indicator');
      if (!indicator) {
        indicator = document.createElement('span');
        indicator.className = 'ui-tabs__indicator';
        indicator.setAttribute('aria-hidden', 'true');
        list.insertBefore(indicator, list.firstChild);
      }
      list.setAttribute('role', 'tablist');
      var base = ctx.uid('tabs');
      var index = 0;
      var map = [];

      tabs.forEach(function (tab, i) {
        var value = tab.getAttribute('data-value') || String(i);
        if (!tab.getAttribute('data-value')) tab.setAttribute('data-value', value);
        if (!tab.getAttribute('id')) tab.setAttribute('id', base + '-t' + i);
        tab.setAttribute('role', 'tab');
        tab.setAttribute('type', 'button');
        if (tab.getAttribute('aria-selected') === 'true') index = i;
        var panel = null;
        for (var p = 0; p < panels.length; p++) {
          if (panels[p].getAttribute('data-tab-panel') === value) { panel = panels[p]; break; }
        }
        if (!panel && panels[i]) panel = panels[i];
        if (panel) {
          if (!panel.getAttribute('id')) panel.setAttribute('id', base + '-p' + i);
          panel.setAttribute('role', 'tabpanel');
          panel.setAttribute('aria-labelledby', tab.getAttribute('id'));
          panel.setAttribute('tabindex', '0');
          tab.setAttribute('aria-controls', panel.getAttribute('id'));
        }
        map.push(panel);
      });

      function valueAt(i) { return tabs[i] ? tabs[i].getAttribute('data-value') : null; }

      function place() {
        var tab = tabs[index];
        if (!tab) return;
        if (!list.clientWidth) return;
        var lr = list.getBoundingClientRect();
        var tr = tab.getBoundingClientRect();
        var left = tr.left - lr.left - list.clientLeft + list.scrollLeft;
        /* ширина в px + translateX: скругления пилюли не искажаются (в отличие от scaleX) */
        indicator.style.width = tr.width.toFixed(2) + 'px';
        indicator.style.transform = 'translateX(' + left.toFixed(2) + 'px)';
        indicator.setAttribute('data-on', 'true');
      }

      function activate(next, opts) {
        opts = opts || {};
        if (next < 0 || next >= tabs.length || tabs[next].disabled) return;
        var previous = index;
        index = next;
        tabs.forEach(function (tab, i) {
          var on = i === index;
          tab.setAttribute('aria-selected', String(on));
          tab.setAttribute('tabindex', on ? '0' : '-1');
        });
        map.forEach(function (panel, i) {
          if (panel) panel.hidden = i !== index;
        });
        place();
        if (!opts.silent && previous !== index) {
          ctx.emit('change', { index: index, value: valueAt(index), previous: previous });
        }
      }

      function focusAt(i) {
        activate(i);
        tabs[i].focus();
        try { tabs[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* noop */ }
      }
      function move(dir) {
        var n = tabs.length, i = index;
        for (var step = 0; step < n; step++) {
          i = (i + dir + n) % n;
          if (!tabs[i].disabled) break;
        }
        if (tabs[i].disabled) return;
        focusAt(i);
      }
      function edge(dir) {
        var n = tabs.length, i;
        if (dir > 0) {
          for (i = n - 1; i >= 0; i--) if (!tabs[i].disabled) { focusAt(i); return; }
        } else {
          for (i = 0; i < n; i++) if (!tabs[i].disabled) { focusAt(i); return; }
        }
      }

      ctx.on(list, 'click', function (e) {
        var tab = e.target && e.target.closest ? e.target.closest('.ui-tabs__tab') : null;
        if (!tab || !list.contains(tab)) return;
        var i = tabs.indexOf(tab);
        if (i === -1 || tab.disabled) return;
        activate(i);
      });

      ctx.on(list, 'keydown', function (e) {
        var tab = e.target && e.target.closest ? e.target.closest('.ui-tabs__tab') : null;
        if (!tab) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); move(1); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
        else if (e.key === 'Home') { e.preventDefault(); edge(-1); }
        else if (e.key === 'End') { e.preventDefault(); edge(1); }
      });

      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { place(); });
        ro.observe(list);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', place);
      }
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { if (document.contains(root)) place(); });
      }

      activate(index, { silent: true });
      ctx.raf(function () { root.setAttribute('data-ready', ''); place(); });

      return {
        get value() { return valueAt(index); },
        get index() { return index; },
        select: function (v) {
          var i = typeof v === 'number' ? v : tabs.findIndex(function (tab) { return tab.getAttribute('data-value') === String(v); });
          if (i >= 0) activate(i);
        },
        refresh: place
      };
    }
  });
})();
