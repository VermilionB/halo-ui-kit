/* showcase · демо «Input» */
UIKIT_DEMOS['input'] = function (root) {
  var sizes = [
    '<input class="ui-input" data-size="sm" placeholder="sm · 36px" aria-label="Малый размер">',
    '<input class="ui-input" placeholder="md · 44px (по умолчанию)" aria-label="Средний размер">',
    '<input class="ui-input" data-size="lg" placeholder="lg · 52px" aria-label="Большой размер">'
  ].join('\n');

  var withIcons = [
    '<div class="ui-input-wrap" style="max-width:360px">',
    '  <span class="ui-input-wrap__icon" aria-hidden="true">' + SC.icon('search') + '</span>',
    '  <input class="ui-input" type="search" placeholder="Поиск по пулам и токенам" aria-label="Поиск">',
    '</div>',
    '',
    '<div class="ui-input-wrap" data-size="sm" style="max-width:300px">',
    '  <span class="ui-input-wrap__icon" aria-hidden="true">' + SC.icon('mail') + '</span>',
    '  <input class="ui-input" data-size="sm" type="email" placeholder="you@example.com" aria-label="Email">',
    '</div>'
  ].join('\n');

  var states = [
    '<input class="ui-input" placeholder="Обычное поле" aria-label="Обычное">',
    '<input class="ui-input" value="0x7a…f3" readonly aria-label="Только чтение">',
    '<input class="ui-input" value="mark@example" aria-invalid="true" aria-label="С ошибкой">',
    '<input class="ui-input" value="Недоступно" disabled aria-label="Недоступное">'
  ].join('\n');

  var types = [
    '<input class="ui-input" type="email" autocomplete="email" placeholder="Email" aria-label="Email">',
    '<input class="ui-input" type="password" autocomplete="current-password" value="correct-horse" aria-label="Пароль">',
    '<input class="ui-input" type="number" min="0" step="10" value="500" placeholder="Сумма" aria-label="Сумма">',
    '<input class="ui-input" inputmode="numeric" placeholder="0x…" aria-label="Адрес кошелька">'
  ].join('\n');

  var subscribe =
    '<form class="sc-stack" data-demo-sub novalidate style="max-width:480px">' +
      '<div class="sc-row" style="flex-wrap:nowrap;gap:8px">' +
        '<div class="ui-input-wrap" style="flex:1;min-width:0">' +
          '<span class="ui-input-wrap__icon" aria-hidden="true">' + SC.icon('mail') + '</span>' +
          '<input class="ui-input" type="email" name="email" autocomplete="email" placeholder="you@example.com" aria-label="Email для отчётов" required>' +
        '</div>' +
        '<button type="submit" class="ui-btn" data-variant="primary">Подписаться</button>' +
      '</div>' +
      '<p class="sc-events" data-sub-out role="status" aria-live="polite">Еженедельный отчёт Halo: введите email и нажмите «Подписаться».</p>' +
    '</form>';

  root.innerHTML =
    SC.section('Размеры',
      'Нативный <code>&lt;input class="ui-input"&gt;</code>: высота 36 / 44 / 52px, фоновая поверхность, hairline-рамка, радиус 16px (12px у <code>sm</code>). Ширина — 100% контейнера.',
      SC.example(sizes, sizes)) +

    SC.section('С иконкой',
      'Обёртка <code>.ui-input-wrap</code> с иконкой слева: поле получает отступ под иконку, при фокусе иконка подсвечивается акцентом. Внутри — обычный <code>svg.ui-icon</code>.',
      SC.example(withIcons, withIcons)) +

    SC.section('Состояния',
      'Обычное, только для чтения (<code>readonly</code>), с ошибкой (<code>aria-invalid="true"</code>) и недоступное (<code>disabled</code>). Autofill сохраняет материал поля в обеих темах.',
      SC.example(states, states)) +

    SC.section('Типы и автозаполнение',
      'Работают все нативные типы; для браузерного автозаполнения используйте <code>autocomplete="email"</code>, <code>autocomplete="current-password"</code> и т.д.',
      SC.example(types, types)) +

    SC.section('В реальном интерфейсе',
      'Строка подписки: поле с иконкой и кнопка в одну строку. Форма проверяет email нативно и показывает статус в <code>aria-live</code>.',
      SC.example(subscribe, subscribe)) +

    SC.section('Разметка', '',
      SC.example('', '<input class="ui-input" type="email" name="email" placeholder="you@example.com" autocomplete="email">\n\n<div class="ui-input-wrap">\n  <span class="ui-input-wrap__icon" aria-hidden="true"><svg class="ui-icon">…</svg></span>\n  <input class="ui-input" type="search" aria-label="Поиск">\n</div>'));

  /* ── Интерактив подписки ──────────────────────────────────────────── */
  root.querySelectorAll('[data-demo-sub]').forEach(function (form) {
    var input = form.elements.email;
    var out = form.querySelector('[data-sub-out]');
    input.addEventListener('input', function () {
      if (input.getAttribute('aria-invalid') === 'true' && input.checkValidity()) input.removeAttribute('aria-invalid');
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!input.value.trim() || !input.checkValidity()) {
        input.setAttribute('aria-invalid', 'true');
        out.textContent = 'Проверьте адрес почты — похоже, в нём опечатка.';
        out.style.color = 'var(--ui-danger)';
        input.focus();
        return;
      }
      out.textContent = '✓ Готово: еженедельный отчёт будет приходить на ' + input.value.trim() + '.';
      out.style.color = 'var(--ui-success)';
    });
  });
};
