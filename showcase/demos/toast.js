/* showcase · демо «Toast» — всплывающие уведомления */
UIKIT_DEMOS['toast'] = function (root) {
  var triggers =
    '<div class="sc-stack" style="align-items:center;gap:14px">' +
      '<div class="sc-row" style="justify-content:center">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-ui-toast data-tone="success" data-title="Изменения сохранены" data-text="Портфель синхронизирован с сетью.">Успех</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-ui-toast data-tone="info" data-title="Отчёт готов" data-text="PDF можно скачать в разделе «Документы»." data-duration="6000">Инфо</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-ui-toast data-tone="warning" data-title="Истекает подписка" data-text="Тариф «Про» действует ещё 3 дня.">Предупреждение</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-ui-toast data-tone="danger" data-title="Ошибка сети" data-text="Не удалось получить котировки пулов.">Ошибка</button>' +
      '</div>' +
      '<div class="sc-row" style="justify-content:center">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-ui-toast data-tone="neutral" data-title="Черновик сохранён" data-text="Закрывается только вручную (data-duration=&quot;0&quot;)." data-action="Отменить" data-duration="0">С действием · не закрывается</button>' +
        '<button type="button" class="ui-btn" data-variant="primary" data-toast-api="action">API: show() с действием</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-toast-api="danger">API: show() danger</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-toast-api="closeall">closeAll()</button>' +
      '</div>' +
      '<p class="sc-events" data-toast-out role="status" aria-live="polite">События: ui:toast:show / ui:toast:close</p>' +
    '</div>';

  var code = [
    '<!-- Декларативно: кнопка показывает тост по атрибутам -->',
    '<button type="button" class="ui-btn" data-ui-toast data-tone="success"',
    '        data-title="Изменения сохранены" data-text="Портфель синхронизирован.">Сохранить</button>',
    '',
    '<script>',
    '  // Программно — глобальный UIKit.toast',
    '  const toast = UIKit.toast.show({',
    '    tone: "info",',
    '    title: "Отчёт отправлен на почту",',
    '    text: "mark@example.com",',
    '    duration: 6000,',
    '    action: { label: "Отменить", onClick: () => undo() }',
    '  });',
    '  toast.close();              // закрыть досрочно',
    '  UIKit.toast.closeAll();     // закрыть все (или closeAll("danger"))',
    '</script>'
  ].join('\n');

  root.innerHTML =
    SC.section('Тоны и действие',
      'Тосты живут в общем контейнере <code>.ui-toast-region</code> (правый нижний угол; на ширине ≤ 560px — на всю ширину снизу). Тоны: <code>neutral</code> (по умолчанию), <code>info</code>, <code>success</code>, <code>warning</code>, <code>danger</code>. Роль <code>role="status"</code> для вежливых уведомлений и <code>role="alert"</code> для <code>danger</code>. Авто-скрытие через <code>duration</code> (по умолчанию 4200 мс), полоса прогресса и таймер встают на паузу при наведении и фокусе. <code>duration: 0</code> — тост не закрывается сам. Кнопка действия (<code>action</code> / <code>data-action</code>) закрывает тост после нажатия, если не указано <code>keepOpen: true</code>.',
      SC.example(triggers, code, { col: true })) +
    SC.section('API, события и доступность',
      '<p class="sc-note"><code>UIKit.toast.show({ tone, title, text, duration, action }) → { el, close() }</code>; <code>UIKit.toast.closeAll(tone?)</code>. Декларативный триггер: <code>data-ui-toast</code> + <code>data-tone</code>, <code>data-title</code>, <code>data-text</code>, <code>data-duration</code>, <code>data-action</code>; API триггера — <code>UIKit.get(el, "toast").show({...})</code>. События на тосте (всплывают до <code>document</code>): <code>ui:toast:show { tone, title, text }</code> и <code>ui:toast:close { reason, tone }</code>, где <code>reason</code> — <code>timeout</code> · <code>close</code> · <code>action</code> · <code>api</code> · <code>closeall</code>. Контейнер имеет <code>role="region" aria-label="Уведомления"</code>. При <code>prefers-reduced-motion</code> тосты появляются без сдвига, полоса прогресса не анимируется. <b>Не используйте тост для ошибок полей и важных решений</b> — для этого есть <a class="ui-link" href="#/alert">Alert</a>, <a class="ui-link" href="#/confirm">Confirm</a> и <a class="ui-link" href="#/modal">Modal</a>.</p>');

  var out = root.querySelector('[data-toast-out]');
  root.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-toast-api]');
    if (!btn) return;
    var kind = btn.getAttribute('data-toast-api');
    if (kind === 'action') {
      UIKit.toast.show({
        tone: 'info',
        title: 'Отчёт отправлен на почту',
        text: 'mark@example.com',
        duration: 6000,
        action: {
          label: 'Отменить',
          onClick: function () { if (out) out.textContent = 'Нажато действие «Отменить» — отправка отменена.'; }
        }
      });
    } else if (kind === 'danger') {
      UIKit.toast.show({
        tone: 'danger',
        title: 'Не удалось вывести средства',
        text: 'Проверьте адрес кошелька и попробуйте снова.',
        duration: 5000
      });
    } else {
      UIKit.toast.closeAll();
    }
  });
  function onShow(e) {
    if (!out || !e.target.classList || !e.target.classList.contains('ui-toast')) return;
    out.textContent = 'ui:toast:show → ' + JSON.stringify({ tone: e.detail.tone, title: e.detail.title });
  }
  function onClose(e) {
    if (!out || !e.target.classList || !e.target.classList.contains('ui-toast')) return;
    out.textContent = 'ui:toast:close → ' + JSON.stringify(e.detail);
  }
  document.addEventListener('ui:toast:show', onShow);
  document.addEventListener('ui:toast:close', onClose);
  SC.onCleanup(function () {
    document.removeEventListener('ui:toast:show', onShow);
    document.removeEventListener('ui:toast:close', onClose);
  });
};
