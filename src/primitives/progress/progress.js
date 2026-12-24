/* ui-kit · Progress (JS) — полоса и кольцо прогресса.
   Полоса: <div class="ui-progress" data-ui-progress data-value="64" data-label="Загрузка"></div>
   Кольцо: <div class="ui-progress ui-progress--ring" data-ui-progress data-value="72" data-caption="готово" aria-label="Готовность"></div>
   Атрибуты: data-value, data-max (100), data-tone (accent|success|warning|danger), data-label, data-caption,
             data-indeterminate (полоса, без значения), data-size у кольца → --ui-progress-size.
   API: UIKit.get(el, 'progress') → { value, indeterminate, set(v), setIndeterminate(bool), refresh() }.
   Событие: ui:progress:change { value, percent }. role="progressbar" + aria-valuemin/max/now ставятся автоматически. */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';

  UIKit.define('progress', {
    selector: '[data-ui-progress]',
    create: function (root, ctx) {
      var ring = root.classList.contains('ui-progress--ring');
      var max = parseFloat(root.getAttribute('data-max') || '100');
      if (!isFinite(max) || max <= 0) max = 100;
      var min = 0;
      var value = parseFloat(root.getAttribute('data-value') || '0');
      if (!isFinite(value)) value = 0;
      value = Math.max(min, Math.min(max, value));
      var label = root.getAttribute('data-label') || '';
      var caption = root.getAttribute('data-caption') || '';
      var indeterminate = root.hasAttribute('data-indeterminate') && !ring;

      if (ring && root.getAttribute('data-size')) {
        var sz = parseFloat(root.getAttribute('data-size'));
        if (isFinite(sz) && sz > 0) root.style.setProperty('--ui-progress-size', sz + 'px');
      }
      if (!root.hasAttribute('role')) root.setAttribute('role', 'progressbar');
      root.setAttribute('aria-valuemin', String(min));
      root.setAttribute('aria-valuemax', String(max));
      if (label && !root.hasAttribute('aria-label')) root.setAttribute('aria-label', label);

      root.textContent = '';
      var valueEl = null;
      if (ring) {
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', 'ui-progress__svg');
        svg.setAttribute('viewBox', '0 0 120 120');
        svg.setAttribute('aria-hidden', 'true');
        var track = document.createElementNS(NS, 'circle');
        track.setAttribute('class', 'ui-progress__ring-track');
        track.setAttribute('cx', '60'); track.setAttribute('cy', '60'); track.setAttribute('r', '52');
        var fill = document.createElementNS(NS, 'circle');
        fill.setAttribute('class', 'ui-progress__ring-fill');
        fill.setAttribute('cx', '60'); fill.setAttribute('cy', '60'); fill.setAttribute('r', '52');
        fill.setAttribute('pathLength', '100');
        svg.appendChild(track);
        svg.appendChild(fill);
        root.appendChild(svg);
        var center = document.createElement('span');
        center.className = 'ui-progress__center';
        valueEl = document.createElement('b');
        valueEl.className = 'ui-progress__num';
        center.appendChild(valueEl);
        if (caption) {
          var cap = document.createElement('span');
          cap.className = 'ui-progress__cap';
          cap.textContent = caption;
          center.appendChild(cap);
        }
        root.appendChild(center);
      } else {
        if (label) {
          var head = document.createElement('div');
          head.className = 'ui-progress__head';
          var lab = document.createElement('span');
          lab.className = 'ui-progress__label';
          lab.textContent = label;
          head.appendChild(lab);
          valueEl = document.createElement('span');
          valueEl.className = 'ui-progress__value';
          head.appendChild(valueEl);
          root.appendChild(head);
        }
        var bar = document.createElement('div');
        bar.className = 'ui-progress__track';
        var barFill = document.createElement('div');
        barFill.className = 'ui-progress__fill';
        bar.appendChild(barFill);
        root.appendChild(bar);
      }

      function render() {
        var p = Math.max(0, Math.min(1, (value - min) / (max - min)));
        root.style.setProperty('--ui-progress-p', p.toFixed(4));
        if (valueEl) valueEl.textContent = Math.round(p * 100) + '%';
        if (indeterminate) {
          root.setAttribute('data-indeterminate', '');
          root.removeAttribute('aria-valuenow');
        } else {
          root.removeAttribute('data-indeterminate');
          root.setAttribute('aria-valuenow', String(Math.round(value)));
        }
      }
      render();

      return {
        get value() { return value; },
        get indeterminate() { return indeterminate; },
        set: function (v) {
          var next = parseFloat(v);
          if (isNaN(next)) return;
          value = Math.max(min, Math.min(max, next));
          indeterminate = false;
          render();
          ctx.emit('change', { value: value, percent: Math.round((value - min) / (max - min) * 100) });
        },
        setIndeterminate: function (on) {
          if (ring) return;
          indeterminate = !!on;
          render();
        },
        refresh: render
      };
    }
  });
})();
