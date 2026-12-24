/* showcase · демо «Avatar» */
UIKIT_DEMOS['avatar'] = function (root) {
  var photo = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#5b3fe0"/><circle cx="32" cy="25" r="11" fill="#e9e3ff"/><path d="M10 64c2-14 11-21 22-21s20 7 22 21z" fill="#e9e3ff"/></svg>'
  );

  var initials = [
    '<span class="ui-avatar" role="img" aria-label="Марк Рубин"><span aria-hidden="true">МР</span></span>',
    '<span class="ui-avatar" role="img" aria-label="Анна Ким"><span aria-hidden="true">АК</span></span>',
    '<span class="ui-avatar" data-tone="neutral" role="img" aria-label="Гость"><span aria-hidden="true">Г</span></span>',
    '<span class="ui-avatar" data-size="lg" role="img" aria-label="Илья Соколов"><span aria-hidden="true">ИС</span></span>',
    '<span class="ui-avatar" data-size="xl" role="img" aria-label="Софья Ли"><span aria-hidden="true">СЛ</span></span>'
  ].join('\n');

  var sizes = [
    '<span class="ui-avatar" data-size="sm" role="img" aria-label="Марк Рубин"><span aria-hidden="true">МР</span></span>',
    '<span class="ui-avatar" role="img" aria-label="Марк Рубин"><span aria-hidden="true">МР</span></span>',
    '<span class="ui-avatar" data-size="lg" role="img" aria-label="Марк Рубин"><span aria-hidden="true">МР</span></span>',
    '<span class="ui-avatar" data-size="xl" role="img" aria-label="Марк Рубин"><span aria-hidden="true">МР</span></span>',
    '<span class="ui-avatar" data-size="xl"><img src="' + photo + '" alt="Фото профиля"></span>'
  ].join('\n');

  var statuses = [
    '<span class="ui-avatar" role="img" aria-label="Онлайн"><span aria-hidden="true">МР</span><i class="ui-avatar__status" aria-hidden="true"></i></span>',
    '<span class="ui-avatar" role="img" aria-label="Отошёл"><span aria-hidden="true">АК</span><i class="ui-avatar__status" data-status="away" aria-hidden="true"></i></span>',
    '<span class="ui-avatar" role="img" aria-label="Занят"><span aria-hidden="true">ИС</span><i class="ui-avatar__status" data-status="busy" aria-hidden="true"></i></span>',
    '<span class="ui-avatar" role="img" aria-label="Не в сети"><span aria-hidden="true">СЛ</span><i class="ui-avatar__status" data-status="offline" aria-hidden="true"></i></span>'
  ].join('\n');

  var group =
    '<div class="ui-avatar-group" role="group" aria-label="Участники команды">' +
      '<span class="ui-avatar" data-tone="neutral" role="img" aria-label="Марк Рубин"><span aria-hidden="true">МР</span></span>' +
      '<span class="ui-avatar" data-tone="neutral" role="img" aria-label="Анна Ким"><span aria-hidden="true">АК</span></span>' +
      '<span class="ui-avatar" data-tone="neutral" role="img" aria-label="Илья Соколов"><span aria-hidden="true">ИС</span></span>' +
      '<span class="ui-avatar ui-avatar--more" data-tone="neutral" role="img" aria-label="И ещё 12 участников"><span aria-hidden="true">+12</span></span>' +
    '</div>';

  var person =
    '<div class="sc-panel" style="max-width:420px;flex-direction:row;align-items:center;gap:14px">' +
      '<span class="ui-avatar" data-size="lg" role="img" aria-label="Марк Рубин"><span aria-hidden="true">МР</span><i class="ui-avatar__status" aria-hidden="true"></i></span>' +
      '<div style="display:flex;flex-direction:column;gap:3px;min-width:0">' +
        '<strong style="font-size:15px;font-weight:600">Марк Рубин</strong>' +
        '<span class="ui-text-body-sm ui-text-muted">Аналитик портфеля · онлайн</span>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Инициалы и нейтральный тон',
      'Если фото нет — показываются инициалы на мягкой акцентной подложке; <code>data-tone="neutral"</code> — нейтральный серый. Для доступности задайте <code>role="img"</code> и <code>aria-label</code> с именем, а сами инициалы скройте через <code>aria-hidden</code> (или используйте настоящее фото с <code>alt</code>).',
      SC.example(initials, initials)) +

    SC.section('Размеры и фото',
      '<code>sm</code> 32px · <code>md</code> 40px (по умолчанию) · <code>lg</code> 48px · <code>xl</code> 64px. Внутри допускается обычный <code>&lt;img&gt;</code> — он обрезается по кругу.',
      SC.example(sizes, sizes)) +

    SC.section('Статус', 'Точка статуса — <code>&lt;i class="ui-avatar__status"&gt;</code> с <code>data-status="away|busy|offline"</code>; по умолчанию — онлайн (success).',
      SC.example(statuses, statuses)) +

    SC.section('Группа', 'Перекрытие и обводка под фон страницы — в <code>.ui-avatar-group</code>.',
      SC.example(group, group)) +

    SC.section('В реальном интерфейсе', '',
      SC.example(person, person)) +

    SC.section('Разметка', '',
      SC.example('',
        '<span class="ui-avatar" role="img" aria-label="Марк Рубин">\n  <span aria-hidden="true">МР</span>\n  <i class="ui-avatar__status" aria-hidden="true"></i>\n</span>\n\n<span class="ui-avatar" data-size="lg">\n  <img src="photo.jpg" alt="Марк Рубин">\n</span>'));
};
