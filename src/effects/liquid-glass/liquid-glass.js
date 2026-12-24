/* ui-kit · LiquidGlass (JS + WebGL2) — шейдер жидкого стекла (адаптировано из Liquid Button).
   Рисует скруглённую форму элемента (пилюля/панель) с преломлением, жидкими бликами,
   акцентной каустикой, свечением за указателем и светящейся кромкой.
   Цвета — из токенов (--ui-surface, --ui-accent, --ui-bg), тема/акцент подхватываются на ui:themechange.
   Без WebGL2 (или при потере контекста) — CSS-фолбэк: data-glass="css".
   API: UIKit.get(el, 'liquid-glass') → { mode: 'webgl'|'css', refresh() }. */
(function () {
  'use strict';

  var VS = [
    '#version 300 es',
    'in vec2 aPos;',
    'void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }'
  ].join('\n');

  var FS = [
    '#version 300 es',
    'precision highp float;',
    'out vec4 o;',
    'uniform vec2 uRes;',
    'uniform float uDpr;',
    'uniform float uTime;',
    'uniform float uRadius;',
    'uniform vec3 uBase;',
    'uniform vec3 uAccent;',
    'uniform vec2 uPointer;',
    'uniform float uHover;',
    'uniform float uLight;',
    'float sdRound(vec2 p, vec2 b, float r){',
    '  vec2 q = abs(p) - b + r;',
    '  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;',
    '}',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float vnoise(vec2 p){',
    '  vec2 i = floor(p); vec2 f = fract(p);',
    '  f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);',
    '}',
    'void main(){',
    '  vec2 p = vec2(gl_FragCoord.x / uDpr, uRes.y - gl_FragCoord.y / uDpr);',
    '  vec2 c = uRes * 0.5;',
    '  vec2 hs = c - 0.5;',
    '  float r = min(uRadius, min(hs.x, hs.y));',
    '  float d = sdRound(p - c, hs, r);',
    '  float inside = smoothstep(1.1, -0.6, d);',
    '  if (inside <= 0.001) { o = vec4(0.0); return; }',
    '  vec2 uv = p / uRes;',
    '  float e = 1.0;',
    '  vec2 n = normalize(vec2(',
    '    sdRound(p + vec2(e, 0.0) - c, hs, r) - sdRound(p - vec2(e, 0.0) - c, hs, r),',
    '    sdRound(p + vec2(0.0, e) - c, hs, r) - sdRound(p - vec2(0.0, e) - c, hs, r)) + 1e-6);',
    '  vec3 col = uBase;',
    '  col += vec3(0.055) * (1.0 - uv.y) * (1.0 - 0.55 * uLight);',
    '  col -= vec3(0.045) * uv.y * (1.0 - 0.4 * uLight);',
    '  float t = uTime;',
    '  float n1 = vnoise(p * 0.011 + vec2(t * 0.24, -t * 0.16));',
    '  float n2 = vnoise(p * 0.019 + vec2(-t * 0.18 + 3.0, t * 0.21 + 7.0));',
    '  float liquid = smoothstep(0.42, 0.86, n1 * 0.65 + n2 * 0.45);',
    '  col += mix(vec3(1.0), uAccent, 0.35) * liquid * mix(0.085, 0.05, uLight);',
    '  float bandPos = 0.5 + 0.5 * sin(t * 0.4);',
    '  float band = smoothstep(0.32, 0.0, abs(uv.x * 0.78 + uv.y * 0.36 - bandPos));',
    '  col += uAccent * band * mix(0.2, 0.09, uLight);',
    '  float pr = max(uRes.y, 1.0) * 0.9;',
    '  vec2 pd = (p - uPointer) / pr;',
    '  float pg = exp(-dot(pd, pd) * 2.4);',
    '  col += mix(vec3(1.0), uAccent, 0.55) * pg * mix(0.16, 0.055, uLight) * (0.7 + 0.5 * uHover);',
    '  vec2 L = normalize(vec2(-0.45, -0.85));',
    '  float li = max(0.0, dot(n, L));',
    '  float rim = smoothstep(2.4, 0.0, abs(d + 1.0));',
    '  float edge = exp(d / mix(4.0, 2.2, uLight));',
    '  float topW = 0.6 + 0.4 * (0.5 - 0.5 * n.y);',
    '  vec3 rimCol = mix(vec3(1.0), uAccent, 0.22 * (1.0 - 0.5 * uHover));',
    '  col += rimCol * rim * mix(0.34, 0.5, uLight) * mix(0.55, 1.0, li) * topW;',
    '  col += rimCol * edge * mix(0.055, 0.045, uLight) * li;',
    '  float bottom = smoothstep(0.6, 1.0, uv.y) * smoothstep(0.0, 0.6, uv.x * (1.0 - uv.x) * 4.0);',
    '  col -= vec3(mix(0.11, 0.055, uLight)) * bottom;',
    '  col += (hash(p + fract(t) * 17.0) - 0.5) * 0.012;',
    '  float a = mix(0.66, 0.74, uLight) + bottom * 0.12 + rim * 0.22;',
    '  a = clamp(a, 0.0, 1.0) * inside;',
    '  col = clamp(col, 0.0, 1.0);',
    '  o = vec4(col * a, a);',
    '}'
  ].join('\n');

  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      var log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      console.warn('[ui-kit] liquid-glass: shader compilation failed —', log);
      return null;
    }
    return sh;
  }

  UIKit.define('liquid-glass', {
    selector: '[data-ui-liquid-glass]',
    create: function (root, ctx) {
      root.setAttribute('data-glass', 'css');
      if (root.getAttribute('data-webgl') === 'false') return { mode: 'css' };

      var canvas = document.createElement('canvas');
      canvas.className = 'ui-liquid-glass__canvas';
      canvas.setAttribute('aria-hidden', 'true');
      var gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power' });
      } catch (e) { gl = null; }
      if (!gl) return { mode: 'css' };

      var vs = compile(gl, gl.VERTEX_SHADER, VS);
      var fs = compile(gl, gl.FRAGMENT_SHADER, FS);
      var prog = null;
      if (vs && fs) {
        prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          console.warn('[ui-kit] liquid-glass: program link failed —', gl.getProgramInfoLog(prog));
          prog = null;
        }
      }
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      if (!prog) return { mode: 'css' };

      root.insertBefore(canvas, root.firstChild);
      root.setAttribute('data-glass', 'webgl');

      var U = {};
      ['uRes', 'uDpr', 'uTime', 'uRadius', 'uBase', 'uAccent', 'uPointer', 'uHover', 'uLight'].forEach(function (n) {
        U[n] = gl.getUniformLocation(prog, n);
      });
      gl.useProgram(prog);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);

      var state = {
        W: 0, H: 0, dpr: 1, radius: 999,
        time: 1.4, hover: 0, hoverTarget: 0,
        pointer: { x: 0, y: 0, active: false },
        base: [0.06, 0.07, 0.09], accent: [0.56, 0.45, 1], light: 0
      };
      var visible = false, cancelTick = null, destroyed = false;
      var reduced = UIKit.motion.reduced;

      function readTokens() {
        var base = ctx.color('--ui-surface') || { r: 16, g: 17, b: 23 };
        var accent = ctx.color('--ui-accent') || { r: 143, g: 116, b: 255 };
        var bg = ctx.color('--ui-bg') || { r: 7, g: 8, b: 12 };
        state.base = [base.r / 255, base.g / 255, base.b / 255];
        state.accent = [accent.r / 255, accent.g / 255, accent.b / 255];
        var lum = (0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b) / 255;
        state.light = lum > 0.5 ? 1 : 0;
      }

      function draw() {
        if (!state.W || !state.H || gl.isContextLost()) return;
        var ptrX = state.pointer.active ? state.pointer.x : state.W * 0.5;
        var ptrY = state.pointer.active ? state.pointer.y : state.H * 0.32;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(prog);
        gl.uniform2f(U.uRes, state.W, state.H);
        gl.uniform1f(U.uDpr, state.dpr);
        gl.uniform1f(U.uTime, state.time);
        gl.uniform1f(U.uRadius, state.radius);
        gl.uniform3f(U.uBase, state.base[0], state.base[1], state.base[2]);
        gl.uniform3f(U.uAccent, state.accent[0], state.accent[1], state.accent[2]);
        gl.uniform2f(U.uPointer, ptrX, ptrY);
        gl.uniform1f(U.uHover, state.hover);
        gl.uniform1f(U.uLight, state.light);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function resize() {
        if (destroyed) return;
        var rect = root.getBoundingClientRect();
        var w = Math.round(rect.width), h = Math.round(rect.height);
        if (!w || !h) return;
        var dpr = Math.min(2, window.devicePixelRatio || 1);
        var cs = getComputedStyle(root);
        var rad = parseFloat(cs.borderTopLeftRadius) || Math.min(w, h) / 2;
        if (cs.borderTopLeftRadius && cs.borderTopLeftRadius.indexOf('%') !== -1) rad = Math.min(w, h) * parseFloat(cs.borderTopLeftRadius) / 100;
        rad = Math.min(rad, Math.min(w, h) / 2);
        var cw = Math.round(w * dpr), ch = Math.round(h * dpr);
        if (state.W === w && state.H === h && state.dpr === dpr && state.radius === rad && canvas.width === cw && canvas.height === ch) return;
        state.W = w; state.H = h; state.dpr = dpr; state.radius = rad;
        canvas.width = cw; canvas.height = ch;
        draw();
      }

      function step(dt) {
        state.time += dt;
        state.hover = UIKit.motion.follow(state.hover, state.hoverTarget, dt, 8);
        draw();
      }
      function startLoop() {
        if (cancelTick || reduced || !visible || destroyed) return;
        cancelTick = ctx.ticker.add(step);
      }
      function stopLoop() { if (cancelTick) { cancelTick(); cancelTick = null; } }

      var stopVis = UIKit.visible(root, function (vis) {
        visible = vis;
        if (vis) { resize(); startLoop(); }
        else stopLoop();
      }, { threshold: 0.02 });
      ctx.own(stopVis);

      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { resize(); });
        ro.observe(root);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', resize);
      }

      /* Указатель */
      ctx.on(root, 'pointermove', function (e) {
        var r = root.getBoundingClientRect();
        state.pointer.x = e.clientX - r.left;
        state.pointer.y = e.clientY - r.top;
        state.pointer.active = true;
        state.hoverTarget = 1;
        if (reduced) { state.hover = 1; draw(); }
      }, { passive: true });
      ctx.on(root, 'pointerleave', function () {
        state.pointer.active = false;
        state.hoverTarget = 0;
        if (reduced) { state.hover = 0; draw(); }
      });

      /* Тема/акцент */
      ctx.on(document, 'ui:themechange', function () {
        readTokens();
        if (!cancelTick) draw();
      });

      /* Потеря WebGL-контекста → CSS-фолбэк */
      ctx.on(canvas, 'webglcontextlost', function (e) {
        e.preventDefault();
        stopLoop();
        root.setAttribute('data-glass', 'css');
        canvas.remove();
      });

      ctx.own(function () {
        destroyed = true;
        stopLoop();
        try {
          if (!gl.isContextLost()) {
            gl.deleteBuffer(buf);
            gl.deleteProgram(prog);
            var ext = gl.getExtension('WEBGL_lose_context');
            if (ext) ext.loseContext();
          }
        } catch (e) { /* noop */ }
        canvas.remove();
      });

      readTokens();
      resize();
      draw();
      startLoop();

      return {
        get mode() { return canvas.isConnected ? 'webgl' : 'css'; },
        refresh: function () { readTokens(); resize(); draw(); }
      };
    }
  });
})();
