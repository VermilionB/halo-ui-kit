/* showcase · демо «SplitButton» — основное действие + меню (DropdownMenu) */
UIKIT_DEMOS['split-button'] = function (root) {
  var chev = '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  function split(opts) {
    var size = opts.size ? ' data-size="' + opts.size + '"' : '';
    var disabled = opts.disabled ? ' disabled' : '';
    var loading = opts.loading ? ' data-state="loading" aria-busy="true"' : '';
    var mainLabel = opts.main || opts.label;
    var triggerLabel = opts.triggerLabel || ('Другие действия: ' + mainLabel);
    var items = opts.items.map(function (it) {
      if (it === '-') return '<div class="ui-dropdown__sep" role="separator"></div>';
      return '<button type="button" class="ui-dropdown__item" role="menuitem" data-value="' + it.value + '"' + (it.tone ? ' data-tone="' + it.tone + '"' : '') + (it.disabled ? ' disabled' : '') + '>' +
        (it.icon ? SC.icon(it.icon) : '') + '<span>' + it.label + '</span>' + (it.kbd ? '<kbd class="ui-kbd" data-size="sm">' + it.kbd + '</kbd>' : '') + '</button>';
    }).join('');
    return '<div class="ui-split-btn"' + size + '>' +
      '<button type="button" class="ui-btn" data-variant="' + (opts.variant || 'primary') + '" data-sb-main="' + mainLabel + '"' + disabled + loading + '>' + mainLabel + '</button>' +
      '<div data-ui-dropdown data-placement="bottom-end">' +
        '<button type="button" class="ui-btn ui-icon-btn" data-variant="' + (opts.variant || 'primary') + '" data-dropdown-trigger aria-label="' + triggerLabel + '"' + disabled + '>' + chev + '</button>' +
        '<div class="ui-dropdown" data-dropdown-menu role="menu" hidden>' +
          '<div class="ui-dropdown__label">' + (opts.menuLabel || 'Действия') + '</div>' + items +
        '</div>' +
      '</div>' +
    '</div>';
  }

  var publish = '<div class="sc-stack" style="gap:12px;align-items:flex-start">' +
    split({
      main: 'Опубликовать', variant: 'primary', menuLabel: 'Способ публикации', triggerLabel: 'Другие способы публикации',
      items: [
        { value: 'now', label: 'Опубликовать сейчас', icon: 'sparkles', kbd: '↵' },
        { value: 'schedule', label: 'Запланировать', icon: 'chart' },
        { value: 'draft', label: 'Сохранить черновик', icon: 'copy' },
        { value: 'private', label: 'Только для команды', icon: 'lock', disabled: true },
        '-',
        { value: 'export', label: 'Экспорт в PDF', icon: 'external' },
        { value: 'delete', label: 'Удалить запись', icon: 'trash', tone: 'danger' }
      ]
    }) +
    '<p class="sc-events" role="status" aria-live="polite" data-sb-out>Нажмите «Опубликовать» или откройте меню — событие появится здесь.</p>' +
  '</div>';
  var publishCode = [
    '<div class="ui-split-btn">',
    '  <button type="button" class="ui-btn" data-variant="primary">Опубликовать</button>',
    '  <div data-ui-dropdown data-placement="bottom-end">',
    '    <button type="button" class="ui-btn ui-icon-btn" data-variant="primary"',
    '            data-dropdown-trigger aria-label="Другие способы публикации">▾</button>',
    '    <div class="ui-dropdown" data-dropdown-menu role="menu" hidden>',
    '      <div class="ui-dropdown__label">Способ публикации</div>',
    '      <button type="button" class="ui-dropdown__item" role="menuitem" data-value="now">Опубликовать сейчас</button>',
    '      <button type="button" class="ui-dropdown__item" role="menuitem" data-value="schedule">Запланировать</button>',
    '      <div class="ui-dropdown__sep" role="separator"></div>',
    '      <button type="button" class="ui-dropdown__item" role="menuitem" data-tone="danger" data-value="delete">Удалить запись</button>',
    '    </div>',
    '  </div>',
    '</div>',
    '',
    '<!-- События DropdownMenu: ui:dropdown-menu:open | select { index, value, label } | close -->'
  ].join('\n');

  var variants = '<div class="sc-row" style="gap:14px;flex-wrap:wrap;align-items:center">' +
    split({ size: 'sm', main: 'Копировать', variant: 'secondary', menuLabel: 'Ещё', triggerLabel: 'Другие действия: Копировать', items: [
      { value: 'link', label: 'Ссылка', icon: 'external' },
      { value: 'md', label: 'Markdown', icon: 'copy' },
      { value: 'html', label: 'HTML', icon: 'copy' }
    ] }) +
    split({ main: 'Сохранить', variant: 'secondary', menuLabel: 'Ещё', triggerLabel: 'Другие действия: Сохранить', items: [
      { value: 'save-close', label: 'Сохранить и закрыть', icon: 'check' },
      { value: 'save-new', label: 'Сохранить как…', icon: 'plus' }
    ] }) +
    split({ size: 'lg', main: 'Отправить счёт', variant: 'primary', menuLabel: 'Дополнительно', triggerLabel: 'Дополнительно: Отправить счёт', items: [
      { value: 'email', label: 'На почту', icon: 'mail' },
      { value: 'link', label: 'Ссылкой', icon: 'external' },
      '-',
      { value: 'repeat', label: 'Ежемесячно', icon: 'refresh' }
    ] }) +
  '</div>';
  var variantsCode = [
    '<!-- размеры: data-size="sm" | без атрибута (md) | data-size="lg" на .ui-split-btn -->',
    '<div class="ui-split-btn" data-size="sm">',
    '  <button type="button" class="ui-btn" data-variant="secondary">Копировать</button>',
    '  <div data-ui-dropdown data-placement="bottom-end">',
    '    <button type="button" class="ui-btn ui-icon-btn" data-variant="secondary"',
    '            data-dropdown-trigger aria-label="Другие действия: Копировать">▾</button>',
    '    <div class="ui-dropdown" data-dropdown-menu role="menu" hidden>…</div>',
    '  </div>',
    '</div>'
  ].join('\n');

  var states = '<div class="sc-row" style="gap:14px;flex-wrap:wrap;align-items:center">' +
    split({ main: 'Оплатить', variant: 'primary', disabled: true, menuLabel: 'Способы оплаты', triggerLabel: 'Другие способы оплаты', items: [
      { value: 'card', label: 'Картой', icon: 'wallet' },
      { value: 'invoice', label: 'Счёт для юрлица', icon: 'copy' }
    ] }) +
    split({ main: 'Отправка…', variant: 'primary', loading: true, menuLabel: 'Отмена', triggerLabel: 'Действия во время отправки', items: [
      { value: 'cancel', label: 'Отменить отправку', icon: 'x' }
    ] }) +
  '</div>';
  var statesCode = [
    '<!-- недоступная кнопка: disabled у основной и у шеврона -->',
    '<div class="ui-split-btn">',
    '  <button type="button" class="ui-btn" data-variant="primary" disabled>Оплатить</button>',
    '  <div data-ui-dropdown>',
    '    <button type="button" class="ui-btn ui-icon-btn" data-variant="primary"',
    '            data-dropdown-trigger aria-label="Другие способы оплаты" disabled>▾</button>',
    '    …',
    '  </div>',
    '</div>',
    '',
    '<!-- загрузка основной кнопки: data-state="loading" aria-busy="true" -->'
  ].join('\n');

  root.innerHTML =
    SC.section('Основное действие + меню',
      'Связка <code>.ui-split-btn</code>: основная кнопка (часто <code>data-variant="primary"</code>) и круглая кнопка-шеврон с <code>data-ui-dropdown</code>. Меню, портал, клавиатура и <code>aria-expanded</code> — от компонента <code>DropdownMenu</code>; шеврон поворачивается при открытии. События: <code>ui:dropdown-menu:open/select/close</code>.',
      SC.example(publish, publishCode)) +
    SC.section('Размеры и варианты',
      'Размер задаётся на обёртке <code>.ui-split-btn</code>: <code>data-size="sm"</code>, <code>md</code> по умолчанию, <code>data-size="lg"</code>. Основная кнопка и шеврон берут один <code>data-variant</code> — <code>primary</code>, <code>secondary</code>, <code>ghost</code>, <code>danger</code>.',
      SC.example(variants, variantsCode)) +
    SC.section('Состояния',
      'Вся связка выключается нативным <code>disabled</code> на обеих кнопках. Долгое основное действие показывает встроенный индикатор Button — <code>data-state="loading" aria-busy="true"</code>, при этом меню остаётся доступным.',
      SC.example(states, statesCode));

  function onMain(e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-sb-main]') : null;
    if (!btn) return;
    var out = root.querySelector('[data-sb-out]');
    if (out) out.textContent = 'ui:split-button:main → основное действие «' + btn.getAttribute('data-sb-main') + '»';
  }
  function onSelect(e) {
    var out = root.querySelector('[data-sb-out]');
    if (out) out.textContent = 'ui:dropdown-menu:select → ' + e.detail.label + ' (value: ' + e.detail.value + ')';
  }
  root.addEventListener('click', onMain);
  root.addEventListener('ui:dropdown-menu:select', onSelect);
  SC.onCleanup(function () {
    root.removeEventListener('click', onMain);
    root.removeEventListener('ui:dropdown-menu:select', onSelect);
  });
};
