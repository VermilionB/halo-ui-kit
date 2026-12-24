/* showcase · демо «Checkbox» */
UIKIT_DEMOS['checkbox'] = function (root) {
  var basic = [
    '<label class="ui-checkbox"><input type="checkbox" name="opt-1"><span>Не отмечен</span></label>',
    '<label class="ui-checkbox"><input type="checkbox" name="opt-2" checked><span>Отмечен</span></label>',
    '<label class="ui-checkbox"><input type="checkbox" name="opt-3" data-indeterminate><span>Частично (indeterminate)</span></label>',
    '<label class="ui-checkbox"><input type="checkbox" name="opt-4" checked disabled><span>Отмечен, недоступен</span></label>',
    '<label class="ui-checkbox"><input type="checkbox" name="opt-5" disabled><span>Недоступен</span></label>'
  ].join('\n');

  var notifications =
    '<fieldset class="ui-field" style="max-width:380px">' +
      '<legend class="ui-field__label" style="margin-bottom:4px">Уведомления Halo</legend>' +
      '<label class="ui-checkbox"><input type="checkbox" name="n1" checked><span>Отчёт о доходности — каждый понедельник</span></label>' +
      '<label class="ui-checkbox"><input type="checkbox" name="n2" checked><span>Резкое движение APY в пулах</span></label>' +
      '<label class="ui-checkbox"><input type="checkbox" name="n3"><span>Новые пулы ликвидности</span></label>' +
      '<p class="ui-field__hint">Отправляем на email из профиля; отписаться можно в один клик.</p>' +
    '</fieldset>';

  var agree =
    '<div class="sc-panel" style="max-width:480px">' +
      '<h3 class="sc-panel__title">Подключение автостейкинга</h3>' +
      '<p>Halo будет автоматически отправлять свободный баланс в пул с лучшим APY. Вывести средства можно в любой момент — без блокировки.</p>' +
      '<label class="ui-checkbox">' +
        '<input type="checkbox" name="auto" checked>' +
        '<span>Разрешаю автостейкинг и принимаю <a class="ui-link" data-underline href="#/checkbox">условия программы</a></span>' +
      '</label>' +
      '<p class="sc-note">Многострочная подпись выравнивается по первой строке: чекбокс остаётся на месте, текст переносится.</p>' +
    '</div>';

  root.innerHTML =
    SC.section('Состояния',
      'Нативный <code>&lt;input type="checkbox"&gt;</code> внутри <code>&lt;label class="ui-checkbox"&gt;</code> — без скрытых дублей. Работают <code>:checked</code>, <code>:indeterminate</code> (свойство задаётся из JS), <code>:disabled</code>, <code>:focus-visible</code> и <code>:user-invalid</code>. Высота строки ≥ 44px — удобно нажимать пальцем.',
      SC.example(basic, basic)) +

    SC.section('Группа в form',
      'Группа чекбоксов — это <code>&lt;fieldset&gt;</code> с <code>&lt;legend&gt;</code> и классом <code>.ui-field</code>; значения уходят в форму нативно.',
      SC.example(notifications, notifications)) +

    SC.section('В реальном интерфейсе',
      'Длинная подпись переносится по строкам, чекбокс выровнен по первой строке.',
      SC.example(agree, agree)) +

    SC.section('Разметка', '',
      SC.example('', '<label class="ui-checkbox">\n  <input type="checkbox" name="news" checked>\n  <span>Получать новости</span>\n</label>\n\n<script>\n  // indeterminate задаётся только через свойство\n  document.querySelector(\'input[data-indeterminate]\').indeterminate = true;\n</script>'));

  /* indeterminate нельзя задать атрибутом — только свойством */
  root.querySelectorAll('input[data-indeterminate]').forEach(function (input) { input.indeterminate = true; });
};
