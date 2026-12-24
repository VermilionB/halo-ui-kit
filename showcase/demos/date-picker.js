/* showcase · демо «DatePicker» — поле даты/периода с попапом-календарём */
UIKIT_DEMOS['date-picker'] = function (root) {
  var preview =
    '<form class="sc-stack" style="gap:14px;width:100%;max-width:340px" data-dp-form novalidate>' +
      '<div class="sc-stack" style="gap:6px">' +
        '<span class="sc-label">Одна дата · data-mode="single"</span>' +
        '<div class="ui-date-picker" data-ui-date-picker data-mode="single" data-value="2026-12-23" data-name="date" data-locale="ru-RU" data-week-start="1" data-min="2026-12-05" data-max="2027-01-25" data-today="2026-12-23" data-dp-single>' +
          '<div class="ui-date-picker__control">' +
            '<input class="ui-date-picker__input" data-date-picker-input type="text" placeholder="Выберите дату" aria-label="Дата расчёта">' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="sc-stack" style="gap:6px">' +
        '<span class="sc-label">Период · data-mode="range"</span>' +
        '<div class="ui-date-picker" data-ui-date-picker data-mode="range" data-value="2026-12-10,2026-12-18" data-name="period" data-locale="ru-RU" data-week-start="1" data-today="2026-12-23" data-dp-range>' +
          '<div class="ui-date-picker__control">' +
            '<input class="ui-date-picker__input" data-date-picker-input type="text" placeholder="Выберите период" aria-label="Период отчёта">' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<p class="sc-events" data-dp-out role="status" aria-live="polite">Значения: date = «2026-12-23», period = «2026-12-10,2026-12-18»</p>' +
    '</form>';

  var code = [
    '<div class="ui-date-picker" data-ui-date-picker data-mode="single" data-value="2026-12-23"',
    '     data-name="date" data-locale="ru-RU" data-week-start="1">',
    '  <div class="ui-date-picker__control">',
    '    <input class="ui-date-picker__input" data-date-picker-input type="text"',
    '           placeholder="Выберите дату" aria-label="Дата расчёта">',
    '  </div>',
    '</div>',
    '',
    '<!-- период: data-mode="range" data-value="2026-12-10,2026-12-18" -->',
    '<script>',
    '  const dp = UIKit.get(el, "date-picker");',
    '  dp.set("2026-12-28"); dp.clear();',
    '  el.addEventListener("ui:date-picker:change", (e) => console.log(e.detail.value, e.detail.values));',
    '</script>'
  ].join('\n');

  var notes =
    '<p class="sc-note">Поле даты — композиция <a class="ui-link" href="#/calendar">Calendar</a>, кнопок и попапа. JS создаёт кнопку календаря и очистки, скрытый <code>input</code> для формы из <code>data-name</code> и портал-попап, монтирует в него <code>Calendar</code> через <code>UIKit.mount</code>, позиционирует через <code>UIKit.overlays.place</code> (с переворотом у края) и зеркалирует <code>data-ui-theme</code>/<code>data-ui-accent</code> с ближайшего контейнера. Поле только для чтения: ввод идёт через календарь, значение отображается в формате локали (<code>23.12.2026</code>, для диапазона <code>10.12.2026 — 18.12.2026</code>), скрытый input хранит ISO-строку. В режиме <code>single</code> выбор дня сразу закрывает попап и возвращает фокус на поле; в <code>range</code> попап остаётся открытым после первого дня и закрывается после второго. Закрытие — <code>Esc</code>, клик вне, уход фокуса; при скролле и ресайзе попап следует за полем. API: <code>UIKit.get(el, "date-picker") → { value, values, open(), close(), toggle(), set(v, { silent }), clear(opts), refresh() }</code>; события <code>ui:date-picker:open {}</code>, <code>ui:date-picker:close { reason }</code>, <code>ui:date-picker:change { value, values, formatted, source }</code>.</p>';

  root.innerHTML =
    SC.section('Одна дата и период',
      'Поле <code>.ui-date-picker[data-ui-date-picker]</code> с <code>data-mode="single|range"</code>, <code>data-value</code>, <code>data-name</code>, <code>data-min/data-max</code>, <code>data-locale</code>, <code>data-week-start</code>, <code>data-today</code>, <code>data-placeholder</code> и <code>data-clearable="false"</code> (если очистка не нужна). Внутри — <code>.ui-date-picker__control &gt; input.ui-date-picker__input[data-date-picker-input]</code>. Клавиатура: <code>Enter/Space/ArrowDown</code> на поле открывают календарь и переводят фокус на активный день; далее работают стрелки, <code>PageUp/PageDown</code> и <code>Enter</code> календаря; <code>Esc</code> закрывает и возвращает фокус на поле. Кнопка очистки появляется, когда есть значение; клик по ней сбрасывает выбор и отправляет <code>change</code> с <code>source: "clear"</code>.',
      SC.example(preview, code, { col: true })) +
    SC.section('Как это устроено',
      notes) +
    SC.section('Практика',
      '<p class="sc-note">Для отчётов и фильтров диапазон удобнее одиночной даты — пользователь выбирает период в два клика. Не задавайте <code>data-value</code> вне <code>data-min…data-max</code>: такие даты игнорируются. Если форма отправляется на сервер, используйте скрытый input (создаётся по <code>data-name</code>) — он получает <code>start,end</code> в ISO или пустую строку. Для нескольких дат подряд (например, бронирование) используйте <a class="ui-link" href="#/calendar">Calendar</a> с <code>data-range</code> напрямую.</p>');

  var out = root.querySelector('[data-dp-out]');
  root.addEventListener('ui:date-picker:change', function (e) {
    if (!out) return;
    out.textContent = 'ui:date-picker:change → value: «' + e.detail.value + '» · formatted: «' + e.detail.formatted + '» · source: ' + e.detail.source;
  });
  root.addEventListener('ui:date-picker:close', function (e) {
    if (out && e.detail.reason !== 'select') out.textContent = 'ui:date-picker:close → reason: ' + e.detail.reason;
  });
};
