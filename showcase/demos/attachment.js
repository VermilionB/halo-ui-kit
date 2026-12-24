/* showcase · демо «Attachment» — карточка вложения: ready / uploading / error, компактный размер */
UIKIT_DEMOS['attachment'] = function (root) {
  function attachment(opts) {
    var state = opts.state || 'ready';
    var progress = opts.progress;
    var icon = opts.icon || 'copy';
    var removeHidden = opts.noRemove ? ' hidden' : '';
    return '<div class="ui-attachment"' + (state !== 'ready' ? ' data-state="' + state + '"' : '') + (opts.size ? ' data-size="' + opts.size + '"' : '') +
      (progress !== undefined ? ' style="--ui-attachment-progress: ' + progress + '"' : '') + '>' +
      '<span class="ui-attachment__icon" aria-hidden="true">' + SC.icon(icon) + '</span>' +
      '<span class="ui-attachment__body">' +
        '<span class="ui-attachment__name">' + opts.name + '</span>' +
        '<span class="ui-attachment__meta">' + opts.meta + '</span>' +
        (opts.status ? '<span class="ui-attachment__status">' + opts.status + '</span>' : '') +
        (state === 'uploading'
          ? '<span class="ui-attachment__progress" role="progressbar" aria-label="Загрузка ' + opts.name + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + (progress || 0) + '"><span class="ui-attachment__progress-bar"></span></span>'
          : '') +
      '</span>' +
      '<button type="button" class="ui-attachment__remove" aria-label="Удалить ' + opts.name + '"' + removeHidden + '>' + SC.icon('x') + '</button>' +
    '</div>';
  }

  var ready =
    '<div class="sc-row" style="gap:10px;flex-wrap:wrap;width:100%;max-width:760px">' +
      attachment({ name: 'report-q4.pdf', meta: 'PDF · 2,4 МБ', icon: 'copy' }) +
      attachment({ name: 'chart-apy.png', meta: 'PNG · 860 КБ · 1440×900', icon: 'chart' }) +
      attachment({ name: 'archive-2026.zip', meta: 'ZIP · 18,2 МБ', icon: 'lock' }) +
      attachment({ name: 'readonly.csv', meta: 'CSV · 48 КБ', icon: 'chart', noRemove: true }) +
    '</div>';

  var states =
    '<div class="sc-stack" style="gap:10px;width:100%;max-width:460px">' +
      attachment({ state: 'uploading', name: 'route-quote.json', meta: 'JSON · 1,8 КБ', status: 'Загрузка 64%…', progress: 64, icon: 'upload' }) +
      attachment({ state: 'uploading', name: 'screenshot-2026-12-23.png', meta: 'PNG · 4,1 МБ', status: 'Обработка…', progress: 28, icon: 'chart' }) +
      attachment({ state: 'error', name: 'video-demo.mp4', meta: 'MP4 · 48 МБ · лимит 25 МБ', status: 'Не удалось загрузить — превышен размер', icon: 'alert' }) +
    '</div>';

  var compact =
    '<div class="sc-stack" style="gap:8px;width:100%;max-width:520px">' +
      '<div class="ui-message" data-role="assistant">' +
        '<span class="ui-message__avatar" aria-hidden="true">AI</span>' +
        '<div class="ui-message__main">' +
          '<header class="ui-message__head"><span class="ui-message__name">Ассистент</span><time class="ui-message__time" datetime="12:12">12:12</time></header>' +
          '<div class="ui-message__bubble"><div class="ui-message__text">Договор и выписка во вложении:</div>' +
            '<div class="ui-message__attachments">' +
              attachment({ size: 'sm', name: 'agreement.pdf', meta: 'PDF · 640 КБ', icon: 'copy' }) +
              attachment({ size: 'sm', state: 'uploading', name: 'statement.pdf', meta: 'PDF · 1,2 МБ', status: 'Загрузка 35%…', progress: 35, icon: 'upload' }) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<p class="sc-events" data-att-out role="status" aria-live="polite">Нажмите × у вложения — демо покажет, что кнопка удаления настоящая и доступна с клавиатуры</p>' +
    '</div>';

  var code = [
    '<div class="ui-attachment" data-state="uploading" style="--ui-attachment-progress: 64">',
    '  <span class="ui-attachment__icon" aria-hidden="true"><!-- svg --></span>',
    '  <span class="ui-attachment__body">',
    '    <span class="ui-attachment__name">route-quote.json</span>',
    '    <span class="ui-attachment__meta">JSON · 1,8 КБ</span>',
    '    <span class="ui-attachment__status">Загрузка 64%…</span>',
    '    <span class="ui-attachment__progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="64">',
    '      <span class="ui-attachment__progress-bar"></span>',
    '    </span>',
    '  </span>',
    '  <button type="button" class="ui-attachment__remove" aria-label="Удалить route-quote.json">',
    '    <!-- svg × -->',
    '  </button>',
    '</div>'
  ].join('\n');

  root.innerHTML =
    SC.section('Карточка вложения: ready, uploading, error',
      'CSS-only компонент <code>.ui-attachment</code>: иконка типа файла, имя (<code>__name</code>), метаданные (<code>__meta</code>), опциональный статус (<code>__status</code>) и кнопка удаления (<code>__remove</code>). Состояние задаёт <code>data-state="ready|uploading|error"</code> (по умолчанию ready): у <code>uploading</code> видна полоса прогресса <code>__progress</code> (ширина — <code>--ui-attachment-progress: 0–100</code>), акцентная рамка и пульсация иконки; у <code>error</code> — красная рамка, имя и статус, иконка в <code>--ui-danger-soft</code>. Кнопка удаления — настоящий <code>&lt;button type="button"&gt;</code> с <code>aria-label</code> (скройте её атрибутом <code>hidden</code>, если вложение только для чтения). Длинные имена обрезаются многоточием и не ломают раскладку; все отступы логические — в RTL карточка зеркалируется.',
      SC.example(ready, code, { col: true })) +
    SC.section('Загрузка и ошибка',
      'Для загрузки укажите <code>data-state="uploading"</code> и процент в <code>--ui-attachment-progress</code>; обновляйте значение и <code>aria-valuenow</code> у <code>role="progressbar"</code> по мере загрузки. Ошибка — <code>data-state="error"</code> с понятной причиной в <code>__status</code> (лимит размера, сеть, формат). Полоса прогресса растёт от inline-start, поэтому одинаково ведёт себя в LTR и RTL; при <code>prefers-reduced-motion</code> пульсация и transition отключаются.',
      SC.example(states, '<div class="ui-attachment" data-state="uploading" style="--ui-attachment-progress: 64">…</div>', { col: true })) +
    SC.section('Компактный размер в сообщении',
      '<code>data-size="sm"</code> уменьшает иконку до 28px, отступы и шрифт — вариант для лент чата: вставляйте вложения в <code>.ui-message__attachments</code> (flex-wrap, gap 8px). В демо выше показан <a class="ui-link" href="#/message">Message</a> с компактными вложениями, одно из которых загружается. На coarse-указателях кнопка удаления увеличивается до 44px (<code>--ui-tap-min</code>); фокус видим с клавиатуры.',
      SC.example(compact, '<div class="ui-message__attachments">\n  <div class="ui-attachment" data-size="sm">…</div>\n</div>', { col: true }));

  var out = root.querySelector('[data-att-out]');
  root.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('.ui-attachment__remove') : null;
    if (!btn || !out) return;
    var card = btn.closest('.ui-attachment');
    var name = card ? (card.querySelector('.ui-attachment__name') || {}).textContent : '';
    out.textContent = 'ui-attachment__remove → «Удалить ' + (name || 'файл') + '» (в приложении: удалить узел и вызвать API загрузки)';
  });
};
