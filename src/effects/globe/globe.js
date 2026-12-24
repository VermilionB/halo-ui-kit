/* ui-kit · Globe (JS) — сфера из точек (адаптировано из Halo Dashboard).
   Атрибуты: data-dots (520), data-speed (0.35 рад/с), data-tilt (0.35), data-radius (.42),
             data-label (для aria-label).
   API: UIKit.get(el, 'globe') → { setSpeed(v), spin(v), refresh() }
   Вращение: перетаскивание мышью/пальцем с инерцией и плавным возвратом к базовой скорости.
   Пауза вне экрана; reduced-motion — статичный кадр, без авто-вращения. */
(function () {
  'use strict';

  UIKit.locale.define({
    'globe.label': 'Глобус'
  });

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mix(a, b, k) { return a + (b - a) * k; }

  UIKit.define('globe', {
    selector: '[data-ui-globe]',
    create: function (root, ctx) {
      var canvas = document.createElement('canvas');
      canvas.className = 'ui-globe__canvas';
      canvas.setAttribute('tabindex', '0');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', root.getAttribute('data-label') || UIKit.locale.t('globe.label'));
      root.appendChild(canvas);
      var g = canvas.getContext('2d');
      if (!g) return {};

      var N = clamp(parseInt(root.getAttribute('data-dots') || '520', 10) || 520, 80, 1600);
      var baseSpeed = parseFloat(root.getAttribute('data-speed') || '0.35');
      if (!isFinite(baseSpeed)) baseSpeed = 0.35;
      var tilt = parseFloat(root.getAttribute('data-tilt') || '0.35');
      if (!isFinite(tilt)) tilt = 0.35;
      var radiusFactor = clamp(parseFloat(root.getAttribute('data-radius') || '0.42') || 0.42, 0.2, 0.49);

      /* Точки сферы (равномерное распределение по Фибоначчи) */
      var GP = [];
      for (var i = 0; i < N; i++) {
        var y = 1 - 2 * (i + 0.5) / N;
        var r = Math.sqrt(Math.max(0, 1 - y * y));
        var a = i * 2.399963;
        GP.push([Math.cos(a) * r, y, Math.sin(a) * r]);
      }

      var W = 0, H = 0, dpr = 1;
      var rot = 0.7, rotV = baseSpeed;
      var dragging = false, dragId = null, dragX = 0, dragRot = 0, dragT = 0;
      var reduced = UIKit.motion.reduced;
      var visible = false;
      var cancelTick = null;
      var enteredAt = 0, enter = reduced ? 1 : 0;
      var palette = { accent: { r: 70, g: 224, b: 164 }, text: { r: 242, g: 243, b: 247 } };

      function readPalette() {
        var a = ctx.color('--ui-accent');
        var t = ctx.color('--ui-text');
        if (a) palette.accent = a;
        if (t) palette.text = t;
      }

      function resize() {
        var rect = root.getBoundingClientRect();
        var w = Math.max(0, Math.round(rect.width)), h = Math.max(0, Math.round(rect.height));
        if (!w || !h) return;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        if (W === w && H === h && canvas.width === Math.round(w * dpr)) return;
        W = w; H = h;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        draw();
      }

      function draw() {
        if (!W || !H) return;
        var size = Math.min(W, H);
        var c = size / 2;
        var R = size * radiusFactor * (0.85 + 0.15 * enter);
        g.clearRect(0, 0, W, H);

        /* Мягкое свечение под сферой */
        var glow = g.createRadialGradient(c - R * 0.25, c - R * 0.3, R * 0.1, c, c, R * 1.15);
        glow.addColorStop(0, 'rgba(' + Math.round(palette.accent.r) + ',' + Math.round(palette.accent.g) + ',' + Math.round(palette.accent.b) + ',' + (0.12 * enter).toFixed(3) + ')');
        glow.addColorStop(1, 'rgba(' + Math.round(palette.accent.r) + ',' + Math.round(palette.accent.g) + ',' + Math.round(palette.accent.b) + ',0)');
        g.fillStyle = glow;
        g.beginPath(); g.arc(c, c, R * 1.15, 0, Math.PI * 2); g.fill();

        /* Точки: группируем по цвету/прозрачности/радиусу (быстрее, как в Halo) */
        var cr = Math.cos(rot), sr = Math.sin(rot);
        var ct = Math.cos(tilt), st = Math.sin(tilt);
        var bright = { r: Math.round(mix(palette.accent.r, palette.text.r, 0.6)), g: Math.round(mix(palette.accent.g, palette.text.g, 0.6)), b: Math.round(mix(palette.accent.b, palette.text.b, 0.6)) };
        var base = { r: Math.round(palette.text.r), g: Math.round(palette.text.g), b: Math.round(palette.text.b) };
        var buckets = new Map();
        for (var i = 0; i < GP.length; i++) {
          var p = GP[i];
          var x = p[0] * cr + p[2] * sr;
          var z = -p[0] * sr + p[2] * cr;
          var y2 = p[1] * ct - z * st;
          var z2 = p[1] * st + z * ct;
          var sc = UIKit.util.easeOut(clamp(enter * 1.6 - ((i % 40) / 40) * 0.6, 0, 1));
          if (sc <= 0.01) continue;
          var alpha = z2 > 0 ? 0.25 + 0.75 * z2 : 0.07;
          alpha = Math.round(alpha * enter * 24) / 24;
          if (alpha <= 0) continue;
          var front = z2 > 0.55;
          var rad = (front ? 2.4 : 1.7) * Math.max(0.72, size / 300);
          var key = (front ? 'b' : 'n') + '|' + alpha.toFixed(3) + '|' + rad.toFixed(2);
          var arr = buckets.get(key);
          if (!arr) { arr = []; buckets.set(key, arr); }
          arr.push(c + x * R * sc, c - y2 * R * sc);
        }
        buckets.forEach(function (pts, key) {
          var parts = key.split('|');
          var col = parts[0] === 'b' ? bright : base;
          var rad = parseFloat(parts[2]);
          g.fillStyle = 'rgba(' + col.r + ',' + col.g + ',' + col.b + ',' + parts[1] + ')';
          g.beginPath();
          for (var j = 0; j < pts.length; j += 2) {
            g.moveTo(pts[j] + rad, pts[j + 1]);
            g.arc(pts[j], pts[j + 1], rad, 0, Math.PI * 2);
          }
          g.fill();
        });
      }

      function step(dt) {
        if (!reduced) {
          if (!dragging) {
            rotV += (baseSpeed - rotV) * (1 - Math.exp(-dt * 1.5));
            rot += rotV * dt;
          }
        }
        if (enter < 1) enter = clamp(enter + dt / 1.1, 0, 1);
        draw();
        if (reduced && enter >= 1) stopLoop();
      }
      function startLoop() {
        if (cancelTick || !visible || reduced) return; /* при reduce — только статичные кадры по событиям */
        cancelTick = ctx.ticker.add(step);
      }
      function stopLoop() { if (cancelTick) { cancelTick(); cancelTick = null; } }
      ctx.own(stopLoop);

      var stopVis = UIKit.visible(root, function (vis) {
        visible = vis;
        if (vis) {
          if (!enteredAt) enteredAt = performance.now();
          startLoop();
          draw();
        } else stopLoop();
      }, { threshold: 0.05 });
      ctx.own(stopVis);

      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { resize(); });
        ro.observe(root);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', resize);
      }

      /* ── Перетаскивание с инерцией ──────────────────────────────────── */
      function onDown(e) {
        if (e.button !== undefined && e.button !== 0) return;
        dragging = true; dragId = e.pointerId;
        dragX = e.clientX; dragRot = rot; dragT = performance.now(); rotV = 0;
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
        if (reduced) { startLoop(); }
        e.preventDefault();
      }
      function onMove(e) {
        if (!dragging || e.pointerId !== dragId) return;
        var R = Math.min(W, H) * radiusFactor;
        if (!R) return;
        var now = performance.now();
        var dtm = Math.max(1, now - dragT) / 1000;
        var prev = rot;
        rot = dragRot + ((e.clientX - dragX) / R) * 1.15;
        rotV = clamp((rot - prev) / dtm, -12, 12);
        dragT = now;
        if (reduced) draw();
        else startLoop();
      }
      function onUp(e) {
        if (!dragging || (e.pointerId !== undefined && e.pointerId !== dragId)) return;
        dragging = false; dragId = null;
        try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* noop */ }
        /* после отпускания скорость плавно вернётся к базовой в step() */
        if (!reduced) startLoop();
        else if (enter >= 1) stopLoop();
      }
      ctx.on(canvas, 'pointerdown', onDown);
      ctx.on(canvas, 'pointermove', onMove);
      ctx.on(canvas, 'pointerup', onUp);
      ctx.on(canvas, 'pointercancel', onUp);

      /* Клавиатура: стрелки вращают по горизонтали (необязательное удобство) */
      ctx.on(canvas, 'keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        rot += e.key === 'ArrowLeft' ? -0.24 : 0.24;
        if (reduced) draw();
      });

      function onTheme() {
        readPalette();
        if (!cancelTick) draw();
      }
      ctx.on(document, 'ui:themechange', onTheme);

      readPalette();
      resize();
      draw();
      ctx.own(function () { canvas.remove(); });

      return {
        setSpeed: function (v) { baseSpeed = +v || 0; if (reduced) return; rotV = baseSpeed; },
        spin: function (v) { rotV = clamp(+v || 0, -12, 12); },
        refresh: function () { readPalette(); draw(); }
      };
    }
  });
})();
