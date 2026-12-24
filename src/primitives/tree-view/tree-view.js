/* ui-kit · TreeView (JS) — дерево: roving tabindex, стрелки, Home/End, Enter/Space, сворачивание, single/multiple.
   Разметка: <ul class="ui-tree" data-ui-tree data-label="Файлы" data-selected="src/app" [data-multiple]>
               <li class="ui-tree__item" data-value="src" data-open><span class="ui-tree__label">src</span>
                 <ul class="ui-tree__group">…</ul></li></ul>
   События: ui:tree-view:select { value, values }, ui:tree-view:toggle { value, expanded }.
   API: UIKit.get(el, 'tree-view') → { values, select(v), toggle(v), expand(v, open?), collapseAll(), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'tree-view.label': 'Дерево'
  });

  var CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

  UIKit.define('tree-view', {
    selector: '[data-ui-tree]',
    create: function (root, ctx) {
      var multiple = root.hasAttribute('data-multiple');
      var items = [];
      var selected = new Set();
      var active = null;

      if (!root.hasAttribute('role')) root.setAttribute('role', 'tree');
      if (!root.getAttribute('aria-label') && !root.getAttribute('aria-labelledby')) root.setAttribute('aria-label', root.getAttribute('data-label') || UIKit.locale.t('tree-view.label'));
      if (multiple) root.setAttribute('aria-multiselectable', 'true');

      function norm(v) { return String(v); }
      function itemValue(li) { return li.getAttribute('data-value') || li.getAttribute('data-node') || ''; }
      function groupOf(li) {
        for (var i = 0; i < li.children.length; i++) if (li.children[i].classList.contains('ui-tree__group')) return li.children[i];
        return null;
      }
      function parentItem(li) {
        var p = li.parentNode;
        while (p && p !== root) {
          if (p.classList && p.classList.contains('ui-tree__item')) return p;
          p = p.parentNode;
        }
        return null;
      }
      function isExpanded(li) { return li.getAttribute('aria-expanded') === 'true'; }
      function isVisible(li) {
        var p = parentItem(li);
        while (p) {
          if (p.hasAttribute('aria-expanded') && !isExpanded(p)) return false;
          p = parentItem(p);
        }
        return true;
      }
      function visibleItems() { return items.filter(isVisible); }
      function focusItem(li) {
        if (!li) return;
        active = li;
        items.forEach(function (it) { it.setAttribute('tabindex', it === li ? '0' : '-1'); });
        try { li.focus({ preventScroll: true }); } catch (e) { li.focus(); }
      }
      function setExpanded(li, open, silent) {
        if (!li.hasAttribute('aria-expanded')) return false;
        var next = !!open;
        if (isExpanded(li) === next) return false;
        li.setAttribute('aria-expanded', String(next));
        if (next) li.setAttribute('data-open', ''); else li.removeAttribute('data-open');
        if (!silent) ctx.emit('toggle', { value: itemValue(li), expanded: next });
        return true;
      }
      function applySelection() {
        items.forEach(function (li) {
          li.setAttribute('aria-selected', selected.has(itemValue(li)) ? 'true' : 'false');
        });
      }
      function emitSelect(value) {
        ctx.emit('select', { value: value === undefined ? null : value, values: Array.from(selected) });
      }
      function selectValue(value, toggleMode) {
        var li = items.find(function (it) { return itemValue(it) === norm(value); });
        if (!li) return false;
        var v = itemValue(li);
        if (toggleMode && multiple) {
          if (selected.has(v)) selected.delete(v); else selected.add(v);
        } else if (multiple) {
          selected.add(v);
        } else {
          selected.clear();
          selected.add(v);
        }
        applySelection();
        emitSelect(v);
        return true;
      }
      function activate(li, toggleMode) {
        if (!li) return;
        var v = itemValue(li);
        if (toggleMode && multiple) selectValue(v, true);
        else if (multiple) selectValue(v, true);
        else selectValue(v, false);
      }

      /* ── Разметка: оборачиваем label в .ui-tree__row, добавляем шеврон ── */
      root.querySelectorAll('.ui-tree__item').forEach(function (li) {
        items.push(li);
        li.setAttribute('role', 'treeitem');
        var label = null;
        for (var i = 0; i < li.children.length; i++) {
          var ch = li.children[i];
          if (ch.classList && ch.classList.contains('ui-tree__label')) { label = ch; break; }
        }
        if (!label) {
          label = document.createElement('span');
          label.className = 'ui-tree__label';
          label.textContent = li.getAttribute('data-label') || itemValue(li);
        }
        var group = groupOf(li);
        if (group) {
          group.setAttribute('role', 'group');
          if (!li.hasAttribute('aria-expanded')) li.setAttribute('aria-expanded', li.hasAttribute('data-open') ? 'true' : 'false');
        }
        var row = null;
        for (var j = 0; j < li.children.length; j++) if (li.children[j].classList && li.children[j].classList.contains('ui-tree__row')) row = li.children[j];
        if (!row) {
          row = document.createElement('div');
          row.className = 'ui-tree__row';
          var chev = document.createElement('span');
          chev.className = 'ui-tree__chevron' + (group ? '' : ' ui-tree__chevron--leaf');
          chev.setAttribute('aria-hidden', 'true');
          chev.innerHTML = group ? CHEVRON : '';
          row.appendChild(chev);
          if (label.parentNode === li) li.insertBefore(row, label);
          else row.appendChild(label);
          if (label.parentNode !== row) row.appendChild(label);
          li.insertBefore(row, li.firstChild);
        }
        li.setAttribute('tabindex', '-1');
        if (label.id) li.setAttribute('aria-labelledby', label.id);
        if (!li.getAttribute('aria-selected')) li.setAttribute('aria-selected', 'false');
      });

      (root.getAttribute('data-selected') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (v) {
        if (items.some(function (it) { return itemValue(it) === v; })) selected.add(v);
      });
      applySelection();
      var initial = items.find(function (it) { return selected.has(itemValue(it)) && isVisible(it); }) || items.find(isVisible) || items[0];
      if (initial) {
        items.forEach(function (it) { it.setAttribute('tabindex', it === initial ? '0' : '-1'); });
        active = initial;
      }

      /* ── События мыши ─────────────────────────────────────────────────── */
      ctx.on(root, 'click', function (e) {
        var target = e.target;
        if (!target || !target.closest) return;
        var li = target.closest('.ui-tree__item');
        if (!li || li === root) return;
        var chev = target.closest('.ui-tree__chevron');
        if (chev && li.hasAttribute('aria-expanded')) {
          setExpanded(li, !isExpanded(li));
          focusItem(li);
          return;
        }
        focusItem(li);
        activate(li, multiple || !!(e.ctrlKey || e.metaKey));
      });

      /* ── Клавиатура ───────────────────────────────────────────────────── */
      ctx.on(root, 'keydown', function (e) {
        var li = e.target && e.target.closest ? e.target.closest('.ui-tree__item') : null;
        if (!li) return;
        var vis = visibleItems();
        var idx = vis.indexOf(li);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (idx >= 0 && idx < vis.length - 1) focusItem(vis[idx + 1]);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (idx > 0) focusItem(vis[idx - 1]);
        } else if (e.key === 'Home') {
          e.preventDefault();
          if (vis.length) focusItem(vis[0]);
        } else if (e.key === 'End') {
          e.preventDefault();
          if (vis.length) focusItem(vis[vis.length - 1]);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (li.hasAttribute('aria-expanded')) {
            if (!isExpanded(li)) setExpanded(li, true);
            else {
              var kids = items.filter(function (it) { return parentItem(it) === li && isVisible(it); });
              if (kids.length) focusItem(kids[0]);
            }
          }
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          if (li.hasAttribute('aria-expanded') && isExpanded(li)) setExpanded(li, false);
          else {
            var parent = parentItem(li);
            if (parent) focusItem(parent);
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (li.hasAttribute('aria-expanded')) setExpanded(li, !isExpanded(li));
          activate(li, multiple);
        } else if (e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          activate(li, multiple);
        }
      });

      return {
        get values() { return Array.from(selected); },
        select: function (v) { return selectValue(v, false); },
        toggle: function (v) { return selectValue(v, true); },
        expand: function (v, open) {
          var li = items.find(function (it) { return itemValue(it) === norm(v); });
          if (!li) return false;
          if (open === undefined) return setExpanded(li, !isExpanded(li));
          return setExpanded(li, open);
        },
        collapseAll: function () {
          items.forEach(function (li) { if (li.hasAttribute('aria-expanded')) setExpanded(li, false, true); });
        },
        refresh: function () {
          items.forEach(function (li) { li.setAttribute('aria-selected', selected.has(itemValue(li)) ? 'true' : 'false'); });
        }
      };
    }
  });
})();
