/* showcase · демо «Badge» */
UIKIT_DEMOS['badge'] = function (root) {
  var variants = [
    '<span class="ui-badge">neutral</span>',
    '<span class="ui-badge" data-variant="accent">accent</span>',
    '<span class="ui-badge" data-variant="solid">solid</span>',
    '<span class="ui-badge" data-variant="outline">outline</span>',
    '<span class="ui-badge" data-variant="success">success</span>',
    '<span class="ui-badge" data-variant="warning">warning</span>',
    '<span class="ui-badge" data-variant="danger">danger</span>',
    '<span class="ui-badge" data-variant="info">info</span>'
  ].join('\n');

  var withExtras = [
    '<span class="ui-badge" data-variant="success"><i class="ui-badge__dot" aria-hidden="true"></i>Онлайн</span>',
    '<span class="ui-badge" data-variant="warning"><i class="ui-badge__dot" aria-hidden="true"></i>Проверка</span>',
    '<span class="ui-badge" data-variant="danger"><i class="ui-badge__dot" aria-hidden="true"></i>Ошибка</span>',
    '<span class="ui-badge" data-variant="accent">' + SC.icon('sparkles') + 'AI-отчёт</span>',
    '<span class="ui-badge" data-variant="outline">' + SC.icon('lock') + 'Только чтение</span>',
    '<span class="ui-badge" data-size="sm">sm · 22px</span>',
    '<span class="ui-badge">md · 26px</span>'
  ].join('\n');

  var stats =
    '<div class="sc-panel" style="max-width:520px">' +
      '<div class="sc-row" style="justify-content:space-between">' +
        '<div class="sc-stat-cell"><span>Доходность за 30 дней</span><b>+21,4%</b></div>' +
        '<span class="ui-badge" data-variant="success"><i class="ui-badge__dot" aria-hidden="true"></i>Рост</span>' +
      '</div>' +
      '<hr class="ui-divider">' +
      '<div class="sc-row" style="justify-content:space-between">' +
        '<span class="ui-text-body-sm ui-text-muted">Лучший пул</span>' +
        '<span class="ui-badge" data-variant="accent">Nova · APY 8,1%</span>' +
      '</div>' +
      '<div class="sc-row" style="justify-content:space-between">' +
        '<span class="ui-text-body-sm ui-text-muted">Статус стейкинга</span>' +
        '<span class="ui-badge" data-variant="warning"><i class="ui-badge__dot" aria-hidden="true"></i>Разблокировка через 14 дней</span>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Варианты',
      'Восемь тонов: <code>neutral</code> (по умолчанию), <code>accent</code>, <code>solid</code>, <code>outline</code> и четыре статуса — <code>success</code>, <code>warning</code>, <code>danger</code>, <code>info</code>. Текст статусов автоматически проходит контраст AA в обеих темах.',
      SC.example(variants, variants)) +

    SC.section('Точка, иконка, размер',
      'Точка-индикатор — <code>&lt;i class="ui-badge__dot"&gt;</code>, иконка — обычный <code>.ui-icon</code>. Размер <code>sm</code> — 22px, по умолчанию 26px. Бейдж не переносится по словам.',
      SC.example(withExtras, withExtras)) +

    SC.section('В реальном интерфейсе', 'Статусы и метки в карточке показателей.',
      SC.example(stats, stats)) +

    SC.section('Разметка', '',
      SC.example('', '<span class="ui-badge" data-variant="success"><i class="ui-badge__dot" aria-hidden="true"></i>Онлайн</span>\n<span class="ui-badge" data-variant="accent">Nova · APY 8,1%</span>'));
};
