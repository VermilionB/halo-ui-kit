/* ui-kit · DotField (JS) — поле точек на canvas.
   Атрибуты: data-gap (14), data-size (1), data-intensity (1), data-pointer ("false" — выключить),
             data-speed (1 — скорость дрейфа), data-ambient ("false" — без медленного потока).
   API: UIKit.get(el, 'dot-field') → { setZones(zones), getZones(), setConfig({...}), refresh() }
   Зоны (координаты в CSS-px канваса):
     { type:'dome', x, y, r, strength }            — светящийся купол
     { type:'spot', x, y, r, strength }            — мягкое пятно
     { type:'box', x, y, w, h, mode, strength, side } — 'corners' (свечение угла) или 'fill' (градиент внутри карточки)
   Геометрия/палитра читаются из токенов; тема и акцент подхватываются по ui:themechange.
   Пауза вне экрана/на скрытой вкладке; при reduced-motion — статичный кадр. */
(function () {
  'use strict';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  UIKit.define('dot-field', {
    selector: '[data-ui-dot-field]',
    create: function (root, ctx) {
      var canvas = document.createElement('canvas');
      canvas.className = 'ui-dot-field__canvas';
      canvas.setAttribute('aria-hidden', 'true');
      root.appendChild(canvas);
      var g = canvas.getContext('2d');
      if (!g) return {};

      var cfg = {
        gap: Math.max(6, parseFloat(root.getAttribute('data-gap') || '14') || 14),
        size: Math.max(0.4, parseFloat(root.getAttribute('data-size') || '1') || 1),
        intensity: Math.max(0, parseFloat(root.getAttribute('data-intensity') || '1') || 1),
        speed: parseFloat(root.getAttribute('data-speed') || '1') || 1,
        pointer: root.getAttribute('data-pointer') !== 'false',
        ambient: root.getAttribute('data-ambient') !== 'false'
      };
      var zones = [];
      var palette = { base: { r: 200, g: 200, b: 200, a: 0.2 }, accent: { r: 140, g: 120, b: 255, a: 1 }, gain: 1 };

      var W = 0, H = 0, dpr = 1;
      var time = 2.4;
      var pointer = { x: -9999, y: -9999 };
      var visible = false;
      var cancelTick = null;
      var reduced = UIKit.motion.reduced;

      function readPalette() {
        var base = ctx.color('--ui-line-strong') || { r: 200, g: 200, b: 200, a: 0.2 };
        var accent = ctx.color('--ui-accent') || { r: 140, g: 120, b: 255, a: 1 };
        var bg = ctx.color('--ui-bg') || { r: 10, g: 10, b: 14, a: 1 };
        var lum = (0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b) / 255;
        palette = {
          base: base,
          accent: accent,
          gain: lum > 0.5 ? 0.9 : 1
        };
      }

      /* Интенсивность света в точке (адаптировано из полей Lumora) */
      function field(x, y, t) {
        var I = 0;
        var i, z, dz, d, inside;
        for (i = 0; i < zones.length; i++) {
          z = zones[i];
          var s = z.strength === undefined ? 1 : z.strength;
          if (z.type === 'dome') {
            var dx = (x - z.x) * 0.8;
            var dy = y - z.y;
            d = Math.sqrt(dx * dx + dy * dy);
            I += (Math.exp(-Math.pow((d - z.r) / 70, 2)) * 1.4 + clamp((z.r + 40 - d) / 240, 0, 1) * 0.9) * s;
          } else if (z.type === 'spot') {
            var q = Math.hypot(x - z.x, y - z.y);
            I += Math.exp(-(q * q) / (2 * (z.r || 140) * (z.r || 140))) * s;
          } else if (z.type === 'box') {
            inside = x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h;
            if (!inside) continue;
            if (z.mode === 'fill') {
              var v = 1 - clamp((y - z.y) / (z.h * 0.6), 0, 1);
              I += v * v * (0.75 + 0.25 * Math.sin(x * 0.012 + t * 0.9) * Math.sin(y * 0.02 - t * 0.7)) * 0.9 * s;
            } else {
              var cxk = z.side === 'left' ? z.x : z.x + z.w;
              var cyk = z.side === 'bottom' ? z.y + z.h : z.y;
              var qq = Math.hypot(x - cxk, y - cyk);
              I += Math.exp(-(qq * qq) / (2 * 150 * 150)) * 1.1 * s;
            }
          }
        }
        if (cfg.ambient) {
          var f = 0.5 + 0.5 * Math.sin(x * 0.0034 + t * 0.45 + Math.sin(y * 0.004 - t * 0.3) * 2.2);
          I *= 0.65 + 0.55 * f;
        }
        if (cfg.pointer && pointer.x > -500) {
          var pd = Math.hypot(x - pointer.x, y - pointer.y);
          I += Math.exp(-(pd * pd) / (2 * 170 * 170)) * 0.42;
        }
        return I * cfg.intensity * palette.gain;
      }

      function draw(t) {
        if (!W || !H) return;
        g.clearRect(0, 0, W, H);
        var gap = cfg.gap;
        var cols = Math.ceil(W / gap);
        var rows = Math.ceil(H / gap);
        var base = palette.base, accent = palette.accent;
        var baseA = base.a === undefined ? 1 : base.a;
        for (var j = 0; j < rows; j++) {
          var y = j * gap + gap / 2;
          for (var i = 0; i < cols; i++) {
            var x = i * gap + gap / 2;
            var I = field(x, y, t);
            if (I < 0.04) continue;
            var v = Math.min(I, 1.05);
            var s = (1 + v * 1.9) * cfg.size;
            var w = Math.min(1, v * 0.7);
            var r = Math.round(base.r + (accent.r - base.r) * w);
            var gr = Math.round(base.g + (accent.g - base.g) * w);
            var b = Math.round(base.b + (accent.b - base.b) * w);
            var a = clamp(baseA * 0.55 + v * 0.8, 0, 1);
            g.fillStyle = 'rgba(' + r + ',' + gr + ',' + b + ',' + a.toFixed(3) + ')';
            g.fillRect(x - s / 2, y - s / 2, s, s);
          }
        }
      }

      function resize() {
        var rect = root.getBoundingClientRect();
        var nextW = Math.max(0, Math.round(rect.width));
        var nextH = Math.max(0, Math.round(rect.height));
        if (!nextW || !nextH) return;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        if (W === nextW && H === nextH && canvas.width === Math.round(nextW * dpr)) return;
        W = nextW;
        H = nextH;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        draw(time);
      }

      function step(dt) {
        time += dt * cfg.speed;
        draw(time);
      }

      function startLoop() {
        if (cancelTick || reduced || !visible) return;
        cancelTick = ctx.ticker.add(step);
      }
      function stopLoop() {
        if (cancelTick) { cancelTick(); cancelTick = null; }
      }

      /* Видимость: тикаем только в зоне экрана */
      var stopVisible = UIKit.visible(root, function (vis) {
        visible = vis;
        if (vis) { startLoop(); draw(time); } else stopLoop();
      }, { threshold: 0.02 });
      ctx.own(stopVisible);

      /* Resize */
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { resize(); });
        ro.observe(root);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', resize);
      }

      /* Указатель */
      function onPointer(e) {
        if (reduced) {
          var r0 = root.getBoundingClientRect();
          var lx = e.clientX - r0.left, ly = e.clientY - r0.top;
          pointer.x = (lx > -240 && lx < r0.width + 240 && ly > -240 && ly < r0.height + 240) ? lx : -9999;
          pointer.y = ly;
          draw(time);
          return;
        }
        var r = root.getBoundingClientRect();
        var x = e.clientX - r.left, y = e.clientY - r.top;
        if (x > -260 && x < r.width + 260 && y > -260 && y < r.height + 260) { pointer.x = x; pointer.y = y; }
        else { pointer.x = -9999; pointer.y = -9999; }
      }
      function onLeave() { pointer.x = -9999; pointer.y = -9999; if (reduced) draw(time); }
      if (cfg.pointer) {
        ctx.on(window, 'pointermove', onPointer, { passive: true });
        ctx.on(document.documentElement, 'pointerleave', onLeave);
      }

      /* Тема/акцент */
      function onTheme() {
        readPalette();
        if (!cancelTick) draw(time);
      }
      ctx.on(document, 'ui:themechange', onTheme);

      readPalette();
      resize();
      draw(time);

      ctx.own(stopLoop);
      ctx.own(function () { canvas.remove(); });

      return {
        setZones: function (next) {
          zones = Array.isArray(next) ? next.slice() : [];
          if (!cancelTick) draw(time);
        },
        getZones: function () { return zones.slice(); },
        setConfig: function (partial) {
          if (!partial) return;
          if (partial.gap !== undefined) cfg.gap = Math.max(6, +partial.gap || 14);
          if (partial.size !== undefined) cfg.size = Math.max(0.4, +partial.size || 1);
          if (partial.intensity !== undefined) cfg.intensity = Math.max(0, +partial.intensity || 0);
          if (partial.speed !== undefined) cfg.speed = +partial.speed || 1;
          if (partial.ambient !== undefined) cfg.ambient = !!partial.ambient;
          if (partial.pointer !== undefined) cfg.pointer = !!partial.pointer;
          stopLoop();
          startLoop();
          draw(time);
        },
        refresh: function () { readPalette(); resize(); draw(time); }
      };
    }
  });
})();
