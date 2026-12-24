/* showcase · демо «Tooltip» — всплывающие подсказки */
UIKIT_DEMOS['tooltip'] = function (root) {
  var preview =
    '<div class="sc-stack" style="align-items:center;gap:18px">' +
      '<div class="sc-row" style="justify-content:center">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-ui-tooltip="Подсказка сверху — сторона по умолчанию">Сверху</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-ui-tooltip="Подсказка снизу" data-tooltip-side="bottom">Снизу</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-ui-tooltip="Подсказка слева" data-tooltip-side="left">Слева</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-ui-tooltip="Подсказка справа" data-tooltip-side="right">Справа</button>' +
      '</div>' +
      '<div class="sc-row" style="justify-content:center">' +
        '<button type="button" class="ui-btn ui-icon-btn" data-variant="secondary" aria-label="Скопировать адрес" data-ui-tooltip="Скопировать адрес кошелька" data-tooltip-delay="0">' + SC.icon('copy') + '</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-ui-tooltip="Задержка 0 мс: подсказка появляется сразу при наведении" data-tooltip-delay="0">Без задержки</button>' +
        '<a class="ui-link" href="#/tooltip" data-ui-tooltip="При фокусе с клавиатуры подсказка показывается сразу, Escape — скрывает" data-tooltip-side="bottom">Ссылка с подсказкой</a>' +
      '</div>' +
      '<p class="ui-text-caption ui-text-dim">Наведите курсор (задержка 260 мс) или сфокусируйте с клавиатуры (сразу). Esc — скрыть.</p>' +
    '</div>';

  var code = [
    '<button type="button" class="ui-btn" data-variant="secondary"',
    '        data-ui-tooltip="Скопировать адрес кошелька" data-tooltip-delay="0">',
    '  Скопировать',
    '</button>',
    '',
    '<!-- Сторона: data-tooltip-side="top|bottom|left|right" (по умолчанию top);',
    '     если не хватает места — слой сам переворачивается. -->',
    '<a class="ui-link" data-ui-tooltip="Пояснение к ссылке" data-tooltip-side="bottom" href="/docs">Документация</a>'
  ].join('\n');

  var longText =
    '<div class="sc-row" style="justify-content:center">' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-ui-tooltip="Комиссия маршрута складывается из комиссии пулов и сетевого сбора. Итоговая ставка видна в карточке маршрута до подтверждения обмена." data-tooltip-side="top">Как считается комиссия?</button>' +
    '</div>';

  root.innerHTML =
    SC.section('Стороны и задержка',
      'Подсказка вешается атрибутом <code>data-ui-tooltip="текст"</code> на любой элемент (кнопка, ссылка, иконка). Слой <code>.ui-tooltip</code> создаётся в <code>body</code> с <code>role="tooltip"</code> и динамическим <code>id</code>, триггер получает <code>aria-describedby</code>. Позиционирование — <code>fixed</code>, с переворотом стороны у края экрана и пересчётом при скролле/ресайзе. Наведение — с задержкой <code>data-tooltip-delay</code> (260 мс), фокус с клавиатуры — сразу, <code>Esc</code> — скрыть.',
      SC.example(preview, code, { col: true })) +
    SC.section('Длинный текст',
      'Максимальная ширина — 280px, текст переносится по словам. Слой не перехватывает указатель (<code>pointer-events: none</code>), поэтому не мешает кликам.',
      SC.example(longText, '<button type="button" class="ui-btn" data-ui-tooltip="Длинное пояснение…" data-tooltip-side="top">Как считается комиссия?</button>')) +
    SC.section('API',
      '<p class="sc-note"><code>UIKit.get(el, "tooltip") → { show(), hide(), isOpen }</code>. События: <code>ui:tooltip:show</code>, <code>ui:tooltip:hide</code>. Для недоступных кнопок (<code>disabled</code>) оберните кнопку в <code>&lt;span data-ui-tooltip="…"&gt;</code> — события мыши на <code>disabled</code> не приходят. При <code>prefers-reduced-motion</code> подсказка появляется без сдвига и затухания.</p>');
};
