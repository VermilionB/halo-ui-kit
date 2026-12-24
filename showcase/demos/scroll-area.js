/* showcase · демо «ScrollArea» — область прокрутки с кастомным скроллбаром */
UIKIT_DEMOS['scroll-area'] = function (root) {
  var rows = [
    ['Покупка NOVA', '+1 240 NOVA', '12:42', 'success'],
    ['Обмен NOVA → USDX', '−480 NOVA', '11:08', 'neutral'],
    ['Награды стейкинга', '+$18,40', '09:15', 'success'],
    ['Комиссия маршрута', '−$0,24', '09:15', 'neutral'],
    ['Вывод USDX', '−$120,00', 'вчера', 'neutral'],
    ['Пополнение', '+$500,00', 'вчера', 'success'],
    ['Покупка VELA', '+860 VELA', 'вчера', 'neutral'],
    ['Награды пула Nova', '+$4,12', '20 дек', 'success'],
    ['Обмен USDX → NOVA', '−$240,00', '19 дек', 'neutral'],
    ['Комиссия сети', '−$0,08', '19 дек', 'neutral'],
    ['Покупка LYRA', '+420 LYRA', '18 дек', 'neutral'],
    ['Дивиденды пула', '+$2,80', '18 дек', 'success']
  ];
  var listHtml = rows.map(function (r) {
    return '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 4px;box-shadow:inset 0 -1px 0 var(--ui-line)">' +
      '<div style="min-width:0"><div class="ui-text-body-sm" style="color:var(--ui-text);font-weight:500">' + r[0] + '</div>' +
      '<div class="ui-text-caption ui-text-dim">' + r[2] + '</div></div>' +
      '<span class="ui-text-mono" style="font-size:12.5px;color:' + (r[3] === 'success' ? 'var(--ui-success)' : 'var(--ui-text-muted)') + '">' + r[1] + '</span>' +
    '</div>';
  }).join('');

  var preview =
    '<div class="sc-stack" style="gap:10px;width:100%;max-width:460px">' +
      '<div class="ui-scroll-area" tabindex="0" role="region" aria-label="Журнал операций" style="--ui-scroll-max-h: 230px">' +
        '<div class="ui-scroll-area__inner" style="gap:0;padding:0 var(--ui-space-4)">' + listHtml + '</div>' +
      '</div>' +
      '<span class="sc-label">Вертикальный ScrollArea · 12 операций, высота 230px · Tab → фокус на области, ↑/↓/PgUp/PgDn</span>' +
    '</div>';

  var code = [
    '<div class="ui-scroll-area" tabindex="0" role="region" aria-label="Журнал операций"',
    '     style="--ui-scroll-max-h: 230px">',
    '  <div class="ui-scroll-area__inner">…строки…</div>',
    '</div>',
    '',
    '<!-- горизонтальная лента: data-orientation="horizontal" -->',
    '<div class="ui-scroll-area" data-orientation="horizontal" tabindex="0" role="region" aria-label="Пулы">',
    '  <div class="ui-scroll-area__inner">…карточки в ряд…</div>',
    '</div>'
  ].join('\n');

  function fundCard(name, apy, tvl, tag) {
    return '<div class="ui-card" data-padding="sm" style="flex:0 0 190px">' +
      '<div class="ui-card__head" style="padding-top:16px"><div class="ui-card__title">' + name + '</div><div class="ui-card__desc">' + tag + '</div></div>' +
      '<div class="ui-card__body" style="padding-bottom:16px;gap:4px"><span class="ui-text-h4">' + apy + '</span><span class="ui-text-caption ui-text-dim">APY · TVL ' + tvl + '</span></div>' +
    '</div>';
  }

  var horizontal =
    '<div class="sc-stack" style="gap:10px;width:100%;max-width:520px">' +
      '<div class="ui-scroll-area" data-orientation="horizontal" tabindex="0" role="region" aria-label="Пулы ликвидности" data-scroll-h style="width:100%">' +
        '<div class="ui-scroll-area__inner" style="align-items:stretch">' +
          fundCard('Nova', '7,4%', '$2,4 млн', 'Лидер недели') +
          fundCard('Aqua', '6,8%', '$1,2 млн', 'Стабильный') +
          fundCard('Delta', '8,1%', '$1,6 млн', 'Высокий APY') +
          fundCard('Lyra', '5,9%', '$0,8 млн', 'Низкий риск') +
          fundCard('Orbit', '7,0%', '$1,4 млн', 'Новый пул') +
          fundCard('Vela', '6,4%', '$1,9 млн', 'Стейкинг') +
        '</div>' +
      '</div>' +
      '<span class="sc-label">Горизонтальная лента · прокрутка колесом/тачем или ←/→</span>' +
    '</div>';

  var compact =
    '<div class="sc-stack" style="gap:10px;width:100%;max-width:420px">' +
      '<div class="ui-scroll-area" data-size="sm" data-orientation="both" tabindex="0" role="region" aria-label="Таблица сети" style="--ui-scroll-max-h: 160px">' +
        '<div class="ui-scroll-area__inner" style="width:max-content;min-width:100%">' +
          '<table class="ui-table" style="min-width:420px"><thead><tr><th>Сеть</th><th>Комиссия</th><th>Время</th><th>Статус</th></tr></thead><tbody>' +
            '<tr><td>Aqua</td><td class="ui-table__num">0,02%</td><td>6 с</td><td>Онлайн</td></tr>' +
            '<tr><td>Delta</td><td class="ui-table__num">0,05%</td><td>9 с</td><td>Онлайн</td></tr>' +
            '<tr><td>Lyra</td><td class="ui-table__num">0,01%</td><td>14 с</td><td>Онлайн</td></tr>' +
            '<tr><td>Orbit</td><td class="ui-table__num">0,03%</td><td>12 с</td><td>Синхронизация</td></tr>' +
            '<tr><td>Vela</td><td class="ui-table__num">0,04%</td><td>8 с</td><td>Онлайн</td></tr>' +
          '</tbody></table>' +
        '</div>' +
      '</div>' +
      '<span class="sc-label">Компактный размер (data-size="sm") и прокрутка в обе стороны</span>' +
    '</div>';

  root.innerHTML =
    SC.section('Прокрутка внутри компонента',
      'CSS-only область прокрутки <code>.ui-scroll-area</code>: ограничивает высоту через <code>--ui-scroll-max-h</code> (по умолчанию 280px), включает <code>overscroll-behavior: contain</code> и рисует тонкий скроллбар на токенах (<code>scrollbar-width/scrollbar-color</code> + <code>::-webkit-scrollbar</code>). Внутренняя обёртка <code>.ui-scroll-area__inner</code> задаёт flex-колонку с зазором и отступами; без неё содержимое вставляется как есть. Чтобы область была доступна с клавиатуры, в разметке укажите <code>tabindex="0" role="region" aria-label="…"</code> — браузер сам обрабатывает <code>↑/↓/PgUp/PgDn/Home/End</code> и не даёт прокрутке «протечь» на страницу. Внешних <code>margin</code> нет.',
      SC.example(preview, code, { col: true })) +
    SC.section('Горизонтальная лента',
      'Атрибут <code>data-orientation="horizontal"</code> переключает прокрутку на горизонтальную: <code>.ui-scroll-area__inner</code> становится flex-строкой с <code>width: max-content</code>, поэтому карточки не сжимаются. Удобно для лент пулов, карточек тарифов и таблиц на узких экранах; край экрана остаётся у страницы, скроллится только внутренняя область.',
      SC.example(horizontal, '<div class="ui-scroll-area" data-orientation="horizontal" tabindex="0" role="region" aria-label="Пулы">…</div>', { col: true })) +
    SC.section('Компактный режим и обе оси',
      '<p class="sc-note"><code>data-orientation="both"</code> включает прокрутку по обеим осям (например, широкая таблица), <code>data-size="sm"</code> уменьшает отступы и зазор, <code>data-padding="none"</code> убирает внутренние отступы, <code>--ui-scroll-max-h</code> можно переопределить на инстансе. Для больших таблиц с фиксированной шапкой используйте <code>position: sticky</code> у <code>thead</code> внутри <code>.ui-scroll-area</code>.</p>' +
      SC.example(compact, '<div class="ui-scroll-area" data-size="sm" data-orientation="both" tabindex="0" role="region" aria-label="Таблица">…</div>', { col: true }));
};
