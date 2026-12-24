/* showcase · демо «Calendar» — календарь выбора даты и диапазона */
UIKIT_DEMOS['calendar'] = function (root) {
  var preview =
    '<div class="sc-stack" style="align-items:center;gap:12px;width:100%">' +
      '<div class="ui-calendar" data-ui-calendar data-value="2026-12-23" data-today="2026-12-23" data-min="2026-12-05" data-max="2027-01-25" data-locale="ru-RU" data-week-start="1" data-label="Дата расчёта" data-cal-main></div>' +
      '<div class="sc-row" style="gap:8px;flex-wrap:wrap;justify-content:center">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-cal-prev>← API goMonth(-1)</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-cal-next>API goMonth(+1) →</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-cal-clear>API clear()</button>' +
      '</div>' +
      '<p class="sc-events" data-cal-out role="status" aria-live="polite">Выбрано: 2026-12-23 · min 2026-12-05 · max 2027-01-25</p>' +
    '</div>';

  var code = [
    '<div class="ui-calendar" data-ui-calendar',
    '     data-value="2026-12-23" data-today="2026-12-23"',
    '     data-min="2026-12-05" data-max="2027-01-25"',
    '     data-locale="ru-RU" data-week-start="1"></div>',
    '',
    '<script>',
    '  const cal = UIKit.get(el, "calendar");',
    '  cal.set("2026-12-28"); cal.goMonth(1); cal.clear();',
    '  el.addEventListener("ui:calendar:change", (e) => console.log(e.detail.value, e.detail.values));',
    '</script>'
  ].join('\n');

  var range =
    '<div class="sc-stack" style="align-items:center;gap:12px;width:100%">' +
      '<div class="ui-calendar" data-ui-calendar data-range data-value="2026-12-10,2026-12-18" data-today="2026-12-23" data-locale="ru-RU" data-week-start="1" data-label="Период отчёта" data-cal-range></div>' +
      '<span class="sc-label">data-range · клик по первому дню, затем по второму; порядок нормализуется</span>' +
    '</div>';

  var english =
    '<div class="sc-row" style="justify-content:center">' +
      '<div class="ui-calendar" data-ui-calendar data-value="2026-12-23" data-today="2026-12-23" data-locale="en-US" data-week-start="0" data-label="Report date" data-cal-en style="max-width:330px"></div>' +
    '</div>';

  root.innerHTML =
    SC.section('Дата и диапазон',
      'Календарь строится JS внутри <code>.ui-calendar[data-ui-calendar]</code>: шапка с кнопками <code>‹</code>/<code>›</code> и названием месяца, таблица <code>role="grid"</code> с заголовками дней недели и шестью строками дней (включая соседние месяцы — они приглушены, но выбираемы). <code>data-value</code> — ISO-дата <code>YYYY-MM-DD</code> (или <code>start,end</code> с <code>data-range</code>), <code>data-min</code>/<code>data-max</code> ограничивают выбор (недоступные дни зачёркнуты, кнопки навигации на краях блокируются), <code>data-week-start="1"</code> — понедельник (по умолчанию), <code>"0"</code> — воскресенье, <code>data-locale="ru-RU"</code> задаёт язык месяцев/дней через <code>Intl.DateTimeFormat</code>. <code>data-today</code> переопределяет «сегодня» для детерминированных демо/тестов и подсветки <code>aria-current="date"</code>. Roving tabindex: в Tab-порядке только один день; <code>←/→</code> — ±1 день, <code>↑/↓</code> — ±неделя, <code>Home/End</code> — края недели, <code>PageUp/PageDown</code> — месяц, <code>Shift+PageUp/PageDown</code> — год, <code>Enter/Space</code> — выбрать. В диапазоне дни между началом и концом получают <code>is-in-range</code> и мягкую акцентную заливку, края — акцентную. События: <code>ui:calendar:change { value, values }</code> и <code>ui:calendar:month { year, month }</code>; API: <code>UIKit.get(el, "calendar") → { value, values, month, set(v, { silent }), clear(opts), goMonth(delta, opts), refresh() }</code>.',
      SC.example(preview, code, { col: true })) +
    SC.section('Диапазон дат',
      'С <code>data-range</code> первый клик задаёт начало периода, второй — конец; если второй клик раньше первого, даты меняются местами, клик по тому же дню даёт диапазон из одного дня. <code>values</code> — массив ISO-строк (1 или 2 элемента), <code>value</code> — строка через запятую. Это основа <a class="ui-link" href="#/date-picker">DatePicker</a> в режиме периода; сам календарь можно встроить в страницу или боковую панель без попапа.',
      SC.example(range, '<div class="ui-calendar" data-ui-calendar data-range data-value="2026-12-10,2026-12-18"></div>', { col: true })) +
    SC.section('Локаль и доступность',
      '<p class="sc-note">Язык месяцев, дней недели, <code>aria-label</code> дней и <code>aria-valuetext</code> берётся из <code>data-locale</code> (с фолбэком на русский); <code>aria-label</code> календаря — из <code>data-label</code> или <code>UIKit.locale</code> (<code>calendar.label</code>), подписи кнопок — из <code>calendar.prev/next</code>. Вся сетка — настоящие кнопки внутри <code>td[role="gridcell"]</code> с <code>aria-selected</code>; выбранный день восстанавливает фокус после перерисовки, а закрытая/чужая дата не ломает Tab-порядок. На ≤ 560px ячейки и кнопки навигации увеличиваются до 44px.</p>' +
      SC.example(english, '<div class="ui-calendar" data-ui-calendar data-locale="en-US" data-week-start="0"></div>', { col: true }));

  var main = root.querySelector('[data-cal-main]');
  var out = root.querySelector('[data-cal-out]');
  root.addEventListener('ui:calendar:change', function (e) {
    if (e.target === main && out) out.textContent = 'ui:calendar:change → value: «' + e.detail.value + '» · values: [' + e.detail.values.join(', ') + ']';
  });
  root.addEventListener('ui:calendar:month', function (e) {
    if (e.target === main && out) out.textContent = 'ui:calendar:month → ' + String(e.detail.month).padStart(2, '0') + '.' + e.detail.year;
  });
  var prev = root.querySelector('[data-cal-prev]');
  var next = root.querySelector('[data-cal-next]');
  var clear = root.querySelector('[data-cal-clear]');
  function api() { return main ? UIKit.get(main, 'calendar') : null; }
  if (prev) prev.addEventListener('click', function () { var a = api(); if (a) a.goMonth(-1); });
  if (next) next.addEventListener('click', function () { var a = api(); if (a) a.goMonth(1); });
  if (clear) clear.addEventListener('click', function () { var a = api(); if (a) a.clear(); });
};
