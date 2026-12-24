/* ui-kit · Dashboard (JS) — анимация и поведение финансового дашборда Halo.
   Порт dashboard/component/dashboard.js под конвенции кита: только токены (SVG/CSS),
   общий тикер, Gauge и Globe как отдельные эффекты, адаптив (fit ≥1024px / scroll <1024px),
   reduced-motion → статичные финальные состояния.
   События: ui:dashboard:nav { index, label }, ui:dashboard:period { index, label }, ui:dashboard:stake { percent }.
   API: UIKit.get(el, 'dashboard') → { setPeriod(i), setPeriods(list), highlight(zone), layout(), period }.
   Зоны highlight: 'tvl' | 'chart' | 'health' | 'pools' | 'stake' | 'route' | null. */
(function () {
  'use strict';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function eo(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 5); }
  function eio(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function S(n, f) { var out = []; for (var i = 0; i < n; i++) out.push(f(i / (n - 1), i)); return out; }
  var NEVER = -1e9;

  var NF0 = null, NF1 = null;
  try {
    NF0 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
    NF1 = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  } catch (e) { /* noop */ }
  function fmt0(v) { return NF0 ? NF0.format(v) : String(Math.round(v)); }
  function fmt1(v) { return NF1 ? NF1.format(v) : (+v).toFixed(1); }

  var NAMES = ['Aqua', 'Delta', 'Lyra', 'Nova', 'Orbit', 'Vela'];
  var CALLS = [[4, 'Aqua', '+2,1%'], [10, 'Nova', '+4,8%'], [15, 'Vela', '+1,2%']];
  var RN = [[22, 100, 'N'], [192, 36, 'A'], [192, 100, 'D'], [192, 164, 'L'], [362, 100, 'U']];
  var RP = [[1, 'Aqua 42%'], [2, 'Delta 35%'], [3, 'Lyra 23%']];
  var UP = S(12, function (x, i) { return i === 8 ? 0.5 : 1; });

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  var DEFAULT_PERIODS = [
    {
      sub: 'Рост 1,8% за сутки', tvl: 4702114, pct: 1.8, routes: 112, apy: 7.1,
      pts: S(18, function (x, i) { return 0.5 + 0.1 * Math.sin(i * 1.9) + 0.06 * x + 0.04 * Math.sin(i * 4.1); }),
      pil: [0.48, 0.58, 0.34, 0.8, 0.52, 0.66],
      pv: ['$1,1 млн', '$1,4 млн', '$0,7 млн', '$2,2 млн', '$1,3 млн', '$1,7 млн']
    },
    {
      sub: 'Рост 12,6% за неделю', tvl: 4820316, pct: 12.6, routes: 128, apy: 7.4,
      pts: S(18, function (x, i) { return 0.34 + 0.3 * x + 0.08 * Math.sin(i * 1.3) + 0.03 * Math.sin(i * 2.9); }),
      pil: [0.52, 0.64, 0.38, 0.86, 0.58, 0.72],
      pv: ['$1,2 млн', '$1,6 млн', '$0,8 млн', '$2,4 млн', '$1,4 млн', '$1,9 млн']
    },
    {
      sub: 'Рост 21,4% за месяц', tvl: 5412880, pct: 21.4, routes: 164, apy: 8.1,
      pts: S(18, function (x, i) { return 0.2 + 0.62 * x * x + 0.06 * Math.sin(i * 0.9 + 1); }),
      pil: [0.66, 0.48, 0.58, 0.92, 0.74, 0.84],
      pv: ['$1,7 млн', '$1,1 млн', '$1,4 млн', '$2,9 млн', '$2,0 млн', '$2,5 млн']
    },
    {
      sub: 'Рост 148% за год', tvl: 5412880, pct: 148, routes: 164, apy: 8.4,
      pts: S(18, function (x, i) { return 0.08 + 0.78 * Math.pow(x, 1.6) + 0.05 * Math.sin(i * 1.7); }),
      pil: [0.7, 0.56, 0.62, 0.96, 0.8, 0.88],
      pv: ['$1,9 млн', '$1,3 млн', '$1,6 млн', '$3,1 млн', '$2,2 млн', '$2,7 млн']
    }
  ];

  function normalize(list) {
    if (!Array.isArray(list) || !list.length) return DEFAULT_PERIODS.map(clone);
    return list.map(function (o, i) {
      var d = DEFAULT_PERIODS[Math.min(i, DEFAULT_PERIODS.length - 1)];
      o = o || {};
      var pts = Array.isArray(o.pts) && o.pts.length > 1 ? o.pts.map(Number).filter(function (n) { return isFinite(n); }) : null;
      var pil = Array.isArray(o.pil) && o.pil.length ? o.pil.map(function (v) { var n = +v; return isFinite(n) ? clamp(n, 0, 1) : 0.5; }) : null;
      return {
        sub: o.sub !== undefined ? String(o.sub) : d.sub,
        tvl: isFinite(+o.tvl) ? +o.tvl : d.tvl,
        pct: isFinite(+o.pct) ? +o.pct : d.pct,
        routes: isFinite(+o.routes) ? +o.routes : d.routes,
        apy: isFinite(+o.apy) ? +o.apy : d.apy,
        pts: pts && pts.length > 1 ? pts : d.pts.slice(),
        pil: pil || d.pil.slice(),
        pv: Array.isArray(o.pv) && o.pv.length ? o.pv.map(String) : d.pv.slice()
      };
    });
  }

  function smoothPath(Q) {
    var d = 'M' + Q[0][0].toFixed(2) + ',' + Q[0][1].toFixed(2);
    for (var i = 1; i < Q.length; i++) {
      var p0 = Q[i - 2] || Q[i - 1], p1 = Q[i - 1], p2 = Q[i], p3 = Q[i + 1] || p2;
      d += 'C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(2) + ',' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(2) + ' ' +
        (p2[0] - (p3[0] - p1[0]) / 6).toFixed(2) + ',' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(2) + ' ' +
        p2[0].toFixed(2) + ',' + p2[1].toFixed(2);
    }
    return d;
  }

  UIKit.define('dashboard', {
    selector: '[data-ui-dashboard]',
    create: function (root, ctx) {
      var canvas = ctx.$('.ui-dashboard__canvas');
      var viewport = ctx.$('.ui-dashboard__viewport');
      if (!canvas || !viewport) return {};
      var uid = ctx.uid('dash');
      var reduce = UIKit.motion.reduced;
      var now = function () { return performance.now() / 1000; };

      var cache = {};
      function D(name) {
        if (!(name in cache)) cache[name] = ctx.$('[data-d="' + name + '"]');
        return cache[name];
      }
      var st = D('tvlN'), sp = D('tvlP'), hs1 = D('hs1'), hs2 = D('hs2'), perfSub = D('perfSub');
      var chart = D('chart'), callsBox = D('calls'), hp = D('hp'), upBox = D('up'), pilsBox = D('pils');
      var route = D('route'), rnodes = D('rnodes'), cF = D('cF'), navs = D('navs'), navOn = D('navOn');
      var perBox = D('per'), perOn = D('perOn'), m1 = D('m1'), m2 = D('m2'), mA = D('mA'), orbit = D('orbit');
      var tvlEl = D('tvl'), gaugeEl = D('gauge');

      var P = normalize(DEFAULT_PERIODS);
      var initPer = parseInt(root.getAttribute('data-period') || '1', 10);
      if (!isFinite(initPer)) initPer = 1;
      var per = clamp(initPer, 0, P.length - 1), perFrom = per, tPer = NEVER;
      var nav = 0, navFrom = 0, tNav = NEVER;
      var ptsFrom = P[per].pts.slice(), pilFrom = P[per].pil.slice();
      var numFrom = { tvl: P[per].tvl, pct: P[per].pct, routes: P[per].routes, apy: P[per].apy };

      var lock = 0.58;
      if (gaugeEl) {
        var gApi = UIKit.get(gaugeEl, 'gauge');
        if (gApi) lock = clamp(gApi.value / 100, 0, 1);
        else { var gAttr = parseFloat(gaugeEl.getAttribute('data-value') || '58'); if (isFinite(gAttr)) lock = clamp(gAttr / 100, 0, 1); }
      }

      /* ── Создание вспомогательных узлов ──────────────────────────────── */
      var upEls = [];
      if (upBox) {
        for (var ui = 0; ui < 12; ui++) {
          var ub = document.createElement('i');
          if (UP[ui] < 1) ub.className = 'is-light';
          upBox.appendChild(ub);
          upEls.push(ub);
        }
      }

      var callEls = [];
      if (callsBox) {
        CALLS.forEach(function (c) {
          var el = document.createElement('div');
          el.className = 'ui-dashboard__call';
          el.innerHTML = c[1] + ' <b>' + c[2] + '</b>';
          callsBox.appendChild(el);
          callEls.push(el);
        });
      }

      var pilEls = [], pvEls = [], nlEls = [];
      if (pilsBox) {
        NAMES.forEach(function (name, i) {
          var pil = document.createElement('div');
          pil.className = 'ui-dashboard__pil';
          pil.style.left = (36 + i * 64) + 'px';
          pilsBox.appendChild(pil);
          var pv = document.createElement('div');
          pv.className = 'ui-dashboard__pv';
          pv.style.left = (36 + i * 64) + 'px';
          pilsBox.appendChild(pv);
          var nl = document.createElement('div');
          nl.className = 'ui-dashboard__nl';
          nl.style.left = (36 + i * 64) + 'px';
          nl.textContent = name;
          pilsBox.appendChild(nl);
          pilEls.push(pil); pvEls.push(pv); nlEls.push(nl);
        });
      }
      var pHov = -1;
      pilEls.forEach(function (p, i) {
        ctx.on(p, 'pointerenter', function () { pHov = i; });
        ctx.on(p, 'pointerleave', function () { if (pHov === i) pHov = -1; });
      });

      /* Маршрут: svg + узлы */
      var rpaths = [];
      RP.forEach(function (r) {
        var a = RN[0], b = RN[r[0]], o = RN[4];
        rpaths.push('M' + a[0] + ',' + a[1] + 'C' + (a[0] + 90) + ',' + a[1] + ' ' + (b[0] - 90) + ',' + b[1] + ' ' + b[0] + ',' + b[1]);
        rpaths.push('M' + b[0] + ',' + b[1] + 'C' + (b[0] + 90) + ',' + b[1] + ' ' + (o[0] - 90) + ',' + o[1] + ' ' + o[0] + ',' + o[1]);
      });
      var rpE = [], rhE = [], puE = [], plen = [];
      if (route) {
        route.innerHTML =
          rpaths.map(function (d) { return '<path d="' + d + '" fill="none" stroke="var(--ui-line-strong)" stroke-width="1.6"/>'; }).join('') +
          rpaths.map(function (d) { return '<path d="' + d + '" fill="none" stroke="var(--ui-accent)" stroke-width="2" stroke-linecap="round"/>'; }).join('') +
          Array.from({ length: 12 }, function () { return '<circle r="3" fill="var(--ui-text)"/>'; }).join('');
        var kids = Array.prototype.slice.call(route.children);
        rpE = kids.slice(0, 6);
        rhE = kids.slice(6, 12);
        puE = kids.slice(12);
        plen = rpE.map(function (e) { return e.getTotalLength ? e.getTotalLength() : 0; });
      }
      var rnE = [];
      if (rnodes) {
        rnodes.innerHTML =
          RN.map(function (n, i) {
            return '<div class="ui-dashboard__node' + (i === 0 || i === 4 ? ' is-end' : '') + '" style="left:' + (24 + n[0]) + 'px;top:' + (84 + n[1]) + 'px">' + n[2] + '</div>';
          }).join('') +
          RP.map(function (r, k) {
            var j = r[0];
            return '<div class="ui-dashboard__node-label" style="left:' + (24 + RN[j][0] - 40) + 'px;top:' + (84 + RN[j][1] + (k === 0 ? -46 : 24)) + 'px">' + r[1] + '</div>';
          }).join('');
        rnE = Array.prototype.slice.call(rnodes.querySelectorAll('.ui-dashboard__node'));
      }

      var navBtns = navs ? Array.prototype.slice.call(navs.querySelectorAll('button')) : [];
      var perBtns = perBox ? Array.prototype.slice.call(perBox.querySelectorAll('button')) : [];
      var gnEls = [D('gn1'), D('gn2')];

      /* ── Кэширующие помощники DOM ────────────────────────────────────── */
      function putText(el, text) {
        if (!el) return;
        if (el.__uiT !== text) { el.__uiT = text; el.textContent = text; }
      }
      function putHTML(el, html) {
        if (!el) return;
        if (el.__uiH !== html) { el.__uiH = html; el.innerHTML = html; }
      }
      function setStyle(el, o, x, y, b, s) {
        var key = o.toFixed(3) + '|' + x.toFixed(1) + '|' + y.toFixed(1) + '|' + b.toFixed(2) + '|' + s.toFixed(3);
        if (el.__uiS === key) return;
        el.__uiS = key;
        el.style.opacity = o.toFixed(3);
        el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
        el.style.filter = b > 0.05 ? 'blur(' + b.toFixed(2) + 'px)' : 'none';
      }

      /* ── График (SVG, токены через CSS-переменные) ───────────────────── */
      var chartSig = '';
      var hx = null;
      var gradId = uid + '-area', blurId = uid + '-blur';
      var chartPlot = null;
      if (chart) {
        /* defs создаём один раз через DOM API (динамические id из ctx.uid) */
        var SVGNS = 'http://www.w3.org/2000/svg';
        var defs = document.createElementNS(SVGNS, 'defs');
        var grad = document.createElementNS(SVGNS, 'linearGradient');
        grad.setAttribute('id', gradId);
        grad.setAttribute('x1', '0'); grad.setAttribute('y1', '0'); grad.setAttribute('x2', '0'); grad.setAttribute('y2', '1');
        var stop1 = document.createElementNS(SVGNS, 'stop');
        stop1.setAttribute('offset', '0'); stop1.setAttribute('stop-color', 'var(--ui-accent)'); stop1.setAttribute('stop-opacity', '.26');
        var stop2 = document.createElementNS(SVGNS, 'stop');
        stop2.setAttribute('offset', '1'); stop2.setAttribute('stop-color', 'var(--ui-accent)'); stop2.setAttribute('stop-opacity', '0');
        grad.appendChild(stop1); grad.appendChild(stop2);
        var flt = document.createElementNS(SVGNS, 'filter');
        flt.setAttribute('id', blurId);
        flt.setAttribute('x', '-10%'); flt.setAttribute('y', '-50%'); flt.setAttribute('width', '120%'); flt.setAttribute('height', '200%');
        var fblur = document.createElementNS(SVGNS, 'feGaussianBlur');
        fblur.setAttribute('stdDeviation', '6');
        flt.appendChild(fblur);
        defs.appendChild(grad); defs.appendChild(flt);
        chart.appendChild(defs);
        chartPlot = document.createElementNS(SVGNS, 'g');
        chart.appendChild(chartPlot);

        ctx.on(chart, 'pointermove', function (e) {
          var r = chart.getBoundingClientRect();
          if (!r.width) return;
          hx = clamp((e.clientX - r.left) / r.width * 856, 0, 856);
        });
        ctx.on(chart, 'pointerleave', function () { hx = null; });
      }
      function drawChart(pts, prog, value) {
        if (!chart) return;
        var sig = pts.map(function (v) { return v.toFixed(4); }).join(',') + '|' + prog.toFixed(4) + '|' + (hx === null ? '' : hx.toFixed(1)) + '|' + Math.round(value);
        if (sig === chartSig) return;
        chartSig = sig;
        var w = 856, h = 200, n = pts.length;
        var Q = pts.map(function (v, i) { return [i / (n - 1) * w, h - 12 - v * (h - 48)]; });
        var last = prog * (n - 1), k = Math.floor(last);
        var cut = Q.slice(0, k + 1);
        if (k < n - 1) {
          var f = last - k;
          cut.push([lerp(Q[k][0], Q[k + 1][0], f), lerp(Q[k][1], Q[k + 1][1], f)]);
        }
        var d = cut.length > 1 ? smoothPath(cut) : '';
        var end = cut[cut.length - 1];
        var g = '';
        for (var gi = 0; gi <= 8; gi++) g += '<circle cx="' + (gi * w / 8).toFixed(1) + '" cy="' + (h - 4) + '" r="1.6" fill="var(--ui-line-strong)"/>';
        var tip = '';
        if (hx !== null && prog >= 1) {
          var x = clamp(hx, 0, w), fi = x / w * (n - 1), j = Math.min(n - 2, Math.floor(fi)), fy = lerp(Q[j][1], Q[j + 1][1], fi - j), fv = lerp(pts[j], pts[j + 1], fi - j);
          var val = '$' + fmt0(value * (0.8 + 0.25 * fv));
          tip = '<line x1="' + x.toFixed(1) + '" y1="0" x2="' + x.toFixed(1) + '" y2="' + h + '" stroke="var(--ui-line-strong)"/>' +
            '<circle cx="' + x.toFixed(1) + '" cy="' + fy.toFixed(1) + '" r="10" fill="var(--ui-accent-soft)"/>' +
            '<circle cx="' + x.toFixed(1) + '" cy="' + fy.toFixed(1) + '" r="5" fill="var(--ui-text)"/>' +
            '<g transform="translate(' + Math.min(x + 14, w - 128).toFixed(1) + ',' + Math.max(fy - 46, 2).toFixed(1) + ')">' +
              '<rect width="120" height="32" rx="16" fill="var(--ui-bg-elev-1)" stroke="var(--ui-line-strong)"/>' +
              '<text x="16" y="21" fill="var(--ui-text)" font-size="14" font-family="var(--ui-font-sans)">' + val + '</text>' +
            '</g>';
        }
        if (chartPlot) {
          chartPlot.innerHTML = g +
            (d ? '<path d="' + d + 'L' + end[0].toFixed(2) + ',' + h + 'L0,' + h + 'Z" fill="url(#' + gradId + ')"/>' : '') +
            (d ? '<path d="' + d + '" fill="none" stroke="var(--ui-accent)" stroke-width="6" opacity=".45" filter="url(#' + blurId + ')"/>' : '') +
            (d ? '<path d="' + d + '" fill="none" stroke="var(--ui-text)" stroke-width="2.2" stroke-linecap="round" opacity=".92"/>' : '') +
            CALLS.map(function (c) {
              var p = Q[c[0]];
              if (prog * (n - 1) < c[0]) return '';
              return '<line x1="' + p[0] + '" y1="' + (p[1] - 8) + '" x2="' + p[0] + '" y2="' + Math.max(18, p[1] - 64) + '" stroke="var(--ui-line-strong)" stroke-dasharray="2 4"/>' +
                '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="var(--ui-bg)" stroke="var(--ui-accent)" stroke-width="2"/>';
            }).join('') + tip;
        }

        CALLS.forEach(function (c, i) {
          var el = callEls[i];
          if (!el) return;
          var p = Q[c[0]];
          var v = eo(clamp((prog * (n - 1) - c[0]) * 1.4, 0, 1));
          el.style.left = (24 + p[0] - 40) + 'px';
          el.style.top = (84 + Math.max(18, p[1] - 64) - 30) + 'px';
          el.style.opacity = String(v * (hx !== null && Math.abs(hx - p[0]) < 60 ? 0.25 : 1));
          el.style.transform = 'translateY(' + ((1 - v) * 8).toFixed(1) + 'px)';
        });
      }

      /* ── Периоды и навигация ─────────────────────────────────────────── */
      function cur() {
        var k = eio(seg(now(), tPer, tPer + (reduce ? 0 : 0.7)));
        var p = P[per];
        return {
          k: k,
          pts: p.pts.map(function (v, i) { return lerp(ptsFrom[i] === undefined ? v : ptsFrom[i], v, k); }),
          pil: p.pil.map(function (v, i) { return lerp(pilFrom[i] === undefined ? v : pilFrom[i], v, k); }),
          tvl: lerp(numFrom.tvl, p.tvl, k),
          pct: lerp(numFrom.pct, p.pct, k),
          routes: lerp(numFrom.routes, p.routes, k),
          apy: lerp(numFrom.apy, p.apy, k)
        };
      }
      function syncAria() {
        navBtns.forEach(function (b, i) { b.setAttribute('aria-selected', String(i === nav)); });
        perBtns.forEach(function (b, i) { b.setAttribute('aria-selected', String(i === per)); });
      }
      syncAria();

      function periodLabel(i) {
        var b = perBtns[i];
        return b ? b.textContent.trim() : String(i);
      }
      function setPeriod(i) {
        i = clamp(i | 0, 0, P.length - 1);
        if (i === per) return;
        var c = cur();
        ptsFrom = c.pts; pilFrom = c.pil;
        numFrom = { tvl: c.tvl, pct: c.pct, routes: c.routes, apy: c.apy };
        perFrom = per; per = i; tPer = now();
        perBtns.forEach(function (b, k) { b.setAttribute('aria-selected', String(k === per)); });
        ctx.emit('period', { index: i, label: periodLabel(i) });
      }
      function setPeriods(list) {
        P = normalize(list);
        per = clamp(per, 0, P.length - 1);
        perFrom = per;
        ptsFrom = P[per].pts.slice(); pilFrom = P[per].pil.slice();
        numFrom = { tvl: P[per].tvl, pct: P[per].pct, routes: P[per].routes, apy: P[per].apy };
        tPer = NEVER; chartSig = '';
        syncAria();
      }
      navBtns.forEach(function (b, i) {
        ctx.on(b, 'click', function () {
          if (i === nav) return;
          navFrom = lerp(navFrom, nav, eio(seg(now(), tNav, tNav + (reduce ? 0 : 0.45))));
          nav = i; tNav = now();
          syncAria();
          ctx.emit('nav', { index: i, label: b.textContent.trim() });
        });
      });
      perBtns.forEach(function (b, i) {
        ctx.on(b, 'click', function () { setPeriod(i); });
      });

      /* ── Стейкинг: Gauge → APY / награды ─────────────────────────────── */
      if (gaugeEl) {
        ctx.on(root, 'ui:gauge:change', function (e) {
          if (e.target !== gaugeEl) return;
          lock = clamp(e.detail.value / 100, 0, 1);
          ctx.emit('stake', { percent: Math.round(lock * 100) });
        });
      }

      /* ── Маршрут: фокус ──────────────────────────────────────────────── */
      var focT = 0, foc = 0, flow = 0;
      if (cF) {
        ctx.on(cF, 'pointerenter', function () { focT = 1; });
        ctx.on(cF, 'pointerleave', function () { focT = 0; });
      }

      /* ── Кадр ────────────────────────────────────────────────────────── */
      var tA = NEVER, visible = false, cancelTick = null, orbA = 0.9;
      function orbitMarkup(gv, a0) {
        var ox = 130, oy = 130, rx = 118, ry = 40, tl = -0.35;
        var h = '<ellipse cx="' + ox + '" cy="' + oy + '" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="var(--ui-line-strong)" transform="rotate(' + (tl * 57.2958).toFixed(1) + ' ' + ox + ' ' + oy + ')" opacity="' + gv.toFixed(3) + '"/>';
        [a0, a0 + Math.PI].forEach(function (a, k) {
          var x = Math.cos(a) * rx, y = Math.sin(a) * ry;
          var X = ox + x * Math.cos(tl) - y * Math.sin(tl), Y = oy + x * Math.sin(tl) + y * Math.cos(tl);
          var front = Math.sin(a) > 0;
          h += '<circle cx="' + X.toFixed(1) + '" cy="' + Y.toFixed(1) + '" r="' + (front ? 5 : 3) + '" fill="' + (front ? 'var(--ui-accent)' : 'var(--ui-text-muted)') + '" opacity="' + gv.toFixed(3) + '"/>';
          var lab = gnEls[k];
          if (lab) {
            /* не даём чипам вылезать за пределы карточки (432px) */
            var lx = Math.max(10, Math.min(432 - 126, 176 + X - 60));
            var ly = Math.max(58, Math.min(268, 44 + Y - 40));
            lab.style.left = lx.toFixed(1) + 'px';
            lab.style.top = ly.toFixed(1) + 'px';
            lab.style.opacity = String(gv * (front ? 1 : 0.35));
            lab.style.zIndex = front ? '2' : '0';
          }
        });
        return h;
      }

      var cardEls = [D('cA'), D('cC'), D('cD'), D('cE'), D('cF')];
      var apyEl = D('apy'), rwEl = D('rw');

      function frame(dt, ts) {
        dt = dt || 0;
        var tn = (ts || performance.now()) / 1000;
        var t = reduce ? 9 : (tA === NEVER ? 0 : tn - tA);

        if (reduce) foc = focT;
        else foc += (focT - foc) * (1 - Math.exp(-dt * 6));
        if (cF) cF.classList.toggle('is-hot', foc > 0.08);
        if (!reduce) {
          flow += dt * (0.35 + foc * 0.5);
          orbA += dt * 0.6;
          if (m1) m1.style.transform = 'translate(' + (Math.sin(tn * 0.4) * 40).toFixed(1) + 'px,' + (Math.cos(tn * 0.3) * 30).toFixed(1) + 'px)';
          if (m2) m2.style.transform = 'translate(' + (Math.cos(tn * 0.35) * 50).toFixed(1) + 'px,' + (Math.sin(tn * 0.45) * 30).toFixed(1) + 'px)';
          if (mA) mA.style.transform = 'translate(' + (Math.sin(tn * 0.5) * 60).toFixed(1) + 'px,' + (Math.cos(tn * 0.4) * 20).toFixed(1) + 'px)';
        }

        var c = cur();

        /* Навигация (бегунок) */
        var nv = lerp(navFrom, nav, eio(seg(tn, tNav, tNav + (reduce ? 0 : 0.45))));
        if (navOn) navOn.style.transform = 'translateX(' + (nv * 112).toFixed(2) + 'px)';

        /* Шапка: TVL, дельта, метрики */
        var intro = eo(seg(t, 0.8, 2.4));
        putText(st, '$' + fmt0(c.tvl * intro));
        putHTML(sp, '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>+' + fmt1(c.pct) + '%');
        putText(hs1, String(Math.round(c.routes)));
        putText(hs2, fmt1(c.apy) + '%');

        /* Карточки: каскадное появление */
        cardEls.forEach(function (el, i) {
          if (!el) return;
          var v = eo(seg(t, 0.6 + i * 0.12, 1.4 + i * 0.12));
          setStyle(el, v, 0, (1 - v) * 40, (1 - v) * 8, 0.97 + v * 0.03);
        });

        /* График */
        putText(perfSub, P[per].sub);
        drawChart(c.pts, eio(seg(t, 1.0, 2.8)), c.tvl);

        /* Период: бегунок */
        if (perOn) perOn.style.transform = 'translateX(' + (lerp(perFrom, per, c.k) * 54.5).toFixed(2) + 'px)';

        /* Здоровье сети */
        putText(hp, fmt1(98.2 * eo(seg(t, 1.2, 2.6))) + '%');
        var gv = eo(seg(t, 1.0, 2.4));
        if (orbit) {
          orbit.style.opacity = String(gv);
          var om = orbitMarkup(gv, orbA);
          if (orbit.__uiO !== om) { orbit.__uiO = om; orbit.innerHTML = om; }
        }
        upEls.forEach(function (e, i) {
          var v = eo(seg(t, 1.4 + i * 0.04, 1.8 + i * 0.04));
          e.style.opacity = v.toFixed(3);
          e.style.transform = 'scaleY(' + (0.3 + 0.7 * v).toFixed(3) + ')';
        });

        /* Столбцы ликвидности */
        var pvList = P[per].pv || [];
        pilEls.forEach(function (p, i) {
          var v = eo(seg(t, 1.2 + i * 0.08, 2.1 + i * 0.08));
          var hv = c.pil[i] === undefined ? 0 : c.pil[i];
          var on = i === pHov;
          p.style.height = (hv * 170 * v).toFixed(1) + 'px';
          p.style.filter = on ? 'brightness(1.6)' : '';
          if (pvEls[i]) {
            pvEls[i].style.bottom = (28 + hv * 170 * v + 12).toFixed(1) + 'px';
            putText(pvEls[i], pvList[i] === undefined ? '' : pvList[i]);
            pvEls[i].style.opacity = v.toFixed(3);
            pvEls[i].style.color = on ? 'var(--ui-text)' : '';
          }
          if (nlEls[i]) nlEls[i].style.color = on ? 'var(--ui-text)' : '';
        });

        /* Стейкинг: APY и награды следуют за Gauge */
        var dv = eo(seg(t, 1.3, 2.6));
        putText(apyEl, fmt1(lerp(6.2, 9.8, lock) * dv) + '%');
        putText(rwEl, '$' + fmt0(lock * 31760 * dv));

        /* Маршрут: прорисовка линий и поток частиц */
        var rv = eo(seg(t, 1.4, 2.8));
        rhE.forEach(function (e, i) {
          var ln = plen[i] || 0;
          e.style.strokeDasharray = String(ln);
          e.style.strokeDashoffset = String(ln * (1 - clamp(rv * 2 - (i % 2), 0, 1)));
          e.style.opacity = (0.35 + 0.65 * foc).toFixed(3);
        });
        puE.forEach(function (el, k) {
          var pi = k % 6;
          var len = plen[pi] || 0;
          if (!len || !rpE[pi]) return;
          var ph = (flow + k * 0.37) % 1;
          var pt = rpE[pi].getPointAtLength(len * ph);
          el.setAttribute('cx', pt.x.toFixed(2));
          el.setAttribute('cy', pt.y.toFixed(2));
          el.setAttribute('opacity', (rv * (0.4 + 0.6 * Math.sin(ph * Math.PI)) * (k < 6 || foc > 0.1 ? 1 : 0)).toFixed(3));
        });
        rnE.forEach(function (e, i) {
          var v = eo(seg(t, 1.5 + i * 0.1, 2.2 + i * 0.1));
          setStyle(e, v, 0, 0, 0, (0.6 + 0.4 * v) * (1 + foc * 0.08 * (i === 2 ? 1 : 0)));
        });
      }

      function startTick() {
        if (cancelTick || !visible) return;
        cancelTick = ctx.ticker.add(frame);
      }
      function stopTick() {
        if (cancelTick) { cancelTick(); cancelTick = null; }
      }
      ctx.own(stopTick);

      var started = false;
      var stopVis = UIKit.visible(root, function (vis) {
        visible = vis;
        if (vis) {
          if (!started) { started = true; if (!reduce) tA = now(); }
          startTick();
        } else stopTick();
      }, { threshold: 0.15 });
      ctx.own(stopVis);

      /* ── Адаптив: fit ≥ 1024px, внутренний скролл < 1024px ───────────── */
      var fitMin = parseFloat(root.getAttribute('data-fit-min') || '1024');
      if (!isFinite(fitMin) || fitMin < 480) fitMin = 1024;
      function layout() {
        var w = root.clientWidth;
        if (!w) return;
        if (w >= fitMin) {
          root.setAttribute('data-layout', 'fit');
          var s = w / 1440;
          canvas.style.transform = 'scale(' + s.toFixed(5) + ')';
          viewport.style.height = Math.round(880 * s) + 'px';
        } else {
          root.setAttribute('data-layout', 'scroll');
          canvas.style.transform = '';
          viewport.style.height = '';
        }
      }
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { layout(); });
        ro.observe(root);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', layout);
      }
      layout();

      /* ── Подсветка зон (для ассистента/промптов) ─────────────────────── */
      function zoneEl(zone) {
        switch (zone) {
          case 'tvl': return tvlEl;
          case 'chart': return D('cA');
          case 'health': return D('cC');
          case 'pools': return D('cD');
          case 'stake': return D('cE');
          case 'route': return cF;
          default: return null;
        }
      }
      var ZONES = ['tvl', 'chart', 'health', 'pools', 'stake', 'route'];
      function highlight(zone) {
        if (ZONES.indexOf(zone) === -1) zone = null;
        ZONES.forEach(function (z) {
          var el = zoneEl(z);
          if (el) el.classList.toggle('is-hl', z === zone);
        });
        if (zone && root.getAttribute('data-layout') === 'scroll') {
          var target = zoneEl(zone);
          if (target) {
            var card = target.closest ? target.closest('.ui-dashboard__card') : null;
            var el = card || target;
            var x = el.offsetLeft || 0;
            try { viewport.scrollTo({ left: Math.max(0, x - 24), behavior: reduce ? 'auto' : 'smooth' }); }
            catch (e) { viewport.scrollLeft = Math.max(0, x - 24); }
          }
        }
      }

      frame(0, performance.now());

      return {
        setPeriod: setPeriod,
        setPeriods: setPeriods,
        highlight: highlight,
        layout: layout,
        get period() { return per; }
      };
    }
  });
})();
