/* ui-kit · Combobox (JS) — поле с фильтруемым списком, strict/free-режимы, скрытый input для формы.
   Разметка:
   <div class="ui-combobox" data-ui-combobox data-mode="strict|free" data-name="pool" data-value="nova">
     <div class="ui-combobox__control">
       <input class="ui-combobox__input" data-combobox-input type="text" placeholder="…" aria-label="…" autocomplete="off">
     </div>
     <div class="ui-combobox__popup" data-combobox-list role="listbox" hidden>
       <button type="button" class="ui-combobox__option" role="option" data-value="nova">Nova <span class="ui-combobox__option-meta">7,4%</span></button>
     </div>
   </div>
   Клавиатура: ↑/↓ — движение по вариантам, Home/End, Enter — выбрать, Esc — закрыть и вернуть текст, Tab — закрыть.
   События: ui:combobox:open {}, ui:combobox:close { reason }, ui:combobox:change { value, label, source }.
   API: { value, label, open(), close(), toggle(), setOptions(list), setValue(v, { silent }), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'combobox.label': 'Выбор из списка',
    'combobox.toggle': 'Открыть список',
    'combobox.clear': 'Очистить',
    'combobox.empty': 'Ничего не найдено'
  });

  var CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  var CLEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function norm(s) {
    return String(s === null || s === undefined ? '' : s).toLowerCase().replace(/\u0451/g, '\u0435').replace(/\s+/g, ' ').trim();
  }

  UIKit.define('combobox', {
    selector: '[data-ui-combobox]',
    create: function (root, ctx) {
      var input = ctx.$('[data-combobox-input]') || ctx.$('.ui-combobox__input');
      var list = ctx.$('[data-combobox-list]') || ctx.$('.ui-combobox__popup');
      if (!input || !list) return {};

      var mode = root.getAttribute('data-mode') === 'free' ? 'free' : 'strict';
      var clearable = root.getAttribute('data-clearable') !== 'false';
      var disabled = root.hasAttribute('data-disabled') && root.getAttribute('data-disabled') !== 'false';
      var base = ctx.uid('combobox');

      var control = ctx.$('.ui-combobox__control') || input.parentElement;
      if (!control || !control.classList.contains('ui-combobox__control')) {
        control = document.createElement('div');
        control.className = 'ui-combobox__control';
        if (input.parentNode) input.parentNode.insertBefore(control, input);
        control.appendChild(input);
      }
      if (!list.classList.contains('ui-combobox__popup')) list.classList.add('ui-combobox__popup');
      if (!list.getAttribute('id')) list.setAttribute('id', base + '-list');
      list.setAttribute('role', 'listbox');
      list.hidden = true;

      input.setAttribute('type', 'text');
      input.setAttribute('role', 'combobox');
      input.setAttribute('aria-haspopup', 'listbox');
      input.setAttribute('aria-expanded', 'false');
      input.setAttribute('aria-controls', list.getAttribute('id'));
      input.setAttribute('aria-autocomplete', 'list');
      input.setAttribute('autocomplete', 'off');
      input.setAttribute('spellcheck', 'false');
      if (!input.hasAttribute('aria-label') && !input.hasAttribute('aria-labelledby')) {
        input.setAttribute('aria-label', root.getAttribute('data-label') || UIKit.locale.t('combobox.label'));
      }

      /* Скрытый input для значения формы */
      var formName = root.getAttribute('data-name') || (input.getAttribute('name') || '');
      if (input.getAttribute('name') && formName) input.removeAttribute('name');
      var valueInput = ctx.$('[data-combobox-value]');
      if (!valueInput && formName) {
        valueInput = document.createElement('input');
        valueInput.type = 'hidden';
        valueInput.setAttribute('data-combobox-value', '');
        valueInput.setAttribute('name', formName);
        root.appendChild(valueInput);
      }

      /* Кнопки toggle / clear */
      var toggleBtn = ctx.$('[data-combobox-toggle]') || ctx.$('.ui-combobox__toggle');
      if (!toggleBtn) {
        toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'ui-combobox__toggle';
        toggleBtn.setAttribute('data-combobox-toggle', '');
        toggleBtn.innerHTML = CHEVRON;
        control.appendChild(toggleBtn);
      }
      toggleBtn.setAttribute('aria-label', toggleBtn.getAttribute('aria-label') || UIKit.locale.t('combobox.toggle'));
      toggleBtn.setAttribute('aria-controls', list.getAttribute('id'));
      toggleBtn.setAttribute('aria-expanded', 'false');
      var clearBtn = null;
      if (clearable) {
        clearBtn = ctx.$('[data-combobox-clear]') || ctx.$('.ui-combobox__clear');
        if (!clearBtn) {
          clearBtn = document.createElement('button');
          clearBtn.type = 'button';
          clearBtn.className = 'ui-combobox__clear';
          clearBtn.setAttribute('data-combobox-clear', '');
          clearBtn.innerHTML = CLEAR;
          control.appendChild(clearBtn);
        }
        clearBtn.setAttribute('aria-label', clearBtn.getAttribute('aria-label') || UIKit.locale.t('combobox.clear'));
      }
      if (disabled) {
        input.disabled = true;
        toggleBtn.disabled = true;
        if (clearBtn) clearBtn.disabled = true;
      }

      var options = [];
      var rendered = [];     /* { opt, el } */
      var emptyEl = null;
      var selected = null;
      var open = false;
      var active = -1;
      var visible = [];
      var lastValue = '';
      var lastLabel = '';
      var baseLabel = '';

      function emitChange(source) {
        var value = currentValue();
        var label = currentLabel();
        if (value === lastValue && label === lastLabel && source !== 'clear') return;
        lastValue = value;
        lastLabel = label;
        ctx.emit('change', { value: value, label: label, source: source });
      }
      function syncHidden() {
        if (valueInput) valueInput.value = currentValue();
      }
      function currentValue() {
        if (mode === 'free') return selected && input.value === selected.label ? selected.value : input.value;
        return selected ? selected.value : '';
      }
      function currentLabel() {
        if (selected && (mode === 'strict' || input.value === selected.label)) return selected.label;
        return mode === 'free' ? input.value : '';
      }
      function syncClear() {
        if (!clearBtn) return;
        clearBtn.hidden = !(input.value.length > 0 || selected);
      }
      function syncValueState() {
        syncHidden();
        syncClear();
        rendered.forEach(function (r) {
          r.el.setAttribute('aria-selected', String(!!selected && selected.value === r.opt.value));
        });
      }

      function renderList() {
        list.textContent = '';
        rendered = [];
        visible = [];
        emptyEl = document.createElement('div');
        emptyEl.className = 'ui-combobox__empty';
        emptyEl.setAttribute('role', 'presentation');
        emptyEl.textContent = UIKit.locale.t('combobox.empty');
        emptyEl.hidden = true;
        options.forEach(function (opt, idx) {
          var el = document.createElement('button');
          el.type = 'button';
          el.className = 'ui-combobox__option';
          el.setAttribute('role', 'option');
          el.setAttribute('id', base + '-opt-' + idx);
          el.setAttribute('tabindex', '-1');
          el.setAttribute('data-value', opt.value);
          if (opt.disabled) {
            el.disabled = true;
            el.setAttribute('aria-disabled', 'true');
          }
          var lab = document.createElement('span');
          lab.className = 'ui-combobox__option-label';
          lab.textContent = opt.label;
          el.appendChild(lab);
          if (opt.meta) {
            var meta = document.createElement('span');
            meta.className = 'ui-combobox__option-meta';
            meta.textContent = opt.meta;
            el.appendChild(meta);
          }
          list.appendChild(el);
          rendered.push({ opt: opt, el: el });
        });
        list.appendChild(emptyEl);
        syncValueState();
      }

      function setActive(idx, scroll) {
        if (active >= 0 && active < rendered.length) {
          rendered[active].el.classList.remove('is-active');
          rendered[active].el.removeAttribute('data-active');
        }
        active = idx;
        if (active < 0 || active >= visible.length) {
          active = -1;
          input.removeAttribute('aria-activedescendant');
          return;
        }
        var item = visible[active];
        item.el.classList.add('is-active');
        item.el.setAttribute('data-active', 'true');
        input.setAttribute('aria-activedescendant', item.el.getAttribute('id'));
        if (scroll && item.el.scrollIntoView) {
          try { item.el.scrollIntoView({ block: 'nearest' }); } catch (e) { /* noop */ }
        }
      }
      function moveActive(delta) {
        if (!visible.length) return;
        var start = active < 0 ? (delta > 0 ? -1 : 0) : active;
        var pos = start;
        for (var k = 0; k < visible.length; k++) {
          pos = ((start + delta * (k + 1)) % visible.length + visible.length) % visible.length;
          if (!visible[pos].opt.disabled) { setActive(pos, true); return; }
        }
      }
      function edgeActive(last) {
        if (!visible.length) return;
        var n = visible.length;
        for (var k = 0; k < n; k++) {
          var pos = last ? n - 1 - k : k;
          if (!visible[pos].opt.disabled) { setActive(pos, true); return; }
        }
      }
      function applyFilter() {
        var typing = !(selected && input.value === selected.label);
        var q = typing ? norm(input.value) : '';
        visible = [];
        rendered.forEach(function (r) {
          var hay = norm(r.opt.label + ' ' + (r.opt.keywords || '') + ' ' + r.opt.value);
          var match = !q || hay.indexOf(q) !== -1;
          r.el.hidden = !match;
          if (match) visible.push(r);
        });
        if (emptyEl) emptyEl.hidden = visible.length > 0;
        var selPos = -1;
        visible.forEach(function (r, i) { if (selected && r.opt.value === selected.value) selPos = i; });
        if (selPos >= 0) setActive(selPos, false);
        else if (visible.length) edgeActive(false);
        else setActive(-1);
      }

      function place() {
        var r = root.getBoundingClientRect();
        var ph = list.offsetHeight || 0;
        var fitsBelow = r.bottom + 8 + ph <= window.innerHeight || window.innerHeight - r.bottom >= r.top;
        root.setAttribute('data-placement', fitsBelow ? 'bottom' : 'top');
      }
      function openFn(reason) {
        if (open || input.disabled || input.readOnly) return;
        open = true;
        root.setAttribute('data-open', 'true');
        input.setAttribute('aria-expanded', 'true');
        toggleBtn.setAttribute('aria-expanded', 'true');
        list.hidden = false;
        applyFilter();
        place();
        ctx.emit('open', { reason: reason || 'api' });
      }
      function normalizeStrict() {
        if (mode !== 'strict') return;
        if (selected && input.value === selected.label) return;
        var q = norm(input.value);
        var exact = null;
        if (q) {
          options.forEach(function (o) { if (!o.disabled && norm(o.label) === q) exact = o; });
          if (!exact) options.forEach(function (o) { if (!o.disabled && norm(o.value) === q) exact = o; });
        }
        if (exact) {
          selected = exact;
          input.value = exact.label;
          syncValueState();
          emitChange('blur');
        } else {
          input.value = selected ? selected.label : '';
          syncValueState();
          if (lastValue !== currentValue()) emitChange('blur');
        }
      }
      function closeFn(reason, focusInput) {
        if (!open) return;
        open = false;
        root.removeAttribute('data-open');
        root.removeAttribute('data-placement');
        input.setAttribute('aria-expanded', 'false');
        toggleBtn.setAttribute('aria-expanded', 'false');
        list.hidden = true;
        setActive(-1);
        if (focusInput) { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }
        if (reason !== 'select') normalizeStrict();
        else if (mode === 'free') emitChange('select');
        syncValueState();
        ctx.emit('close', { reason: reason || 'api' });
      }
      function selectOption(opt, opts) {
        opts = opts || {};
        if (!opt || opt.disabled) return;
        var changed = !selected || selected.value !== opt.value || input.value !== opt.label;
        selected = opt;
        input.value = opt.label;
        syncValueState();
        if (changed && !opts.silent) emitChange(opts.source || 'select');
      }
      function clearValue(source, silent) {
        selected = null;
        input.value = '';
        syncValueState();
        if (!silent) emitChange(source || 'clear');
      }

      /* ── События ─────────────────────────────────────────────────────── */
      ctx.on(input, 'click', function () { if (!open) openFn('input'); });
      ctx.on(input, 'input', function () {
        if (!open) openFn('input');
        if (mode === 'free') {
          if (selected && input.value !== selected.label) selected = null;
          syncValueState();
          emitChange('input');
        } else syncClear();
        applyFilter();
        if (open) place();
      });
      ctx.on(input, 'keydown', function (e) {
        var k = e.key;
        if (k === 'ArrowDown' || k === 'ArrowUp') {
          e.preventDefault();
          if (!open) { openFn('keyboard'); return; }
          if (active < 0) { if (k === 'ArrowDown') edgeActive(false); else edgeActive(true); }
          else moveActive(k === 'ArrowDown' ? 1 : -1);
          return;
        }
        if (k === 'Home' || k === 'End') {
          if (!open) return;
          e.preventDefault();
          edgeActive(k === 'End');
          return;
        }
        if (k === 'Enter') {
          if (!open) return;
          if (active >= 0 && visible[active]) {
            e.preventDefault();
            selectOption(visible[active].opt, { source: 'select' });
            closeFn('select', true);
          }
          return;
        }
        if (k === 'Escape' || k === 'Esc') {
          if (!open) return;
          e.preventDefault();
          e.stopPropagation();
          closeFn('escape', true);
          return;
        }
        if (k === 'Tab') {
          if (open) closeFn('tab', false);
        }
      });
      ctx.on(toggleBtn, 'pointerdown', function (e) { e.preventDefault(); });
      ctx.on(toggleBtn, 'click', function (e) {
        e.preventDefault();
        if (input.disabled) return;
        if (open) closeFn('toggle', true);
        else { try { input.focus({ preventScroll: true }); } catch (err) { input.focus(); } openFn('toggle'); }
      });
      if (clearBtn) {
        ctx.on(clearBtn, 'pointerdown', function (e) { e.preventDefault(); });
        ctx.on(clearBtn, 'click', function (e) {
          e.preventDefault();
          if (input.disabled) return;
          clearValue('clear', false);
          input.focus();
          if (!open) openFn('clear');
        });
      }
      ctx.on(list, 'pointerdown', function (e) { e.preventDefault(); });
      ctx.on(list, 'pointermove', function (e) {
        var el = e.target && e.target.closest ? e.target.closest('.ui-combobox__option') : null;
        if (!el || el.hidden) return;
        for (var i = 0; i < visible.length; i++) {
          if (visible[i].el === el) {
            if (!visible[i].opt.disabled && i !== active) setActive(i, false);
            return;
          }
        }
      });
      ctx.on(list, 'click', function (e) {
        var el = e.target && e.target.closest ? e.target.closest('.ui-combobox__option') : null;
        if (!el || !el.getAttribute('data-value')) return;
        for (var i = 0; i < visible.length; i++) {
          if (visible[i].el === el) {
            selectOption(visible[i].opt, { source: 'select' });
            closeFn('select', true);
            return;
          }
        }
      });
      ctx.on(root, 'focusout', function (e) {
        if (!open) return;
        var to = e.relatedTarget;
        if (to && root.contains(to)) return;
        closeFn('blur', false);
      });
      ctx.on(document, 'pointerdown', function (e) {
        if (!open) return;
        if (root.contains(e.target)) return;
        closeFn('outside', false);
      }, true);
      ctx.on(window, 'resize', function () { if (open) closeFn('resize', false); });
      ctx.on(window, 'scroll', function (e) {
        if (!open) return;
        if (e.target && e.target !== document && root.contains(e.target)) return;
        closeFn('scroll', false);
      }, true);

      /* ── Инициализация ──────────────────────────────────────────────── */
      function readOptionsFromDom() {
        var out = [];
        ctx.$$('.ui-combobox__option', list).forEach(function (el) {
          var labelEl = el.querySelector('.ui-combobox__option-label');
          var metaEl = el.querySelector('.ui-combobox__option-meta');
          var label = labelEl ? labelEl.textContent.trim() : el.textContent.trim();
          if (metaEl) label = label.replace(metaEl.textContent.trim(), '').trim();
          out.push({
            value: el.getAttribute('data-value') !== null ? el.getAttribute('data-value') : label,
            label: el.getAttribute('data-label') || label,
            meta: metaEl ? metaEl.textContent.trim() : (el.getAttribute('data-meta') || ''),
            keywords: el.getAttribute('data-keywords') || '',
            disabled: !!el.disabled || el.getAttribute('aria-disabled') === 'true'
          });
        });
        return out;
      }
      function normalizeOptions(arr) {
        return (Array.isArray(arr) ? arr : []).map(function (o) {
          o = o || {};
          var label = String(o.label !== undefined ? o.label : (o.title !== undefined ? o.title : o.value || ''));
          return {
            value: o.value !== undefined ? String(o.value) : label,
            label: label,
            meta: o.meta !== undefined ? String(o.meta) : '',
            keywords: o.keywords !== undefined ? String(o.keywords) : '',
            disabled: !!o.disabled
          };
        }).filter(function (o) { return o.label.length > 0; });
      }
      function initSelection() {
        var raw = root.getAttribute('data-value');
        if (raw === null || raw === undefined) raw = valueInput ? valueInput.value : input.value;
        raw = String(raw === null || raw === undefined ? '' : raw);
        selected = null;
        if (raw) {
          var q = norm(raw);
          options.forEach(function (o) { if (!o.disabled && (norm(o.value) === q || norm(o.label) === q)) selected = o; });
        }
        if (selected) input.value = selected.label;
        else if (mode === 'strict') input.value = '';
        else input.value = raw;
        syncValueState();
        lastValue = currentValue();
        lastLabel = currentLabel();
      }

      options = readOptionsFromDom();
      if (!options.length) options = normalizeOptions(JSON.parse(root.getAttribute('data-options') || '[]'));
      renderList();
      initSelection();

      return {
        get value() { return currentValue(); },
        get label() { return currentLabel(); },
        open: function () { openFn('api'); },
        close: function () { closeFn('api', false); },
        toggle: function () { if (open) closeFn('toggle', false); else openFn('toggle'); },
        setOptions: function (arr) {
          options = normalizeOptions(arr);
          if (selected) {
            var keep = null;
            options.forEach(function (o) { if (o.value === selected.value) keep = o; });
            selected = keep;
            if (keep) input.value = keep.label;
          }
          renderList();
          syncClear();
          if (open) { applyFilter(); place(); }
        },
        setValue: function (v, opts) {
          opts = opts || {};
          var s = v === null || v === undefined ? '' : String(v);
          if (!s) {
            clearValue('api', !!opts.silent);
            return;
          }
          var hit = null;
          var q = norm(s);
          options.forEach(function (o) { if (!o.disabled && (norm(o.value) === q || norm(o.label) === q)) hit = o; });
          if (hit) { selectOption(hit, { silent: !!opts.silent, source: 'api' }); syncValueState(); return; }
          if (mode === 'free') {
            selected = null;
            input.value = s;
            syncValueState();
            if (!opts.silent) emitChange('api');
          }
        },
        refresh: function () {
          syncValueState();
          if (open) applyFilter();
        }
      };
    }
  });
})();
