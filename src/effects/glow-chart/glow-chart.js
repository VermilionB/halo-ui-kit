/* ui-kit · GlowChart (JS) — линейный график со свечением, прорисовкой слева направо,
   hover-тултипом и плавной интерполяцией данных (SPEC 4.5, паттерн 5).
   Атрибуты: data-values="0.2,0.35,...", data-labels='["Пн","Вт",…]', data-format="percent|number",
             data-animate="false" (без прорисовки), data-aspect? — через CSS --ui-chart-aspect.
   API: UIKit.get(el, 'glow-chart') → { setValues(values, {animate}), setFormatter(fn), refresh() }
        formatter({ index, fraction, value, norm, label }) → строка для тултипа. */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function el(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }

  UIKit.define('glow-chart', {
    selector: '[data-ui-glow-chart]',
    create: function (root, ctx) {
      var uid = ctx.uid('chart');
      var state = {
        W: 0, H: 0,
        values: [],
        from: [], to: [],
        reveal: 1,
        mixP: 1,
        hover: null, /* нормализованный x 0..1 */
        formatter: null,
        pad: { top: 16, right: 14, bottom: 22, left: 14 }
      };

      /* aria-label на контейнере графика допустим только с ролью: без неё считаем график образом */
      var hadRole = root.hasAttribute('role');
      if (!hadRole && root.hasAttribute('aria-label')) root.setAttribute('role', 'img');
      ctx.own(function () { if (!hadRole && root.getAttribute('role') === 'img') root.removeAttribute('role'); });

      root.textContent = '';
      var svg = el('svg', { 'class': 'ui-chart__svg', viewBox: '0 0 600 200', 'aria-hidden': 'true', focusable: 'false' });
      root.appendChild(svg);
      var tip = document.createElement('div');
      tip.className = 'ui-chart__tip';
      tip.setAttribute('aria-hidden', 'true');
      root.appendChild(tip);

      var defs = el('defs');
      var gradId = uid + '-area';
      var grad = el('linearGradient', { id: gradId, x1: '0', y1: '0', x2: '0', y2: '1' });
      var st1 = el('stop', { offset: '0', 'stop-color': 'var(--ui-accent)', 'stop-opacity': '.28' });
      var st2 = el('stop', { offset: '1', 'stop-color': 'var(--ui-accent)', 'stop-opacity': '0' });
      grad.appendChild(st1); grad.appendChild(st2); defs.appendChild(grad);
      var clipId = uid + '-clip';
      var clip = el('clipPath', { id: clipId });
      var clipRect = el('rect', { x: '0', y: '-30', width: '0', height: '0' });
      clip.appendChild(clipRect); defs.appendChild(clip);
      svg.appendChild(defs);

      var gGrid = el('g');
      var gClip = el('g', { 'clip-path': 'url(#' + clipId + ')' });
      var areaPath = el('path', { fill: 'url(#' + gradId + ')' });
      var glowPath = el('path', { 'class': 'ui-chart__line-glow' });
      var linePath = el('path', { 'class': 'ui-chart__line' });
      gClip.appendChild(areaPath); gClip.appendChild(glowPath); gClip.appendChild(linePath);
      var gHover = el('g', { 'class': 'ui-chart__hover' });
      var hair = el('line', { 'class': 'ui-chart__hair' });
      var halo = el('circle', { 'class': 'ui-chart__dot-halo', r: '11' });
      var dot = el('circle', { 'class': 'ui-chart__dot', r: '4.5' });
      gHover.appendChild(hair); gHover.appendChild(halo); gHover.appendChild(dot);
      svg.appendChild(gGrid); svg.appendChild(gClip); svg.appendChild(gHover);

      /* ── Данные ─────────────────────────────────────────────────────── */
      function parseValues(raw) {
        return String(raw || '').split(/[,\s]+/).map(function (s) { return parseFloat(s.replace(',', '.')); })
          .filter(function (v) { return isFinite(v); }).map(function (v) { return clamp(v, 0, 1); });
      }
      var labels = [];
      try { labels = JSON.parse(root.getAttribute('data-labels') || '[]') || []; } catch (e) { labels = []; }
      state.labels = Array.isArray(labels) ? labels : [];
      var fmtKind = root.getAttribute('data-format') || 'percent';

      function defaultFormatter(info) {
        if (fmtKind === 'number') return info.value.toFixed(2).replace('.', ',');
        return (info.value * 100).toFixed(1).replace('.', ',') + '%';
      }
      if (state.values.length === 0) {
        var initial = parseValues(root.getAttribute('data-values'));
        if (initial.length < 2) initial = [0.25, 0.38, 0.32, 0.5, 0.46, 0.62, 0.58, 0.74];
        state.values = initial;
        state.from = initial.slice();
        state.to = initial.slice();
      }

      /* ── Геометрия ──────────────────────────────────────────────────── */
      function plot() {
        var p = state.pad;
        return { x0: p.left, y0: p.top, w: Math.max(10, state.W - p.left - p.right), h: Math.max(10, state.H - p.top - p.bottom), p: p };
      }
      function pt(i, v, n, pl) {
        return [pl.x0 + (n <= 1 ? 0 : i / (n - 1)) * pl.w, pl.y0 + (1 - v) * pl.h];
      }
      /* Точка на сглаженной кривой (Catmull-Rom → cubic Bézier) по X курсора:
         маркер и тултип лежат ровно на нарисованной линии, а не на хорде между опорными точками */
      function curveYAtX(Q, j, xTarget) {
        var n = Q.length;
        if (n < 2) return Q[0] ? Q[0][1] : 0;
        var p0 = Q[j - 1] || Q[j], p1 = Q[j], p2 = Q[Math.min(n - 1, j + 1)], p3 = Q[Math.min(n - 1, j + 2)] || p2;
        var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
        var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
        function bx(t) { var u = 1 - t; return u * u * u * p1[0] + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * p2[0]; }
        function by(t) { var u = 1 - t; return u * u * u * p1[1] + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * p2[1]; }
        var lo = 0, hi = 1;
        for (var k = 0; k < 18; k++) {
          var mid = (lo + hi) / 2;
          if (bx(mid) < xTarget) lo = mid; else hi = mid;
        }
        return by((lo + hi) / 2);
      }
      function smoothPath(Q) {
        var d = 'M' + Q[0][0].toFixed(2) + ',' + Q[0][1].toFixed(2);
        for (var i = 1; i < Q.length; i++) {
          var p0 = Q[i - 2] || Q[i - 1], p1 = Q[i - 1], p2 = Q[i], p3 = Q[i + 1] || p2;
          var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
          var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
          d += 'C' + c1x.toFixed(2) + ',' + c1y.toFixed(2) + ' ' + c2x.toFixed(2) + ',' + c2y.toFixed(2) + ' ' + p2[0].toFixed(2) + ',' + p2[1].toFixed(2);
        }
        return d;
      }

      function currentValues() {
        var k = state.mixP >= 1 ? 1 : UIKit.util.easeInOut(state.mixP);
        var n = Math.max(state.to.length, state.from.length);
        var out = [];
        for (var i = 0; i < n; i++) {
          var a = state.from[i] === undefined ? state.to[i] : state.from[i];
          var b = state.to[i] === undefined ? a : state.to[i];
          out.push(a + (b - a) * k);
        }
        return out;
      }

      /* ── Отрисовка ──────────────────────────────────────────────────── */
      function render() {
        if (!state.W || !state.H) return;
        var pl = plot();
        var vals = currentValues();
        var n = vals.length;
        var Q = vals.map(function (v, i) { return pt(i, v, n, pl); });
        var d = smoothPath(Q);
        var p = state.reveal;
        var xEnd = pl.x0 + pl.w * p;
        clipRect.setAttribute('width', Math.max(0, pl.w * p).toFixed(2));
        clipRect.setAttribute('height', (state.H + 120).toFixed(2));

        areaPath.setAttribute('d', d + 'L' + Q[n - 1][0].toFixed(2) + ',' + (pl.y0 + pl.h).toFixed(2) + 'L' + Q[0][0].toFixed(2) + ',' + (pl.y0 + pl.h).toFixed(2) + 'Z');
        linePath.setAttribute('d', d);
        glowPath.setAttribute('d', d);

        /* опорные точки внизу (как в Halo) */
        var dots = '';
        var count = 9;
        for (var i = 0; i < count; i++) {
          var gx = pl.x0 + (i / (count - 1)) * pl.w;
          dots += '<circle class="ui-chart__grid-dot" cx="' + gx.toFixed(1) + '" cy="' + (pl.y0 + pl.h + 9).toFixed(1) + '" r="1.6"/>';
        }
        gGrid.innerHTML = dots;

        /* hover */
        var show = state.hover !== null && p >= 0.985;
        gHover.classList.toggle('is-on', show);
        if (show) {
          var hx = clamp(state.hover, 0, 1);
          var fi = hx * (n - 1);
          var j = Math.min(Math.max(0, n - 2), Math.floor(fi));
          if (j < 0) { j = 0; }
          var f = fi - j;
          var px = pl.x0 + hx * pl.w;
          var py = curveYAtX(Q, j, px);
          hair.setAttribute('x1', px.toFixed(1)); hair.setAttribute('y1', pl.y0 - 4);
          hair.setAttribute('x2', px.toFixed(1)); hair.setAttribute('y2', (pl.y0 + pl.h).toFixed(1));
          halo.setAttribute('cx', px.toFixed(1)); halo.setAttribute('cy', py.toFixed(1));
          dot.setAttribute('cx', px.toFixed(1)); dot.setAttribute('cy', py.toFixed(1));
          var val = vals[j] + (vals[Math.min(n - 1, j + 1)] - vals[j]) * f;
          var info = {
            index: fi, fraction: f, value: val, norm: val,
            label: state.labels[Math.round(fi)] || ''
          };
          var text = state.formatter ? String(state.formatter(info)) : defaultFormatter(info);
          tip.textContent = text;
          if (info.label) {
            var sub = document.createElement('span');
            sub.className = 'ui-chart__tip-sub';
            sub.textContent = info.label;
            tip.appendChild(sub);
          }
          var tx = clamp(px, 46, state.W - 46);
          tip.style.right = 'auto';
          tip.style.left = tx.toFixed(1) + 'px';
          tip.style.top = Math.max(30, py - 14).toFixed(1) + 'px';
          tip.classList.add('is-on');
        } else {
          tip.classList.remove('is-on');
        }
        /* линия видимости конца — для отладки не нужна */
        void xEnd;
      }

      /* ── Анимации через общий тикер ─────────────────────────────────── */
      var cancelTick = null;
      var anim = null; /* { type:'reveal'|'mix', t0, dur, ease } */
      var reduce = UIKit.motion.reduced;

      function stopTick() {
        if (cancelTick) { cancelTick(); cancelTick = null; }
      }
      function step(dt, ts) {
        var active = false;
        if (anim) {
          var p = clamp((ts - anim.t0) / anim.dur, 0, 1);
          if (anim.type === 'reveal') state.reveal = anim.ease(p);
          else state.mixP = anim.ease(p);
          if (p >= 1) {
            if (anim.type === 'mix') { state.from = state.to.slice(); state.mixP = 1; }
            if (anim.type === 'reveal') state.reveal = 1;
            anim = null;
          } else active = true;
        }
        render();
        if (!active) stopTick();
      }
      function kick() {
        if (!cancelTick) cancelTick = ctx.ticker.add(step);
      }
      function animate(type, dur, ease) {
        if (reduce) {
          if (type === 'reveal') state.reveal = 1;
          else { state.from = state.to.slice(); state.mixP = 1; }
          render();
          return;
        }
        anim = { type: type, t0: performance.now(), dur: dur, ease: ease || UIKit.util.easeInOut };
        kick();
      }
      ctx.own(stopTick);

      /* ── Размер ─────────────────────────────────────────────────────── */
      function resize() {
        var r = root.getBoundingClientRect();
        var w = Math.round(r.width), h = Math.round(r.height);
        if (!w || !h) return;
        if (w === state.W && h === state.H) return;
        state.W = w; state.H = h;
        svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
        render();
      }
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { resize(); });
        ro.observe(root);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', resize);
      }

      /* ── Указатель ──────────────────────────────────────────────────── */
      function onMove(e) {
        var r = root.getBoundingClientRect();
        if (!r.width) return;
        var pl = plot();
        var x = e.clientX - r.left;
        state.hover = clamp((x - pl.x0) / pl.w, 0, 1);
        if (!cancelTick) render();
      }
      function onLeave() {
        state.hover = null;
        if (!cancelTick) render();
      }
      ctx.on(svg, 'pointermove', onMove);
      ctx.on(svg, 'pointerdown', onMove);
      ctx.on(svg, 'pointerleave', onLeave);
      ctx.on(svg, 'pointercancel', onLeave);

      /* ── Старт ──────────────────────────────────────────────────────── */
      state.reveal = reduce || root.getAttribute('data-animate') === 'false' ? 1 : 0;
      resize();
      render();
      var started = false;
      var stopVis = UIKit.visible(root, function (vis) {
        if (!vis || started) return;
        started = true;
        stopVis();
        if (state.reveal < 1) animate('reveal', 900, UIKit.util.easeOut);
      }, { threshold: 0.2 });
      ctx.own(stopVis);

      return {
        setValues: function (values, o) {
          o = o || {};
          var next = (values || []).map(function (v) { return clamp(+v || 0, 0, 1); });
          if (next.length < 2) return;
          if (o.animate === false || reduce || state.reveal < 1) {
            state.values = next; state.from = next.slice(); state.to = next.slice(); state.mixP = 1;
            render();
            return;
          }
          state.from = currentValues();
          state.to = next;
          state.values = next;
          state.mixP = 0;
          animate('mix', o.duration || 600, UIKit.util.easeInOut);
        },
        setFormatter: function (fn) {
          state.formatter = typeof fn === 'function' ? fn : null;
          render();
        },
        setLabels: function (arr) { state.labels = Array.isArray(arr) ? arr : []; render(); },
        refresh: function () { resize(); render(); }
      };
    }
  });
})();
