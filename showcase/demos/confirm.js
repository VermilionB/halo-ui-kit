/* showcase · демо «Confirm» — диалог подтверждения */
UIKIT_DEMOS['confirm'] = function (root) {
  var preview =
    '<div class="sc-stack" style="align-items:center;gap:14px">' +
      '<div class="sc-row" style="justify-content:center">' +
        '<button type="button" class="ui-btn" data-variant="danger" data-ui-confirm data-confirm-main data-confirm-title="Удалить маршрут?" data-confirm-text="Маршрут NOVA → USDX и его настройки будут удалены. Действие нельзя отменить." data-confirm-ok="Удалить" data-confirm-cancel="Оставить" data-confirm-tone="danger">Удалить маршрут</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-ui-confirm data-confirm-main data-confirm-title="Опубликовать отчёт?" data-confirm-text="Отчёт станет доступен всем участникам команды." data-confirm-ok="Опубликовать">Опубликовать отчёт</button>' +
        '<button type="button" class="ui-btn" data-variant="primary" data-confirm-api>API: UIKit.confirm()</button>' +
      '</div>' +
      '<p class="sc-events" data-confirm-out role="status" aria-live="polite">Результат появится здесь: accept / cancel или true / false.</p>' +
    '</div>';

  var code = [
    '<!-- Декларативно: кнопка открывает Confirm по атрибутам -->',
    '<button type="button" class="ui-btn" data-variant="danger"',
    '        data-ui-confirm data-confirm-title="Удалить маршрут?"',
    '        data-confirm-text="Действие нельзя отменить."',
    '        data-confirm-ok="Удалить" data-confirm-cancel="Оставить"',
    '        data-confirm-tone="danger">Удалить маршрут</button>',
    '',
    '<script>',
    '  btn.addEventListener("ui:confirm:accept", () => deleteRoute());',
    '',
    '  // Программно — Promise<boolean>; фокус по умолчанию на «Отмене»',
    '  const ok = await UIKit.confirm({',
    '    title: "Выйти из аккаунта?",',
    '    text: "Несохранённые изменения будут потеряны.",',
    '    confirmLabel: "Выйти", cancelLabel: "Остаться"',
    '  });',
    '</script>'
  ].join('\n');

  root.innerHTML =
    SC.section('Подтверждение действия',
      'Confirm — тонкая обёртка над <a class="ui-link" href="#/modal">Modal</a>: диалог <code>role="alertdialog"</code> с заголовком (<code>data-confirm-title</code>), текстом (<code>data-confirm-text</code>), кнопками «Отмена» / «Подтвердить» и тоном подтверждающей кнопки (<code>data-confirm-tone="danger"</code> — красная для удаления). Фокус по умолчанию — на «Отмене» (безопасное действие); <code>Esc</code> и клик по фону считаются отменой. Закрытие по «Отмене»/фону/<code>Esc</code> возвращает <code>false</code>, по подтверждению — <code>true</code>.',
      SC.example(preview, code, { col: true })) +
    SC.section('API и события',
      '<p class="sc-note"><code>UIKit.confirm({ title, text, confirmLabel, cancelLabel, tone }) → Promise&lt;boolean&gt;</code>. Декларативный триггер: <code>[data-ui-confirm]</code> + <code>data-confirm-title</code>, <code>data-confirm-text</code>, <code>data-confirm-ok</code>, <code>data-confirm-cancel</code>, <code>data-confirm-tone</code>; API триггера — <code>UIKit.get(el, "confirm") → { open(), ask(opts) }</code>. События на триггере: <code>ui:confirm:accept {}</code> и <code>ui:confirm:cancel {}</code>. Для опасных действий используйте <code>tone: "danger"</code> и глагол в подписи кнопки («Удалить», а не «ОК»).</p>');

  var out = root.querySelector('[data-confirm-out]');
  root.addEventListener('ui:confirm:accept', function (e) {
    if (!out || !e.target.hasAttribute('data-confirm-main')) return;
    out.textContent = 'ui:confirm:accept → «' + e.target.textContent.trim() + '» подтверждено';
  });
  root.addEventListener('ui:confirm:cancel', function (e) {
    if (!out || !e.target.hasAttribute('data-confirm-main')) return;
    out.textContent = 'ui:confirm:cancel → «' + e.target.textContent.trim() + '» отменено';
  });
  root.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-confirm-api]');
    if (!btn) return;
    UIKit.confirm({
      title: 'Выйти из аккаунта?',
      text: 'Несохранённые изменения портфеля будут потеряны.',
      confirmLabel: 'Выйти',
      cancelLabel: 'Остаться'
    }).then(function (ok) {
      if (out) out.textContent = 'UIKit.confirm() → ' + ok;
    });
  });
};
