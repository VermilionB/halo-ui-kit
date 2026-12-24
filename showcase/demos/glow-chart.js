/* showcase · демо «GlowChart» */
UIKIT_DEMOS['glow-chart'] = function (root) {
  var ic = SC.icon;

  var chart1 =
    '<div class="sc-panel" style="max-width:640px">' +
      '<div class="sc-row" style="justify-content:space-between">' +
        '<div><div class="sc-label">Доходность портфеля</div><div class="ui-text-body-sm ui-text-muted">За 30 дней · наведите на график</div></div>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-chart-shuffle>' + ic('refresh') + ' Новые данные</button>' +
      '</div>' +
      '<div class="ui-chart" data-ui-glow-chart data-chart-main data-values="0.28,0.36,0.33,0.44,0.5,0.47,0.58,0.66,0.61,0.74,0.8,0.76,0.86" data-format="percent" aria-label="График доходности портфеля за 30 дней"></div>' +
    '</div>';

  var chart2 =
    '<div class="sc-panel" style="max-width:640px">' +
      '<div class="sc-label">Стоимость портфеля · свой форматтер</div>' +
      '<div class="ui-chart" data-ui-glow-chart data-chart-money data-values="0.42,0.45,0.41,0.48,0.53,0.5,0.56,0.6,0.58,0.64,0.68,0.66,0.72,0.76" aria-label="График стоимости портфеля"></div>' +
      '<div class="sc-row" style="justify-content:space-between">' +
        '<span class="ui-text-caption ui-text-dim">14 точек · данные 0…1, подписи — через formatter</span>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-chart-reset>Исходные данные</button>' +
      '</div>' +
    '</div>';

  var code = [
    '<div class="ui-chart" data-ui-glow-chart data-values="0.28,0.36,0.33,0.44,0.5"',
    '     data-format="percent" aria-label="Доходность"></div>',
    '',
    '<script>',
    '  const chart = UIKit.get(el, "glow-chart");',
    '  chart.setValues([0.3, 0.42, 0.38, 0.55, 0.68], { animate: true });',
    '  chart.setFormatter(({ value }) => "$" + Math.round(value * 5000000).toLocaleString("ru-RU"));',
    '</script>'
  ].join('\n');

  root.innerHTML =
    SC.section('Линия, свечение, прорисовка',
      'SVG-график: зона с градиентом, размытое свечение и светлая линия (цвета — из <code>--ui-accent</code> и <code>--ui-text</code>). При появлении линия прорисовывается слева направо за 900ms с ease-out; при <code>setValues()</code> значения интерполируются за 600ms с <code>--ui-ease-in-out</code>. Тултип следует за указателем, как в Halo. Шкала значений — <code>0…1</code>, подписи форматирует приложение.',
      SC.example(chart1, code, { dots: false })) +

    SC.section('Свой форматтер и данные',
      'Второй график показывает стоимость в долларах: <code>setFormatter(fn)</code> получает <code>{ index, fraction, value, label }</code> и возвращает строку для тултипа. Кнопка «Исходные данные» возвращает исходный массив через <code>setValues</code>.',
      SC.example(chart2, chart2)) +

    SC.section('Поведение',
      '<p class="sc-note">Без JS: остаётся пустой блок с <code>aria-label</code> — задайте ему <code>min-height</code> или aspect-ratio (у компонента есть <code>aspect-ratio: var(--ui-chart-aspect, 3/1)</code>). При <code>prefers-reduced-motion</code> график рисуется сразу целиком, смена данных мгновенная. Пересчёт размеров — <code>ResizeObserver</code>; hover не мешает вертикальному скроллу (<code>touch-action: pan-y</code>).</p>');

  /* ── Интерактив ─────────────────────────────────────────────────────── */
  var base1 = [0.28, 0.36, 0.33, 0.44, 0.5, 0.47, 0.58, 0.66, 0.61, 0.74, 0.8, 0.76, 0.86];
  var base2 = [0.42, 0.45, 0.41, 0.48, 0.53, 0.5, 0.56, 0.6, 0.58, 0.64, 0.68, 0.66, 0.72, 0.76];
  var seed = 3;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  requestAnimationFrame(function () {
    var moneyEl = root.querySelector('[data-chart-money]');
    var moneyApi = moneyEl && UIKit.get(moneyEl, 'glow-chart');
    if (moneyApi) {
      var fmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
      moneyApi.setFormatter(function (info) { return '$' + fmt.format(info.value * 5000000); });
    }
  });

  root.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null;
    if (!t) return;
    if (t.closest('[data-chart-shuffle]')) {
      var el = root.querySelector('[data-chart-main]');
      var api = el && UIKit.get(el, 'glow-chart');
      if (!api) return;
      var next = []; var v = 0.26 + rnd() * 0.12;
      for (var i = 0; i < 13; i++) { v = Math.max(0.08, Math.min(0.94, v + (rnd() - 0.38) * 0.2)); next.push(Math.round(v * 100) / 100); }
      api.setValues(next);
    }
    if (t.closest('[data-chart-reset]')) {
      var el2 = root.querySelector('[data-chart-money]');
      var api2 = el2 && UIKit.get(el2, 'glow-chart');
      if (api2) api2.setValues(base2);
    }
  });
  void base1;
};
