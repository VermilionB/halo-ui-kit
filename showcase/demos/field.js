/* showcase · демо «Field» — обёртка поля + реалистичная форма со сборкой значений */
UIKIT_DEMOS['field'] = function (root) {
  var esc = SC.esc;

  var fields = [
    '<div class="ui-field">',
    '  <label class="ui-field__label" for="df-name">Имя</label>',
    '  <input class="ui-input" id="df-name" name="name" placeholder="Марк" autocomplete="given-name">',
    '  <p class="ui-field__hint">Так вас увидят в команде и отчётах.</p>',
    '</div>',
    '',
    '<div class="ui-field">',
    '  <label class="ui-field__label" for="df-email">Email <span class="ui-field__req" aria-hidden="true">*</span></label>',
    '  <input class="ui-input" id="df-email" name="email" type="email" placeholder="mark@example.com" autocomplete="email" required>',
    '  <p class="ui-field__hint">На него придёт отчёт и чек.</p>',
    '</div>',
    '',
    '<div class="ui-field" data-state="invalid">',
    '  <label class="ui-field__label" for="df-wallet">Адрес кошелька <span class="ui-field__req" aria-hidden="true">*</span></label>',
    '  <input class="ui-input" id="df-wallet" value="0x7a…f" aria-invalid="true" aria-describedby="df-wallet-err" required>',
    '  <p class="ui-field__error" id="df-wallet-err">Адрес должен содержать 42 символа.</p>',
    '</div>',
    '',
    '<div class="ui-field" data-state="disabled" aria-disabled="true">',
    '  <label class="ui-field__label" for="df-plan-locked">Тариф</label>',
    '  <input class="ui-input" id="df-plan-locked" value="Про · годовой" disabled>',
    '  <p class="ui-field__hint">Меняется в разделе «Подписка».</p>',
    '</div>'
  ].join('\n');

  var formHtml = [
    '<form class="sc-panel" id="sc-demo-form" novalidate style="max-width:560px">',
    '  <h3 class="sc-panel__title">Пополнить портфель</h3>',
    '  <div class="sc-fields">',
    '    <div class="ui-field">',
    '      <label class="ui-field__label" for="sf-name">Имя <span class="ui-field__req" aria-hidden="true">*</span></label>',
    '      <input class="ui-input" id="sf-name" name="name" autocomplete="name" placeholder="Марк" required>',
    '      <p class="ui-field__error" role="alert">Укажите имя</p>',
    '    </div>',
    '    <div class="ui-field">',
    '      <label class="ui-field__label" for="sf-email">Email <span class="ui-field__req" aria-hidden="true">*</span></label>',
    '      <input class="ui-input" id="sf-email" name="email" type="email" autocomplete="email" placeholder="mark@example.com" required>',
    '      <p class="ui-field__error" role="alert">Проверьте адрес почты</p>',
    '    </div>',
    '  </div>',
    '  <div class="sc-fields">',
    '    <div class="ui-field">',
    '      <label class="ui-field__label" for="sf-plan">Тариф</label>',
    '      <div class="ui-select-wrap"><select class="ui-select" id="sf-plan" name="plan">',
    '        <option value="pro">Про — 39 $/мес</option>',
    '        <option value="start">Старт — 19 $/мес</option>',
    '        <option value="scale">Масштаб — 149 $/мес</option>',
    '      </select></div>',
    '    </div>',
    '    <div class="ui-field">',
    '      <label class="ui-field__label" for="sf-amount">Сумма, $</label>',
    '      <input class="ui-input" id="sf-amount" name="amount" inputmode="numeric" placeholder="500" value="500">',
    '    </div>',
    '  </div>',
    '  <div class="ui-field">',
    '    <label class="ui-field__label" for="sf-note">Комментарий</label>',
    '    <textarea class="ui-textarea" id="sf-note" name="note" rows="2" data-ui-textarea placeholder="Цель накоплений — необязательно"></textarea>',
    '  </div>',
    '  <label class="ui-checkbox">',
    '    <input type="checkbox" name="terms" id="sf-terms" aria-describedby="sf-out">',
    '    <span>Согласен с <a class="ui-link" data-underline href="#/field">условиями сервиса</a></span>',
    '  </label>',
    '  <div class="sc-actions">',
    '    <button type="submit" class="ui-btn" data-variant="primary">Пополнить</button>',
    '    <button type="reset" class="ui-btn" data-variant="ghost">Сбросить</button>',
    '  </div>',
    '  <p class="sc-events" id="sf-out" role="status" aria-live="polite">Заполните поля и нажмите «Пополнить». Форма настоящая: name/value, required, autofill — но без отправки на сервер.</p>',
    '</form>'
  ].join('\n');

  root.innerHTML =
    SC.section('Структура',
      'Поле — это <code>.ui-field</code> с подписью-<code>label</code>, контролом, подсказкой и сообщением об ошибке. При <code>data-state="invalid"</code> на обёртке ошибка показывается, подсказка скрывается, подпись и контрол краснеют. <code>data-state="disabled"</code> приглушает подпись.',
      SC.example('<div class="sc-fields">' + fields + '</div>', fields)) +

    SC.section('В реальной форме',
      'Форма собирает данные нативно через <code>FormData</code>: попробуйте отправить пустой — ошибки появятся у полей и в <code>aria-invalid</code>; заполните и отметьте согласие — выведем объект значений. Поле комментария растёт автоматически, у селекта — кастомный список поверх нативного <code>&lt;select&gt;</code>.',
      SC.example(formHtml, formHtml)) +

    SC.section('Правила', '',
      '<p class="sc-note">Подпись всегда связана с контролом через <code>for/id</code>; подсказка и ошибка — через <code>aria-describedby</code>; ошибка — с <code>role="alert"</code>. Обязательные поля помечайте <code>required</code> и визуальной звёздочкой <code>aria-hidden="true"</code>. Цвет ошибки не единственный её признак: есть текст. Внешних <code>margin</code> у поля нет — интервалы задаёт контейнер.</p>');

  /* ── Интерактив формы ─────────────────────────────────────────────── */
  var form = root.querySelector('#sc-demo-form');
  if (!form) return;
  var out = form.querySelector('#sf-out');
  var name = form.elements.name;
  var email = form.elements.email;
  var terms = form.elements.terms;
  var note = form.elements.note;

  function mark(input, invalid) {
    var field = input.closest('.ui-field');
    if (field) {
      if (invalid) field.setAttribute('data-state', 'invalid');
      else field.removeAttribute('data-state');
    }
    if (invalid) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
  function say(text, tone) {
    out.textContent = text;
    out.style.color = tone === 'error' ? 'var(--ui-danger)' : tone === 'ok' ? 'var(--ui-success)' : '';
  }
  function validateName() {
    var bad = !name.value.trim();
    mark(name, bad);
    return !bad;
  }
  function validateEmail() {
    var bad = !email.value.trim() || !email.checkValidity();
    mark(email, bad);
    return !bad;
  }

  name.addEventListener('input', function () { if (name.getAttribute('aria-invalid') === 'true') validateName(); });
  email.addEventListener('input', function () { if (email.getAttribute('aria-invalid') === 'true') validateEmail(); });
  terms.addEventListener('change', function () {
    if (terms.checked) terms.removeAttribute('aria-invalid');
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    if (!validateName()) ok = false;
    if (!validateEmail()) ok = false;
    if (!terms.checked) {
      terms.setAttribute('aria-invalid', 'true');
      ok = false;
    } else {
      terms.removeAttribute('aria-invalid');
    }
    if (!ok) {
      say('Проверьте выделенные поля или отметьте согласие — форма не отправлена.', 'error');
      var firstBad = form.querySelector('[aria-invalid="true"]');
      if (firstBad) firstBad.focus();
      return;
    }
    var data = {};
    new FormData(form).forEach(function (v, k) { if (k !== 'terms') data[k] = v; });
    say('✓ FormData: ' + JSON.stringify(data) + ' — данные никуда не отправляются.', 'ok');
  });

  form.addEventListener('reset', function () {
    setTimeout(function () {
      form.querySelectorAll('.ui-field[data-state="invalid"]').forEach(function (f) { f.removeAttribute('data-state'); });
      form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
      if (note) note.dispatchEvent(new Event('input', { bubbles: true }));
      say('Форма сброшена.');
    }, 0);
  });
};
