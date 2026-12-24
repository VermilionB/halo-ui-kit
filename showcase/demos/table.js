/* showcase · демо «Table» — таблица данных с адаптивом */
UIKIT_DEMOS['table'] = function (root) {
  var pools = [
    ['Nova', 'NOVA / USDX', '$2,4 млн', '8,6%', 'success', 'Активен'],
    ['Vela', 'VELA / USDX', '$1,9 млн', '8,1%', 'success', 'Активен'],
    ['Delta', 'DELTA / NOVA', '$1,6 млн', '7,6%', 'warning', 'Перебалансировка'],
    ['Lyra', 'LYRA / USDX', '$0,8 млн', '6,9%', 'neutral', 'Приостановлен']
  ];

  var stack =
    '<div class="ui-table-wrap" data-mobile="stack" data-table-stack style="max-width:760px;width:100%">' +
      '<table class="ui-table">' +
        '<thead><tr><th>Пул</th><th class="ui-table__num">Ликвидность</th><th class="ui-table__num">APY</th><th>Статус</th></tr></thead>' +
        '<tbody>' +
          pools.map(function (p) {
            return '<tr>' +
              '<td data-label="Пул"><b>' + p[0] + '</b><span class="ui-table__sub">' + p[1] + '</span></td>' +
              '<td data-label="Ликвидность" class="ui-table__num">' + p[2] + '</td>' +
              '<td data-label="APY" class="ui-table__num">' + p[3] + '</td>' +
              '<td data-label="Статус"><span class="ui-badge" data-variant="' + p[4] + '" data-size="sm">' + p[5] + '</span></td>' +
            '</tr>';
          }).join('') +
        '</tbody>' +
      '</table>' +
    '</div>';

  var code = [
    '<div class="ui-table-wrap" data-mobile="stack">   <!-- на ≤ 640px строки становятся карточками -->',
    '  <table class="ui-table">',
    '    <thead><tr><th>Пул</th><th class="ui-table__num">Ликвидность</th><th class="ui-table__num">APY</th><th>Статус</th></tr></thead>',
    '    <tbody>',
    '      <tr>',
    '        <td data-label="Пул"><b>Nova</b><span class="ui-table__sub">NOVA / USDX</span></td>',
    '        <td data-label="Ликвидность" class="ui-table__num">$2,4 млн</td>',
    '        <td data-label="APY" class="ui-table__num">8,6%</td>',
    '        <td data-label="Статус"><span class="ui-badge" data-variant="success" data-size="sm">Активен</span></td>',
    '      </tr>',
    '    </tbody>',
    '  </table>',
    '</div>'
  ].join('\n');

  var routes = [
    ['NOVA → USDX', '3 пула', '0,05%', '$2 400 000', '1,8 с', 'success', 'Выполнен'],
    ['VELA → USDX', '2 пула', '0,08%', '$1 250 000', '2,4 с', 'success', 'Выполнен'],
    ['DELTA → NOVA', '3 пула', '0,12%', '$860 000', '3,1 с', 'warning', 'В обработке'],
    ['LYRA → USDX', '2 пула', '0,07%', '$540 000', '1,9 с', 'neutral', 'Черновик']
  ];
  var scroll =
    '<div class="ui-table-wrap" data-mobile="scroll" style="width:100%">' +
      '<table class="ui-table">' +
        '<caption class="ui-table__caption">Данные на 22 декабря · обновление каждые 15 секунд</caption>' +
        '<thead><tr><th>Маршрут</th><th>Пулы</th><th class="ui-table__num">Комиссия</th><th class="ui-table__num">Объём</th><th class="ui-table__num">Время</th><th>Статус</th></tr></thead>' +
        '<tbody>' +
          routes.map(function (r) {
            return '<tr>' +
              '<td><b>' + r[0] + '</b></td><td>' + r[1] + '</td>' +
              '<td class="ui-table__num">' + r[2] + '</td><td class="ui-table__num">' + r[3] + '</td><td class="ui-table__num">' + r[4] + '</td>' +
              '<td><span class="ui-badge" data-variant="' + r[5] + '" data-size="sm">' + r[6] + '</span></td>' +
            '</tr>';
          }).join('') +
        '</tbody>' +
      '</table>' +
    '</div>';

  var scode = [
    '<!-- data-mobile="scroll" (по умолчанию): таблица прокручивается внутри обёртки, страница — нет -->',
    '<div class="ui-table-wrap">',
    '  <table class="ui-table">',
    '    <caption class="ui-table__caption">Данные на 22 декабря</caption>',
    '    <thead><tr><th>Маршрут</th><th class="ui-table__num">Объём</th>…</tr></thead>',
    '    <tbody>…</tbody>',
    '  </table>',
    '</div>'
  ].join('\n');

  root.innerHTML =
    SC.section('Адаптив: карточки на мобильном',
      'Обёртка <code>.ui-table-wrap</code> даёт поверхность, hairline-рамку и горизонтальный скролл. С <code>data-mobile="stack"</code> на ширине ≤ 640px таблица превращается в стопку карточек: <code>thead</code> скрывается для глаз (остаётся скринридерам), каждая строка становится карточкой, а подписи берутся из <code>data-label</code> у ячеек. Числовые колонки — класс <code>.ui-table__num</code> (правое выравнивание, <code>tabular-nums</code>), двухстрочные ячейки — <code>.ui-table__sub</code>.',
      SC.example(stack, code, { col: true })) +
    SC.section('Режим прокрутки и подпись',
      'По умолчанию (<code>data-mobile="scroll"</code>) таблица сохраняет табличный вид и прокручивается по горизонтали внутри обёртки — страница при этом не получает горизонтальный скролл. <code>&lt;caption class="ui-table__caption"&gt;</code> выводится под таблицей как пояснение. Для hover-подсветки строк и теней используется только токены, поэтому таблица одинаково выглядит в тёмной и светлой темах.',
      SC.example(scroll, scode, { col: true })) +
    SC.section('Доступность',
      '<p class="sc-note">Используйте семантические <code>table</code>, <code>thead</code>, <code>tbody</code>, <code>th</code> и <code>caption</code>; для сортируемых колонок — <code>aria-sort</code> на <code>th</code> и кнопку внутри заголовка. В режиме <code>stack</code> <code>data-label</code> обязателен у каждой <code>td</code> — иначе в карточке не будет подписи поля. Ширина таблицы в режиме скролла — <code>min-width: 560px</code>; если колонок много, обёртка прокрутится, а не сломает раскладку.</p>');
};
