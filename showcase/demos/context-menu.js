/* showcase · демо «ContextMenu» — контекстное меню по правому клику / Shift+F10 */
UIKIT_DEMOS['context-menu'] = function (root) {
  var preview =
    '<div class="sc-stack" style="gap:12px;width:100%;max-width:460px;align-items:stretch">' +
      '<div class="ui-context-menu" data-ui-context-menu data-ctx-main>' +
        '<div class="ui-context-menu__area" tabindex="0">' +
          '<span class="sc-label" style="color:var(--ui-accent)">Правый клик или Shift+F10</span>' +
          '<b class="ui-text-h4">Маршрут NOVA → USDX</b>' +
          '<span class="ui-text-body-sm">3 пула · комиссия 0,05% · расчётное время 14 с</span>' +
        '</div>' +
        '<div class="ui-context-menu__menu" data-context-menu role="menu" aria-label="Действия с маршрутом" hidden>' +
          '<div class="ui-context-menu__label">Маршрут</div>' +
          '<button type="button" class="ui-context-menu__item" role="menuitem" data-value="open"><span class="ui-context-menu__item-label">Открыть детали</span><span class="ui-context-menu__hint">↵</span></button>' +
          '<button type="button" class="ui-context-menu__item" role="menuitem" data-value="pin"><span class="ui-context-menu__item-label">Закрепить в избранном</span><span class="ui-context-menu__hint">P</span></button>' +
          '<button type="button" class="ui-context-menu__item" role="menuitem" data-value="copy"><span class="ui-context-menu__item-label">Скопировать ссылку</span><span class="ui-context-menu__hint">⌘C</span></button>' +
          '<button type="button" class="ui-context-menu__item" role="menuitem" data-value="archive" disabled><span class="ui-context-menu__item-label">В архив (недоступно)</span></button>' +
          '<div class="ui-context-menu__sep" role="separator"></div>' +
          '<button type="button" class="ui-context-menu__item" role="menuitem" data-value="delete" data-tone="danger"><span class="ui-context-menu__item-label">Удалить маршрут</span></button>' +
        '</div>' +
      '</div>' +
      '<p class="sc-events" data-ctx-out role="status" aria-live="polite">События: ui:context-menu:open / select / close</p>' +
    '</div>';

  var code = [
    '<div class="ui-context-menu" data-ui-context-menu>',
    '  <div class="ui-context-menu__area" tabindex="0">Правый клик или Shift+F10</div>',
    '  <div class="ui-context-menu__menu" data-context-menu role="menu" aria-label="Действия" hidden>',
    '    <button type="button" class="ui-context-menu__item" role="menuitem" data-value="open">',
    '      <span class="ui-context-menu__item-label">Открыть</span>',
    '      <span class="ui-context-menu__hint">↵</span>',
    '    </button>',
    '    <div class="ui-context-menu__sep" role="separator"></div>',
    '    <button type="button" class="ui-context-menu__item" role="menuitem" data-value="delete" data-tone="danger">',
    '      <span class="ui-context-menu__item-label">Удалить</span>',
    '    </button>',
    '  </div>',
    '</div>',
    '',
    '<script>',
    '  const menu = UIKit.get(el, "context-menu");',
    '  menu.open(120, 180); // программно; или правый клик / Shift+F10',
    '  el.addEventListener("ui:context-menu:select", (e) => console.log(e.detail.value));',
    '</script>'
  ].join('\n');

  root.innerHTML =
    SC.section('Меню по правому клику',
      'Контекстное меню открывается по правому клику в области <code>.ui-context-menu__area</code> (или по всей обёртке, если области нет) и с клавиатуры — клавишей <code>ContextMenu</code> или <code>Shift+F10</code> на сфокусированном элементе. Разметка: <code>.ui-context-menu[data-ui-context-menu]</code> → область и меню <code>.ui-context-menu__menu[data-context-menu][role="menu"]</code> с кнопками <code>.ui-context-menu__item[role="menuitem"]</code>, разделителями <code>__sep</code>, подписями <code>__label</code>, подсказками <code>__hint</code>, <code>disabled</code> и <code>data-tone="danger"</code>. На время открытия меню переносится в <code>body</code> (<code>position: fixed</code>), позиционируется у курсора с зажимом в границы экрана (8px) и зеркалирует тему/акцент контейнера. Фокус — на пунктах: <code>↑/↓</code> по кругу, <code>Home/End</code>, печать — поиск по первой букве; <code>Enter/Space</code> или клик выбирают пункт, <code>Esc</code> закрывает и возвращает фокус, <code>Tab</code>, клик вне, скролл и ресайз тоже закрывают. События: <code>ui:context-menu:open { x, y }</code>, <code>ui:context-menu:select { index, value, label }</code>, <code>ui:context-menu:close { reason }</code>; API: <code>UIKit.get(el, "context-menu") → { open(x, y), close(), isOpen }</code>.',
      SC.example(preview, code, { col: true })) +
    SC.section('Практика и доступность',
      '<p class="sc-note">Контекстное меню — ускорение для мыши и продвинутых пользователей, а не единственный способ выполнить действие: те же команды должны быть доступны в обычном меню (<a class="ui-link" href="#/dropdown-menu">DropdownMenu</a>) или на панели. Для клавиатуры обязательно оставляйте <code>tabindex="0"</code> на области (или на элементе, к которому привязан <code>contextmenu</code>). На тач-устройствах <code>contextmenu</code> вызывается долгим нажатием в части браузеров — не полагайтесь на него как на основной сценарий; на мобильных лучше дублируйте действия кнопкой. <code>aria-label</code> меню можно не задавать — компонент подставит значение из <code>UIKit.locale</code> (<code>context-menu.label</code>).</p>');

  var out = root.querySelector('[data-ctx-out]');
  root.addEventListener('ui:context-menu:open', function (e) {
    if (e.target.matches('[data-ctx-main]') && out) out.textContent = 'ui:context-menu:open → x: ' + Math.round(e.detail.x) + ', y: ' + Math.round(e.detail.y);
  });
  root.addEventListener('ui:context-menu:select', function (e) {
    if (e.target.matches('[data-ctx-main]') && out) out.textContent = 'ui:context-menu:select → ' + JSON.stringify(e.detail);
  });
  root.addEventListener('ui:context-menu:close', function (e) {
    if (e.target.matches('[data-ctx-main]') && e.detail.reason !== 'select' && out) out.textContent = 'ui:context-menu:close → reason: ' + e.detail.reason;
  });
  /* фокус на область после отрисовки — чтобы Shift+F10 работал сразу после клика */
  var area = root.querySelector('[data-ctx-main] .ui-context-menu__area');
  if (area) area.addEventListener('click', function () { area.focus(); });
};
