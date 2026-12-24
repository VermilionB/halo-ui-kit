/* showcase · демо «IconButton» */
UIKIT_DEMOS['icon-button'] = function (root) {
  function ib(name, label, attrs) {
    return '<button type="button" class="ui-btn ui-icon-btn"' + (attrs || '') + ' aria-label="' + label + '" title="' + label + '">' + SC.icon(name) + '</button>';
  }

  var variants = [
    ib('plus', 'Добавить', ' data-variant="primary"'),
    ib('sliders', 'Настройки', ' data-variant="secondary"'),
    ib('bell', 'Уведомления', ' data-variant="ghost"'),
    ib('heart', 'В избранное', ' data-variant="glass"'),
    ib('trash', 'Удалить', ' data-variant="danger"')
  ].join('\n');

  var sizes = [
    ib('plus', 'Малый размер', ' data-size="sm"'),
    ib('plus', 'Средний размер'),
    ib('plus', 'Большой размер', ' data-size="lg"'),
    ib('mic', 'Голосовой ввод', ' data-variant="primary" data-size="lg"')
  ].join('\n');

  var states = [
    ib('bell', 'Загрузка', ' data-variant="primary" data-state="loading" aria-busy="true"'),
    '<button type="button" class="ui-btn ui-icon-btn" data-variant="secondary" disabled aria-label="Недоступно" title="Недоступно">' + SC.icon('lock') + '</button>'
  ].join('\n');

  var toolbar =
    '<div class="sc-panel" style="max-width:420px;flex-direction:row;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px">' +
      '<div class="sc-row" style="width:auto;gap:4px">' +
        ib('menu', 'Меню', ' data-variant="ghost"') +
        ib('search', 'Поиск', ' data-variant="ghost"') +
      '</div>' +
      '<div class="sc-row" style="width:auto;gap:6px">' +
        ib('bell', 'Уведомления', ' data-variant="secondary"') +
        ib('user', 'Профиль', ' data-variant="secondary"') +
        ib('plus', 'Новый отчёт', ' data-variant="primary"') +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Варианты',
      'IconButton — это та же кнопка Button с классом <code>ui-icon-btn</code>: квадратная, с теми же вариантами, размерами, состояниями и бликом. Обязателен <code>aria-label</code> — видимой подписи у неё нет.',
      SC.example(variants, variants, { dots: true })) +

    SC.section('Размеры', 'Высота совпадает с обычными кнопками: 36 / 44 / 52px, иконка масштабируется вместе с размером.',
      SC.example(sizes, sizes)) +

    SC.section('Состояния', 'Загрузка и недоступность работают так же, как у Button.',
      SC.example(states, states)) +

    SC.section('В реальном интерфейсе', 'Панель инструментов: навигация слева, действия справа, одна акцентная кнопка создания.',
      SC.example(toolbar, toolbar)) +

    SC.section('Разметка', '',
      SC.example('',
        '<button type="button" class="ui-btn ui-icon-btn" data-variant="secondary" aria-label="Настройки">\n  <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">…</svg>\n</button>'));
};
