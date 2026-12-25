/* ui-kit · Gauge (JS) — кольцевой слайдер: 72 деления, маркер, drag и клавиатура.
   Атрибуты: data-value (0..100), data-min (0), data-max (100), data-step (1), data-suffix ("%"),
             data-label, data-caption, data-animate="false".
   Движение (SPEC 4.5): любое изменение значения анимируется — API set() идёт по
   easeOut (кубический) 520ms: отклик сразу, но заполнение заметно едет всю дистанцию,
   а не «прыгает» за первые 100ms; стрелки клавиатуры — 240ms easeOut,
   PageUp/PageDown — 320ms easeOut, Home/End — 360ms easeOut; перетаскивание следует
   за пальцем/курсором напрямую. Анимации прерываемы: новое значение продолжает путь с текущей позиции.
   Активная дуга всегда окрашена непрерывным градиентом от старта (opacity 0.38) к голове (1.0) — без ступенек
   и обрывов; последние 10 делений помечаются is-head как продолжение градиента. Ореол маркера растягивается
   по скорости движения (как при перетаскивании) и сжимается при торможении.
   Событие ui:gauge:change { value, fraction, percent } летит по ходу анимации и в конце.
   API: UIKit.get(el, 'gauge') → { value, set(value, { animate, duration, easing, silent }), setLabel, setCaption }.
   set(v) анимирует по умолчанию; { animate: false } — мгновенно. */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var CX = 120, CY = 120, R_TICK_OUT = 106, R_TICK_IN = 94, R_HEAD_IN = 89, R_TRACK = 116, R_DISC = 76;

  UIKit.locale.define({
    'gauge.label': 'Значение'
  });

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function el(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }

  UIKit.define('gauge', {
    selector: '[data-ui-gauge]',
    create: function (root, ctx) {
      var uid = ctx.uid('gauge');
      var min = parseFloat(root.getAttribute('data-min') || '0');
      var max = parseFloat(root.getAttribute('data-max') || '100');
      if (!isFinite(min)) min = 0;
      if (!isFinite(max) || max <= min) max = min + 100;
      var step = Math.abs(parseFloat(root.getAttribute('data-step') || '1')) || 1;
      var suffix = root.getAttribute('data-suffix');
      if (suffix === null) suffix = '%';
      var N = 72;
      var value = parseFloat(root.getAttribute('data-value') || '0');
      if (!isFinite(value)) value = min;
      value = clamp(value, min, max);
      var animateIn = root.getAttribute('data-animate') !== 'false' && !UIKit.motion.reduced;
      var reduced = UIKit.motion.reduced;

      /* ── Разметка ───────────────────────────────────────────────────── */
      root.textContent = '';
      var svg = el('svg', {
        'class': 'ui-gauge__svg', viewBox: '0 0 240 240', tabindex: '0',
        role: 'slider', 'aria-valuemin': String(min), 'aria-valuemax': String(max),
        'aria-label': root.getAttribute('aria-label') || UIKit.locale.t('gauge.label')
      });
      var defs = el('defs');
      var grad = el('radialGradient', { id: uid + '-disc', cx: '.38', cy: '.3', r: '.85' });
      grad.appendChild(el('stop', { offset: '0', 'stop-color': 'var(--ui-surface-active)' }));
      grad.appendChild(el('stop', { offset: '.6', 'stop-color': 'var(--ui-surface)' }));
      grad.appendChild(el('stop', { offset: '1', 'stop-color': 'var(--ui-bg-sunken)' }));
      defs.appendChild(grad);
      svg.appendChild(defs);
      svg.appendChild(el('circle', { 'class': 'ui-gauge__track', cx: CX, cy: CY, r: R_TRACK }));
      var gTicks = el('g');
      var ticks = [];
      for (var i = 0; i < N; i++) {
        var a = -Math.PI / 2 + (i / N) * Math.PI * 2;
        var ln = el('line', {
          'class': 'ui-gauge__tick',
          x1: (CX + Math.cos(a) * R_TICK_IN).toFixed(2), y1: (CY + Math.sin(a) * R_TICK_IN).toFixed(2),
          x2: (CX + Math.cos(a) * R_TICK_OUT).toFixed(2), y2: (CY + Math.sin(a) * R_TICK_OUT).toFixed(2)
        });
        gTicks.appendChild(ln);
        ticks.push(ln);
      }
      svg.appendChild(gTicks);
      svg.appendChild(el('circle', { 'class': 'ui-gauge__disc', cx: CX, cy: CY, r: R_DISC, fill: 'url(#' + uid + '-disc)' }));
      var halo = el('circle', { 'class': 'ui-gauge__knob-halo', cx: CX, cy: CY - R_TRACK, r: '11' });
      var dot = el('circle', { 'class': 'ui-gauge__knob-dot', cx: CX, cy: CY - R_TRACK, r: '5.5' });
      svg.appendChild(halo);
      svg.appendChild(dot);
      root.appendChild(svg);

      var center = document.createElement('div');
      center.className = 'ui-gauge__center';
      var labelEl = document.createElement('span');
      labelEl.className = 'ui-gauge__label';
      labelEl.textContent = root.getAttribute('data-label') || '';
      var valueEl = document.createElement('span');
      valueEl.className = 'ui-gauge__value';
      var captionEl = document.createElement('span');
      captionEl.className = 'ui-gauge__caption';
      captionEl.textContent = root.getAttribute('data-caption') || '';
      center.appendChild(labelEl);
      center.appendChild(valueEl);
      center.appendChild(captionEl);
      root.appendChild(center);

      /* ── Отрисовка ──────────────────────────────────────────────────── */
      /* heat (0..1) — скорость движения: 0 в покое, 1 на полном ходу/при drag (растягивает ореол маркера).
         Градиент активной дуги показывается всегда и строится непрерывно по всей длине от старта (opacity 0.38)
         до головы (1.0): никаких скачков и отдельного «шлейфа» с разрывом. Последние HEAD делений дополнительно
         помечаются is-head (для стилей/тестов), их яркость — продолжение того же градиента. */
      var HEAD = 10;
      var shown = value;
      var lastCls = new Array(N);
      var lastOp = new Array(N);
      function paint(v, heat) {
        shown = clamp(v, min, max);
        var frac = (shown - min) / (max - min);
        var lit = frac * N;
        for (var i = 0; i < N; i++) {
          var cls = 'ui-gauge__tick';
          var op = '';
          if (i < lit) {
            var t = lit > 0 ? (i + 0.5) / lit : 1;
            if (t > 1) t = 1;
            cls += ' is-on';
            if (i >= lit - HEAD) cls += ' is-head';
            op = (0.38 + 0.62 * t).toFixed(3);
          }
          if (lastCls[i] !== cls) { ticks[i].setAttribute('class', cls); lastCls[i] = cls; }
          if (lastOp[i] !== op) {
            if (op) ticks[i].setAttribute('opacity', op); else ticks[i].removeAttribute('opacity');
            lastOp[i] = op;
          }
        }
        var a = -Math.PI / 2 + frac * Math.PI * 2;
        var mx = CX + Math.cos(a) * R_TRACK;
        var my = CY + Math.sin(a) * R_TRACK;
        halo.setAttribute('cx', mx.toFixed(2)); halo.setAttribute('cy', my.toFixed(2));
        dot.setAttribute('cx', mx.toFixed(2)); dot.setAttribute('cy', my.toFixed(2));
        var stretch = heat ? clamp(heat, 0, 1) : 0;
        halo.setAttribute('r', (11 + 5 * stretch).toFixed(2));
        valueEl.textContent = Math.round(shown) + suffix;
        svg.setAttribute('aria-valuenow', String(Math.round(shown)));
        svg.setAttribute('aria-valuetext', Math.round(shown) + suffix);
      }

      function emitChange(v) {
        var val = v === undefined ? value : v;
        var frac = (val - min) / (max - min);
        ctx.emit('change', { value: val, fraction: frac, percent: Math.round(frac * 100) });
      }

      /* ── Анимация значения через общий тикер ────────────────────────── */
      var cancelTick = null;
      var anim = null;

      function stopAnim() {
        if (cancelTick) { cancelTick(); cancelTick = null; }
        anim = null;
      }
      function liquidDuration() {
        var cs = getComputedStyle(root);
        var d = (cs.getPropertyValue('--ui-dur-liquid') || '').trim();
        var ms = /ms$/.test(d) ? parseFloat(d) : (/s$/.test(d) ? parseFloat(d) * 1000 : 520);
        return isNaN(ms) || !ms ? 520 : ms;
      }

      function animateTo(target, opts) {
        opts = opts || {};
        stopAnim();
        target = clamp(target, min, max);
        var silent = !!opts.silent;
        var dur = opts.duration !== undefined ? opts.duration : (opts.quick ? 240 : liquidDuration());
        var ease = typeof opts.easing === 'function' ? opts.easing : UIKit.util.easeOut;
        var from = shown;
        if (reduced || Math.abs(target - from) < 1e-4) {
          value = target;
          paint(target, 0);
          if (!silent) emitChange(target);
          return;
        }
        value = target; /* командное (целевое) значение */
        var now = performance.now();
        anim = {
          from: from, to: target, t0: now, dur: Math.max(1, dur), ease: ease, silent: silent,
          lastEmitted: from, lastShown: from, lastTs: now, range: max - min
        };
        cancelTick = ctx.ticker.add(function (dt, ts) {
          if (!anim) return;
          var p = clamp((ts - anim.t0) / anim.dur, 0, 1);
          var v = anim.from + (anim.to - anim.from) * anim.ease(p);
          /* скорость в долях шкалы за секунду → растяжение ореола */
          var dts = (ts - anim.lastTs) / 1000;
          var heat = 0;
          if (dts > 0.0005 && anim.range > 0) heat = clamp(Math.abs(v - anim.lastShown) / dts / anim.range / 2.4, 0, 1);
          anim.lastTs = ts;
          anim.lastShown = v;
          paint(v, heat);
          if (!anim.silent && Math.abs(v - anim.lastEmitted) > 1e-6) {
            anim.lastEmitted = v;
            emitChange(v);
          }
          if (p >= 1) {
            var s = anim.silent;
            var to = anim.to;
            stopAnim();
            value = to;
            paint(to, 0);
            if (!s) emitChange(to);
          }
        });
      }
      ctx.own(stopAnim);

      /* Мгновенная установка (drag / animate:false); heat — растяжение ореола */
      function commit(next, opts) {
        opts = opts || {};
        next = clamp(next, min, max);
        stopAnim();
        value = next;
        paint(next, opts.heat || 0);
        if (!opts.silent) emitChange(next);
      }

      /* ── Указатель: перетаскивание (следует напрямую) ───────────────── */
      var dragging = false, activeId = null;
      function valueFromEvent(e) {
        var r = svg.getBoundingClientRect();
        if (!r.width || !r.height) return value;
        var dx = e.clientX - (r.left + r.width / 2);
        var dy = e.clientY - (r.top + r.height / 2);
        var angle = Math.atan2(dy, dx) + Math.PI / 2; /* 0 — сверху, по часовой */
        var t = ((angle / (Math.PI * 2)) % 1 + 1) % 1;
        return min + t * (max - min);
      }
      function onDown(e) {
        if (e.button !== undefined && e.button !== 0) return;
        stopAnim();
        dragging = true; activeId = e.pointerId;
        root.classList.add('is-drag');
        try { svg.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
        commit(valueFromEvent(e), { heat: 1 });
        e.preventDefault();
      }
      function onMove(e) {
        if (!dragging || e.pointerId !== activeId) return;
        commit(valueFromEvent(e), { heat: 1 });
      }
      function onUp(e) {
        if (!dragging || (e.pointerId !== undefined && e.pointerId !== activeId)) return;
        dragging = false; activeId = null;
        root.classList.remove('is-drag');
        paint(shown, 0);
        try { svg.releasePointerCapture(e.pointerId); } catch (err) { /* noop */ }
      }
      ctx.on(svg, 'pointerdown', onDown);
      ctx.on(svg, 'pointermove', onMove);
      ctx.on(svg, 'pointerup', onUp);
      ctx.on(svg, 'pointercancel', onUp);

      /* ── Клавиатура (плавные шаги, прерываемые повторы) ─────────────── */
      ctx.on(svg, 'keydown', function (e) {
        var delta = 0;
        switch (e.key) {
          case 'ArrowRight': case 'ArrowUp': delta = step; break;
          case 'ArrowLeft': case 'ArrowDown': delta = -step; break;
          case 'PageUp': delta = step * 10; break;
          case 'PageDown': delta = -step * 10; break;
          case 'Home': e.preventDefault(); animateTo(min, { duration: 360, easing: UIKit.util.easeOut }); return;
          case 'End': e.preventDefault(); animateTo(max, { duration: 360, easing: UIKit.util.easeOut }); return;
          default: return;
        }
        e.preventDefault();
        var target = clamp(value + delta, min, max);
        if (Math.abs(delta) >= step * 5) animateTo(target, { duration: 320, easing: UIKit.util.easeOut });
        else animateTo(target, { quick: true });
      });

      /* ── Старт ──────────────────────────────────────────────────────── */
      paint(value);
      if (animateIn) {
        shown = min;
        paint(min);
        var stopVis = UIKit.visible(root, function (vis) {
          if (!vis) return;
          stopVis();
          animateTo(value, { silent: true, duration: 700, easing: UIKit.util.easeOut });
        }, { threshold: 0.25 });
        ctx.own(stopVis);
      }

      return {
        get value() { return value; },
        set: function (v, o) {
          o = o || {};
          var next = clamp(+v, min, max);
          if (isNaN(next)) return;
          if (o.animate === false) commit(next, { silent: !!o.silent });
          else animateTo(next, { silent: !!o.silent, duration: o.duration, easing: o.easing });
        },
        setLabel: function (text) { labelEl.textContent = text || ''; },
        setCaption: function (text) { captionEl.textContent = text || ''; }
      };
    }
  });
})();
