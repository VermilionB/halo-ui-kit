/* showcase · демо «Collapsible» — одна раскрывающаяся секция */
UIKIT_DEMOS['collapsible'] = function (root) {
  var preview =
    '<div class="sc-stack" style="gap:12px;width:100%;max-width:560px">' +
      '<div class="ui-collapsible" data-ui-collapsible data-open data-coll-main>' +
        '<button type="button" class="ui-collapsible__trigger">Детали расчёта комиссии</button>' +
        '<div class="ui-collapsible__panel"><div class="ui-collapsible__content">' +
          '<div class="ui-collapsible__inner">' +
            '<p style="margin:0">Маршрут NOVA → USDX проходит через три пула. Итоговая комиссия складывается из доли каждого пула и фиксированной надбавки протокола.</p>' +
            '<div class="ui-alert" data-tone="info"><span class="ui-alert__icon" aria-hidden="true">' + SC.icon('info') + '</span><div class="ui-alert__body"><div class="ui-alert__title">0,05% за операцию</div><div class="ui-alert__text">Курс фиксируется в момент подписи транзакции.</div></div></div>' +
          '</div>' +
        '</div></div>' +
      '</div>' +
      '<div class="ui-collapsible" data-ui-collapsible>' +
        '<button type="button" class="ui-collapsible__trigger">Куда приходят награды стейкинга?</button>' +
        '<div class="ui-collapsible__panel"><div class="ui-collapsible__content"><p>Награды начисляются в пул Nova и доступны к выводу сразу после разблокировки — через 14 дней после стейкинга.</p></div></div>' +
      '</div>' +
      '<p class="sc-events" data-coll-out role="status" aria-live="polite">События: ui:collapsible:change { open }</p>' +
    '</div>';

  var code = [
    '<div class="ui-collapsible" data-ui-collapsible data-open>',
    '  <button type="button" class="ui-collapsible__trigger">Детали расчёта комиссии</button>',
    '  <div class="ui-collapsible__panel">',
    '    <div class="ui-collapsible__content">…</div>',
    '  </div>',
    '</div>',
    '',
    '<script>',
    '  const c = UIKit.get(el, "collapsible");',
    '  c.toggle(); c.open(); c.close();',
    '</script>'
  ].join('\n');

  var plain =
    '<div class="sc-stack" style="gap:10px;width:100%;max-width:560px">' +
      '<div class="ui-collapsible" data-ui-collapsible data-variant="plain" data-open>' +
        '<button type="button" class="ui-collapsible__trigger">Показать ещё 3 условия</button>' +
        '<div class="ui-collapsible__panel"><div class="ui-collapsible__content">' +
          '<div class="ui-collapsible__inner">' +
            '<span class="ui-text-body-sm ui-text-muted">· Минимальная сумма операции — $10.</span>' +
            '<span class="ui-text-body-sm ui-text-muted">· Период разблокировки стейкинга — 14 дней.</span>' +
            '<span class="ui-text-body-sm ui-text-muted">· Комиссия маршрута фиксируется до 0,05%.</span>' +
          '</div>' +
        '</div></div>' +
      '</div>' +
      '<div class="ui-collapsible" data-ui-collapsible data-disabled>' +
        '<button type="button" class="ui-collapsible__trigger">Недоступный раздел</button>' +
        '<div class="ui-collapsible__panel"><div class="ui-collapsible__content"><p>Содержимое недоступно, пока не выполнены условия.</p></div></div>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Одна секция: плавно и с inert',
      'Collapsible — облегчённая версия <a class="ui-link" href="#/accordion">Accordion</a> для одного раскрывающегося блока. Разметка: <code>.ui-collapsible[data-ui-collapsible]</code> → кнопка <code>.ui-collapsible__trigger</code> и панель <code>.ui-collapsible__panel &gt; .ui-collapsible__content</code>. JS добавляет шеврон, связывает <code>aria-controls/expanded</code>, назначает <code>role="region"</code> и помечает закрытую панель <code>inert</code> — её содержимое недоступно с клавиатуры и для скринридеров, пока секция закрыта. Высота анимируется через <code>grid-template-rows: 0fr → 1fr</code> (<code>--ui-dur-base</code>, <code>--ui-ease-out</code>); при <code>prefers-reduced-motion</code> переход отключается. <code>data-open</code> задаёт открытое состояние и не вызывает события при монтировании.',
      SC.example(preview, code, { col: true })) +
    SC.section('Plain-вариант и disabled',
      'С <code>data-variant="plain"</code> секция теряет карточную подложку и подходит для встраивания в текст или списки условий; <code>data-disabled</code> блокирует кнопку. API: <code>UIKit.get(el, "collapsible") → { open(), close(), toggle(), isOpen, refresh() }</code>; событие <code>ui:collapsible:change { open }</code>. Если нужно несколько секций с навигацией стрелками — берите <a class="ui-link" href="#/accordion">Accordion</a>; если контент открывается по клику на отдельную кнопку в любом месте страницы — Collapsible.',
      SC.example(plain, '<div class="ui-collapsible" data-ui-collapsible data-variant="plain">…</div>', { col: true })) +
    SC.section('Доступность и движение',
      '<p class="sc-note">Кнопка-триггер — настоящий <code>&lt;button type="button"&gt;</code>, <code>Enter/Space</code> работают нативно, фокус-ринг виден. Закрытая панель получает <code>inert</code>, поэтому ссылки и поля внутри не попадают в Tab-порядок. Без JS (до монтирования) панель раскрыта — контент доступен для чтения; после монтирования состояние определяется <code>data-open</code>. Повторное монтирование и удаление узла безопасны: ядро вызывает <code>destroy()</code> и снимает слушатели.</p>');

  var out = root.querySelector('[data-coll-out]');
  root.addEventListener('ui:collapsible:change', function (e) {
    if (out) out.textContent = 'ui:collapsible:change → open: ' + e.detail.open;
  });
};
