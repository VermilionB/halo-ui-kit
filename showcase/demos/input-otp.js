/* showcase · демо «InputOTP» — поле одноразового кода с ячейками */
UIKIT_DEMOS['input-otp'] = function (root) {
  var check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  var preview =
    '<form class="sc-stack" style="align-items:center;gap:14px;width:100%" data-otp-form novalidate>' +
      '<div class="ui-otp" data-ui-input-otp data-length="6" data-mode="numeric" data-name="code" data-otp-main>' +
        '<input class="ui-otp__input" data-otp-input type="text" name="code" inputmode="numeric" autocomplete="one-time-code" aria-label="Код подтверждения из письма">' +
      '</div>' +
      '<span class="sc-label">Введите 6 цифр · вставьте код из буфера · Backspace/стрелки работают</span>' +
      '<div class="sc-row" style="justify-content:center;gap:8px;flex-wrap:wrap">' +
        '<button type="submit" class="ui-btn" data-variant="primary" data-size="sm" data-otp-submit disabled>' + check + ' Подтвердить</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-otp-fill>Вставить 482 916</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-otp-clear>Очистить</button>' +
      '</div>' +
      '<p class="sc-events" data-otp-out role="status" aria-live="polite">Введите код — статус появится здесь</p>' +
    '</form>';

  var code = [
    '<div class="ui-otp" data-ui-input-otp data-length="6" data-mode="numeric" data-name="code">',
    '  <input class="ui-otp__input" data-otp-input type="text" name="code" inputmode="numeric"',
    '         autocomplete="one-time-code" aria-label="Код подтверждения">',
    '</div>',
    '',
    '<script>',
    '  const otp = UIKit.get(el, "input-otp");',
    '  el.addEventListener("ui:input-otp:complete", (e) => verify(e.detail.value));',
    '  otp.set("482916"); // или otp.clear(), otp.focus()',
    '</script>'
  ].join('\n');

  var states =
    '<div class="sc-stack" style="gap:16px;width:100%;max-width:520px;align-items:flex-start">' +
      '<div class="sc-stack" style="gap:6px">' +
        '<span class="sc-label">Буквенно-цифровой код · data-mode="text", 4 символа</span>' +
        '<div class="ui-otp" data-ui-input-otp data-length="4" data-mode="text" data-label="Промокод">' +
          '<input class="ui-otp__input" data-otp-input type="text" aria-label="Промокод" value="H7k2">' +
        '</div>' +
      '</div>' +
      '<div class="sc-stack" style="gap:6px">' +
        '<span class="sc-label">Заполненный код · data-complete="true"</span>' +
        '<div class="ui-otp" data-ui-input-otp data-length="6" data-mode="numeric" data-otp-filled>' +
          '<input class="ui-otp__input" data-otp-input type="text" aria-label="Готовый код" value="482916">' +
        '</div>' +
      '</div>' +
      '<div class="sc-stack" style="gap:6px">' +
        '<span class="sc-label">Ошибка · aria-invalid="true"</span>' +
        '<div class="ui-otp" data-ui-input-otp data-length="6" data-mode="numeric">' +
          '<input class="ui-otp__input" data-otp-input type="text" aria-label="Неверный код" aria-invalid="true" value="000000">' +
        '</div>' +
      '</div>' +
      '<div class="sc-stack" style="gap:6px">' +
        '<span class="sc-label">Недоступно · disabled</span>' +
        '<div class="ui-otp" data-ui-input-otp data-length="6" data-mode="numeric" data-disabled>' +
          '<input class="ui-otp__input" data-otp-input type="text" aria-label="Код недоступен" disabled>' +
        '</div>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Код из 6 цифр',
      'Разметка: контейнер <code>.ui-otp[data-ui-input-otp]</code> и настоящий <code>&lt;input class="ui-otp__input" data-otp-input&gt;</code> — он прозрачно наложен поверх ячеек (<code>z-index: 2</code>), поэтому работают мобильная клавиатура (<code>inputmode="numeric"</code>), автозаполнение SMS/почты (<code>autocomplete="one-time-code"</code>), вставка из буфера, <code>name/value</code> и отправка формы. JS строит ячейки <code>.ui-otp__slots</code> по <code>data-length</code> (6), очищает ввод по <code>data-mode="numeric|text"</code> и подсвечивает активную ячейку. События: <code>ui:input-otp:change { value, complete }</code> на каждый ввод и <code>ui:input-otp:complete { value }</code> при заполнении всех ячеек. API: <code>UIKit.get(el, "input-otp") → { value, set(v, { silent }), clear(opts), focus(), refresh() }</code>.',
      SC.example(preview, code, { col: true })) +
    SC.section('Режимы и состояния',
      'Для буквенно-цифровых промокодов включите <code>data-mode="text"</code> (символы приводятся к верхнему регистру). Заполненный код получает <code>data-complete="true"</code> и мягкую success-обводку; ошибка — <code>aria-invalid="true"</code> на input (обводка danger), недоступность — <code>data-disabled</code> или <code>disabled</code> у input, только чтение — <code>data-readonly</code>. Без атрибута <code>aria-label</code> JS подставит подпись из <code>data-label</code> или словаря <code>UIKit.locale</code> (<code>input-otp.label</code>).',
      SC.example(states, '<div class="ui-otp" data-ui-input-otp data-length="4" data-mode="text">…</div>', { col: true })) +
    SC.section('Доступность и мобильные',
      '<p class="sc-note">Ячейки декоративны (<code>aria-hidden="true"</code>), скринридер работает с одним полем ввода — значение читается целиком, без посимвольного шума. <code>Enter</code> отправляет форму, <code>Tab</code> уходит на следующую кнопку, ячейки на мобильных сжимаются под ширину экрана (от 320px), сохраняя высоту 52–56px. Не используйте OTP для паролей и длинных текстов — только короткие одноразовые коды.</p>');

  var main = root.querySelector('[data-otp-main]');
  var out = root.querySelector('[data-otp-out]');
  var submit = root.querySelector('[data-otp-submit]');
  var form = root.querySelector('[data-otp-form]');
  function syncOut() {
    var api = main ? UIKit.get(main, 'input-otp') : null;
    if (!api) return;
    var complete = api.value.length === 6;
    if (submit) submit.disabled = !complete;
    if (out) out.textContent = complete ? 'ui:input-otp:complete → код «' + api.value + '» готов к отправке' : 'Введено ' + api.value.length + ' из 6 · value: «' + api.value + '»';
  }
  root.addEventListener('ui:input-otp:change', function (e) {
    if (e.target === main) syncOut();
  });
  root.addEventListener('ui:input-otp:complete', function (e) {
    if (e.target === main && out) out.textContent = 'ui:input-otp:complete → код «' + e.detail.value + '» готов к отправке';
  });
  var fill = root.querySelector('[data-otp-fill]');
  if (fill) fill.addEventListener('click', function () {
    var api = main ? UIKit.get(main, 'input-otp') : null;
    if (api) { api.set('482916'); api.focus(); }
  });
  var clearBtn = root.querySelector('[data-otp-clear]');
  if (clearBtn) clearBtn.addEventListener('click', function () {
    var api = main ? UIKit.get(main, 'input-otp') : null;
    if (api) { api.clear(); api.focus(); }
  });
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var api = main ? UIKit.get(main, 'input-otp') : null;
    if (api && api.value.length === 6 && out) out.textContent = 'Форма отправлена с кодом «' + api.value + '» (демо, без сети)';
  });
};
