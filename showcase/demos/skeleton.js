/* showcase · демо «Skeleton» */
UIKIT_DEMOS['skeleton'] = function (root) {
  var shapes = [
    '<span class="ui-skeleton" data-shape="title" style="--ui-skeleton-w:56%"></span>',
    '<span class="ui-skeleton" data-shape="text"></span>',
    '<span class="ui-skeleton" data-shape="text"></span>',
    '<span class="ui-skeleton" data-shape="text" style="--ui-skeleton-w:74%"></span>'
  ].join('\n');

  var lines =
    '<div class="sc-stack" role="status" aria-label="Загрузка текста" style="max-width:440px">' +
      '<span class="ui-skeleton" data-shape="title" style="--ui-skeleton-w:52%"></span>' +
      '<span class="ui-skeleton" data-shape="text"></span>' +
      '<span class="ui-skeleton" data-shape="text"></span>' +
      '<span class="ui-skeleton" data-shape="text" style="--ui-skeleton-w:70%"></span>' +
    '</div>';

  var card =
    '<div class="sc-panel" style="max-width:460px" role="status" aria-label="Загрузка карточки отчёта">' +
      '<div class="sc-row" style="flex-wrap:nowrap;gap:12px">' +
        '<span class="ui-skeleton" data-shape="circle" style="--ui-skeleton-w:44px"></span>' +
        '<div class="sc-stack" style="gap:8px;flex:1">' +
          '<span class="ui-skeleton" data-shape="text" style="--ui-skeleton-w:40%"></span>' +
          '<span class="ui-skeleton" data-shape="text" style="--ui-skeleton-w:26%"></span>' +
        '</div>' +
      '</div>' +
      '<span class="ui-skeleton" style="--ui-skeleton-h:96px"></span>' +
      '<div class="sc-row" style="flex-wrap:nowrap;gap:10px">' +
        '<span class="ui-skeleton" style="--ui-skeleton-h:36px;width:120px;border-radius:var(--ui-radius-full)"></span>' +
        '<span class="ui-skeleton" style="--ui-skeleton-h:36px;width:96px;border-radius:var(--ui-radius-full)"></span>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Формы и размеры',
      'Формы: <code>title</code> (22px), <code>text</code> (12px, pill), <code>circle</code>, по умолчанию — блок. Ширина и высота блока — через <code>--ui-skeleton-w</code> / <code>--ui-skeleton-h</code>. Shimmer — 1.6s, <code>--ui-ease-in-out</code>; при reduced-motion анимация отключается.',
      SC.example(lines, shapes)) +

    SC.section('Скелетон карточки',
      'Повторяет форму реального контента: аватар, подписи, превью, кнопки. Контейнеру задайте <code>role="status"</code> и <code>aria-label</code>, а пока контент грузится — не показывайте пустоту.',
      SC.example(card, card)) +

    SC.section('Разметка', '',
      SC.example('', '<div role="status" aria-label="Загрузка">\n  <span class="ui-skeleton" data-shape="title" style="--ui-skeleton-w:50%"></span>\n  <span class="ui-skeleton" data-shape="text"></span>\n  <span class="ui-skeleton" data-shape="text" style="--ui-skeleton-w:70%"></span>\n</div>'));
};
