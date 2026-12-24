/* showcase · демо «ButtonGroup» — группа кнопок-действий в общей пилюле */
UIKIT_DEMOS['button-group'] = function (root) {
  var ic = {
    alignL: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h13"/></svg>',
    alignC: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M6 18h12"/></svg>',
    alignR: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M10 12h10M7 18h13"/></svg>',
    bold: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/></svg>',
    italic: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M10 5h8M6 19h8M14 5l-4 14"/></svg>',
    underline: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/></svg>'
  };

  var period = [
    '<div class="ui-btn-group" role="group" aria-label="Период" data-bg-mode="single" data-bg-demo>',
    '  <button type="button" class="ui-btn" aria-pressed="false">День</button>',
    '  <button type="button" class="ui-btn" aria-pressed="true">Неделя</button>',
    '  <button type="button" class="ui-btn" aria-pressed="false">Месяц</button>',
    '  <button type="button" class="ui-btn" aria-pressed="false">Год</button>',
    '</div>'
  ].join('\n');

  var sizes = '<div class="sc-stack" style="gap:14px;align-items:flex-start">' +
    '<div class="ui-btn-group" data-size="sm" role="group" aria-label="Выравнивание (sm)" data-bg-mode="single" data-bg-demo>' +
      '<button type="button" class="ui-btn ui-icon-btn" aria-pressed="true" aria-label="По левому краю">' + ic.alignL + '</button>' +
      '<button type="button" class="ui-btn ui-icon-btn" aria-pressed="false" aria-label="По центру">' + ic.alignC + '</button>' +
      '<button type="button" class="ui-btn ui-icon-btn" aria-pressed="false" aria-label="По правому краю">' + ic.alignR + '</button>' +
    '</div>' +
    '<div class="ui-btn-group" role="group" aria-label="Выравнивание (md)" data-bg-mode="single" data-bg-demo>' +
      '<button type="button" class="ui-btn ui-icon-btn" aria-pressed="false" aria-label="По левому краю">' + ic.alignL + '</button>' +
      '<button type="button" class="ui-btn ui-icon-btn" aria-pressed="true" aria-label="По центру">' + ic.alignC + '</button>' +
      '<button type="button" class="ui-btn ui-icon-btn" aria-pressed="false" aria-label="По правому краю">' + ic.alignR + '</button>' +
    '</div>' +
    '<div class="ui-btn-group" data-size="lg" role="group" aria-label="Выравнивание (lg)" data-bg-mode="single" data-bg-demo>' +
      '<button type="button" class="ui-btn ui-icon-btn" aria-pressed="false" aria-label="По левому краю">' + ic.alignL + '</button>' +
      '<button type="button" class="ui-btn ui-icon-btn" aria-pressed="false" aria-label="По центру">' + ic.alignC + '</button>' +
      '<button type="button" class="ui-btn ui-icon-btn" aria-pressed="true" aria-label="По правому краю">' + ic.alignR + '</button>' +
    '</div>' +
  '</div>';
  var sizesCode = [
    '<div class="ui-btn-group" data-size="sm" role="group" aria-label="Выравнивание">',
    '  <button type="button" class="ui-btn ui-icon-btn" aria-pressed="true" aria-label="По левому краю">…</button>',
    '  <button type="button" class="ui-btn ui-icon-btn" aria-pressed="false" aria-label="По центру">…</button>',
    '  <button type="button" class="ui-btn ui-icon-btn" aria-pressed="false" aria-label="По правому краю">…</button>',
    '</div>',
    '',
    '<!-- размеры: data-size="sm" | без атрибута (md) | data-size="lg" -->'
  ].join('\n');

  var format = '<div class="ui-btn-group" role="group" aria-label="Форматирование" data-bg-mode="multi" data-bg-demo>' +
      '<button type="button" class="ui-btn ui-icon-btn" aria-pressed="true" aria-label="Полужирный">' + ic.bold + '</button>' +
      '<button type="button" class="ui-btn ui-icon-btn" aria-pressed="false" aria-label="Курсив">' + ic.italic + '</button>' +
      '<button type="button" class="ui-btn ui-icon-btn" aria-pressed="false" aria-label="Подчёркнутый">' + ic.underline + '</button>' +
    '</div>' +
    '<div class="ui-btn-group" role="group" aria-label="Действия" data-bg-mode="single" data-bg-demo>' +
      '<button type="button" class="ui-btn" aria-pressed="true">' + SC.icon('eye') + ' Смотреть</button>' +
      '<button type="button" class="ui-btn" aria-pressed="false">' + SC.icon('copy') + ' Дублировать</button>' +
      '<button type="button" class="ui-btn" aria-pressed="false" disabled>' + SC.icon('trash') + ' Удалить</button>' +
    '</div>';
  var formatCode = [
    '<!-- мультивыбор (несколько aria-pressed="true") -->',
    '<div class="ui-btn-group" role="group" aria-label="Форматирование">',
    '  <button type="button" class="ui-btn ui-icon-btn" aria-pressed="true" aria-label="Полужирный">…</button>',
    '  <button type="button" class="ui-btn ui-icon-btn" aria-pressed="false" aria-label="Курсив">…</button>',
    '</div>',
    '',
    '<!-- одиночный выбор + иконки и disabled -->',
    '<div class="ui-btn-group" role="group" aria-label="Действия">',
    '  <button type="button" class="ui-btn" aria-pressed="true">Смотреть</button>',
    '  <button type="button" class="ui-btn" aria-pressed="false">Дублировать</button>',
    '  <button type="button" class="ui-btn" disabled>Удалить</button>',
    '</div>'
  ].join('\n');

  var vertical = '<div class="ui-btn-group" data-orientation="vertical" role="group" aria-label="Разделы настроек" style="width:220px" data-bg-mode="single" data-bg-demo>' +
      '<button type="button" class="ui-btn" aria-pressed="true">' + SC.icon('user') + ' Профиль</button>' +
      '<button type="button" class="ui-btn" aria-pressed="false">' + SC.icon('bell') + ' Уведомления</button>' +
      '<button type="button" class="ui-btn" aria-pressed="false">' + SC.icon('lock') + ' Безопасность</button>' +
      '<button type="button" class="ui-btn" aria-pressed="false">' + SC.icon('wallet') + ' Оплата</button>' +
    '</div>';
  var verticalCode = [
    '<div class="ui-btn-group" data-orientation="vertical" role="group" aria-label="Разделы настроек">',
    '  <button type="button" class="ui-btn" aria-pressed="true">Профиль</button>',
    '  <button type="button" class="ui-btn" aria-pressed="false">Уведомления</button>',
    '  <button type="button" class="ui-btn" aria-pressed="false">Безопасность</button>',
    '</div>'
  ].join('\n');

  root.innerHTML =
    SC.section('Группа действий',
      'Кнопки-действия в общей пилюле-контейнере: <code>.ui-btn-group</code> с <code>role="group"</code> и <code>aria-label</code>. Активный пункт — <code>aria-pressed="true"</code> (или <code>aria-current="page"</code>, <code>data-active</code>); клик по кнопке в примере переключает состояние.',
      SC.example(period, period)) +
    SC.section('Размеры и иконки',
      'Размеры задаются на группе: <code>data-size="sm"</code>, по умолчанию <code>md</code>, <code>data-size="lg"</code>. Кнопки с <code>class="ui-btn ui-icon-btn"</code> становятся квадратными; <code>aria-pressed="true"</code> можно ставить нескольким кнопкам сразу (мультивыбор).',
      SC.example(sizes, sizesCode) + SC.example(format, formatCode)) +
    SC.section('Вертикальная группа',
      '<code>data-orientation="vertical"</code> — колонка навигации или меню настроек: пункты растягиваются на ширину контейнера, скругления концентричны внешней пилюле.',
      SC.example(vertical, verticalCode, { col: false }));

  function onClick(e) {
    var btn = e.target && e.target.closest ? e.target.closest('.ui-btn-group[data-bg-demo] > .ui-btn') : null;
    if (!btn || btn.disabled) return;
    var group = btn.closest('.ui-btn-group');
    var mode = group.getAttribute('data-bg-mode');
    if (mode === 'single') {
      Array.prototype.forEach.call(group.children, function (b) {
        if (b.classList && b.classList.contains('ui-btn')) b.setAttribute('aria-pressed', String(b === btn));
      });
    } else if (mode === 'multi') {
      btn.setAttribute('aria-pressed', btn.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    }
  }
  root.addEventListener('click', onClick);
  SC.onCleanup(function () { root.removeEventListener('click', onClick); });
};
