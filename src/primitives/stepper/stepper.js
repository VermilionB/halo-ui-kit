/* ui-kit · Stepper (JS) — числовое поле со счётчиком: кнопки −/+, ввод, клавиатура, границы, ARIA spinbutton.
   Разметка: <div class="ui-stepper" data-ui-stepper data-min="1" data-max="12" data-step="1" data-value="3"
                   data-label="Количество маршрутов" [data-suffix="%"] [data-size="sm"] [data-disabled]></div>
   Событие: ui:stepper:change { value, previous }. API: UIKit.get(el, 'stepper') → { value, set(v, {silent}), stepUp(), stepDown(), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'stepper.label': 'Число',
    'stepper.decrease': 'Уменьшить',
    'stepper.increase': 'Увеличить'
  });

  var ICON_MINUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>';
  var ICON_PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

  function decimalsOf(n) {
    var s = String(n);
    var i = s.indexOf('.');
    return i === -1 ? 0 : s.length - i - 1;
  }

  UIKit.define('stepper', {
    selector: '[data-ui-stepper]',
    create: function (root, ctx) {
      var min = parseFloat(root.getAttribute('data-min'));
      if (isNaN(min)) min = -Infinity;
      var max = parseFloat(root.getAttribute('data-max'));
      if (isNaN(max)) max = Infinity;
      if (max < min) max = min;
      var step = Math.abs(parseFloat(root.getAttribute('data-step') || '1')) || 1;
      var suffix = root.getAttribute('data-suffix') || '';
      var label = root.getAttribute('aria-label') || root.getAttribute('data-label') || UIKit.locale.t('stepper.label');
      var disabled = root.hasAttribute('data-disabled');
      var dec = Math.max(decimalsOf(step), isFinite(min) ? decimalsOf(min) : 0);
      var pow = Math.pow(10, dec + 2);
      var value = parseFloat(root.getAttribute('data-value') !== null ? root.getAttribute('data-value') : (isFinite(min) ? min : 0));
      if (isNaN(value)) value = 0;
      value = clampSnap(value);

      function clampSnap(v) {
        v = Math.max(min, Math.min(max, v));
        var base = isFinite(min) ? min : 0;
        var k = Math.round((v - base) / step);
        v = base + k * step;
        v = Math.max(min, Math.min(max, v));
        return Math.round(v * pow) / pow;
      }
      /* num — машинная запись (точка) для aria-valuenow/min/max; fmt — отображаемая (запятая) */
      function num(v) {
        var s = v.toFixed(Math.min(dec, 6));
        if (dec > 0) s = s.replace(/0+$/, '').replace(/[.,]$/, '');
        return s;
      }
      function fmt(v) { return num(v).replace('.', ','); }
      function parseInput(text) {
        var t = String(text || '').trim().replace(/\s+/g, '').replace(',', '.').replace(/[^\d.+-]/g, '');
        var n = parseFloat(t);
        return isNaN(n) ? null : n;
      }

      /* ── Разметка ───────────────────────────────────────────────────── */
      root.textContent = '';
      var btnDown = document.createElement('button');
      btnDown.type = 'button';
      btnDown.className = 'ui-stepper__btn';
      btnDown.setAttribute('data-step-dir', '-1');
      btnDown.setAttribute('aria-label', UIKit.locale.t('stepper.decrease'));
      btnDown.innerHTML = ICON_MINUS;
      var input = document.createElement('input');
      input.type = 'text';
      input.className = 'ui-stepper__input';
      input.setAttribute('inputmode', dec > 0 ? 'decimal' : 'numeric');
      input.setAttribute('autocomplete', 'off');
      input.setAttribute('spellcheck', 'false');
      input.setAttribute('role', 'spinbutton');
      if (isFinite(min)) input.setAttribute('aria-valuemin', num(min));
      if (isFinite(max)) input.setAttribute('aria-valuemax', num(max));
      input.setAttribute('aria-label', label);
      if (disabled) input.disabled = true;
      var btnUp = document.createElement('button');
      btnUp.type = 'button';
      btnUp.className = 'ui-stepper__btn';
      btnUp.setAttribute('data-step-dir', '1');
      btnUp.setAttribute('aria-label', UIKit.locale.t('stepper.increase'));
      btnUp.innerHTML = ICON_PLUS;
      root.appendChild(btnDown);
      root.appendChild(input);
      if (suffix) {
        var unit = document.createElement('span');
        unit.className = 'ui-stepper__unit';
        unit.setAttribute('aria-hidden', 'true');
        unit.textContent = suffix;
        root.appendChild(unit);
      }
      root.appendChild(btnUp);

      function render() {
        input.value = fmt(value);
        input.setAttribute('aria-valuenow', num(value));
        input.setAttribute('aria-valuetext', fmt(value) + suffix);
        btnDown.disabled = disabled || value <= min;
        btnUp.disabled = disabled || value >= max;
      }
      function commit(next, silent) {
        next = clampSnap(next);
        var previous = value;
        if (next === value) { render(); return false; }
        value = next;
        render();
        if (!silent) ctx.emit('change', { value: value, previous: previous });
        return true;
      }

      ctx.on(btnDown, 'click', function () { commit(value - step, false); });
      ctx.on(btnUp, 'click', function () { commit(value + step, false); });
      ctx.on(input, 'keydown', function (e) {
        if (disabled) return;
        var next = value;
        switch (e.key) {
          case 'ArrowUp': case 'ArrowRight': next = value + step; break;
          case 'ArrowDown': case 'ArrowLeft': next = value - step; break;
          case 'PageUp': next = value + step * 10; break;
          case 'PageDown': next = value - step * 10; break;
          case 'Home': next = isFinite(min) ? min : value; break;
          case 'End': next = isFinite(max) ? max : value; break;
          case 'Enter': {
            e.preventDefault();
            var typed = parseInput(input.value);
            if (typed === null) render(); else commit(typed, false);
            return;
          }
          case 'Escape': e.preventDefault(); render(); return;
          default: return;
        }
        e.preventDefault();
        commit(next, false);
      });
      ctx.on(input, 'blur', function () {
        if (disabled) return;
        var typed = parseInput(input.value);
        if (typed === null) render(); else commit(typed, false);
      });
      ctx.on(input, 'focus', function () { try { input.select(); } catch (e) { /* noop */ } });

      render();

      return {
        get value() { return value; },
        set: function (v, opts) {
          var n = parseFloat(v);
          if (isNaN(n)) return;
          commit(n, !!(opts && opts.silent));
        },
        stepUp: function () { commit(value + step, false); },
        stepDown: function () { commit(value - step, false); },
        refresh: render
      };
    }
  });
})();
