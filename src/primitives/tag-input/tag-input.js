/* ui-kit · TagInput (JS) — поле ввода тегов-чипов: Enter/запятая, Backspace, лимит, дубли, скрытый input.
   Разметка: <div class="ui-tag-input" data-ui-tag-input data-name="skills" data-value="Figma,React" data-max="6"></div>
   Атрибуты: data-value, data-name, data-max, data-separator (по умолчанию «,»), data-placeholder, data-label, data-size, data-disabled.
   Событие: ui:tag-input:change { values }. API: UIKit.get(el, 'tag-input') → { values, add(v), remove(v|i), clear(), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'tag-input.label': 'Теги',
    'tag-input.placeholder': 'Добавить тег…',
    'tag-input.remove': 'Удалить «{tag}»',
    'tag-input.added': 'Тег «{tag}» добавлен',
    'tag-input.removed': 'Тег «{tag}» удалён',
    'tag-input.limit': 'Достигнут лимит тегов: {max}',
    'tag-input.duplicate': 'Тег «{tag}» уже добавлен'
  });

  var X_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  UIKit.define('tag-input', {
    selector: '[data-ui-tag-input]',
    create: function (root, ctx) {
      var disabled = root.hasAttribute('data-disabled') && root.getAttribute('data-disabled') !== 'false';
      var max = Math.max(0, parseInt(root.getAttribute('data-max') || '0', 10) || 0);
      var name = root.getAttribute('data-name') || '';
      var sep = root.getAttribute('data-separator') || ',';
      var label = root.getAttribute('data-label') || UIKit.locale.t('tag-input.label');
      var placeholder = root.getAttribute('data-placeholder') || UIKit.locale.t('tag-input.placeholder');
      var values = [];
      var initial = (root.getAttribute('data-value') || '').split(sep);
      var lower = function (s) { return String(s).trim().toLowerCase(); };
      function indexOfValue(v) {
        var k = lower(v);
        for (var i = 0; i < values.length; i++) if (lower(values[i]) === k) return i;
        return -1;
      }
      initial.forEach(function (raw) {
        var v = String(raw || '').trim();
        if (!v) return;
        if (indexOfValue(v) !== -1) return;
        if (max && values.length >= max) return;
        values.push(v);
      });

      root.textContent = '';
      var control = document.createElement('div');
      control.className = 'ui-tag-input__control';
      var field = document.createElement('input');
      field.type = 'text';
      field.className = 'ui-tag-input__field';
      field.setAttribute('autocomplete', 'off');
      field.setAttribute('autocapitalize', 'off');
      field.setAttribute('spellcheck', 'false');
      field.setAttribute('aria-label', label);
      field.placeholder = placeholder;
      field.disabled = disabled;
      control.appendChild(field);
      root.appendChild(control);

      var hidden = null;
      if (name) {
        hidden = document.createElement('input');
        hidden.type = 'hidden';
        hidden.name = name;
        root.appendChild(hidden);
      }
      var status = document.createElement('span');
      status.className = 'ui-sr-only';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      root.appendChild(status);

      function announce(msg) {
        status.textContent = '';
        status.textContent = msg;
      }
      function sync() {
        if (hidden) hidden.value = values.join(sep);
        root.toggleAttribute('data-full', max > 0 && values.length >= max);
        field.placeholder = max > 0 && values.length >= max ? '' : placeholder;
      }
      function render() {
        Array.prototype.slice.call(control.querySelectorAll('.ui-tag-input__tag')).forEach(function (el) { el.remove(); });
        values.forEach(function (v, i) {
          var tag = document.createElement('span');
          tag.className = 'ui-tag-input__tag';
          var text = document.createElement('span');
          text.className = 'ui-tag-input__text';
          text.textContent = v;
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ui-tag-input__remove';
          btn.setAttribute('data-tag-remove', String(i));
          btn.setAttribute('aria-label', UIKit.locale.t('tag-input.remove', { tag: v }));
          btn.innerHTML = X_ICON;
          btn.disabled = disabled;
          tag.appendChild(text);
          tag.appendChild(btn);
          control.insertBefore(tag, field);
        });
        sync();
      }
      function emitChange() { ctx.emit('change', { values: values.slice() }); }
      function add(raw) {
        if (disabled) return false;
        var v = String(raw === null || raw === undefined ? '' : raw).replace(/\s+/g, ' ').trim();
        if (!v) return false;
        if (indexOfValue(v) !== -1) {
          announce(UIKit.locale.t('tag-input.duplicate', { tag: v }));
          return false;
        }
        if (max && values.length >= max) {
          announce(UIKit.locale.t('tag-input.limit', { max: max }));
          return false;
        }
        values.push(v);
        render();
        emitChange();
        announce(UIKit.locale.t('tag-input.added', { tag: v }));
        return true;
      }
      function removeAt(i) {
        if (disabled || i < 0 || i >= values.length) return false;
        var removed = values.splice(i, 1)[0];
        render();
        emitChange();
        announce(UIKit.locale.t('tag-input.removed', { tag: removed }));
        return true;
      }
      function addMany(text) {
        var parts = String(text || '').split(sep).join('\n').split(/\r?\n/);
        var added = false;
        parts.forEach(function (p) { if (add(p)) added = true; });
        return added;
      }

      ctx.on(field, 'keydown', function (e) {
        if (disabled) return;
        if (e.key === 'Enter' || e.key === sep || (sep === ',' && e.key === ',')) {
          e.preventDefault();
          if (field.value.trim()) {
            if (add(field.value)) field.value = '';
          }
        } else if (e.key === 'Backspace' && !field.value && values.length) {
          e.preventDefault();
          removeAt(values.length - 1);
        }
      });
      ctx.on(field, 'paste', function (e) {
        if (disabled) return;
        var text = e.clipboardData && e.clipboardData.getData ? e.clipboardData.getData('text') : '';
        if (text && (text.indexOf(sep) !== -1 || text.indexOf('\n') !== -1)) {
          e.preventDefault();
          addMany(text);
          field.value = '';
        }
      });
      ctx.on(control, 'click', function (e) {
        if (disabled) return;
        var btn = e.target && e.target.closest ? e.target.closest('[data-tag-remove]') : null;
        if (btn) {
          removeAt(parseInt(btn.getAttribute('data-tag-remove'), 10));
          try { field.focus({ preventScroll: true }); } catch (err) { field.focus(); }
        } else {
          field.focus();
        }
      });

      render();

      return {
        get values() { return values.slice(); },
        add: add,
        remove: function (vOrIndex) {
          if (typeof vOrIndex === 'number') return removeAt(vOrIndex);
          return removeAt(indexOfValue(vOrIndex));
        },
        clear: function () {
          if (disabled || !values.length) return false;
          values = [];
          render();
          emitChange();
          return true;
        },
        refresh: function () { render(); }
      };
    }
  });
})();
