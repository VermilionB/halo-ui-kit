/* showcase · демо «Modal» — модальные окна */
UIKIT_DEMOS['modal'] = function (root) {
  var closeIco = SC.icon('x');

  var triggers =
    '<div class="sc-row" style="justify-content:center">' +
      '<button type="button" class="ui-btn" data-variant="primary" data-modal-open="sc-modal-basic">Открыть окно</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-modal-open="sc-modal-form">Форма в окне</button>' +
      '<button type="button" class="ui-btn" data-variant="ghost" data-modal-open="sc-modal-static">Без закрытия по Esc</button>' +
    '</div>' +
    '<p class="sc-events" data-modal-out role="status" aria-live="polite">События: ui:modal:open / ui:modal:beforeclose / ui:modal:close</p>';

  var modalBasic =
    '<div class="ui-modal" data-ui-modal id="sc-modal-basic" hidden>' +
      '<div class="ui-modal__panel" role="dialog" aria-modal="true" tabindex="-1">' +
        '<div class="ui-modal__head">' +
          '<div><h2 class="ui-modal__title">Подключить новый пул</h2><p class="ui-modal__desc">Ликвидность добавится в портфель сразу после подтверждения.</p></div>' +
          '<button type="button" class="ui-btn ui-icon-btn" data-variant="ghost" data-modal-close aria-label="Закрыть">' + closeIco + '</button>' +
        '</div>' +
        '<div class="ui-modal__body">' +
          '<p>Пул <b>NOVA / USDX</b> на сети Aqua принесёт ориентировочно <b>8,4% APY</b>. Комиссия маршрута — 0,05%, период разблокировки — 14 дней.</p>' +
          '<div class="ui-alert" data-tone="info"><span class="ui-alert__icon" aria-hidden="true">' + SC.icon('info') + '</span><div class="ui-alert__body"><div class="ui-alert__title">Проверьте сеть</div><div class="ui-alert__text">Вывод доступен только в сети Aqua.</div></div></div>' +
        '</div>' +
        '<div class="ui-modal__foot">' +
          '<button type="button" class="ui-btn" data-variant="secondary" data-modal-close>Отмена</button>' +
          '<button type="button" class="ui-btn" data-variant="primary" data-modal-close>Подключить пул</button>' +
        '</div>' +
      '</div>' +
    '</div>';

  var modalForm =
    '<div class="ui-modal" data-ui-modal data-size="lg" id="sc-modal-form" hidden>' +
      '<div class="ui-modal__panel" role="dialog" aria-modal="true" tabindex="-1">' +
        '<div class="ui-modal__head">' +
          '<div><h2 class="ui-modal__title">Реквизиты для вывода</h2><p class="ui-modal__desc">Средства придут на указанный кошелёк.</p></div>' +
          '<button type="button" class="ui-btn ui-icon-btn" data-variant="ghost" data-modal-close aria-label="Закрыть">' + closeIco + '</button>' +
        '</div>' +
        '<div class="ui-modal__body">' +
          '<div class="ui-field"><label class="ui-field__label" for="sc-m-addr">Адрес кошелька</label><input class="ui-input" id="sc-m-addr" type="text" value="0x7a4c…f3e1" autocomplete="off"><p class="ui-field__hint">Сеть Aqua · без комиссии за перевод</p></div>' +
          '<div class="ui-field"><label class="ui-field__label" for="sc-m-net">Сеть</label><div class="ui-select-wrap"><select class="ui-select" id="sc-m-net"><option>Aqua</option><option>Delta</option><option>Lyra</option></select></div></div>' +
          '<label class="ui-checkbox"><input type="checkbox" checked><span>Я понимаю, что вывод разблокируется через 14 дней</span></label>' +
        '</div>' +
        '<div class="ui-modal__foot">' +
          '<button type="button" class="ui-btn" data-variant="secondary" data-modal-close>Отмена</button>' +
          '<button type="button" class="ui-btn" data-variant="primary" data-modal-close>Вывести</button>' +
        '</div>' +
      '</div>' +
    '</div>';

  var modalStatic =
    '<div class="ui-modal" data-ui-modal data-static="true" data-size="sm" id="sc-modal-static" hidden>' +
      '<div class="ui-modal__panel" role="dialog" aria-modal="true" tabindex="-1">' +
        '<div class="ui-modal__head">' +
          '<div><h2 class="ui-modal__title">Примите условия</h2><p class="ui-modal__desc">data-static="true" — окно закрывается только кнопками.</p></div>' +
        '</div>' +
        '<div class="ui-modal__body"><p>Клик по фону и клавиша Esc отключены: пользователь должен явно выбрать действие внизу окна.</p></div>' +
        '<div class="ui-modal__foot">' +
          '<button type="button" class="ui-btn" data-variant="secondary" data-modal-close>Отклонить</button>' +
          '<button type="button" class="ui-btn" data-variant="primary" data-modal-close>Принять</button>' +
        '</div>' +
      '</div>' +
    '</div>';

  var preview = triggers + modalBasic + modalForm + modalStatic;

  var code = [
    '<!-- Кнопка открывает окно по id -->',
    '<button type="button" class="ui-btn" data-variant="primary" data-modal-open="invite">Пригласить</button>',
    '',
    '<div class="ui-modal" data-ui-modal id="invite" hidden>',
    '  <div class="ui-modal__panel" role="dialog" aria-modal="true" tabindex="-1">',
    '    <div class="ui-modal__head">',
    '      <div><h2 class="ui-modal__title">Пригласить участника</h2><p class="ui-modal__desc">Он получит доступ к портфелю.</p></div>',
    '      <button type="button" class="ui-btn ui-icon-btn" data-variant="ghost" data-modal-close aria-label="Закрыть">…</button>',
    '    </div>',
    '    <div class="ui-modal__body">…</div>',
    '    <div class="ui-modal__foot">',
    '      <button type="button" class="ui-btn" data-variant="secondary" data-modal-close>Отмена</button>',
    '      <button type="button" class="ui-btn" data-variant="primary" data-modal-close>Пригласить</button>',
    '    </div>',
    '  </div>',
    '</div>',
    '',
    '<!-- Программно: UIKit.get(el, "modal").open() / .close();',
    '     размер: data-size="sm|lg"; data-static="true" отключает закрытие по фону и Esc. -->'
  ].join('\n');

  root.innerHTML =
    SC.section('Окно, форма и «жёсткое» окно',
      'Модалка — обычная разметка <code>.ui-modal[data-ui-modal]</code> (по умолчанию <code>hidden</code>), которую монтирует JS. Он создаёт backdrop, запирает фокус внутри <code>.ui-modal__panel</code> (Tab/Shift+Tab по кругу, возврат фокуса на инициатора при закрытии), блокирует прокрутку страницы (ref-counted) и закрывает окно по клику на фон, <code>Esc</code> или <code>[data-modal-close]</code>. Заголовок <code>.ui-modal__title</code> автоматически связывается через <code>aria-labelledby</code>. <code>data-static="true"</code> отключает закрытие по фону и <code>Esc</code> — для обязательных решений.',
      SC.example(preview, code, { col: true })) +
    SC.section('Размеры, вложенные компоненты и фокус',
      '<p class="sc-note">Размер: по умолчанию 480px, <code>data-size="sm"</code> — 400px, <code>"lg"</code> — 720px. Внутри работают обычные компоненты кита (<code>Field</code>, <code>Input</code>, <code>Select</code>, <code>Alert</code>, <code>Checkbox</code>). Фокус при открытии получает <code>[autofocus]</code> (если он есть), иначе первый фокусируемый элемент, иначе сама панель. На ширине ≤ 560px окно прижимается к низу экрана, кнопки футера растягиваются на всю ширину.</p>') +
    SC.section('API и события',
      '<p class="sc-note">API: <code>UIKit.get(el, "modal") → { open(trigger?), close(reason?), isOpen }</code>. События: <code>ui:modal:open {}</code>, <code>ui:modal:beforeclose { reason }</code> — отменяемое (<code>e.preventDefault()</code> оставит окно открытым), <code>ui:modal:close { reason }</code>. Причины: <code>backdrop</code>, <code>escape</code>, <code>close</code>, <code>api</code>. Декларативное открытие: <code>[data-modal-open="id"]</code> при наличии <code>id</code> у <code>.ui-modal</code>. При закрытии компонент очищает слушатели, а удаление окна из DOM автоматически освобождает блокировку прокрутки и фокус.</p>');

  var out = root.querySelector('[data-modal-out]');
  root.addEventListener('ui:modal:open', function (e) {
    if (out) out.textContent = 'ui:modal:open → окно «' + (e.target.id || 'modal') + '»';
  });
  root.addEventListener('ui:modal:close', function (e) {
    if (out) out.textContent = 'ui:modal:close → reason: ' + (e.detail && e.detail.reason);
  });
};
