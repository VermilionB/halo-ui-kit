/* ui-kit · Resizable (JS) — перетаскиваемый разделитель двух панелей: pointer, клавиатура, ARIA separator.
   Разметка: <div class="ui-resizable" data-ui-resizable data-min="20" data-max="80" data-value="40" [data-direction="vertical"]>
                <div class="ui-resizable__panel">…</div><div class="ui-resizable__panel">…</div>
              </div>
   Разделитель .ui-resizable__handle[role="separator"] (с __grip) создаётся автоматически, если его нет в разметке.
   Клавиатура: ←/→ (horizontal), ↑/↓ (vertical), Home/End — min/max; Shift — двойной шаг data-step (5); двойной клик — data-default.
   События: ui:resizable:input { value }, ui:resizable:change { value }. API: { value, set(v, { silent }), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'resizable.label': 'Изменение размера панелей',
    'resizable.value': '{value}%'
  });

  UIKit.define('resizable', {
    selector: '[data-ui-resizable]',
    create: function (root, ctx) {
      var panels = ctx.$$('.ui-resizable__panel');
      if (panels.length < 2) return {};
      var direction = root.getAttribute('data-direction') === 'vertical' ? 'vertical' : 'horizontal';
      root.setAttribute('data-direction', direction);

      var handle = ctx.$('.ui-resizable__handle') || ctx.$('[role="separator"]');
      if (!handle) {
        handle = document.createElement('div');
        handle.className = 'ui-resizable__handle';
        root.insertBefore(handle, panels[1]);
      }
      if (!handle.querySelector('.ui-resizable__grip')) {
        var grip = document.createElement('span');
        grip.className = 'ui-resizable__grip';
        grip.setAttribute('aria-hidden', 'true');
        handle.appendChild(grip);
      }
      handle.setAttribute('role', 'separator');
      handle.setAttribute('aria-orientation', direction === 'vertical' ? 'horizontal' : 'vertical');
      if (!handle.hasAttribute('aria-label')) handle.setAttribute('aria-label', UIKit.locale.t('resizable.label'));

      var disabled = root.hasAttribute('data-disabled') && root.getAttribute('data-disabled') !== 'false';
      var min = parseFloat(root.getAttribute('data-min'));
      var max = parseFloat(root.getAttribute('data-max'));
      if (!isFinite(min)) min = 20;
      if (!isFinite(max)) max = 80;
      max = Math.max(min, Math.min(100, max));
      min = Math.max(0, Math.min(max, min));
      var step = Math.abs(parseFloat(root.getAttribute('data-step') || '5')) || 5;
      var initial = parseFloat(root.getAttribute('data-value'));
      if (!isFinite(initial)) initial = (min + max) / 2;
      var resetValue = parseFloat(root.getAttribute('data-default'));
      if (!isFinite(resetValue)) resetValue = initial;
      resetValue = clamp(resetValue);

      function clamp(v) { return Math.max(min, Math.min(max, Math.round(v))); }
      var value = clamp(initial);
      var drag = null;

      function paint() {
        root.style.setProperty('--ui-resize', value + '%');
        handle.setAttribute('aria-valuemin', String(Math.round(min)));
        handle.setAttribute('aria-valuemax', String(Math.round(max)));
        handle.setAttribute('aria-valuenow', String(value));
        handle.setAttribute('aria-valuetext', UIKit.locale.t('resizable.value', { value: value }));
      }
      function set(v, opts) {
        opts = opts || {};
        var next = clamp(parseFloat(v));
        if (!isFinite(next)) return value;
        var prev = value;
        value = next;
        paint();
        if (value !== prev) {
          if (opts.input) ctx.emit('input', { value: value });
          if (!opts.silent) ctx.emit('change', { value: value });
        }
        return value;
      }
      function percentFromEvent(e) {
        var r = root.getBoundingClientRect();
        if (direction === 'vertical') return r.height ? ((e.clientY - r.top) / r.height) * 100 : value;
        return r.width ? ((e.clientX - r.left) / r.width) * 100 : value;
      }
      function focusHandle() {
        try { handle.focus({ preventScroll: true }); } catch (e) { try { handle.focus(); } catch (e2) { /* noop */ } }
      }
      function canUse() { return !disabled; }

      if (disabled) {
        handle.setAttribute('aria-disabled', 'true');
        handle.setAttribute('tabindex', '-1');
      } else {
        if (!handle.hasAttribute('tabindex')) handle.setAttribute('tabindex', '0');
        handle.removeAttribute('aria-disabled');
      }

      ctx.on(handle, 'pointerdown', function (e) {
        if (!canUse() || (e.button !== undefined && e.button !== 0)) return;
        e.preventDefault();
        drag = { id: e.pointerId, start: value, moved: false };
        root.classList.add('is-drag');
        try { handle.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
        focusHandle();
      });
      ctx.on(handle, 'pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var next = clamp(percentFromEvent(e));
        if (next !== value) drag.moved = true;
        set(next, { input: true, silent: true });
      });
      function endDrag(e) {
        if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
        var cur = drag;
        drag = null;
        root.classList.remove('is-drag');
        try { handle.releasePointerCapture(cur.id); } catch (err) { /* noop */ }
        if (value !== cur.start) ctx.emit('change', { value: value });
      }
      ctx.on(handle, 'pointerup', endDrag);
      ctx.on(handle, 'pointercancel', endDrag);
      ctx.on(handle, 'dblclick', function () {
        if (canUse()) set(resetValue, {});
      });

      ctx.on(handle, 'keydown', function (e) {
        if (!canUse()) return;
        var delta = 0;
        var s = e.shiftKey ? step * 2 : step;
        if (direction === 'vertical') {
          if (e.key === 'ArrowUp') delta = -s;
          else if (e.key === 'ArrowDown') delta = s;
        } else {
          if (e.key === 'ArrowLeft') delta = -s;
          else if (e.key === 'ArrowRight') delta = s;
        }
        if (e.key === 'Home') { e.preventDefault(); set(min, {}); return; }
        if (e.key === 'End') { e.preventDefault(); set(max, {}); return; }
        if (!delta) return;
        e.preventDefault();
        set(value + delta, {});
      });

      paint();

      return {
        get value() { return value; },
        set: function (v, opts) { return set(v, opts || {}); },
        refresh: paint
      };
    }
  });
})();
