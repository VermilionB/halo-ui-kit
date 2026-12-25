/* ui-kit · Select (JS) — кастомный выпадающий список поверх нативного <select class="ui-select">.
   Нативный select остаётся в форме (name/value, required, disabled, reset), но визуально скрыт;
   роль видимого контрола играет триггер role="combobox" (кнопка) + портал-listbox в body.
   Клавиатура: Enter/Space/↑/↓ — открыть; ↑/↓ — движение; Home/End; Enter/Space — выбрать;
   Esc — закрыть; Tab — закрыть и уйти; печать — поиск по первым буквам. Клик вне/скролл/resize — закрыть.
   События: нативный change на select (всплывает) + ui:select:change { value, index, label }.
   API: UIKit.get(el, 'select') → { value, open(), close(), refresh() }. Отключить: data-native="true". */
(function () {
  'use strict';

  UIKit.locale.define({
    'select.label': 'Выбор значения',
    'select.placeholder': 'Выберите…',
    'select.empty': 'Нет вариантов'
  });

  /* Токены материала «стекло», которые переносятся на портал-список из обёртки */
  var GLASS_TOKENS = ['--ui-glass-bg', '--ui-glass-line', '--ui-glass-highlight', '--ui-glass-blur', '--ui-glass-saturate', '--ui-glass-shadow'];

  UIKit.define('select', {
    selector: 'select.ui-select',
    create: function (root, ctx) {
      if (root.getAttribute('data-native') === 'true') return {};

      var wrap = root.closest('.ui-select-wrap');
      if (!wrap) {
        if (!root.parentNode) return {};   /* узел вне DOM — нечего улучшать */
        wrap = document.createElement('div');
        wrap.className = 'ui-select-wrap';
        root.parentNode.insertBefore(wrap, root);
        wrap.appendChild(root);
      }

      var uid = ctx.uid('select');
      var listboxId = uid + '-listbox';
      var triggerId = uid + '-trigger';

      /* ── Триггер ────────────────────────────────────────────────────── */
      var trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'ui-select__trigger';
      trigger.setAttribute('id', triggerId);
      trigger.setAttribute('role', 'combobox');
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', listboxId);
      var valSpan = document.createElement('span');
      valSpan.className = 'ui-select__value';
      trigger.appendChild(valSpan);

      (function linkLabel() {
        var labelEl = null;
        if (root.id) {
          try {
            var esc = window.CSS && window.CSS.escape ? window.CSS.escape(root.id) : root.id;
            labelEl = document.querySelector('label[for="' + esc + '"]');
          } catch (e) { labelEl = null; }
        }
        if (!labelEl) labelEl = root.closest('label');
        if (labelEl) {
          if (!labelEl.id) labelEl.setAttribute('id', uid + '-label');
          trigger.setAttribute('aria-labelledby', labelEl.id);
        } else if (root.getAttribute('aria-label')) {
          trigger.setAttribute('aria-label', root.getAttribute('aria-label'));
        } else {
          trigger.setAttribute('aria-label', UIKit.locale.t('select.label'));
        }
      })();

      var size = root.getAttribute('data-size');
      if (size) trigger.setAttribute('data-size', size);
      wrap.insertBefore(trigger, root.nextSibling);
      wrap.setAttribute('data-enhanced', '');
      root.setAttribute('tabindex', '-1');
      root.setAttribute('aria-hidden', 'true');

      /* ── Всплывающий список ─────────────────────────────────────────── */
      var popup = document.createElement('div');
      popup.className = 'ui-select__popup';
      popup.setAttribute('id', listboxId);
      popup.setAttribute('role', 'listbox');
      if (trigger.hasAttribute('aria-labelledby')) popup.setAttribute('aria-labelledby', trigger.getAttribute('aria-labelledby'));
      popup.hidden = true;
      document.body.appendChild(popup);

      var isOpen = false;
      var items = [];        /* { index, label, disabled, el } — позиция в видимом списке */
      var activePos = -1;
      var typeBuf = '';
      var typeT = 0;
      var closePopoverListeners = null;

      function optionLabel(opt) {
        return String(opt.label || opt.textContent || '').replace(/\s+/g, ' ').trim();
      }
      function isOptDisabled(opt) {
        var parent = opt.parentNode;
        return !!(opt.disabled || (parent && parent.tagName === 'OPTGROUP' && parent.disabled));
      }

      function sync() {
        var opt = root.options[root.selectedIndex];
        var text = opt ? optionLabel(opt) : '';
        var empty = !opt || opt.value === '' || opt.hasAttribute('data-placeholder');
        valSpan.textContent = text || UIKit.locale.t('select.placeholder');
        trigger.setAttribute('data-empty', empty ? 'true' : 'false');
        trigger.disabled = !!root.disabled;
        if (root.getAttribute('aria-invalid') === 'true') trigger.setAttribute('aria-invalid', 'true');
        else trigger.removeAttribute('aria-invalid');
        if (root.required) trigger.setAttribute('aria-required', 'true');
        else trigger.removeAttribute('aria-required');
        if (root.getAttribute('aria-describedby')) trigger.setAttribute('aria-describedby', root.getAttribute('aria-describedby'));
        else trigger.removeAttribute('aria-describedby');
        if (isOpen) {
          items.forEach(function (it) { it.el.setAttribute('aria-selected', it.index === root.selectedIndex ? 'true' : 'false'); });
        }
      }

      /* Тема/акцент контейнера переносятся на портал, чтобы список выглядел так же */
      function mirrorScope() {
        ['data-ui-theme', 'data-ui-accent'].forEach(function (attr) {
          var holder = root.closest('[' + attr + ']');
          if (holder) popup.setAttribute(attr, holder.getAttribute(attr));
          else popup.removeAttribute(attr);
        });
        /* Направление письма портала повторяет обёртку (портал живёт в body вне rtl-поддерева) */
        popup.setAttribute('dir', getComputedStyle(wrap).direction === 'rtl' ? 'rtl' : 'ltr');
        mirrorVariant();
      }

      /* Вариант оформления (glass): атрибут ставится на обёртку/триггер/попап,
         а токены --ui-glass-* с обёртки копируются на портал (он живёт в body) */
      function mirrorVariant() {
        var variant = root.getAttribute('data-variant') || wrap.getAttribute('data-variant') || '';
        if (variant) {
          if (wrap.getAttribute('data-variant') !== variant) wrap.setAttribute('data-variant', variant);
          if (trigger.getAttribute('data-variant') !== variant) trigger.setAttribute('data-variant', variant);
          popup.setAttribute('data-variant', variant);
        } else {
          wrap.removeAttribute('data-variant');
          trigger.removeAttribute('data-variant');
          popup.removeAttribute('data-variant');
        }
        if (variant === 'glass') {
          var cs = getComputedStyle(wrap);
          GLASS_TOKENS.forEach(function (t) {
            var v = cs.getPropertyValue(t).trim();
            if (v) popup.style.setProperty(t, v); else popup.style.removeProperty(t);
          });
        } else {
          GLASS_TOKENS.forEach(function (t) { popup.style.removeProperty(t); });
        }
      }

      function buildList() {
        popup.textContent = '';
        items = [];
        var options = root.options;
        var lastGroup = null;
        var oi = 0;
        for (var i = 0; i < options.length; i++) {
          var opt = options[i];
          if (opt.hidden) continue;
          var parent = opt.parentNode;
          if (parent && parent.tagName === 'OPTGROUP') {
            if (parent !== lastGroup) {
              lastGroup = parent;
              if (parent.label) {
                var gEl = document.createElement('div');
                gEl.className = 'ui-select__group';
                gEl.setAttribute('role', 'presentation');
                gEl.textContent = parent.label;
                popup.appendChild(gEl);
              }
            }
          } else {
            lastGroup = null;
          }
          var el = document.createElement('div');
          el.className = 'ui-select__option';
          el.setAttribute('role', 'option');
          el.setAttribute('id', uid + '-opt-' + oi);
          el.setAttribute('data-index', String(i));
          var dis = isOptDisabled(opt);
          if (dis) el.setAttribute('aria-disabled', 'true');
          el.setAttribute('aria-selected', i === root.selectedIndex ? 'true' : 'false');
          var txt = document.createElement('span');
          txt.className = 'ui-select__option-text';
          txt.textContent = optionLabel(opt) || '\u00a0';
          el.appendChild(txt);
          popup.appendChild(el);
          items.push({ index: i, label: optionLabel(opt), disabled: dis, el: el });
          oi++;
        }
        if (!items.length) {
          var em = document.createElement('div');
          em.className = 'ui-select__empty';
          em.textContent = UIKit.locale.t('select.empty');
          popup.appendChild(em);
        }
      }

      function setActive(pos, scroll) {
        if (!items.length) {
          activePos = -1;
          trigger.removeAttribute('aria-activedescendant');
          return;
        }
        activePos = Math.max(0, Math.min(items.length - 1, pos));
        items.forEach(function (it, k) {
          if (k === activePos) it.el.setAttribute('data-active', 'true');
          else it.el.removeAttribute('data-active');
        });
        var cur = items[activePos];
        trigger.setAttribute('aria-activedescendant', cur.el.getAttribute('id'));
        if (scroll !== false) {
          try { cur.el.scrollIntoView({ block: 'nearest' }); } catch (e) { /* noop */ }
        }
      }

      function enabledAt(from, dir) {
        var n = items.length;
        if (!n) return -1;
        for (var k = 0; k < n; k++) {
          var pos = ((from + dir * k) % n + n) % n;
          if (!items[pos].disabled) return pos;
        }
        return -1;
      }
      function move(dir) {
        if (!items.length) return;
        var start = activePos < 0 ? enabledAt(0, 1) : activePos;
        var pos = dir > 0 ? enabledAt(start + 1, 1) : enabledAt(start - 1, -1);
        if (pos >= 0) setActive(pos);
      }

      function place() {
        var r = trigger.getBoundingClientRect();
        var rtl = getComputedStyle(trigger).direction === 'rtl';
        popup.style.minWidth = Math.max(160, Math.round(r.width)) + 'px';
        popup.style.maxWidth = Math.min(360, window.innerWidth - 16) + 'px';
        popup.style.left = '0px';
        popup.style.right = 'auto';
        popup.style.top = '0px';
        popup.style.bottom = 'auto';
        popup.style.maxHeight = '';
        var pw = popup.offsetWidth;
        var ph = popup.offsetHeight;
        /* LTR — по левому краю триггера (inline-start), RTL — по правому краю (тоже inline-start) */
        var rawLeft = rtl ? r.right - pw : r.left;
        var left = Math.max(8, Math.min(rawLeft, window.innerWidth - pw - 8));
        var below = window.innerHeight - r.bottom - 8;
        var above = r.top - 8;
        var fitsBelow = ph <= below || below >= above;
        var top = fitsBelow ? r.bottom + 6 : r.top - ph - 6;
        if (top < 8) top = 8;
        if (top + ph > window.innerHeight - 8) {
          popup.style.maxHeight = Math.max(120, window.innerHeight - top - 8) + 'px';
        }
        popup.style.left = Math.round(left) + 'px';
        popup.style.top = Math.round(top) + 'px';
        popup.setAttribute('data-placement', fitsBelow ? 'bottom' : 'top');
      }

      function onDocDown(e) {
        if (!isOpen) return;
        if (popup.contains(e.target) || wrap.contains(e.target)) return;
        close(false);
      }
      function onScroll(e) {
        if (!isOpen) return;
        if (e && e.target && e.target.nodeType === 1 && popup.contains(e.target)) return;
        close(false);
      }
      function onResize() { if (isOpen) close(false); }

      function open() {
        sync();
        if (isOpen || root.disabled) return;
        /* Внутри нативного <dialog open> (top layer) портал в body оказался бы под диалогом —
           монтируем список в сам диалог; вне диалога — как обычно в body. */
        var host = root.closest('dialog[open]') || document.body;
        if (popup.parentNode !== host) host.appendChild(popup);
        buildList();
        mirrorScope();
        isOpen = true;
        popup.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        wrap.setAttribute('data-open', 'true');
        var start = -1;
        items.some(function (it, k) { if (it.index === root.selectedIndex) { start = k; return true; } return false; });
        if (start < 0 || items[start].disabled) start = enabledAt(0, 1);
        popup.style.visibility = 'hidden';
        place();
        popup.style.visibility = '';
        setActive(start, false);
        var offDown = UIKit.on(document, 'pointerdown', onDocDown, { capture: true });
        var offScroll = UIKit.on(window, 'scroll', onScroll, { capture: true, passive: true });
        var offResize = UIKit.on(window, 'resize', onResize);
        closePopoverListeners = function () {
          offDown(); offScroll(); offResize();
          closePopoverListeners = null;
        };
      }

      function close(focusTrigger) {
        if (!isOpen) return;
        isOpen = false;
        popup.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        trigger.removeAttribute('aria-activedescendant');
        wrap.removeAttribute('data-open');
        if (closePopoverListeners) closePopoverListeners();
        if (focusTrigger && document.activeElement !== trigger) trigger.focus();
      }

      function choose(pos) {
        var it = items[pos];
        if (!it || it.disabled) return;
        var changed = root.selectedIndex !== it.index;
        root.selectedIndex = it.index;
        sync();
        close(true);
        if (changed) {
          root.dispatchEvent(new Event('change', { bubbles: true }));
          ctx.emit('change', { value: root.value, index: root.selectedIndex, label: it.label });
        }
      }

      /* ── События триггера ───────────────────────────────────────────── */
      ctx.on(trigger, 'pointerenter', function () { if (!isOpen) sync(); });
      ctx.on(trigger, 'focus', function () { if (!isOpen) sync(); });
      ctx.on(trigger, 'click', function () { if (isOpen) close(true); else open(); });
      ctx.on(trigger, 'keydown', function (e) {
        var k = e.key;
        if (k === 'ArrowDown' || k === 'ArrowUp') {
          e.preventDefault();
          if (!isOpen) { open(); return; }
          move(k === 'ArrowDown' ? 1 : -1);
          return;
        }
        if (k === 'Home' || k === 'End') {
          if (!isOpen) return;
          e.preventDefault();
          var pos = k === 'Home' ? enabledAt(0, 1) : enabledAt(-1, -1);
          if (pos >= 0) setActive(pos);
          return;
        }
        if (k === 'Enter' || k === ' ') {
          e.preventDefault();
          if (!isOpen) { open(); return; }
          if (activePos >= 0) choose(activePos);
          return;
        }
        if (k === 'Escape' || k === 'Esc') {
          if (!isOpen) return;
          e.preventDefault();
          close(true);
          return;
        }
        if (k === 'Tab') {
          if (isOpen) close(false);
          return;
        }
        if (isOpen && k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          var now = performance.now();
          if (now - typeT > 600) typeBuf = '';
          typeT = now;
          typeBuf += k.toLowerCase();
          for (var j = 0; j < items.length; j++) {
            if (!items[j].disabled && items[j].label.toLowerCase().indexOf(typeBuf) === 0) { setActive(j); break; }
          }
        }
      });
      ctx.on(trigger, 'blur', function () { if (isOpen) close(false); });

      /* ── События списка ─────────────────────────────────────────────── */
      ctx.on(popup, 'pointerdown', function (e) { e.preventDefault(); });
      ctx.on(popup, 'click', function (e) {
        var el = e.target.closest ? e.target.closest('.ui-select__option') : null;
        if (!el) return;
        for (var k = 0; k < items.length; k++) {
          if (items[k].el === el) { choose(k); return; }
        }
      });
      ctx.on(popup, 'pointermove', function (e) {
        var el = e.target.closest ? e.target.closest('.ui-select__option') : null;
        if (!el) return;
        for (var k = 0; k < items.length; k++) {
          if (items[k].el === el) {
            if (!items[k].disabled && k !== activePos) setActive(k, false);
            return;
          }
        }
      });

      /* ── Синхронизация с нативным select ────────────────────────────── */
      ctx.on(root, 'change', function () { sync(); });
      var form = root.form || root.closest('form');
      if (form) {
        ctx.on(form, 'reset', function () {
          setTimeout(function () { if (document.contains(root)) sync(); }, 0);
        });
      }

      mirrorVariant();
      sync();

      ctx.own(function () {
        if (isOpen) close(false);
        if (closePopoverListeners) closePopoverListeners();
        if (popup.parentNode !== document.body) document.body.appendChild(popup);
        popup.remove();
        trigger.remove();
        wrap.removeAttribute('data-enhanced');
        wrap.removeAttribute('data-open');
        root.removeAttribute('tabindex');
        root.removeAttribute('aria-hidden');
      });

      return {
        get value() { return root.value; },
        open: open,
        close: function () { close(false); },
        refresh: sync
      };
    }
  });
})();
