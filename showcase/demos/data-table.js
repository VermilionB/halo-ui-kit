/* showcase · демо «DataTable» — сортировка, выбор строк, пагинация, загрузка и пустое состояние */
UIKIT_DEMOS['data-table'] = function (root) {
  var pools = [
    { id: 'nova', name: 'Nova', apy: 7.4, tvl: 2400, vol: 860, risk: 'Низкий' },
    { id: 'aqua', name: 'Aqua', apy: 6.8, tvl: 1200, vol: 540, risk: 'Низкий' },
    { id: 'delta', name: 'Delta', apy: 8.1, tvl: 1600, vol: 720, risk: 'Средний' },
    { id: 'lyra', name: 'Lyra', apy: 5.9, tvl: 800, vol: 310, risk: 'Низкий' },
    { id: 'orbit', name: 'Orbit', apy: 7.0, tvl: 1400, vol: 630, risk: 'Средний' },
    { id: 'vela', name: 'Vela', apy: 6.4, tvl: 1900, vol: 700, risk: 'Низкий' },
    { id: 'pulse', name: 'Pulse', apy: 9.2, tvl: 640, vol: 280, risk: 'Высокий' },
    { id: 'echo', name: 'Echo', apy: 5.2, tvl: 980, vol: 420, risk: 'Низкий' },
    { id: 'terra', name: 'Terra', apy: 6.1, tvl: 1100, vol: 500, risk: 'Средний' },
    { id: 'zephyr', name: 'Zephyr', apy: 7.7, tvl: 760, vol: 350, risk: 'Высокий' },
    { id: 'onyx', name: 'Onyx', apy: 4.8, tvl: 1250, vol: 460, risk: 'Низкий' },
    { id: 'kite', name: 'Kite', apy: 8.6, tvl: 520, vol: 240, risk: 'Высокий' }
  ];
  function money(v) {
    if (v >= 1000) return '$' + (v / 1000).toFixed(1).replace('.', ',') + ' млн';
    return '$' + v + ' тыс.';
  }
  function num(v) { return String(v).replace('.', ','); }
  var rowsHtml = pools.map(function (p) {
    return '<tr data-row-key="' + p.id + '">' +
      '<td data-label="Пул"><b>' + p.name + '</b></td>' +
      '<td data-label="APY" class="ui-table__num" data-sort-value="' + p.apy + '">' + num(p.apy) + '%</td>' +
      '<td data-label="TVL" class="ui-table__num" data-sort-value="' + p.tvl + '">' + money(p.tvl) + '</td>' +
      '<td data-label="Объём 24ч" class="ui-table__num" data-sort-value="' + p.vol + '">' + money(p.vol) + '</td>' +
      '<td data-label="Риск">' + p.risk + '</td>' +
    '</tr>';
  }).join('');

  var tableHead =
    '<thead><tr>' +
      '<th scope="col" data-sortable data-key="pool">Пул</th>' +
      '<th scope="col" class="ui-table__num" data-sortable data-key="apy" data-sort-type="number">APY</th>' +
      '<th scope="col" class="ui-table__num" data-sortable data-key="tvl" data-sort-type="number">TVL</th>' +
      '<th scope="col" class="ui-table__num" data-sortable data-key="vol" data-sort-type="number">Объём 24ч</th>' +
      '<th scope="col" data-sortable data-key="risk">Риск</th>' +
    '</tr></thead>';

  var preview =
    '<div class="sc-stack" style="gap:12px;width:100%;max-width:940px">' +
      '<div class="ui-data-table" data-ui-data-table data-dt-main data-page-size="5" data-selectable data-sort="apy:desc" data-selected="nova">' +
        '<table class="ui-table" data-table-el>' +
          '<caption class="ui-table__caption">Пулы ликвидности · 12 записей</caption>' +
          tableHead +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="sc-row" style="gap:8px;flex-wrap:wrap;align-items:center">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-dt-load>Показать загрузку</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-dt-clear>Сбросить выбор</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-dt-page2>Страница 2</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-dt-export>Экспорт CSV</button>' +
        '<span class="sc-label">Сортировка — клик по заголовку (asc → desc → none); выбор — чекбоксы; страницы — встроенный Pagination</span>' +
      '</div>' +
      '<p class="sc-events" data-dt-out role="status" aria-live="polite">ui:data-table:sort → apy:desc (начальная сортировка), выбрано 1: nova</p>' +
    '</div>';

  var code = [
    '<div class="ui-data-table" data-ui-data-table data-page-size="5"',
    '     data-selectable data-sort="apy:desc" data-selected="nova">',
    '  <table class="ui-table" data-table-el>',
    '    <thead>',
    '      <tr>',
    '        <th data-sortable data-key="pool">Пул</th>',
    '        <th class="ui-table__num" data-sortable data-key="apy" data-sort-type="number">APY</th>',
    '        <th class="ui-table__num" data-sortable data-key="tvl" data-sort-type="number">TVL</th>',
    '      </tr>',
    '    </thead>',
    '    <tbody>',
    '      <tr data-row-key="nova">',
    '        <td data-label="Пул">Nova</td>',
    '        <td data-label="APY" class="ui-table__num" data-sort-value="7.4">7,4%</td>',
    '        <td data-label="TVL" class="ui-table__num" data-sort-value="2400">$2,4 млн</td>',
    '      </tr>',
    '    </tbody>',
    '  </table>',
    '</div>',
    '',
    '<script>',
    '  const dt = UIKit.get(el, "data-table");',
    '  el.addEventListener("ui:data-table:sort", (e) => console.log(e.detail));   // { key, dir }',
    '  el.addEventListener("ui:data-table:select", (e) => console.log(e.detail)); // { selected: [...] }',
    '  el.addEventListener("ui:data-table:page", (e) => console.log(e.detail));   // { page, pages }',
    '  dt.setPage(2);',
    '  dt.setLoading(true);',
    '  dt.exportCSV("pools.csv"); // все строки в CSV (текущий порядок сортировки) + ui:data-table:export',
    '  dt.clearSelection();',
    '</script>'
  ].join('\n');

  var empty =
    '<div class="sc-stack" style="gap:10px;width:100%;max-width:760px">' +
      '<div class="ui-data-table" data-ui-data-table data-dt-empty data-empty-title="Пул не найден" data-empty-text="Измените фильтры или сбросьте поиск — в выборке нет ни одной строки.">' +
        '<table class="ui-table" data-table-el>' +
          '<caption class="ui-table__caption">Результаты поиска</caption>' +
          '<thead><tr>' +
            '<th scope="col" data-sortable data-key="pool">Пул</th>' +
            '<th scope="col" class="ui-table__num" data-sortable data-key="apy" data-sort-type="number">APY</th>' +
            '<th scope="col" data-sortable data-key="risk">Риск</th>' +
          '</tr></thead>' +
          '<tbody></tbody>' +
        '</table>' +
      '</div>' +
      '<span class="sc-label">Пустой tbody → EmptyState внутри таблицы (data-empty-title / data-empty-text)</span>' +
    '</div>';

  root.innerHTML =
    SC.section('Таблица данных: сортировка, выбор, пагинация',
      'Компонент <code>.ui-data-table[data-ui-data-table]</code> — слой поведения поверх реальной <code>&lt;table class="ui-table"&gt;</code> (разметка остаётся семантической). JS превращает <code>th[data-sortable]</code> в кнопки сортировки с <code>aria-sort</code> (цикл <code>asc → desc → none</code>, тип <code>data-sort-type="number"</code>, значение из <code>data-sort-value</code> или текста), добавляет колонку чекбоксов при <code>data-selectable</code> (select-all с <code>indeterminate</code>, класс <code>is-selected</code>), встраивает <code>Pagination</code> (<code>data-page-size</code>) и показывает скелетон загрузки поверх таблицы (<code>setLoading(true)</code> + <code>aria-busy</code>). Строки получают <code>data-row-key</code> (используется в <code>data-selected="nova,delta"</code> и API <code>selected</code>).',
      SC.example(preview, code, { col: true })) +
    SC.section('Пустое состояние',
      'Если в <code>tbody</code> нет строк, рендерится <code>EmptyState</code> на всю ширину таблицы; заголовок и текст задаются <code>data-empty-title</code>/<code>data-empty-text</code> (по умолчанию — ключ локали <code>data-table.empty</code>). Заголовки и сортировка остаются на месте, а подвал с пагинацией скрывается.',
      SC.example(empty, '<div class="ui-data-table" data-ui-data-table data-empty-title="Пул не найден" data-empty-text="…"><table class="ui-table" data-table-el>…<tbody></tbody></table></div>', { col: true })) +
    SC.section('API, события и доступность',
      '<p class="sc-note"><b>API:</b> <code>UIKit.get(el, "data-table") → { selected, page, pages, sort, setPage(n), setPageSize(n), setLoading(bool), clearSelection(), refresh() }</code>. <b>События:</b> <code>ui:data-table:sort { key, dir }</code>, <code>ui:data-table:select { selected }</code>, <code>ui:data-table:page { page, pages }</code>. <b>Микротексты:</b> <code>UIKit.locale</code> — ключи <code>data-table.*</code> (счётчик выбранных, сброс, select-all, подписи кнопок, диапазон, пустое состояние, загрузка, страницы). <b>Доступность:</b> сортировка — настоящие кнопки внутри <code>th</code>, <code>aria-sort</code> на заголовке; чекбоксы с <code>aria-label</code> на строку, область выбора объявляется через <code>role="status" aria-live="polite"</code>; загрузка — <code>aria-busy="true"</code> и скрытый текст; на узких экранах таблица прокручивается внутри поверхности, страница не переполняется. <code>prefers-reduced-motion</code> отключает переходы.</p>');

  var mainEl = root.querySelector('[data-dt-main]');
  var out = root.querySelector('[data-dt-out]');
  var loadTimer = 0;
  SC.onCleanup(function () { if (loadTimer) clearTimeout(loadTimer); });
  function log(msg) { if (out) out.textContent = msg; }
  function api() { return mainEl ? UIKit.get(mainEl, 'data-table') : null; }

  root.addEventListener('ui:data-table:sort', function (e) {
    if (!mainEl || e.target !== mainEl) return;
    var d = e.detail || {};
    log('ui:data-table:sort → ' + (d.dir ? d.key + ':' + d.dir : 'без сортировки (исходный порядок)'));
  });
  root.addEventListener('ui:data-table:select', function (e) {
    if (!mainEl || e.target !== mainEl) return;
    var sel = (e.detail && e.detail.selected) || [];
    log('ui:data-table:select → выбрано ' + sel.length + ': ' + (sel.join(', ') || '—'));
  });
  root.addEventListener('ui:data-table:page', function (e) {
    if (!mainEl || e.target !== mainEl) return;
    var d = e.detail || {};
    log('ui:data-table:page → страница ' + d.page + ' из ' + d.pages);
  });
  root.addEventListener('ui:data-table:export', function (e) {
    if (!mainEl || e.target !== mainEl) return;
    var d = e.detail || {};
    log('ui:data-table:export → ' + d.filename + ' (' + d.rows + ' строк)');
  });

  root.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-dt-load]')) {
      var a = api();
      if (!a) return;
      if (a.setLoading) {
        a.setLoading(true);
        log('data-table.setLoading(true) → aria-busy="true", скелетон поверх таблицы');
        if (loadTimer) clearTimeout(loadTimer);
        loadTimer = setTimeout(function () {
          loadTimer = 0;
          var cur = api();
          if (cur && cur.setLoading) {
            cur.setLoading(false);
            log('data-table.setLoading(false) → данные снова доступны');
          }
        }, 900);
      }
    } else if (t.closest('[data-dt-clear]')) {
      var b = api();
      if (b && b.clearSelection) {
        b.clearSelection();
        log('data-table.clearSelection() → выбор очищен');
      }
    } else if (t.closest('[data-dt-page2]')) {
      var c = api();
      if (c && c.setPage) {
        c.setPage(2);
        log('data-table.setPage(2) → страница 2 из ' + c.pages);
      }
    } else if (t.closest('[data-dt-export]')) {
      var ex = api();
      if (ex && ex.exportCSV) ex.exportCSV('pools.csv');
    }
  });
};
