/* showcase · демо «Link» */
UIKIT_DEMOS['link'] = function (root) {
  var tones = [
    '<a class="ui-link" href="#/link">Акцентная ссылка (по умолчанию)</a>',
    '<a class="ui-link" data-underline href="#/link">С подчёркиванием всегда</a>',
    '<a class="ui-link" data-tone="muted" href="#/link">Приглушённая</a>',
    '<a class="ui-link" data-tone="text" href="#/link">Как обычный текст</a>',
    '<a class="ui-link" href="#/link">Открыть обзор ' + SC.icon('external') + '</a>',
    '<a class="ui-link" aria-disabled="true" href="#/link">Недоступная ссылка</a>'
  ].join('\n');

  var prose =
    '<p class="ui-text-body" style="max-width:62ch">Прочитайте <a class="ui-link" data-underline href="#/link">условия обслуживания</a> и <a class="ui-link" data-underline href="#/link">политику конфиденциальности</a>. Вопросы можно задать в <a class="ui-link" data-underline href="#/link">поддержке</a> — отвечаем в течение часа.</p>';

  var panel =
    '<div class="sc-panel" style="max-width:440px">' +
      '<h3 class="sc-panel__title">Отчёт готов</h3>' +
      '<p>Доходность портфеля за месяц выросла на 6,4%. Полная версия отчёта — в формате PDF.</p>' +
      '<div class="sc-actions">' +
        '<a class="ui-link" href="#/link">Скачать PDF ' + SC.icon('arrow-up-right') + '</a>' +
        '<a class="ui-link" data-tone="muted" href="#/link">Поделиться</a>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Тоны и состояния',
      'Три тона: <code>accent</code> (по умолчанию), <code>muted</code>, <code>text</code>. Подчёркивание появляется на hover; <code>data-underline</code> включает его всегда — для ссылок внутри текста. Внешняя иконка — обычный <code>.ui-icon</code>.',
      SC.example(tones, tones)) +

    SC.section('Внутри текста',
      'Для ссылок в абзацах используйте <code>data-underline</code>, чтобы ссылку было видно без hover.',
      SC.example(prose, prose)) +

    SC.section('В реальном интерфейсе', '',
      SC.example(panel, panel)) +

    SC.section('Разметка и поведение',
      '<p class="sc-note">Это обычный <code>&lt;a href&gt;</code>: работают клавиатура, контекстное меню, открытие в новой вкладке. Цвет визита не меняется, фокус — общий <code>focus-visible</code> кита.</p>',
      SC.example('', '<a class="ui-link" href="/pricing">Тарифы</a>\n<a class="ui-link" data-tone="muted" href="/docs">Документация</a>\n<a class="ui-link" data-underline href="/terms">Условия использования</a>'));
};
