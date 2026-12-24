/* showcase · демо «Toggle» — кнопка с двумя состояниями */
UIKIT_DEMOS['toggle'] = function (root) {
  var preview =
    '<div class="sc-stack" style="align-items:center;gap:14px;width:100%">' +
      '<div class="sc-row" style="justify-content:center;gap:10px;flex-wrap:wrap">' +
        '<button type="button" class="ui-toggle" data-ui-toggle data-toggle-main aria-pressed="false">' + SC.icon('heart') + ' В избранное</button>' +
        '<button type="button" class="ui-toggle" data-ui-toggle data-variant="outline" aria-pressed="true">' + SC.icon('eye') + ' Показывать нули</button>' +
        '<button type="button" class="ui-toggle" data-ui-toggle data-variant="ghost" aria-pressed="false">' + SC.icon('bell') + ' Уведомления</button>' +
      '</div>' +
      '<p class="sc-events" data-toggle-out role="status" aria-live="polite">Нажмите — aria-pressed переключится, событие уйдёт в лог</p>' +
    '</div>';

  var code = [
    '<button type="button" class="ui-toggle" data-ui-toggle aria-pressed="false">',
    '  <svg class="ui-icon" …>…</svg> В избранное',
    '</button>',
    '',
    '<button type="button" class="ui-toggle" data-ui-toggle data-variant="outline" aria-pressed="true">',
    '  Показывать нули',
    '</button>',
    '',
    '<script>',
    '  const t = UIKit.get(el, "toggle");',
    '  t.toggle();  // или t.set(true, { silent: true })',
    '  el.addEventListener("ui:toggle:change", (e) => console.log(e.detail.pressed));',
    '</script>'
  ].join('\n');

  var variants =
    '<div class="sc-stack" style="gap:16px;width:100%;max-width:620px">' +
      '<div class="sc-row" style="gap:10px;align-items:center;flex-wrap:wrap">' +
        '<span class="sc-label" style="width:92px">default</span>' +
        '<button type="button" class="ui-toggle" data-ui-toggle aria-pressed="false">Выкл</button>' +
        '<button type="button" class="ui-toggle" data-ui-toggle aria-pressed="true">Вкл</button>' +
        '<button type="button" class="ui-toggle" data-ui-toggle aria-pressed="false" disabled>Disabled</button>' +
      '</div>' +
      '<div class="sc-row" style="gap:10px;align-items:center;flex-wrap:wrap">' +
        '<span class="sc-label" style="width:92px">outline</span>' +
        '<button type="button" class="ui-toggle" data-ui-toggle data-variant="outline" aria-pressed="false">Выкл</button>' +
        '<button type="button" class="ui-toggle" data-ui-toggle data-variant="outline" aria-pressed="true">Вкл</button>' +
      '</div>' +
      '<div class="sc-row" style="gap:10px;align-items:center;flex-wrap:wrap">' +
        '<span class="sc-label" style="width:92px">ghost</span>' +
        '<button type="button" class="ui-toggle" data-ui-toggle data-variant="ghost" aria-pressed="false">Выкл</button>' +
        '<button type="button" class="ui-toggle" data-ui-toggle data-variant="ghost" aria-pressed="true">Вкл</button>' +
      '</div>' +
      '<div class="sc-row" style="gap:10px;align-items:center;flex-wrap:wrap">' +
        '<span class="sc-label" style="width:92px">размеры</span>' +
        '<button type="button" class="ui-toggle" data-ui-toggle data-size="sm" aria-pressed="false">sm · 36</button>' +
        '<button type="button" class="ui-toggle" data-ui-toggle aria-pressed="true">md · 44</button>' +
        '<button type="button" class="ui-toggle" data-ui-toggle data-size="lg" aria-pressed="false">lg · 52</button>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Двухсостояние: aria-pressed + событие',
      'Toggle — настоящая кнопка <code>&lt;button type="button" class="ui-toggle" data-ui-toggle aria-pressed="false"&gt;</code>. JS меняет <code>aria-pressed</code> по клику, синхронизирует класс <code>is-pressed</code> и отправляет событие <code>ui:toggle:change { pressed, previous }</code>. Нажатое состояние — акцентная заливка с glow; для <code>outline</code> и <code>ghost</code> — мягкая акцентная подложка, чтобы не перегружать интерфейс. Начальное состояние можно задать в <code>aria-pressed</code> (или сахаром <code>data-pressed</code>); <code>disabled</code> блокирует переключение. API: <code>UIKit.get(el, "toggle") → { pressed, set(v, { silent }), toggle(), refresh() }</code>.',
      SC.example(preview, code, { col: true })) +
    SC.section('Варианты, размеры и состояния',
      'Варианты: <code>default</code> (по умолчанию) · <code>outline</code> · <code>ghost</code>. Размеры: <code>data-size="sm|md|lg"</code> (36 / 44 / 52px), <code>data-block</code> — на всю ширину. Иконка — <code>&lt;svg class="ui-icon"&gt;</code>, подпись идёт текстом кнопки. Фокус видим с клавиатуры, <code>Enter/Space</code> работают нативно, <code>prefers-reduced-motion</code> убирает transition.',
      SC.example(variants, '<button class="ui-toggle" data-ui-toggle data-variant="outline" aria-pressed="false">…</button>', { col: true })) +
    SC.section('Когда использовать',
      '<p class="sc-note"><b>Toggle</b> — для независимого действия «вкл/выкл» с мгновенным эффектом (показать нули, закрепить, включить режим). Для выбора одного значения из 2–5 используйте <a class="ui-link" href="#/segmented">Segmented</a> или <a class="ui-link" href="#/toggle-group">ToggleGroup</a>; для сохранения настройки в форме — <a class="ui-link" href="#/switch">Switch</a> (чекбокс с ролью <code>switch</code>).</p>');

  var out = root.querySelector('[data-toggle-out]');
  root.addEventListener('ui:toggle:change', function (e) {
    if (out) out.textContent = 'ui:toggle:change → pressed: ' + e.detail.pressed + ' (previous: ' + e.detail.previous + ')';
  });
};
