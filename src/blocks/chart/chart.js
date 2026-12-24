/* ui-kit · Chart (JS) — SVG-график area / bar / line: оси, сетка, легенда, тултип, клавиатура, скрытая таблица.
   Разметка: <div class="ui-chart" data-ui-chart data-type="area|bar|line" data-title="…" data-desc="…"
                  data-labels="Пн,Вт,Ср" data-series='[{"name":"TVL","data":[12,18,15],"tone":"accent"}]'
                  data-prefix="$" data-unit="%" data-compact="true" data-legend="true" data-height="260"></div>
   Одна серия: data-values="12,18,15" data-series-name="TVL". Тона: accent · info · success · warning · danger.
   Наведение/касание — тултип у точки; клавиатура на области графика: ←/→/Home/End — точки, Esc — скрыть тултип.
   Событие: ui:chart:point { index, label, values }. API: UIKit.get(el, 'chart') → { setData(data), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'chart.label': 'График',
    'chart.noData': 'Нет данных для отображения',
    'chart.series': 'Значение',
    'chart.hint': 'Используйте стрелки ←/→ для просмотра значений'
  });

  var NS = 'http://www.w3.org/2000/svg';
  var TONES = {
    accent: 'var(--ui-accent)',
    info: 'var(--ui-info)',
    success: 'var(--ui-success)',
    warning: 'var(--ui-warning)',
    danger: 'var(--ui-danger)'
  };
  var TONE_ORDER = ['accent', 'info', 'success', 'warning', 'danger'];

  function svg(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function parseList(raw) {
    return String(raw === null || raw === undefined ? '' : raw).split(',').map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 0; });
  }
  function toNum(v) {
    if (typeof v === 'number') return v;
    if (v === null || v === undefined) return NaN;
    var s = String(v).trim().replace(/\s+/g, '').replace(',', '.');
    if (!s) return NaN;
    var n = Number(s);
    return isFinite(n) ? n : NaN;
  }
  function niceCeil(v) {
    if (!(v > 0)) return 1;
    var exp = Math.floor(Math.log10(v));
    var f = v / Math.pow(10, exp);
    var nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
    return nice * Math.pow(10, exp);
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function truncate(s, n) { s = String(s === null || s === undefined ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  UIKit.define('chart', {
    selector: '[data-ui-chart]',
    create: function (root, ctx) {
      if (!root.classList.contains('ui-chart')) root.classList.add('ui-chart');
      var type = root.getAttribute('data-type');
      if (type !== 'bar' && type !== 'line') type = 'area';
      root.setAttribute('data-type', type);

      var state = {
        labels: [],
        series: [],
        title: root.getAttribute('data-title') || '',
        desc: root.getAttribute('data-desc') || '',
        prefix: root.getAttribute('data-prefix') || '',
        unit: root.getAttribute('data-unit') || '',
        compact: root.getAttribute('data-compact') === 'true',
        legend: root.getAttribute('data-legend') !== 'false',
        height: parseInt(root.getAttribute('data-height') || '0', 10)
      };
      if (state.height > 0) root.style.setProperty('--ui-chart-h', state.height + 'px');
      var active = -1;
      var geo = null;

      function normalizeSeries(list) {
        return (Array.isArray(list) ? list : []).map(function (s, i) {
          s = s || {};
          return {
            name: String(s.name !== undefined ? s.name : UIKit.locale.t('chart.series') + ' ' + (i + 1)),
            tone: TONES[s.tone] ? s.tone : TONE_ORDER[i % TONE_ORDER.length],
            data: (Array.isArray(s.data) ? s.data : []).map(toNum)
          };
        }).filter(function (s) { return s.data.length > 0; });
      }
      function parseInitial() {
        state.labels = parseList(root.getAttribute('data-labels'));
        var series = [];
        var raw = root.getAttribute('data-series');
        if (raw) {
          try {
            var parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) series = parsed;
          } catch (e) { series = []; }
        }
        if (!series.length) {
          var vals = parseList(root.getAttribute('data-values')).map(toNum);
          if (vals.length) series = [{ name: root.getAttribute('data-series-name') || UIKit.locale.t('chart.series'), data: vals }];
        }
        state.series = normalizeSeries(series);
        ensureLabels();
      }
      function ensureLabels() {
        var max = 0;
        state.series.forEach(function (s) { if (s.data.length > max) max = s.data.length; });
        if (!state.labels.length) {
          for (var i = 0; i < max; i++) state.labels.push(String(i + 1));
        }
      }

      /* ── Каркас ──────────────────────────────────────────────────────── */
      root.textContent = '';
      var head = el('div', 'ui-chart__head');
      var headText = el('div', 'ui-chart__head-text');
      var titleEl = el('div', 'ui-chart__title');
      var descEl = el('p', 'ui-chart__desc');
      headText.appendChild(titleEl);
      headText.appendChild(descEl);
      head.appendChild(headText);
      root.appendChild(head);

      var legendEl = el('div', 'ui-chart__legend');
      legendEl.setAttribute('role', 'list');
      root.appendChild(legendEl);

      var plot = el('div', 'ui-chart__plot');
      plot.setAttribute('tabindex', '0');
      plot.setAttribute('role', 'group');
      var svgEl = svg('svg', { 'class': 'ui-chart__svg', role: 'img' });
      plot.appendChild(svgEl);
      var emptyEl = el('div', 'ui-chart__empty', UIKit.locale.t('chart.noData'));
      emptyEl.hidden = true;
      plot.appendChild(emptyEl);
      var tooltip = el('div', 'ui-chart__tooltip');
      tooltip.setAttribute('data-open', 'false');
      tooltip.setAttribute('role', 'status');
      tooltip.setAttribute('aria-live', 'polite');
      plot.appendChild(tooltip);
      root.appendChild(plot);

      var table = el('table', 'ui-sr-only ui-chart__table');
      root.appendChild(table);

      function syncHead() {
        var has = !!(state.title || state.desc);
        head.hidden = !has;
        titleEl.textContent = state.title;
        titleEl.hidden = !state.title;
        descEl.textContent = state.desc;
        descEl.hidden = !state.desc;
        root.setAttribute('role', root.getAttribute('role') || 'group');
        var a = UIKit.locale.t('chart.label') + (state.title ? ': ' + state.title : '') + '. ' + UIKit.locale.t('chart.hint');
        root.setAttribute('aria-label', a);
        plot.setAttribute('aria-label', a);
        svgEl.setAttribute('aria-label', state.title || UIKit.locale.t('chart.label'));
      }
      function formatValue(v) {
        if (v === null || v === undefined || !isFinite(v)) return '—';
        var nf = state.compact && Math.abs(v) >= 1000
          ? new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 })
          : new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
        return state.prefix + nf.format(v) + state.unit;
      }
      function syncLegend() {
        legendEl.textContent = '';
        var show = state.legend && (state.series.length > 1 || root.getAttribute('data-legend') === 'true');
        legendEl.hidden = !show;
        if (!show) return;
        state.series.forEach(function (s) {
          var item = el('span', 'ui-chart__legend-item');
          item.setAttribute('role', 'listitem');
          item.style.setProperty('--ui-tone', TONES[s.tone] || TONES.accent);
          item.appendChild(el('span', 'ui-chart__legend-dot'));
          item.appendChild(document.createTextNode(s.name));
          legendEl.appendChild(item);
        });
      }
      function syncTable() {
        table.textContent = '';
        var cap = el('caption', null, state.title || UIKit.locale.t('chart.label'));
        table.appendChild(cap);
        var thead = document.createElement('thead');
        var tr = document.createElement('tr');
        var th0 = el('th', null, root.getAttribute('data-x-label') || UIKit.locale.t('chart.label'));
        th0.setAttribute('scope', 'col');
        tr.appendChild(th0);
        state.series.forEach(function (s) {
          var th = el('th', null, s.name);
          th.setAttribute('scope', 'col');
          tr.appendChild(th);
        });
        thead.appendChild(tr);
        table.appendChild(thead);
        var tbody = document.createElement('tbody');
        state.labels.forEach(function (label, i) {
          var row = document.createElement('tr');
          var th = el('th', null, label);
          th.setAttribute('scope', 'row');
          row.appendChild(th);
          state.series.forEach(function (s) {
            row.appendChild(el('td', null, formatValue(s.data[i])));
          });
          tbody.appendChild(row);
        });
        table.appendChild(tbody);
      }

      function hidePoint() {
        if (active < 0 && !root.hasAttribute('data-hover')) return;
        active = -1;
        root.removeAttribute('data-hover');
        plot.removeAttribute('data-hover');
        tooltip.setAttribute('data-open', 'false');
        var bars = svgEl.querySelectorAll('.ui-chart__bar.is-active');
        Array.prototype.forEach.call(bars, function (b) { b.classList.remove('is-active'); });
      }
      function buildTooltip(label, index) {
        tooltip.textContent = '';
        tooltip.appendChild(el('div', 'ui-chart__tooltip-label', label));
        var values = [];
        state.series.forEach(function (s) {
          var val = s.data[index];
          values.push({ name: s.name, value: isFinite(val) ? val : null });
          var row = el('div', 'ui-chart__tooltip-row');
          var name = el('span', 'ui-chart__tooltip-name');
          name.style.setProperty('--ui-tone', TONES[s.tone] || TONES.accent);
          name.appendChild(el('span', 'ui-chart__tooltip-dot'));
          name.appendChild(document.createTextNode(s.name));
          row.appendChild(name);
          row.appendChild(el('span', 'ui-chart__tooltip-val', formatValue(val)));
          tooltip.appendChild(row);
        });
        return values;
      }
      function showPoint(index, emit) {
        if (!geo || !geo.labels.length) return;
        index = clamp(index, 0, geo.labels.length - 1);
        var changed = index !== active;
        active = index;
        root.setAttribute('data-hover', 'true');
        plot.setAttribute('data-hover', 'true');
        var label = geo.labels[index];
        var x = geo.xFor(index);
        var yTop = null;
        var dots = geo.hoverDots || [];
        dots.forEach(function (d) {
          var val = state.series[d.series].data[index];
          if (isFinite(val)) {
            var y = geo.yFor(val);
            d.el.setAttribute('cx', String(x));
            d.el.setAttribute('cy', String(y));
            d.el.style.opacity = '';
            if (yTop === null || y < yTop) yTop = y;
          } else {
            d.el.style.opacity = '0';
          }
        });
        if (geo.guide) {
          geo.guide.setAttribute('x1', String(x));
          geo.guide.setAttribute('x2', String(x));
          geo.guide.setAttribute('y1', String(geo.padT));
          geo.guide.setAttribute('y2', String(geo.padT + geo.plotH));
        }
        if (geo.band) {
          var bandW = geo.plotW / Math.max(1, geo.labels.length);
          geo.band.setAttribute('x', String(geo.padL + index * bandW));
          geo.band.setAttribute('y', String(geo.padT));
          geo.band.setAttribute('width', String(bandW));
          geo.band.setAttribute('height', String(geo.plotH));
        }
        var bars = svgEl.querySelectorAll('.ui-chart__bar');
        Array.prototype.forEach.call(bars, function (b) {
          b.classList.toggle('is-active', Number(b.getAttribute('data-index')) === index);
        });
        var values = buildTooltip(label, index);
        tooltip.setAttribute('data-open', 'true');
        var tw = tooltip.offsetWidth || 140;
        var th = tooltip.offsetHeight || 60;
        var tx = clamp(x - tw / 2, 4, Math.max(4, geo.W - tw - 4));
        var ty = yTop !== null ? clamp(yTop - th - 12, 4, Math.max(4, geo.H - th - 4)) : 8;
        tooltip.style.right = 'auto';
        tooltip.style.left = Math.round(tx) + 'px';
        tooltip.style.top = Math.round(ty) + 'px';
        if (emit !== false && changed) {
          ctx.emit('point', {
            index: index,
            label: label,
            values: values
          });
        }
      }

      function render() {
        hidePoint();
        var W = Math.round(plot.clientWidth) || 640;
        var H = Math.round(plot.clientHeight) || 260;
        syncHead();
        syncLegend();
        syncTable();
        while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);
        geo = null;
        var hasData = state.labels.length > 0 && state.series.length > 0 && state.series.some(function (s) {
          return s.data.some(function (v) { return isFinite(v); });
        });
        svgEl.hidden = !hasData;
        emptyEl.hidden = hasData;
        if (!hasData) {
          tooltip.setAttribute('data-open', 'false');
          return;
        }
        var maxVal = 0;
        state.series.forEach(function (s) {
          s.data.forEach(function (v) { if (isFinite(v) && v > maxVal) maxVal = v; });
        });
        var max = niceCeil(maxVal);
        var padL = 48, padR = 12, padT = 14, padB = 28;
        var plotW = Math.max(40, W - padL - padR);
        var plotH = Math.max(40, H - padT - padB);
        var n = state.labels.length;
        var slotW = plotW / Math.max(1, n);

        function yFor(v) { return padT + plotH - (clamp(v, 0, max) / max) * plotH; }
        function xFor(i) {
          if (type === 'bar') return padL + (i + 0.5) * slotW;
          return padL + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
        }

        /* Оси и сетка */
        var gGrid = svg('g', { 'class': 'ui-chart__grid' });
        for (var t = 0; t <= 4; t++) {
          var tv = (max / 4) * t;
          var gy = yFor(tv);
          gGrid.appendChild(svg('line', {
            'class': t === 0 ? 'ui-chart__axis-line' : 'ui-chart__grid-line',
            x1: padL, x2: padL + plotW, y1: gy, y2: gy
          }));
          var tl = svg('text', { 'class': 'ui-chart__tick', x: padL - 8, y: gy + 3.5, 'text-anchor': 'end' });
          tl.textContent = formatValue(tv);
          gGrid.appendChild(tl);
        }
        svgEl.appendChild(gGrid);

        /* Подписи X */
        var gX = svg('g', { 'class': 'ui-chart__xaxis' });
        var stepX = Math.max(1, Math.ceil(n / (W < 480 ? 5 : 9)));
        var shownLast = -1;
        for (var i = 0; i < n; i += stepX) {
          appendXLabel(i);
          shownLast = i;
        }
        if (shownLast !== n - 1 && (n - 1 - shownLast) >= Math.ceil(stepX / 2)) appendXLabel(n - 1);
        function appendXLabel(idx) {
          var xx = clamp(xFor(idx), padL + 12, padL + plotW - 12);
          var tx = svg('text', { 'class': 'ui-chart__xlabel', x: xx, y: H - 9, 'text-anchor': 'middle' });
          tx.textContent = truncate(state.labels[idx], 14);
          gX.appendChild(tx);
        }
        svgEl.appendChild(gX);

        /* Серии */
        var hoverDots = [];
        var guide = null;
        var band = null;
        if (type === 'bar') {
          band = svg('rect', { 'class': 'ui-chart__hover-band', rx: '6' });
          svgEl.appendChild(band);
          guide = null;
        } else {
          guide = svg('line', { 'class': 'ui-chart__hover-guide' });
          svgEl.appendChild(guide);
        }

        if (type === 'bar') {
          var count = state.series.length;
          var groupW = slotW * 0.64;
          var rawBar = groupW / count;
          var barW = Math.max(2, rawBar - 2);
          state.series.forEach(function (s, si) {
            var g = svg('g', { 'class': 'ui-chart__series' });
            g.style.setProperty('--ui-tone', TONES[s.tone] || TONES.accent);
            for (var idx = 0; idx < n; idx++) {
              var val = s.data[idx];
              if (!isFinite(val)) continue;
              var bx = padL + idx * slotW + (slotW - groupW) / 2 + si * rawBar + 1;
              var by = yFor(val);
              var bh = Math.max(0, padT + plotH - by);
              var rect = svg('rect', {
                'class': 'ui-chart__bar',
                x: bx.toFixed(2), y: by.toFixed(2), width: barW.toFixed(2), height: bh.toFixed(2),
                rx: String(Math.min(4, barW / 2)),
                'data-index': String(idx)
              });
              g.appendChild(rect);
            }
            svgEl.appendChild(g);
          });
        } else {
          state.series.forEach(function (s) {
            var pts = [];
            for (var idx = 0; idx < n; idx++) {
              var val = s.data[idx];
              if (!isFinite(val)) continue;
              pts.push({ x: xFor(idx), y: yFor(val), i: idx });
            }
            if (!pts.length) return;
            var g = svg('g', { 'class': 'ui-chart__series' });
            g.style.setProperty('--ui-tone', TONES[s.tone] || TONES.accent);
            var d = pts.map(function (p, k) { return (k ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2); }).join(' ');
            if (type === 'area') {
              var baseY = (padT + plotH).toFixed(2);
              var areaD = d + ' L' + pts[pts.length - 1].x.toFixed(2) + ' ' + baseY + ' L' + pts[0].x.toFixed(2) + ' ' + baseY + ' Z';
              g.appendChild(svg('path', { 'class': 'ui-chart__area', d: areaD }));
            }
            g.appendChild(svg('path', { 'class': 'ui-chart__line-glow', d: d }));
            g.appendChild(svg('path', { 'class': 'ui-chart__line', d: d }));
            if (pts.length <= 16) {
              pts.forEach(function (p) {
                g.appendChild(svg('circle', { 'class': 'ui-chart__dot', cx: p.x.toFixed(2), cy: p.y.toFixed(2), r: '2.8' }));
              });
            }
            svgEl.appendChild(g);
          });
          /* Точки-маркеры для тултипа */
          state.series.forEach(function (s, si) {
            var c = svg('circle', { 'class': 'ui-chart__hover-dot', cx: '0', cy: '0', r: '4.5' });
            c.style.setProperty('--ui-tone', TONES[s.tone] || TONES.accent);
            svgEl.appendChild(c);
            hoverDots.push({ el: c, series: si });
          });
        }

        geo = {
          W: W, H: H, padL: padL, padR: padR, padT: padT, padB: padB, plotW: plotW, plotH: plotH,
          labels: state.labels, slotW: slotW,
          yFor: yFor, xFor: xFor,
          guide: guide, band: band, hoverDots: hoverDots
        };
      }

      function indexFromX(clientX) {
        if (!geo) return -1;
        var rect = plot.getBoundingClientRect();
        var x = clientX - rect.left;
        var n = geo.labels.length;
        if (!n) return -1;
        if (type === 'bar') {
          return clamp(Math.floor((x - geo.padL) / geo.slotW), 0, n - 1);
        }
        if (n === 1) return 0;
        return clamp(Math.round(((x - geo.padL) / geo.plotW) * (n - 1)), 0, n - 1);
      }
      function stepPoint(dir) {
        if (!geo || !geo.labels.length) return;
        var n = geo.labels.length;
        var next;
        if (dir === 'home') next = 0;
        else if (dir === 'end') next = n - 1;
        else next = active < 0 ? 0 : clamp(active + dir, 0, n - 1);
        showPoint(next);
      }

      ctx.on(plot, 'pointermove', function (e) {
        if (!geo) return;
        var idx = indexFromX(e.clientX);
        if (idx !== active) showPoint(idx);
      });
      ctx.on(plot, 'pointerdown', function (e) {
        if (!geo) return;
        var idx = indexFromX(e.clientX);
        if (idx >= 0) showPoint(idx);
      });
      ctx.on(plot, 'pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        hidePoint();
      });
      ctx.on(plot, 'keydown', function (e) {
        if (!geo) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); stepPoint(1); return; }
        if (e.key === 'ArrowLeft') { e.preventDefault(); stepPoint(-1); return; }
        if (e.key === 'Home') { e.preventDefault(); stepPoint('home'); return; }
        if (e.key === 'End') { e.preventDefault(); stepPoint('end'); return; }
        if (e.key === 'Escape' || e.key === 'Esc') { if (active >= 0) { e.preventDefault(); hidePoint(); } }
      });
      ctx.on(plot, 'blur', function () {
        ctx.raf(function () { if (document.activeElement !== plot) hidePoint(); });
      });
      ctx.on(document, 'pointerdown', function (e) {
        if (active >= 0 && !plot.contains(e.target)) hidePoint();
      }, true);

      var ro = null;
      if (window.ResizeObserver) {
        var lastW = 0, lastH = 0;
        ro = new ResizeObserver(function () {
          var w = Math.round(plot.clientWidth), h = Math.round(plot.clientHeight);
          if (w === lastW && h === lastH) return;
          lastW = w; lastH = h;
          ctx.raf(render);
        });
        ro.observe(plot);
        ctx.own(function () { ro.disconnect(); });
      }

      parseInitial();
      render();
      ctx.raf(function () { if (ro) { var w = Math.round(plot.clientWidth), h = Math.round(plot.clientHeight); if (w && h) render(); } });

      return {
        setData: function (d) {
          d = d || {};
          if (d.type && (d.type === 'bar' || d.type === 'line' || d.type === 'area')) {
            type = d.type;
            root.setAttribute('data-type', type);
          }
          if (d.title !== undefined) state.title = String(d.title || '');
          if (d.desc !== undefined) state.desc = String(d.desc || '');
          if (d.prefix !== undefined) state.prefix = String(d.prefix || '');
          if (d.unit !== undefined) state.unit = String(d.unit || '');
          if (d.compact !== undefined) state.compact = !!d.compact;
          if (d.legend !== undefined) state.legend = !!d.legend;
          if (Array.isArray(d.labels)) state.labels = d.labels.map(String);
          if (Array.isArray(d.series)) state.series = normalizeSeries(d.series);
          ensureLabels();
          render();
        },
        refresh: render
      };
    }
  });
})();
