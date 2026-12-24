/* showcase · демо «Popover» — поповер с произвольным контентом */
UIKIT_DEMOS['popover'] = function (root) {
  var filters =
    '<div class="sc-row" style="justify-content:center;gap:12px;flex-wrap:wrap">' +
      '<div data-ui-popover data-placement="bottom-start">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-popover-trigger aria-haspopup="dialog" aria-expanded="false">' + SC.icon('sliders') + ' Фильтры</button>' +
        '<div class="ui-popover" data-popover-panel data-width="md" hidden>' +
          '<div class="sc-stack" style="gap:10px">' +
            '<b class="ui-text-h4">Фильтры портфеля</b>' +
            '<label class="ui-checkbox"><input type="checkbox" checked><span>Только прибыльные</span></label>' +
            '<label class="ui-checkbox"><input type="checkbox"><span>Только стейкинг</span></label>' +
            '<label class="ui-checkbox"><input type="checkbox"><span>Без стейблкоинов</span></label>' +
            '<button type="button" class="ui-btn" data-variant="primary" data-size="sm" data-block>Применить</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div data-ui-popover data-placement="bottom-end">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-popover-trigger aria-haspopup="dialog" aria-expanded="false">' + SC.icon('external') + ' Поделиться</button>' +
        '<div class="ui-popover" data-popover-panel data-width="sm" hidden>' +
          '<div class="sc-stack" style="gap:8px">' +
            '<b class="ui-text-h4">Ссылка на портфель</b>' +
            '<div class="ui-input-wrap"><input class="ui-input" data-size="sm" readonly value="halo.app/p/0x7a…f3" aria-label="Ссылка на портфель"></div>' +
            '<span class="ui-text-caption ui-text-dim">Доступ только у приглашённых.</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<p class="sc-events" data-popover-out role="status" aria-live="polite">События: ui:popover:open / ui:popover:close</p>';

  var code = [
    '<div data-ui-popover data-placement="bottom-start">',
    '  <button type="button" class="ui-btn" data-variant="secondary" data-popover-trigger',
    '          aria-haspopup="dialog" aria-expanded="false">Фильтры</button>',
    '  <div class="ui-popover" data-popover-panel data-width="md" hidden>',
    '    <!-- произвольный контент: чекбоксы, поля, кнопки -->',
    '  </div>',
    '</div>',
    '',
    '<!-- placement: bottom-start (по умолчанию) · bottom-end · top-start · top-end · right · left -->'
  ].join('\n');

  var textPop =
    '<div class="sc-row" style="justify-content:center">' +
      '<div data-ui-popover data-placement="top-start">' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-popover-trigger aria-haspopup="dialog" aria-expanded="false">Что нового в v0.1?</button>' +
        '<div class="ui-popover" data-popover-panel data-width="sm" hidden>' +
          '<div class="sc-stack" style="gap:8px">' +
            '<b class="ui-text-h4">Поповер — не модалка</b>' +
            '<span class="ui-text-body-sm ui-text-muted">Он не блокирует страницу и не запирает фокус: клик вне, Esc или уход фокуса по Tab закрывают его. На время открытия панель переносится в <code>body</code> и позиционируется по триггеру.</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Поповер с контентом',
      'Разметка: обёртка <code>[data-ui-popover][data-placement]</code>, триггер <code>[data-popover-trigger]</code> и панель <code>.ui-popover[data-popover-panel]</code>. JS связывает их через <code>aria-expanded</code> / <code>aria-controls</code>, открывает по клику, переносит панель в <code>body</code> (position: fixed) и позиционирует через <code>UIKit.overlays.place</code> с переворотом у края экрана. Клик вне, <code>Esc</code> (фокус возвращается на триггер) и уход фокуса по <code>Tab</code> закрывают поповер; при скролле и ресайзе позиция пересчитывается. При открытии фокус переходит к первому элементу панели.',
      SC.example(filters, code, { col: true })) +
    SC.section('Без формы',
      'В поповер можно положить любой контент — подсказки, ссылки, краткую справку. Ширина: <code>data-width="sm"</code> (240px), <code>"md"</code> (300px) или по содержимому.',
      SC.example(textPop, '<div data-ui-popover data-placement="top-start">…</div>', { col: true })) +
    SC.section('API и отличия от соседей',
      '<p class="sc-note">API: <code>UIKit.get(el, "popover") → { open(), close(), toggle(), isOpen }</code>. События: <code>ui:popover:open {}</code>, <code>ui:popover:close { reason }</code> (<code>reason</code>: <code>trigger</code> · <code>outside</code> · <code>escape</code> · <code>blur</code> · <code>api</code>). <b>Tooltip</b> — короткая подсказка по наведению без интерактива; <b>Popover</b> — интерактивная панель по клику; <b>Modal/Drawer</b> — модальные слои с focus trap и блокировкой прокрутки.</p>');

  var out = root.querySelector('[data-popover-out]');
  root.addEventListener('ui:popover:open', function (e) {
    if (out) out.textContent = 'ui:popover:open → триггер «' + (e.target.querySelector('[data-popover-trigger]').textContent || '').trim() + '»';
  });
  root.addEventListener('ui:popover:close', function (e) {
    if (out) out.textContent = 'ui:popover:close → reason: ' + (e.detail && e.detail.reason);
  });
};
