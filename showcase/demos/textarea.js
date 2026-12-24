/* showcase · демо «Textarea» */
UIKIT_DEMOS['textarea'] = function (root) {
  var sizes = [
    '<textarea class="ui-textarea" data-size="sm" rows="2" placeholder="sm · min-height 80px" aria-label="Малый размер"></textarea>',
    '<textarea class="ui-textarea" rows="3" placeholder="md · min-height 96px (по умолчанию)" aria-label="Средний размер"></textarea>',
    '<textarea class="ui-textarea" data-size="lg" rows="3" placeholder="lg · min-height 112px" aria-label="Большой размер"></textarea>'
  ].join('\n');

  var states = [
    '<textarea class="ui-textarea" rows="2" placeholder="Обычное поле" aria-label="Обычное"></textarea>',
    '<textarea class="ui-textarea" rows="2" aria-invalid="true" placeholder="С ошибкой" aria-label="С ошибкой"></textarea>',
    '<textarea class="ui-textarea" rows="2" disabled placeholder="Недоступно" aria-label="Недоступное"></textarea>'
  ].join('\n');

  var autoGrow =
    '<div class="sc-stack" style="max-width:480px">' +
      '<div class="ui-field">' +
        '<label class="ui-field__label" for="ta-note">Заметка к сделке</label>' +
        '<textarea class="ui-textarea" id="ta-note" rows="2" maxlength="180" data-ui-textarea placeholder="Начните печатать — поле растёт по содержимому…"></textarea>' +
        '<div style="display:flex;justify-content:space-between;gap:10px;align-items:center">' +
          '<p class="ui-field__hint">Высота считается по <code>scrollHeight</code>, ручной resize отключён</p>' +
          '<span class="ui-text-caption ui-text-dim ui-text-mono" data-ta-count>0 / 180</span>' +
        '</div>' +
      '</div>' +
    '</div>';

  var message =
    '<div class="sc-stack" style="max-width:480px">' +
      '<div class="ui-field">' +
        '<label class="ui-field__label" for="ta-msg">Сообщение ассистенту</label>' +
        '<textarea class="ui-textarea" id="ta-msg" rows="3" data-ui-textarea placeholder="Например: пересчитай стейкинг под 40% портфеля"></textarea>' +
        '<p class="ui-field__hint">Enter — отправить, Shift+Enter — перенос строки (обработка на стороне вашего приложения).</p>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Размеры',
      'Нативная <code>&lt;textarea class="ui-textarea"&gt;</code>: те же материал и состояния, что у Input. Размеры <code>sm</code> / <code>md</code> / <code>lg</code> меняют минимальную высоту и кегль; по умолчанию можно менять высоту мышью.',
      SC.example(sizes, sizes)) +

    SC.section('Состояния', 'Обычное, с ошибкой и недоступное — как у Input.',
      SC.example(states, states)) +

    SC.section('Авто-рост и счётчик',
      'Добавьте <code>data-ui-textarea</code> — JS-улучшение «textarea» подгоняет высоту под содержимое при вводе и изменении ширины (без JS поле продолжает работать как обычное). Счётчик символов — дело вашего приложения: пример на <code>maxlength</code> и <code>input</code>.',
      SC.example(autoGrow, autoGrow)) +

    SC.section('В интерфейсе', '',
      SC.example(message, message)) +

    SC.section('Разметка', '',
      SC.example('', '<textarea class="ui-textarea" rows="3" placeholder="Ваше сообщение" data-ui-textarea></textarea>\n\n<!-- отключить авто-рост -->\n<textarea class="ui-textarea" rows="3" data-ui-textarea data-auto-grow="false"></textarea>'));

  /* ── Счётчик символов ─────────────────────────────────────────────── */
  var ta = root.querySelector('#ta-note');
  var counter = root.querySelector('[data-ta-count]');
  if (ta && counter) {
    var update = function () { counter.textContent = ta.value.length + ' / ' + (ta.maxLength > 0 ? ta.maxLength : '∞'); };
    ta.addEventListener('input', update);
    update();
  }
};
