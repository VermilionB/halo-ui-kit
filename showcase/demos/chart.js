/* showcase · демо «Chart» — SVG-график area / bar / line: оси, легенда, тултип, клавиатура, скрытая таблица */
UIKIT_DEMOS['chart'] = function (root) {
  function escJson(v) { return JSON.stringify(v).replace(/"/g, '&quot;').replace(/&/g, '&amp;').replace(/&amp;quot;/g, '&quot;'); }
  var days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  var tvlSeries = [
    { name: 'TVL', data: [12.4, 13.1, 12.8, 14.6, 15.9, 16.4, 17.8], tone: 'accent' },
    { name: 'Стейкинг', data: [6.2, 6.8, 7.1, 7.9, 8.4, 9.0, 9.6], tone: 'success' }
  ];
  var months = ['Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
  var barSeries = [
    { name: 'Объём торгов', data: [12400, 15800, 13100, 18600, 21200, 19400], tone: 'accent' },
    { name: 'Награды', data: [3400, 4100, 3900, 5600, 6200, 5800], tone: 'info' }
  ];
  var yieldSeries = [
    { name: 'Nova', data: [7.1, 7.3, 7.2, 7.5, 7.4, 7.6, 7.4], tone: 'accent' },
    { name: 'Delta', data: [8.4, 8.2, 8.5, 8.3, 8.1, 8.2, 8.1], tone: 'info' },
    { name: 'Lyra', data: [5.6, 5.8, 5.7, 5.9, 6.0, 5.9, 5.9], tone: 'warning' }
  ];

  var preview =
    '<div class="sc-stack" style="gap:12px;width:100%;max-width:880px">' +
      '<div class="ui-chart" data-ui-chart data-chart-main data-type="area" data-title="Ликвидность протокола" data-desc="TVL и стейкинг за неделю, $ млн" data-labels="' + days.join(',') + '" data-series="' + escJson(tvlSeries) + '" data-prefix="$" data-unit=" млн" data-legend="true" data-height="260"></div>' +
      '<div class="sc-row" style="gap:8px;flex-wrap:wrap;align-items:center">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-chart-type="area" aria-pressed="true">area</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-chart-type="bar">bar</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-chart-type="line">line</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-chart-extra>+ серия «Награды»</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-chart-empty>Пустые данные</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-chart-reset>Сбросить</button>' +
      '</div>' +
      '<span class="sc-label">Наведите курсор или сфокусируйте график и нажимайте ←/→, Home/End; Esc — скрыть тултип</span>' +
      '<p class="sc-events" data-chart-out role="status" aria-live="polite">ui:chart:point → выберите точку на графике</p>' +
    '</div>';

  var code = [
    '<div class="ui-chart" data-ui-chart data-type="area"',
    '     data-title="Ликвидность протокола" data-desc="TVL и стейкинг за неделю, $ млн"',
    '     data-labels="Пн,Вт,Ср,Чт,Пт,Сб,Вс"',
    '     data-series=\'[{"name":"TVL","data":[12.4,13.1,12.8,14.6,15.9,16.4,17.8],"tone":"accent"},',
    '                   {"name":"Стейкинг","data":[6.2,6.8,7.1,7.9,8.4,9.0,9.6],"tone":"success"}]\'',
    '     data-prefix="$" data-unit=" млн" data-legend="true" data-height="260"></div>',
    '',
    '<script>',
    '  const chart = UIKit.get(el, "chart");',
    '  el.addEventListener("ui:chart:point", (e) => console.log(e.detail));',
    '  chart.setData({ type: "bar", series: [{ name: "Объём", data: [12, 18, 15], tone: "info" }] });',
    '</script>'
  ].join('\n');

  var barHtml =
    '<div class="ui-chart" data-ui-chart data-chart-bar data-type="bar" data-title="Объём торгов и награды" data-desc="Последние 6 месяцев, $ (компактный формат)" data-labels="' + months.join(',') + '" data-series="' + escJson(barSeries) + '" data-prefix="$" data-compact="true" data-legend="true" data-height="240"></div>';

  var lineHtml =
    '<div class="ui-chart" data-ui-chart data-chart-line data-type="line" data-title="Доходность пулов" data-desc="APY за неделю, % (три серии)" data-labels="' + days.join(',') + '" data-series="' + escJson(yieldSeries) + '" data-unit="%" data-legend="true" data-height="260"></div>';

  var staticBlock =
    '<div class="sc-stack" style="gap:18px;width:100%;max-width:880px">' +
      barHtml +
      lineHtml +
      '<span class="sc-label">bar — компактные подписи (data-compact="true"); line — три серии с тонами accent / info / warning</span>' +
    '</div>';

  root.innerHTML =
    SC.section('График на SVG: area / bar / line',
      'Компонент <code>.ui-chart[data-ui-chart]</code> рисует SVG-график по данным из атрибутов (<code>data-labels</code>, <code>data-series</code> JSON или <code>data-values</code> для одной серии, <code>data-prefix</code>, <code>data-unit</code>, <code>data-compact</code>, <code>data-height</code>). Ось Y строится с «красивым» максимумом и четырьмя делениями, сетка и подписи X адаптируются к ширине; несколько серий различаются тонами <code>accent/info/success/warning/danger</code> (CSS-переменные темы, реагируют на акцент). Легенда показывается при нескольких сериях или <code>data-legend="true"</code>. Тултип открывается при наведении/касании и с клавиатуры (<code>←/→/Home/End</code>, <code>Esc</code>); <code>ResizeObserver</code> перерисовывает график при изменении ширины. Для скринридеров JS строит скрытую таблицу значений, а область графика подписана через <code>aria-label</code> и доступна с <code>Tab</code>.',
      SC.example(preview, code, { col: true })) +
    SC.section('Bar и line: несколько серий и тоны',
      'Тип задаётся <code>data-type="area|bar|line"</code> и может меняться через <code>setData({ type })</code>. Для bar значения группируются по слотам, для line/area — строятся линии с точками (при числе точек ≤ 16). Тона серий: <code>accent</code> (по умолчанию), <code>info</code>, <code>success</code>, <code>warning</code>, <code>danger</code>; при отсутствии тона серии назначаются по кругу. Пустые или нечисловые значения пропускаются, а при отсутствии данных показывается пустое состояние <code>chart.noData</code>.',
      SC.example(staticBlock, '<div class="ui-chart" data-ui-chart data-type="line" data-labels="Пн,Вт,Ср" data-values="5.2,6.1,5.8" data-series-name="APY" data-unit="%"></div>', { col: true })) +
    SC.section('API, события и доступность',
      '<p class="sc-note"><b>API:</b> <code>UIKit.get(el, "chart") → { setData({ labels, series, type, title, desc, prefix, unit, compact, legend }), refresh() }</code>. <b>Событие:</b> <code>ui:chart:point { index, label, values: [{ name, value }] }</code> — при смене активной точки (мышь, касание, клавиатура). <b>Микротексты:</b> <code>UIKit.locale</code> — <code>chart.label</code>, <code>chart.noData</code>, <code>chart.series</code>, <code>chart.hint</code>. <b>Доступность:</b> область графика — <code>role="group" tabindex="0"</code> с подсказкой об управлении стрелками, тултип — <code>role="status" aria-live="polite"</code>, данные дублируются скрытой таблицей <code>&lt;table class="ui-sr-only"&gt;</code> с <code>caption</code>/<code>scope</code>. <code>prefers-reduced-motion</code> отключает переходы бара/тултипа. График не заменяет точные данные: для табличных сценариев используйте <a class="ui-link" href="#/data-table">DataTable</a>.</p>');

  var mainEl = root.querySelector('[data-chart-main]');
  var out = root.querySelector('[data-chart-out]');
  var typeBtns = Array.prototype.slice.call(root.querySelectorAll('[data-chart-type]'));
  var extraAdded = false;

  root.addEventListener('ui:chart:point', function (e) {
    if (!mainEl || e.target !== mainEl) return;
    var d = e.detail || {};
    var vals = (d.values || []).map(function (v) { return v.name + ': ' + (v.value === null || v.value === undefined ? '—' : v.value); }).join(', ');
    if (out) out.textContent = 'ui:chart:point → #' + d.index + ' «' + d.label + '» · ' + vals;
  });

  root.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest || !mainEl) return;
    var api = UIKit.get(mainEl, 'chart');
    var typeBtn = t.closest('[data-chart-type]');
    if (typeBtn) {
      var type = typeBtn.getAttribute('data-chart-type');
      typeBtns.forEach(function (b) {
        b.setAttribute('data-variant', b === typeBtn ? 'secondary' : 'ghost');
        b.setAttribute('aria-pressed', String(b === typeBtn));
      });
      if (api) api.setData({ type: type });
      return;
    }
    if (t.closest('[data-chart-extra]')) {
      if (!api || extraAdded) return;
      extraAdded = true;
      api.setData({
        series: tvlSeries.concat([{ name: 'Награды', data: [1.8, 2.1, 2.0, 2.4, 2.7, 2.9, 3.2], tone: 'info' }])
      });
      if (out) out.textContent = 'setData({ series }) → добавлена серия «Награды» (tone: info)';
      return;
    }
    if (t.closest('[data-chart-empty]')) {
      if (!api) return;
      api.setData({ labels: [], series: [] });
      if (out) out.textContent = 'setData({ labels: [], series: [] }) → пустое состояние chart.noData';
      return;
    }
    if (t.closest('[data-chart-reset]')) {
      extraAdded = false;
      typeBtns.forEach(function (b) {
        var isArea = b.getAttribute('data-chart-type') === 'area';
        b.setAttribute('data-variant', isArea ? 'secondary' : 'ghost');
        b.setAttribute('aria-pressed', String(isArea));
      });
      if (api) api.setData({
        labels: days.slice(),
        series: tvlSeries.map(function (s) { return { name: s.name, data: s.data.slice(), tone: s.tone }; }),
        type: 'area',
        title: 'Ликвидность протокола',
        desc: 'TVL и стейкинг за неделю, $ млн',
        prefix: '$',
        unit: ' млн',
        compact: false,
        legend: true
      });
      if (out) out.textContent = 'setData(…) → исходные данные восстановлены';
    }
  });
};
