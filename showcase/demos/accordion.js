/* showcase · демо «Accordion» — аккордеон с плавным раскрытием */
UIKIT_DEMOS['accordion'] = function (root) {
  var faq = [
    ['Как считается доходность портфеля?', 'Доходность считается по средневзвешенной стоимости позиций за выбранный период с учётом реинвестированных наград. Данные обновляются каждые 15 секунд.'],
    ['Почему APY меняется в течение дня?', 'APY зависит от загрузки пулов и объёма торгов. Когда ликвидность перетекает в другой пул, ставка пересчитывается автоматически.'],
    ['Что такое период разблокировки?', 'Это время, в течение которого застейканные средства нельзя вывести. Чем длиннее период, тем выше ставка.'],
    ['Можно ли отменить маршрут?', 'Да, до подтверждения обмена в кошельке. После подтверждения транзакция фиксируется в сети и отмене не подлежит.']
  ];

  var faqHtml =
    '<div class="ui-accordion" data-ui-accordion data-acc-main style="max-width:640px;width:100%">' +
      faq.map(function (f, i) {
        return '<div class="ui-accordion__item"' + (i === 0 ? ' data-open' : '') + '>' +
          '<button type="button" class="ui-accordion__trigger">' + f[0] + '</button>' +
          '<div class="ui-accordion__panel"><div class="ui-accordion__content"><p>' + f[1] + '</p></div></div>' +
        '</div>';
      }).join('') +
    '</div>' +
    '<div class="sc-row" style="justify-content:center">' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-acc-act="open">API: open(2)</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-acc-act="toggle">API: toggle(1)</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-acc-act="close">API: close(0)</button>' +
    '</div>' +
    '<p class="sc-events" data-acc-out role="status" aria-live="polite">Событие: ui:accordion:change { index, open, openIndexes }</p>';

  var code = [
    '<div class="ui-accordion" data-ui-accordion>            <!-- data-multiple="true" — можно несколько -->',
    '  <div class="ui-accordion__item" data-open>            <!-- открыт изначально -->',
    '    <button type="button" class="ui-accordion__trigger">Как считается доходность?</button>',
    '    <div class="ui-accordion__panel">',
    '      <div class="ui-accordion__content"><p>Доходность считается по средневзвешенной…</p></div>',
    '    </div>',
    '  </div>',
    '  …',
    '</div>',
    '',
    '<script>',
    '  const acc = UIKit.get(el, "accordion");',
    '  acc.open(2);           // close(i), toggle(i), openIndexes',
    '  el.addEventListener("ui:accordion:change", (e) => console.log(e.detail));',
    '</script>'
  ].join('\n');

  var filters = [
    ['Только прибыльные', 'Скрывает пулы с отрицательной доходностью за выбранный период.'],
    ['Только стейкинг', 'Оставляет позиции, которые уже приносят награды.'],
    ['Без стейблкоинов', 'Исключает пары с USDX и другими стейблами.']
  ];
  var multi =
    '<div class="ui-accordion" data-ui-accordion data-multiple="true" style="max-width:640px;width:100%">' +
      filters.map(function (f) {
        return '<div class="ui-accordion__item">' +
          '<button type="button" class="ui-accordion__trigger">' + f[0] + '</button>' +
          '<div class="ui-accordion__panel"><div class="ui-accordion__content"><p>' + f[1] + '</p></div></div>' +
        '</div>';
      }).join('') +
    '</div>';

  root.innerHTML =
    SC.section('Один открытый раздел (FAQ)',
      'Разметка минимальная: <code>.ui-accordion[data-ui-accordion]</code> → <code>.ui-accordion__item</code> → кнопка <code>.ui-accordion__trigger</code> и <code>.ui-accordion__panel &gt; .ui-accordion__content</code>. JS сам добавляет шеврон, связывает <code>aria-controls</code> / <code>aria-expanded</code> / <code>role="region"</code>, открывает помеченные <code>data-open</code> и анимирует высоту через <code>grid-template-rows: 0fr → 1fr</code> (<code>--ui-dur-base</code>, ease-out). По умолчанию открыт только один раздел; повторный клик по открытому закрывает его. Клавиатура: <code>↑/↓</code> — соседний заголовок, <code>Home/End</code> — первый/последний, <code>Enter/Space</code> — переключить.',
      SC.example(faqHtml, code, { col: true })) +
    SC.section('Несколько открытых разделов',
      'Атрибут <code>data-multiple="true"</code> разрешает держать открытыми сразу несколько панелей — удобно для фильтров и настроек. Без JS (до монтирования) все панели раскрыты, поэтому контент доступен и без скриптов; при <code>prefers-reduced-motion</code> раскрытие мгновенное.',
      SC.example(multi, '<div class="ui-accordion" data-ui-accordion data-multiple="true">…</div>', { col: true })) +
    SC.section('API и события',
      '<p class="sc-note">API: <code>UIKit.get(el, "accordion") → { open(i), close(i), toggle(i), openIndexes, refresh() }</code>. Событие: <code>ui:accordion:change { index, open, openIndexes }</code> (всплывает). Индексы — позиция <code>.ui-accordion__item</code> в контейнере. Активная панель остаётся доступной скринридерам через <code>aria-expanded</code> на кнопке и <code>aria-labelledby</code> на регионе.</p>');

  var out = root.querySelector('[data-acc-out]');
  root.addEventListener('ui:accordion:change', function (e) {
    if (out) out.textContent = 'ui:accordion:change → ' + JSON.stringify(e.detail);
  });
  root.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-acc-act]');
    if (!b) return;
    var main = root.querySelector('[data-acc-main]');
    var api = main && UIKit.get(main, 'accordion');
    if (!api) return;
    var act = b.getAttribute('data-acc-act');
    if (act === 'open') api.open(2);
    else if (act === 'toggle') api.toggle(1);
    else if (act === 'close') api.close(0);
  });
};
