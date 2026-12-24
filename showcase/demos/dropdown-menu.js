/* showcase · демо «DropdownMenu» — выпадающее меню действий */
UIKIT_DEMOS['dropdown-menu'] = function (root) {
  var dots = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
  var chev = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  var actions =
    '<div data-ui-dropdown data-placement="bottom-end">' +
      '<button type="button" class="ui-btn ui-icon-btn" data-variant="secondary" data-dropdown-trigger aria-label="Действия с маршрутом">' + dots + '</button>' +
      '<div class="ui-dropdown" data-dropdown-menu role="menu" hidden>' +
        '<div class="ui-dropdown__label">Маршрут NOVA → USDX</div>' +
        '<button type="button" class="ui-dropdown__item" role="menuitem" data-value="rename">' + SC.icon('sliders') + '<span>Переименовать</span><kbd class="ui-kbd" data-size="sm">R</kbd></button>' +
        '<button type="button" class="ui-dropdown__item" role="menuitem" data-value="copy">' + SC.icon('copy') + '<span>Дублировать</span><kbd class="ui-kbd" data-size="sm">D</kbd></button>' +
        '<button type="button" class="ui-dropdown__item" role="menuitem" data-value="share">' + SC.icon('external') + '<span>Поделиться ссылкой</span></button>' +
        '<button type="button" class="ui-dropdown__item" role="menuitem" data-value="archive" disabled>' + SC.icon('lock') + '<span>В архив (недоступно)</span></button>' +
        '<div class="ui-dropdown__sep" role="separator"></div>' +
        '<button type="button" class="ui-dropdown__item" role="menuitem" data-tone="danger" data-value="delete">' + SC.icon('trash') + '<span>Удалить маршрут</span></button>' +
      '</div>' +
    '</div>';

  var sort =
    '<div data-ui-dropdown data-placement="bottom-start">' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-dropdown-trigger aria-haspopup="menu" aria-expanded="false">' + SC.icon('sliders') + ' Сортировка ' + chev + '</button>' +
      '<div class="ui-dropdown" data-dropdown-menu role="menu" hidden>' +
        '<div class="ui-dropdown__label">Сортировать пулы</div>' +
        '<button type="button" class="ui-dropdown__item" role="menuitem" data-value="apy"><span>По доходности (APY)</span></button>' +
        '<button type="button" class="ui-dropdown__item" role="menuitem" data-value="tvl"><span>По ликвидности</span></button>' +
        '<button type="button" class="ui-dropdown__item" role="menuitem" data-value="risk"><span>По уровню риска</span></button>' +
      '</div>' +
    '</div>';

  var preview =
    '<div class="sc-row" style="justify-content:center;gap:12px;flex-wrap:wrap">' + actions + sort + '</div>' +
    '<p class="sc-events" data-dd-out role="status" aria-live="polite">События: ui:dropdown-menu:open / select / close</p>';

  var code = [
    '<div data-ui-dropdown data-placement="bottom-end">',
    '  <button type="button" class="ui-btn ui-icon-btn" data-variant="secondary"',
    '          data-dropdown-trigger aria-label="Действия с маршрутом" aria-haspopup="menu" aria-expanded="false">…</button>',
    '  <div class="ui-dropdown" data-dropdown-menu role="menu" hidden>',
    '    <div class="ui-dropdown__label">Маршрут NOVA → USDX</div>',
    '    <button type="button" class="ui-dropdown__item" role="menuitem" data-value="rename">',
    '      <!-- svg --><span>Переименовать</span><kbd class="ui-kbd" data-size="sm">R</kbd>',
    '    </button>',
    '    <div class="ui-dropdown__sep" role="separator"></div>',
    '    <button type="button" class="ui-dropdown__item" role="menuitem" data-tone="danger" data-value="delete">',
    '      <!-- svg --><span>Удалить маршрут</span>',
    '    </button>',
    '  </div>',
    '</div>',
    '',
    '<script>',
    '  el.addEventListener("ui:dropdown-menu:select", (e) => console.log(e.detail.value));',
    '</script>'
  ].join('\n');

  root.innerHTML =
    SC.section('Меню действий',
      'Разметка: обёртка <code>[data-ui-dropdown][data-placement]</code>, триггер <code>[data-dropdown-trigger]</code> и меню <code>.ui-dropdown[data-dropdown-menu][role="menu"]</code> с пунктами <code>.ui-dropdown__item[role="menuitem"]</code>. JS связывает <code>aria-haspopup="menu"</code>, <code>aria-expanded</code>, <code>aria-controls</code>, на время открытия переносит меню в <code>body</code> (position: fixed, z-index <code>--ui-z-popover</code>) и позиционирует через <code>UIKit.overlays.place</code> с переворотом у края. Фокус перемещается по пунктам: <code>↑/↓</code> по кругу, <code>Home/End</code>, печать — поиск по первой букве; <code>Enter/Space</code> активируют пункт, <code>Esc</code> закрывает и возвращает фокус на триггер, <code>Tab</code> закрывает меню, клик вне — тоже. Открытие: клик, <code>Enter/Space</code>, <code>ArrowDown/ArrowUp</code>.',
      SC.example(preview, code, { col: true })) +
    SC.section('Пункты, разделители и опасные действия',
      '<p class="sc-note">Внутри меню можно использовать: подпись группы <code>.ui-dropdown__label</code>, разделитель <code>.ui-dropdown__sep[role="separator"]</code>, иконки и <code>&lt;kbd class="ui-kbd"&gt;</code> (подсказки клавиш), <code>disabled</code> у пункта и <code>data-tone="danger"</code> для удаления (красный текст и hover-фон). Пункты — настоящие <code>&lt;button type="button"&gt;</code> (для ссылок — <code>&lt;a class="ui-dropdown__item" role="menuitem"&gt;</code>). Ширина меню — от 208px, максимум 300px; на мобильных пункты 44px высотой.</p>') +
    SC.section('API и события',
      '<p class="sc-note">API: <code>UIKit.get(el, "dropdown-menu") → { open(), close(), toggle(), isOpen }</code>. События (всплывают): <code>ui:dropdown-menu:open {}</code>, <code>ui:dropdown-menu:select { index, value, label }</code>, <code>ui:dropdown-menu:close { reason }</code> (<code>trigger</code> · <code>outside</code> · <code>escape</code> · <code>tab</code> · <code>select</code> · <code>api</code>). Для произвольного контента (форма, ссылки, подсказки) используйте <a class="ui-link" href="#/popover">Popover</a>; для навигации по разделам — <a class="ui-link" href="#/tabs">Tabs</a>.</p>');

  var out = root.querySelector('[data-dd-out]');
  root.addEventListener('ui:dropdown-menu:open', function (e) {
    if (out) out.textContent = 'ui:dropdown-menu:open → «' + (e.target.querySelector('[data-dropdown-trigger]').getAttribute('aria-label') || e.target.querySelector('[data-dropdown-trigger]').textContent.trim()) + '»';
  });
  root.addEventListener('ui:dropdown-menu:select', function (e) {
    if (out) out.textContent = 'ui:dropdown-menu:select → ' + JSON.stringify(e.detail);
  });
  root.addEventListener('ui:dropdown-menu:close', function (e) {
    if (out && e.detail && e.detail.reason !== 'select') out.textContent = 'ui:dropdown-menu:close → reason: ' + e.detail.reason;
  });
};
