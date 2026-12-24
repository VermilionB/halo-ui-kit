/* showcase · демо «EmptyState» — пустое состояние */
UIKIT_DEMOS['empty-state'] = function (root) {
  var base =
    '<div class="ui-empty" style="max-width:620px;width:100%">' +
      '<span class="ui-empty__icon" aria-hidden="true">' + SC.icon('search') + '</span>' +
      '<h3 class="ui-empty__title">Ничего не найдено</h3>' +
      '<p class="ui-empty__text">Попробуйте изменить запрос или сбросить фильтры — например, оставить только прибыльные пулы.</p>' +
      '<div class="ui-empty__actions">' +
        '<button type="button" class="ui-btn" data-variant="primary">Сбросить фильтры</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost">Создать маршрут</button>' +
      '</div>' +
    '</div>';

  var code = [
    '<div class="ui-empty">',
    '  <span class="ui-empty__icon" aria-hidden="true"><!-- svg --></span>',
    '  <h3 class="ui-empty__title">Ничего не найдено</h3>',
    '  <p class="ui-empty__text">Попробуйте изменить запрос или сбросить фильтры.</p>',
    '  <div class="ui-empty__actions">',
    '    <button type="button" class="ui-btn" data-variant="primary">Сбросить фильтры</button>',
    '    <button type="button" class="ui-btn" data-variant="ghost">Создать маршрут</button>',
    '  </div>',
    '</div>'
  ].join('\n');

  var compact =
    '<div style="display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));width:100%;max-width:760px">' +
      '<div class="ui-empty" data-size="sm">' +
        '<span class="ui-empty__icon" aria-hidden="true">' + SC.icon('wallet') + '</span>' +
        '<h3 class="ui-empty__title">Пока нет транзакций</h3>' +
        '<p class="ui-empty__text">История появится после первого обмена или вывода.</p>' +
        '<div class="ui-empty__actions"><button type="button" class="ui-btn" data-variant="secondary" data-size="sm">Пополнить портфель</button></div>' +
      '</div>' +
      '<div class="ui-empty" data-size="sm">' +
        '<span class="ui-empty__icon" aria-hidden="true">' + SC.icon('bell') + '</span>' +
        '<h3 class="ui-empty__title">Уведомлений нет</h3>' +
        '<p class="ui-empty__text">Мы сообщим, когда APY изменится или маршрут завершится.</p>' +
      '</div>' +
    '</div>';

  var ccode = [
    '<!-- Компактный вариант: data-size="sm"; действия опциональны -->',
    '<div class="ui-empty" data-size="sm">',
    '  <span class="ui-empty__icon" aria-hidden="true"><!-- svg --></span>',
    '  <h3 class="ui-empty__title">Пока нет транзакций</h3>',
    '  <p class="ui-empty__text">История появится после первого обмена.</p>',
    '  <div class="ui-empty__actions">',
    '    <button type="button" class="ui-btn" data-variant="secondary" data-size="sm">Пополнить портфель</button>',
    '  </div>',
    '</div>'
  ].join('\n');

  root.innerHTML =
    SC.section('Пустое состояние с действием',
      'Центрированная панель: иконка в акцентном круге (<code>.ui-empty__icon</code>), заголовок (<code>.ui-empty__title</code>), пояснение (<code>.ui-empty__text</code>, максимум 46ch) и действия (<code>.ui-empty__actions</code>). Одно главное действие — <code>primary</code>, остальные — <code>ghost</code>/<code>secondary</code>. Фон и рамка — токены, поэтому панель одинаково читается в обеих темах.',
      SC.example(base, code, { col: true })) +
    SC.section('Компактный вариант',
      '<code>data-size="sm"</code> уменьшает отступы и иконку — для виджетов, колонок и мест внутри карточек. Действия опциональны: если пользователю нечего предпринять, оставьте только заголовок и пояснение.',
      SC.example(compact, ccode, { col: true })) +
    SC.section('Когда использовать',
      '<p class="sc-note">Пустое состояние объясняет, <b>почему</b> пусто и <b>что сделать дальше</b>: «Пока нет транзакций» + одно действие лучше, чем просто «Нет данных». Для ошибок загрузки используйте <a class="ui-link" href="#/alert">Alert</a> с тоном <code>danger</code> и кнопкой «Повторить».</p>');
};
