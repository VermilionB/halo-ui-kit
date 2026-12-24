/* ui-kit · CommandPalette (JS) — командная палитра: ⌘K / Ctrl+K, поиск, группы, клавиатура, focus trap.
   Разметка: <div class="ui-cmd" data-ui-command-palette hidden> … [data-cmd-input] … [data-cmd-list] … </div>
   Команды: api.setCommands([{ id, label, group, keywords, hint, icon, run }]); icon — SVG-строка (необязательно).
   Открытие: ⌘K/Ctrl+K (data-hotkey="false" — выключить) или клик по [data-cmd-open]; Esc/фон/команда — закрыть.
   События: ui:command-palette:open {}, :close { reason }, :run { id, label, index }. API: { open(), close(), toggle(), setCommands(list), isOpen }. */
(function () {
  'use strict';

  var FALLBACK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  UIKit.locale.define({
    'command-palette.label': 'Командная палитра',
    'command-palette.list': 'Команды',
    'command-palette.defaultGroup': 'Команды',
    'command-palette.emptyTitle': 'Ничего не найдено',
    'command-palette.emptyText': 'Попробуйте другой запрос — например, «портфель» или «тариф».'
  });

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function norm(s) {
    return String(s === null || s === undefined ? '' : s).toLowerCase().replace(/\u0451/g, '\u0435').replace(/\s+/g, ' ').trim();
  }

  UIKit.define('command-palette', {
    selector: '[data-ui-command-palette]',
    create: function (root, ctx) {
      var dialog = ctx.$('.ui-cmd__dialog');
      var input = ctx.$('[data-cmd-input]');
      var listEl = ctx.$('[data-cmd-list]');
      if (!dialog || !input || !listEl) return {};
      var backdrop = ctx.$('.ui-cmd__backdrop');
      if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.className = 'ui-cmd__backdrop';
        backdrop.setAttribute('aria-hidden', 'true');
        root.insertBefore(backdrop, dialog);
      }
      if (!dialog.hasAttribute('role')) dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      if (!dialog.hasAttribute('aria-label') && !dialog.hasAttribute('aria-labelledby')) dialog.setAttribute('aria-label', UIKit.locale.t('command-palette.label'));
      if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');
      var base = ctx.uid('cmd');
      if (!listEl.getAttribute('id')) listEl.setAttribute('id', base + '-list');
      if (!listEl.hasAttribute('role')) listEl.setAttribute('role', 'listbox');
      if (!listEl.hasAttribute('aria-label')) listEl.setAttribute('aria-label', UIKit.locale.t('command-palette.list'));
      input.setAttribute('role', 'combobox');
      input.setAttribute('aria-expanded', 'false');
      input.setAttribute('aria-controls', listEl.getAttribute('id'));
      input.setAttribute('aria-autocomplete', 'list');
      input.setAttribute('autocomplete', 'off');
      input.setAttribute('spellcheck', 'false');

      var commands = [];
      var visible = [];
      var active = -1;
      var open = false, hideTimer = 0, releaseTrap = null, releaseInert = null, opener = null;
      var hotkey = root.getAttribute('data-hotkey');
      if (hotkey === null) hotkey = 'k';
      var api;

      function query() {
        var q = norm(input.value);
        if (!q) return commands.slice();
        var parts = q.split(' ');
        return commands.filter(function (c) {
          var hay = norm(c.label + ' ' + c.group + ' ' + (c.keywords || ''));
          for (var i = 0; i < parts.length; i++) if (hay.indexOf(parts[i]) === -1) return false;
          return true;
        });
      }

      function setActive(i, scroll) {
        var nodes = Array.prototype.slice.call(listEl.querySelectorAll('.ui-cmd__item'));
        if (!nodes.length) { active = -1; input.removeAttribute('aria-activedescendant'); return; }
        active = ((i % nodes.length) + nodes.length) % nodes.length;
        nodes.forEach(function (n, idx) {
          var on = idx === active;
          n.classList.toggle('is-active', on);
          n.setAttribute('aria-selected', String(on));
        });
        var cur = nodes[active];
        input.setAttribute('aria-activedescendant', cur.getAttribute('id'));
        if (scroll && cur.scrollIntoView) { try { cur.scrollIntoView({ block: 'nearest' }); } catch (e) { /* noop */ } }
      }

      function render() {
        var items = query();
        visible = items;
        if (items.length && (active < 0 || active >= items.length)) active = 0;
        var html = '';
        var lastGroup = null;
        items.forEach(function (c, i) {
          var group = c.group || UIKit.locale.t('command-palette.defaultGroup');
          if (group !== lastGroup) {
            html += '<div class="ui-cmd__group" role="presentation">' + esc(group) + '</div>';
            lastGroup = group;
          }
          html += '<div class="ui-cmd__item" role="option" data-cmd-index="' + i + '" aria-selected="false">' +
            '<span class="ui-cmd__icon" aria-hidden="true">' + (c.icon ? c.icon : FALLBACK_ICON) + '</span>' +
            '<span class="ui-cmd__label">' + esc(c.label) + '</span>' +
            (c.hint ? '<kbd class="ui-kbd ui-cmd__hint" data-size="sm">' + esc(c.hint) + '</kbd>' : '') +
          '</div>';
        });
        if (!items.length) {
          active = -1;
          input.removeAttribute('aria-activedescendant');
          html = '<div class="ui-cmd__empty"><span class="ui-cmd__empty-title">' + esc(UIKit.locale.t('command-palette.emptyTitle')) +
            '</span><span class="ui-cmd__empty-text">' + esc(UIKit.locale.t('command-palette.emptyText')) + '</span></div>';
        }
        listEl.innerHTML = html;
        listEl.scrollTop = 0;
        /* id для aria-activedescendant — через DOM API (динамические, без статических id в строках) */
        Array.prototype.forEach.call(listEl.querySelectorAll('.ui-cmd__item'), function (n, i) {
          n.setAttribute('id', base + '-o' + i);
        });
        if (items.length) setActive(active, false);
      }

      function openFn(source) {
        clearTimeout(hideTimer);
        if (open) return;
        opener = source && source.focus ? source : document.activeElement;
        open = true;
        root.hidden = false;
        root.setAttribute('data-open', 'false');
        input.setAttribute('aria-expanded', 'true');
        input.value = '';
        active = 0;
        render();
        UIKit.overlays.lockScroll();
        releaseInert = UIKit.overlays.inertBackground(root);
        ctx.raf(function () { if (open) root.setAttribute('data-open', 'true'); });
        releaseTrap = UIKit.overlays.trapFocus(dialog, { returnTo: opener, initial: input });
        try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
        ctx.emit('open', {});
      }
      function closeFn(reason, restore) {
        if (!open) return;
        open = false;
        root.setAttribute('data-open', 'false');
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
        if (releaseInert) { releaseInert(); releaseInert = null; }
        if (releaseTrap) { releaseTrap(restore !== false); releaseTrap = null; }
        UIKit.overlays.unlockScroll();
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () { if (!open) root.hidden = true; }, UIKit.motion.reduced ? 0 : 220);
        ctx.emit('close', { reason: reason || 'api' });
      }
      function run(cmd) {
        if (!cmd) return;
        var index = commands.indexOf(cmd);
        if (cmd.keepOpen !== true) closeFn('run', true);
        ctx.emit('run', { id: cmd.id || null, label: cmd.label, index: index });
        if (typeof cmd.run === 'function') {
          try { cmd.run({ api: api, close: function () { closeFn('run', true); } }); }
          catch (e) { console.error('[ui-kit] command-palette: command failed (' + (cmd.label || cmd.id || '?') + '):', e); }
        }
      }

      ctx.on(input, 'input', function () { active = 0; render(); });
      ctx.on(input, 'keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1, true); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1, true); }
        else if (e.key === 'Enter') {
          e.preventDefault();
          if (active >= 0 && visible[active]) run(visible[active]);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          closeFn('escape', true);
        }
      });
      ctx.on(listEl, 'click', function (e) {
        var item = e.target && e.target.closest ? e.target.closest('[data-cmd-index]') : null;
        if (!item || !listEl.contains(item)) return;
        var idx = parseInt(item.getAttribute('data-cmd-index'), 10);
        if (visible[idx]) run(visible[idx]);
      });
      ctx.on(listEl, 'pointermove', function (e) {
        var item = e.target && e.target.closest ? e.target.closest('[data-cmd-index]') : null;
        if (!item) return;
        var idx = parseInt(item.getAttribute('data-cmd-index'), 10);
        if (idx !== active) setActive(idx, false);
      });
      ctx.on(backdrop, 'click', function () { closeFn('backdrop', true); });

      if (hotkey && hotkey !== 'false') {
        ctx.on(document, 'keydown', function (e) {
          if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
          if (String(e.key).toLowerCase() !== String(hotkey).toLowerCase()) return;
          e.preventDefault();
          if (open) closeFn('hotkey', true); else openFn(document.activeElement);
        });
      }
      ctx.on(document, 'click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-cmd-open]') : null;
        if (!t) return;
        e.preventDefault();
        openFn(t);
      });

      ctx.own(function () {
        clearTimeout(hideTimer);
        if (releaseInert) { releaseInert(); releaseInert = null; }
        if (open) {
          if (releaseTrap) { releaseTrap(false); releaseTrap = null; }
          UIKit.overlays.unlockScroll();
          open = false;
        }
      });

      api = {
        open: function (source) { openFn(source || document.activeElement); },
        close: function () { closeFn('api', true); },
        toggle: function () { if (open) closeFn('api', true); else openFn(document.activeElement); },
        setCommands: function (list) {
          commands = (Array.isArray(list) ? list : []).map(function (c) {
            c = c || {};
            return {
              id: c.id !== undefined ? c.id : null,
              label: String(c.label || c.title || ''),
              group: c.group || UIKit.locale.t('command-palette.defaultGroup'),
              keywords: c.keywords || '',
              hint: c.hint || '',
              icon: c.icon || '',
              keepOpen: !!c.keepOpen,
              run: typeof c.run === 'function' ? c.run : null
            };
          }).filter(function (c) { return !!c.label; });
          if (open) { active = 0; render(); }
        },
        get isOpen() { return open; },
        get commands() { return commands.slice(); }
      };
      return api;
    }
  });
})();
