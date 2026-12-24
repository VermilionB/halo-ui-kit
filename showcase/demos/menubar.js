/* showcase · демо «Menubar» — панель меню приложения с выпадающими меню */
UIKIT_DEMOS['menubar'] = function (root) {
  function item(value, label, shortcut, extra, tone) {
    return '<button type="button" class="ui-menubar__item" role="menuitem" data-value="' + value + '"' + (tone ? ' data-tone="' + tone + '"' : '') + (extra || '') + '>' +
      '<span class="ui-menubar__item-label">' + label + '</span>' + (shortcut ? '<span class="ui-menubar__shortcut">' + shortcut + '</span>' : '') + '</button>';
  }
  function menu(trigger, itemsHtml) {
    return '<div class="ui-menubar__menu">' +
      '<button type="button" class="ui-menubar__trigger" role="menuitem" data-menubar-trigger>' + trigger + '</button>' +
      '<div class="ui-menubar__dropdown" role="menu" data-menubar-dropdown hidden>' + itemsHtml + '</div>' +
    '</div>';
  }

  var fileMenu =
    item('new', 'Новый портфель', '⌘N') +
    item('open', 'Открыть…', '⌘O') +
    item('save', 'Сохранить', '⌘S') +
    '<div class="ui-menubar__sep" role="separator"></div>' +
    '<div class="ui-menubar__label" role="presentation">Экспорт</div>' +
    item('export-csv', 'Скачать CSV', '⇧⌘E') +
    item('export-pdf', 'PDF-отчёт', '', ' disabled') +
    '<div class="ui-menubar__sep" role="separator"></div>' +
    item('delete', 'Удалить портфель', '', '', 'danger');

  var editMenu =
    item('undo', 'Отменить', '⌘Z') +
    item('redo', 'Повторить', '⇧⌘Z', ' disabled') +
    '<div class="ui-menubar__sep" role="separator"></div>' +
    item('settings', 'Настройки портфеля', '⌘,');

  var viewMenu =
    item('overview', 'Обзор', '⌘1') +
    item('liquidity', 'Ликвидность', '⌘2') +
    item('routes', 'Маршруты', '⌘3') +
    '<div class="ui-menubar__sep" role="separator"></div>' +
    item('fullscreen', 'Полноэкранный режим', 'F11');

  var preview =
    '<div class="sc-stack" style="align-items:center;gap:14px;width:100%">' +
      '<div class="ui-menubar" data-ui-menubar role="menubar" aria-label="Меню редактора портфеля" data-mb-main>' +
        menu('Файл', fileMenu) + menu('Правка', editMenu) + menu('Вид', viewMenu) +
      '</div>' +
      '<p class="sc-events" data-mb-out role="status" aria-live="polite">←/→ — меню, ↓ или Enter — открыть, Esc — закрыть</p>' +
    '</div>';

  var code = [
    '<div class="ui-menubar" data-ui-menubar role="menubar" aria-label="Меню приложения">',
    '  <div class="ui-menubar__menu">',
    '    <button type="button" class="ui-menubar__trigger" role="menuitem" data-menubar-trigger>Файл</button>',
    '    <div class="ui-menubar__dropdown" role="menu" data-menubar-dropdown hidden>',
    '      <button type="button" class="ui-menubar__item" role="menuitem" data-value="new">',
    '        <span class="ui-menubar__item-label">Новый портфель</span>',
    '        <span class="ui-menubar__shortcut">⌘N</span>',
    '      </button>',
    '      <div class="ui-menubar__sep" role="separator"></div>',
    '      <button type="button" class="ui-menubar__item" role="menuitem" data-value="delete" data-tone="danger">',
    '        <span class="ui-menubar__item-label">Удалить портфель</span>',
    '      </button>',
    '    </div>',
    '  </div>',
    '  …',
    '</div>',
    '',
    '<script>',
    '  const mb = UIKit.get(el, "menubar");',
    '  mb.open(0);',
    '  el.addEventListener("ui:menubar:select", (e) => console.log(e.detail.value));',
    '</script>'
  ].join('\n');

  root.innerHTML =
    SC.section('Меню приложения: Файл · Правка · Вид',
      'Разметка: <code>.ui-menubar[data-ui-menubar][role="menubar"][aria-label]</code> → пункты <code>.ui-menubar__menu</code>, каждый с кнопкой <code>.ui-menubar__trigger[data-menubar-trigger][role="menuitem"]</code> и выпадающим меню <code>.ui-menubar__dropdown[data-menubar-dropdown][role="menu"]</code>. Внутри — кнопки <code>.ui-menubar__item[role="menuitem"]</code> с <code>.ui-menubar__item-label</code> и подсказкой <code>.ui-menubar__shortcut</code>, разделители <code>.ui-menubar__sep[role="separator"]</code>, подписи групп <code>.ui-menubar__label</code>, <code>disabled</code> и <code>data-tone="danger"</code>. Roving tabindex по триггерам: в Tab-порядке панель — одна остановка; <code>←/→</code> переводят фокус между меню (если какое-то открыто — следующее открывается и получает фокус на первом пункте), <code>↓/Enter/Space</code> открывают меню, <code>↑</code> — открывает и ставит фокус на последний пункт. Внутри меню: <code>↑/↓</code> по кругу, <code>Home/End</code>, <code>Enter/Space</code> или клик выбирают пункт, <code>←/→</code> переключают меню, <code>Esc</code> закрывает и возвращает фокус на триггер, <code>Tab</code> закрывает и возвращает фокус. Наведение на другой триггер при открытом меню переключает меню (как в десктопных приложениях); клик вне закрывает; при открытии фокус ставится на первый включённый пункт. События: <code>ui:menubar:open { index, reason }</code>, <code>ui:menubar:select { menu, index, value, label }</code>, <code>ui:menubar:close { reason }</code>; API: <code>UIKit.get(el, "menubar") → { open(i), close(), isOpen, index }</code>.',
      SC.example(preview, code, { col: true })) +
    SC.section('Практика и доступность',
      '<p class="sc-note">Menubar уместен в настольных веб-приложениях (редакторы, аналитические панели, IDE-подобные интерфейсы), где команды сгруппированы по смыслу и имеют горячие клавиши. Для сайта-лендинга используйте <a class="ui-link" href="#/navigation-menu">NavigationMenu</a> или <a class="ui-link" href="#/header">Header</a>. Подписи пунктов — настоящие кнопки, <code>aria-expanded</code> и <code>aria-controls</code> синхронизируются, <code>disabled</code> пункты пропускаются стрелками. На мобильных панель прокручивается по горизонтали, триггеры и пункты — 44px высотой, выпадающее меню последнего пункта выравнивается по правому краю, чтобы не выходить за экран.</p>');

  var out = root.querySelector('[data-mb-out]');
  root.addEventListener('ui:menubar:open', function (e) {
    if (e.target.matches('[data-mb-main]') && out) out.textContent = 'ui:menubar:open → index: ' + e.detail.index + ', reason: ' + e.detail.reason;
  });
  root.addEventListener('ui:menubar:select', function (e) {
    if (e.target.matches('[data-mb-main]') && out) out.textContent = 'ui:menubar:select → ' + JSON.stringify(e.detail);
  });
  root.addEventListener('ui:menubar:close', function (e) {
    if (e.target.matches('[data-mb-main]') && e.detail.reason !== 'select' && out) out.textContent = 'ui:menubar:close → reason: ' + e.detail.reason;
  });
};
