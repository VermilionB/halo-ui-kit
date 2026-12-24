/* showcase · демо «HoverCard» — карточка-поповер по наведению/фокусу */
UIKIT_DEMOS['hover-card'] = function (root) {
  var preview =
    '<div class="sc-stack" style="align-items:center;gap:12px;width:100%">' +
      '<div class="ui-text-body" style="margin:0;max-width:640px;color:var(--ui-text-muted)">Лидер недели — пул ' +
        '<div class="ui-hover-card" data-ui-hover-card data-side="bottom" data-align="start" data-delay="180" data-close-delay="140" data-hover-main style="vertical-align:baseline">' +
          '<a class="ui-hover-card__trigger" href="#/hover-card" data-hover-card-trigger>@nova</a>' +
          '<div class="ui-hover-card__panel" data-hover-card-panel hidden>' +
            '<div class="ui-hover-card__head">' +
              '<span class="ui-hover-card__avatar" aria-hidden="true">N</span>' +
              '<div><div class="ui-hover-card__title">Nova / USDX</div><div class="ui-hover-card__sub">Лидер по ликвидности · сеть Aqua</div></div>' +
            '</div>' +
            '<p class="ui-hover-card__text">Пул с наибольшим TVL за неделю: +18% к ликвидности и стабильный APY 7,4%. Комиссия маршрута — 0,05%.</p>' +
            '<div class="ui-hover-card__stats">' +
              '<div class="ui-hover-card__stat"><b>$2,4 млн</b><span>TVL</span></div>' +
              '<div class="ui-hover-card__stat"><b>7,4%</b><span>APY</span></div>' +
              '<div class="ui-hover-card__stat"><b>14 дней</b><span>Разблокировка</span></div>' +
            '</div>' +
            '<div class="ui-hover-card__foot"><span class="ui-text-caption ui-text-dim">Наведите на карточку — она останется открытой</span><a class="ui-link" href="#/hover-card">Открыть пул →</a></div>' +
          '</div>' +
        '</div>' +
        ' — <span class="ui-text-body-sm">наведите курсор или сфокусируйте ссылку с клавиатуры</span></div>' +
      '<p class="sc-events" data-hover-out role="status" aria-live="polite">События: ui:hover-card:open / close</p>' +
    '</div>';

  var code = [
    '<div class="ui-hover-card" data-ui-hover-card data-side="bottom" data-align="start"',
    '     data-delay="180" data-close-delay="140">',
    '  <a class="ui-hover-card__trigger" href="/pools/nova" data-hover-card-trigger>@nova</a>',
    '  <div class="ui-hover-card__panel" data-hover-card-panel hidden>',
    '    <div class="ui-hover-card__head">',
    '      <span class="ui-hover-card__avatar" aria-hidden="true">N</span>',
    '      <div><div class="ui-hover-card__title">Nova / USDX</div>',
    '      <div class="ui-hover-card__sub">Лидер по ликвидности</div></div>',
    '    </div>',
    '    <p class="ui-hover-card__text">…</p>',
    '    <div class="ui-hover-card__stats">',
    '      <div class="ui-hover-card__stat"><b>$2,4 млн</b><span>TVL</span></div>',
    '    </div>',
    '    <div class="ui-hover-card__foot"><a class="ui-link" href="/pools/nova">Открыть пул →</a></div>',
    '  </div>',
    '</div>',
    '',
    '<!-- data-side: bottom (по умолчанию) · top · left · right; data-align: start · center · end -->'
  ].join('\n');

  root.innerHTML =
    SC.section('Карточка по наведению и фокусу',
      'HoverCard показывает богатую карточку (профиль, пул, товар, пользователя) без перехода по ссылке. Разметка: <code>.ui-hover-card[data-ui-hover-card]</code> → триггер <code>[data-hover-card-trigger]</code> и панель <code>.ui-hover-card__panel[data-hover-card-panel]</code> с опциональными слотами <code>__head</code>, <code>__avatar</code>, <code>__title</code>, <code>__sub</code>, <code>__text</code>, <code>__stats</code>/<code>__stat</code>, <code>__foot</code>. Появление — по наведению с задержкой <code>data-delay</code> (240ms по умолчанию; <code>0</code> — сразу) и по фокусу с клавиатуры — мгновенно. Панель на время открытия переносится в <code>body</code> (<code>position: fixed</code>), позиционируется через <code>UIKit.overlays.place</code> (<code>data-side</code>, <code>data-align</code>, переворот у края) и зеркалирует тему/акцент контейнера. Уход курсора закрывает карточку с задержкой <code>data-close-delay</code> (120ms по умолчанию) — этого хватает, чтобы перевести курсор на панель со ссылкой; <code>Esc</code>, клик вне и уход фокуса закрывают сразу. Триггер получает <code>aria-haspopup="dialog"</code>, <code>aria-expanded</code>, <code>aria-controls</code>; панель — <code>role="dialog"</code> и <code>aria-label</code> из текста триггера (или <code>hover-card.label</code> из <code>UIKit.locale</code>). <code>Tab</code> с триггера переводит фокус в первый интерактивный элемент панели; дальше <code>Tab</code> идёт по ссылкам внутри и закрывает карточку при выходе. API: <code>UIKit.get(el, "hover-card") → { open(), close(), isOpen }</code>; события <code>ui:hover-card:open { reason }</code>, <code>ui:hover-card:close { reason }</code>.',
      SC.example(preview, code, { col: true })) +
    SC.section('Когда HoverCard, а когда Tooltip или Popover',
      '<p class="sc-note"><b>HoverCard</b> — для предпросмотра с интерактивным содержимым (ссылки, метрики, кнопка «Открыть»), которое не должно требовать клика для появления, но должно быть доступно с клавиатуры. <b><a class="ui-link" href="#/tooltip">Tooltip</a></b> — короткая текстовая подсказка без интерактива (только <code>aria-describedby</code>). <b><a class="ui-link" href="#/popover">Popover</a></b> — панель по клику с формой или фильтрами. Не кладите в HoverCard обязательные действия: на тач-устройствах наведения нет — компонент открывается только фокусом/кликом по триггеру, поэтому важная ссылка должна быть и в самой карточке-триггере. Ширина панели — <code>--ui-hover-card-w</code> (320px), на узких экранах ограничивается <code>calc(100vw - 16px)</code>.</p>');

  var out = root.querySelector('[data-hover-out]');
  root.addEventListener('ui:hover-card:open', function (e) {
    if (e.target.matches('[data-hover-main]') && out) out.textContent = 'ui:hover-card:open → reason: ' + e.detail.reason;
  });
  root.addEventListener('ui:hover-card:close', function (e) {
    if (e.target.matches('[data-hover-main]') && out) out.textContent = 'ui:hover-card:close → reason: ' + e.detail.reason;
  });
};
