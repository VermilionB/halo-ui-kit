/* showcase · демо «Drawer» — выдвижные панели */
UIKIT_DEMOS['drawer'] = function (root) {
  var closeIco = SC.icon('x');

  var triggers =
    '<div class="sc-row" style="justify-content:center">' +
      '<button type="button" class="ui-btn" data-variant="primary" data-drawer-open="sc-drawer-right">Настройки (справа)</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-drawer-open="sc-drawer-bottom">Быстрые действия (снизу)</button>' +
      '<button type="button" class="ui-btn" data-variant="ghost" data-drawer-open="sc-drawer-left">Разделы (слева)</button>' +
    '</div>' +
    '<p class="sc-events" data-drawer-out role="status" aria-live="polite">События: ui:drawer:open / ui:drawer:beforeclose / ui:drawer:close</p>';

  var right =
    '<div class="ui-drawer" data-ui-drawer data-side="right" id="sc-drawer-right" hidden>' +
      '<div class="ui-drawer__panel" role="dialog" aria-modal="true" tabindex="-1">' +
        '<div class="ui-drawer__head">' +
          '<div><h2 class="ui-drawer__title">Настройки уведомлений</h2><p class="ui-drawer__desc">Выберите, о чём присылать письма.</p></div>' +
          '<button type="button" class="ui-btn ui-icon-btn" data-variant="ghost" data-drawer-close aria-label="Закрыть">' + closeIco + '</button>' +
        '</div>' +
        '<div class="ui-drawer__body">' +
          '<label class="ui-switch"><input type="checkbox" role="switch" checked><span>Изменения APY</span></label>' +
          '<label class="ui-switch"><input type="checkbox" role="switch" checked><span>Выполненные маршруты</span></label>' +
          '<label class="ui-switch"><input type="checkbox" role="switch"><span>Еженедельный отчёт</span></label>' +
          '<label class="ui-switch"><input type="checkbox" role="switch"><span>Новости пулов</span></label>' +
          '<div class="ui-divider ui-divider--label" role="separator"><span>Канал</span></div>' +
          '<div class="ui-field"><label class="ui-field__label" for="sc-dr-email">Email</label><input class="ui-input" id="sc-dr-email" type="email" value="mark@example.com"></div>' +
        '</div>' +
        '<div class="ui-drawer__foot">' +
          '<button type="button" class="ui-btn" data-variant="secondary" data-drawer-close>Отмена</button>' +
          '<button type="button" class="ui-btn" data-variant="primary" data-drawer-close>Сохранить</button>' +
        '</div>' +
      '</div>' +
    '</div>';

  var bottom =
    '<div class="ui-drawer" data-ui-drawer data-side="bottom" id="sc-drawer-bottom" hidden>' +
      '<div class="ui-drawer__panel" role="dialog" aria-modal="true" tabindex="-1">' +
        '<div class="ui-drawer__head">' +
          '<div><h2 class="ui-drawer__title">Пополнить портфель</h2><p class="ui-drawer__desc">Потяните лист вниз или нажмите на фон, чтобы закрыть.</p></div>' +
          '<button type="button" class="ui-btn ui-icon-btn" data-variant="ghost" data-drawer-close aria-label="Закрыть">' + closeIco + '</button>' +
        '</div>' +
        '<div class="ui-drawer__body">' +
          '<button type="button" class="ui-btn" data-variant="secondary" data-block data-drawer-close>Перевод с карты</button>' +
          '<button type="button" class="ui-btn" data-variant="secondary" data-block data-drawer-close>Перевод по адресу</button>' +
          '<button type="button" class="ui-btn" data-variant="secondary" data-block data-drawer-close>Обмен через маршрут</button>' +
        '</div>' +
      '</div>' +
    '</div>';

  var left =
    '<div class="ui-drawer" data-ui-drawer data-side="left" id="sc-drawer-left" hidden>' +
      '<div class="ui-drawer__panel" role="dialog" aria-modal="true" tabindex="-1">' +
        '<div class="ui-drawer__head"><div><h2 class="ui-drawer__title">Разделы</h2></div>' +
          '<button type="button" class="ui-btn ui-icon-btn" data-variant="ghost" data-drawer-close aria-label="Закрыть">' + closeIco + '</button>' +
        '</div>' +
        '<div class="ui-drawer__body">' +
          '<a class="ui-btn" data-variant="ghost" data-block data-drawer-close href="#/drawer">Обзор</a>' +
          '<a class="ui-btn" data-variant="ghost" data-block data-drawer-close href="#/drawer">Портфель</a>' +
          '<a class="ui-btn" data-variant="ghost" data-block data-drawer-close href="#/drawer">Маршруты</a>' +
          '<a class="ui-btn" data-variant="ghost" data-block data-drawer-close href="#/drawer">Настройки</a>' +
        '</div>' +
        '<div class="ui-drawer__foot"><span class="ui-text-caption ui-text-dim">Halo · v1.0.0</span></div>' +
      '</div>' +
    '</div>';

  var preview = triggers + right + bottom + left;

  var code = [
    '<button type="button" class="ui-btn" data-drawer-open="notifications">Уведомления</button>',
    '',
    '<div class="ui-drawer" data-ui-drawer data-side="right" id="notifications" hidden>',
    '  <div class="ui-drawer__panel" role="dialog" aria-modal="true" tabindex="-1">',
    '    <div class="ui-drawer__head">',
    '      <div><h2 class="ui-drawer__title">Настройки уведомлений</h2></div>',
    '      <button type="button" class="ui-btn ui-icon-btn" data-variant="ghost" data-drawer-close aria-label="Закрыть">…</button>',
    '    </div>',
    '    <div class="ui-drawer__body">…</div>',
    '    <div class="ui-drawer__foot">…</div>',
    '  </div>',
    '</div>',
    '',
    '<!-- data-side: right (по умолчанию) · left · bottom; ширина: --ui-drawer-size (420px) -->'
  ].join('\n');

  root.innerHTML =
    SC.section('Сбоку и снизу',
      'Drawer — тот же набор механик, что у <a class="ui-link" href="#/modal">Modal</a> (focus trap, возврат фокуса, блокировка прокрутки, <code>Esc</code>, закрытие по фону и <code>[data-drawer-close]</code>), но панель выезжает от края: <code>data-side="right"</code> (по умолчанию), <code>"left"</code> или <code>"bottom"</code> (лист). Ширина боковой панели — <code>--ui-drawer-size</code> (420px), нижний лист занимает до 85% высоты. На ширине ≤ 560px боковая панель раскрывается на весь экран. Свайп к краю (touch/перо) закрывает панель за порогом 90px или по скорости.',
      SC.example(preview, code, { col: true })) +
    SC.section('Когда Drawer, а когда Modal',
      '<p class="sc-note"><b>Drawer</b> — вторичные задачи без потери контекста: настройки, фильтры, корзина, мобильное меню, быстрые действия листом снизу. <b>Modal</b> — короткий сфокусированный диалог по центру. <b>Popover</b> — лёгкая интерактивная панель у триггера без блокировки страницы. Внутри Drawer работают обычные компоненты кита — поля, переключатели, кнопки.</p>') +
    SC.section('API и события',
      '<p class="sc-note">API: <code>UIKit.get(el, "drawer") → { open(trigger?), close(reason?), isOpen }</code>. События: <code>ui:drawer:open {}</code>, <code>ui:drawer:beforeclose { reason }</code> (cancelable), <code>ui:drawer:close { reason }</code>; причины: <code>backdrop</code>, <code>escape</code>, <code>close</code>, <code>swipe</code>, <code>api</code>. Декларативное открытие — <code>[data-drawer-open="id"]</code>; <code>data-static="true"</code> отключает закрытие по фону и <code>Esc</code>.</p>');

  var out = root.querySelector('[data-drawer-out]');
  root.addEventListener('ui:drawer:open', function (e) {
    if (out) out.textContent = 'ui:drawer:open → панель «' + (e.target.id || 'drawer') + '»';
  });
  root.addEventListener('ui:drawer:close', function (e) {
    if (out) out.textContent = 'ui:drawer:close → reason: ' + (e.detail && e.detail.reason);
  });
};
