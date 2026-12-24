/* ui-kit · Slider (JS) — ползунок значения и диапазона: drag, клавиатура, ARIA, события.
   Разметка: <div class="ui-slider" data-ui-slider data-min="0" data-max="100" data-value="40" data-step="1"
                   data-label="Комиссия" data-suffix="%"></div>
   Диапазон: добавить data-range и data-value="25,75".
   События: ui:slider:input { value, values } (во время перетаскивания), ui:slider:change { value, values }
   (отпускание указателя или шаг с клавиатуры). API: UIKit.get(el, 'slider') → { value, values, set(v, {silent}), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'slider.label': 'Значение',
    'slider.rangeMin': '{label} — минимум',
    'slider.rangeMax': '{label} — максимум'
  });

  function decimalsOf(n) {
    var s = String(n);
    var i = s.indexOf('.');
    return i === -1 ? 0 : s.length - i - 1;
  }

  UIKit.define('slider', {
    selector: '[data-ui-slider]',
    create: function (root, ctx) {
      var range = root.hasAttribute('data-range');
      var min = parseFloat(root.getAttribute('data-min'));
      if (!isFinite(min)) min = 0;
      var max = parseFloat(root.getAttribute('data-max'));
      if (!isFinite(max) || max <= min) max = min + 100;
      var step = Math.abs(parseFloat(root.getAttribute('data-step') || '1')) || 1;
      var span = max - min;
      var suffix = root.getAttribute('data-suffix') || '';
      var label = root.getAttribute('aria-label') || root.getAttribute('data-label') || UIKit.locale.t('slider.label');
      var dec = Math.max(decimalsOf(step), decimalsOf(min));
      var disabled = root.hasAttribute('data-disabled');
      var pow = Math.pow(10, dec + 2);

      function snap(v) {
        v = Math.max(min, Math.min(max, v));
        var k = Math.round((v - min) / step);
        v = min + k * step;
        return Math.round(v * pow) / pow;
      }
      function parseValue(raw) {
        return String(raw === null || raw === undefined ? '' : raw).split(/[,\s]+/).map(parseFloat).filter(function (n) { return !isNaN(n); });
      }
      var init = parseValue(root.getAttribute('data-value') !== null ? root.getAttribute('data-value') : (range ? min + ',' + max : min + span / 2));
      var v0 = snap(init.length ? init[0] : (range ? min : min + span / 2));
      var v1 = range ? snap(init.length > 1 ? init[1] : max) : v0;
      if (range && v0 > v1) { var swap = v0; v0 = v1; v1 = swap; }

      /* fmt — машинная запись (точка) для aria-valuenow/min/max; txt — человеческая (запятая) для aria-valuetext */
      function fmt(v) {
        var s = v.toFixed(dec);
        if (dec > 0) s = s.replace(/0+$/, '').replace(/[.,]$/, '');
        return s;
      }
      function txt(v) { return fmt(v).replace('.', ',') + suffix; }

      /* ── Разметка ───────────────────────────────────────────────────── */
      root.textContent = '';
      if (range) root.classList.add('ui-slider--range');
      if (disabled) root.classList.add('is-disabled');
      var track = document.createElement('div');
      track.className = 'ui-slider__track';
      var fill = document.createElement('div');
      fill.className = 'ui-slider__fill';
      track.appendChild(fill);
      var count = range ? 2 : 1;
      var thumbs = [];
      for (var i = 0; i < count; i++) {
        var th = document.createElement('div');
        th.className = 'ui-slider__thumb';
        th.setAttribute('role', 'slider');
        th.setAttribute('tabindex', disabled ? '-1' : '0');
        th.setAttribute('aria-valuemin', fmt(min));
        th.setAttribute('aria-valuemax', fmt(max));
        th.setAttribute('aria-orientation', 'horizontal');
        th.setAttribute('aria-label', range
          ? UIKit.locale.t(i === 0 ? 'slider.rangeMin' : 'slider.rangeMax', { label: label })
          : label);
        th.setAttribute('data-thumb', String(i));
        track.appendChild(th);
        thumbs.push(th);
      }
      root.appendChild(track);

      function currentValues() { return range ? [v0, v1] : [v0]; }
      function result() { return range ? [v0, v1] : v0; }
      function isRtl() { return getComputedStyle(root).direction === 'rtl'; }
      function render() {
        var rtl = isRtl();
        var p0 = (v0 - min) / span;
        var p1 = range ? (v1 - min) / span : p0;
        /* Физические координаты от левого края: в RTL значение 0 — справа, поэтому позиция зеркалируется (1 − p) */
        var x0 = rtl ? 1 - p0 : p0;
        var x1 = rtl ? 1 - p1 : p1;
        var fillStart, fillSpan;
        if (range) {
          fillStart = Math.min(x0, x1);
          fillSpan = Math.abs(x1 - x0);
        } else {
          fillStart = rtl ? 1 - p0 : 0;
          fillSpan = p0;
        }
        fill.style.transform = 'translateX(' + (fillStart * 100).toFixed(3) + '%) scaleX(' + fillSpan.toFixed(4) + ')';
        thumbs[0].style.left = (x0 * 100).toFixed(3) + '%';
        thumbs[0].setAttribute('aria-valuenow', fmt(v0));
        thumbs[0].setAttribute('aria-valuetext', txt(v0));
        if (range) {
          thumbs[1].style.left = (x1 * 100).toFixed(3) + '%';
          thumbs[1].setAttribute('aria-valuenow', fmt(v1));
          thumbs[1].setAttribute('aria-valuetext', txt(v1));
        }
      }
      function emitCommit() {
        var detail = { value: result(), values: currentValues() };
        ctx.emit('input', detail);
        ctx.emit('change', detail);
      }
      function setThumb(idx, next, commit) {
        if (disabled) return false;
        next = snap(next);
        var changed = false;
        if (range) {
          if (idx === 0) { next = Math.min(next, v1); if (next !== v0) { v0 = next; changed = true; } }
          else { next = Math.max(next, v0); if (next !== v1) { v1 = next; changed = true; } }
        } else if (next !== v0) { v0 = next; changed = true; }
        if (changed) {
          render();
          if (commit) emitCommit();
          else ctx.emit('input', { value: result(), values: currentValues() });
        }
        return changed;
      }
      function valueFromX(clientX) {
        var r = track.getBoundingClientRect();
        if (!r.width) return v0;
        var p = isRtl() ? (r.right - clientX) / r.width : (clientX - r.left) / r.width;
        p = Math.max(0, Math.min(1, p));
        return min + p * span;
      }

      /* ── Указатель ──────────────────────────────────────────────────── */
      var drag = null;
      ctx.on(root, 'pointerdown', function (e) {
        if (disabled) return;
        if (e.button !== undefined && e.button !== 0) return;
        var thumbEl = e.target && e.target.closest ? e.target.closest('.ui-slider__thumb') : null;
        var fromX = valueFromX(e.clientX);
        var idx = 0;
        if (range) idx = thumbEl ? parseInt(thumbEl.getAttribute('data-thumb'), 10) : (Math.abs(fromX - v0) <= Math.abs(fromX - v1) ? 0 : 1);
        var th = thumbs[idx];
        drag = { idx: idx, id: e.pointerId, moved: false };
        root.classList.add('is-drag');
        for (var i = 0; i < thumbs.length; i++) thumbs[i].classList.remove('is-active');
        th.classList.add('is-active');
        try { th.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
        try { th.focus({ preventScroll: true }); } catch (err) { /* noop */ }
        if (!thumbEl && setThumb(idx, fromX, false)) drag.moved = true;
        e.preventDefault();
      });
      ctx.on(root, 'pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (setThumb(drag.idx, valueFromX(e.clientX), false)) drag.moved = true;
      });
      function onUp(e) {
        if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
        var cur = drag;
        drag = null;
        root.classList.remove('is-drag');
        for (var i = 0; i < thumbs.length; i++) thumbs[i].classList.remove('is-active');
        try { thumbs[cur.idx].releasePointerCapture(cur.id); } catch (err) { /* noop */ }
        if (cur.moved) emitCommit();
      }
      ctx.on(root, 'pointerup', onUp);
      ctx.on(root, 'pointercancel', onUp);

      /* ── Клавиатура ─────────────────────────────────────────────────── */
      ctx.on(root, 'keydown', function (e) {
        var th = e.target && e.target.closest ? e.target.closest('.ui-slider__thumb') : null;
        if (!th || disabled) return;
        var idx = parseInt(th.getAttribute('data-thumb'), 10) || 0;
        var cur = idx === 0 ? v0 : v1;
        var next = cur;
        var rtl = isRtl();
        switch (e.key) {
          case 'ArrowRight': next = rtl ? cur - step : cur + step; break;
          case 'ArrowLeft': next = rtl ? cur + step : cur - step; break;
          case 'ArrowUp': next = cur + step; break;
          case 'ArrowDown': next = cur - step; break;
          case 'PageUp': next = cur + step * 10; break;
          case 'PageDown': next = cur - step * 10; break;
          case 'Home': next = range && idx === 1 ? v0 : min; break;
          case 'End': next = range && idx === 0 ? v1 : max; break;
          default: return;
        }
        e.preventDefault();
        setThumb(idx, next, true);
      });

      render();

      return {
        get value() { return result(); },
        get values() { return currentValues(); },
        set: function (v, opts) {
          if (range) {
            var arr = Array.isArray(v) ? v : parseValue(v);
            arr = arr.map(parseFloat).filter(function (n) { return !isNaN(n); });
            if (arr.length < 2) return;
            var a = snap(arr[0]), b = snap(arr[1]);
            if (a > b) { var t = a; a = b; b = t; }
            v0 = a; v1 = b;
          } else {
            var n = parseFloat(v);
            if (isNaN(n)) return;
            v0 = snap(n);
          }
          render();
          if (!opts || !opts.silent) emitCommit();
        },
        refresh: render
      };
    }
  });
})();
