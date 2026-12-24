/* showcase · демо «Alert» — встроенные уведомления */
UIKIT_DEMOS['alert'] = function (root) {
  var esc = SC.esc;
  var tones = [
    ['info', 'info', 'Обновление готово', 'Новая версия появится после перезапуска приложения.'],
    ['success', 'check', 'Изменения сохранены', 'Портфель синхронизирован с сетью.'],
    ['warning', 'alert', 'Истекает подписка', 'Тариф «Про» действует ещё 3 дня.'],
    ['danger', 'alert', 'Не удалось отправить', 'Проверьте соединение и попробуйте снова.']
  ];

  var list =
    '<div class="sc-stack" style="max-width:620px;width:100%">' +
      tones.map(function (t) {
        return '<div class="ui-alert" data-tone="' + t[0] + '">' +
          '<span class="ui-alert__icon" aria-hidden="true">' + SC.icon(t[1]) + '</span>' +
          '<div class="ui-alert__body">' +
            '<div class="ui-alert__title">' + esc(t[2]) + '</div>' +
            '<div class="ui-alert__text">' + esc(t[3]) + '</div>' +
          '</div>' +
        '</div>';
      }).join('') +
    '</div>';

  var code = [
    '<div class="ui-alert" data-tone="success" role="status">',
    '  <span class="ui-alert__icon" aria-hidden="true"><!-- svg --></span>',
    '  <div class="ui-alert__body">',
    '    <div class="ui-alert__title">Изменения сохранены</div>',
    '    <div class="ui-alert__text">Портфель синхронизирован с сетью.</div>',
    '  </div>',
    '</div>',
    '',
    '<!-- Тоны: info (по умолчанию) · success · warning · danger -->'
  ].join('\n');

  var dismissible =
    '<div class="sc-stack" style="max-width:620px;width:100%">' +
      '<div class="ui-alert" data-tone="warning" data-alert-demo>' +
        '<span class="ui-alert__icon" aria-hidden="true">' + SC.icon('alert') + '</span>' +
        '<div class="ui-alert__body">' +
          '<div class="ui-alert__title">Двухфакторная аутентификация выключена</div>' +
          '<div class="ui-alert__text">Включите её в настройках безопасности, чтобы защитить вывод средств.</div>' +
          '<div class="ui-alert__actions">' +
            '<button type="button" class="ui-btn" data-variant="primary" data-size="sm">Включить</button>' +
            '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm">Позже</button>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="ui-alert__close" data-alert-close aria-label="Закрыть уведомление">' + SC.icon('x') + '</button>' +
      '</div>' +
      '<div class="ui-alert" data-tone="danger" data-alert-demo>' +
        '<span class="ui-alert__icon" aria-hidden="true">' + SC.icon('alert') + '</span>' +
        '<div class="ui-alert__body">' +
          '<div class="ui-alert__title">Вывод недоступен</div>' +
          '<div class="ui-alert__text">Период разблокировки ещё не истёк — подробнее в <a class="ui-link" data-underline href="#/alert">условиях стейкинга</a>.</div>' +
        '</div>' +
        '<button type="button" class="ui-alert__close" data-alert-close aria-label="Закрыть уведомление">' + SC.icon('x') + '</button>' +
      '</div>' +
    '</div>';

  var dcode = [
    '<div class="ui-alert" data-tone="warning">',
    '  <span class="ui-alert__icon" aria-hidden="true"><!-- svg --></span>',
    '  <div class="ui-alert__body">',
    '    <div class="ui-alert__title">Двухфакторная аутентификация выключена</div>',
    '    <div class="ui-alert__text">Включите её в настройках безопасности…</div>',
    '    <div class="ui-alert__actions">',
    '      <button type="button" class="ui-btn" data-variant="primary" data-size="sm">Включить</button>',
    '    </div>',
    '  </div>',
    '  <button type="button" class="ui-alert__close" aria-label="Закрыть уведомление"><!-- svg --></button>',
    '</div>',
    '',
    '// Закрытие — обычное действие приложения:',
    'btn.addEventListener("click", () => btn.closest(".ui-alert").remove());'
  ].join('\n');

  root.innerHTML =
    SC.section('Тоны',
      'Четыре тона: <code>info</code> (по умолчанию), <code>success</code>, <code>warning</code>, <code>danger</code>. Фон и кольцо строятся из <code>--ui-*-soft</code> и тона через <code>color-mix</code>, поэтому автоматически следуют теме и акценту. Роли <code>role="status"</code> / <code>role="alert"</code> при необходимости ставьте на обёртку или сам алерт.',
      SC.example(list, code, { col: true })) +
    SC.section('Закрытие и действия',
      'Кнопка закрытия <code>.ui-alert__close</code> — необязательная; семантику закрытия задаёт приложение (в демо кнопка просто удаляет свой <code>.ui-alert</code>). Действия кладутся в <code>.ui-alert__actions</code>.',
      SC.example(dismissible, dcode, { col: true })) +
    SC.section('Когда использовать',
      '<p class="sc-note"><code>Alert</code> — для сообщений в потоке страницы: итог формы, предупреждение о лимите, ошибка загрузки блока. Для коротких подтверждений после действия — <a class="ui-link" href="#/toast">Toast</a>, для вопроса «точно?» — <a class="ui-link" href="#/confirm">Confirm</a>, для важного решения — <a class="ui-link" href="#/modal">Modal</a>.</p>');

  root.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-alert-close]');
    if (!btn) return;
    var box = btn.closest('.ui-alert');
    if (box) box.remove();
  });
};
