/* showcase · демо «Trace» — раскрываемый трейс шагов агента: статусы, инструменты, детали */
UIKIT_DEMOS['trace'] = function (root) {
  function chevron() { return '<span class="ui-trace__chevron" aria-hidden="true">' + SC.icon('arrow-right') + '</span>'; }
  function step(status, title, tool, text, meta, detail) {
    return '<li class="ui-trace__step" data-status="' + status + '">' +
      '<span class="ui-trace__marker" aria-hidden="true"></span>' +
      '<div class="ui-trace__step-body">' +
        '<div class="ui-trace__step-title">' + title + (tool ? ' <span class="ui-trace__tool">' + tool + '</span>' : '') + '</div>' +
        (text ? '<p class="ui-trace__step-text">' + text + '</p>' : '') +
        (meta ? '<span class="ui-trace__step-meta">' + meta + '</span>' : '') +
        (detail || '') +
      '</div>' +
    '</li>';
  }

  var mainTrace =
    '<details class="ui-trace" data-ui-trace data-trace-main open>' +
      '<summary class="ui-trace__summary">' +
        '<span class="ui-trace__title">Сборка маршрута NOVA → USDX</span>' +
        '<span class="ui-trace__meta">4 шага · 4,8 с</span>' +
        chevron() +
      '</summary>' +
      '<ol class="ui-trace__steps">' +
        step('done', 'Поиск пулов', 'search_pools', 'Найдено 4 пула с ликвидностью выше $1 млн.', '1,2 с') +
        step('done', 'Расчёт котировки', 'quote_route', 'Комиссия маршрута 0,05%, сеть 0,02%, проскальзывание 0,3%.', '1,6 с',
          '<details class="ui-trace__detail"><summary>Аргументы вызова</summary><pre>{ "from": "NOVA", "to": "USDX", "amount": 1000 }</pre></details>') +
        step('running', 'Сборка транзакции', 'build_tx', 'Подписание и отправка в сеть…', '3,6 с') +
        step('pending', 'Подтверждение сети', 'wait_receipt', 'Ожидает завершения предыдущего шага.', '—') +
      '</ol>' +
    '</details>';

  var errorTrace =
    '<details class="ui-trace" data-ui-trace data-trace-err>' +
      '<summary class="ui-trace__summary">' +
        '<span class="ui-trace__title">Повторная попытка с уменьшенной суммой</span>' +
        '<span class="ui-trace__meta">2 шага · 1,1 с</span>' +
        chevron() +
      '</summary>' +
      '<ol class="ui-trace__steps">' +
        step('error', 'Проверка лимитов', 'risk_check', 'Лимит на один маршрут превышен на 12% — уменьшите сумму до 880 NOVA.', '0,4 с',
          '<div class="ui-trace__detail">LIMIT_EXCEEDED · max_amount = 880 NOVA</div>') +
        step('done', 'Повтор с суммой 880 NOVA', 'quote_route', 'Котировка получена, лимиты пройдены.', '0,7 с') +
      '</ol>' +
    '</details>';

  var cycleTrace =
    '<details class="ui-trace" data-ui-trace open style="max-width:560px">' +
      '<summary class="ui-trace__summary">' +
        '<span class="ui-trace__title">Живой статус шага</span>' +
        '<span class="ui-trace__meta">data-status</span>' +
        chevron() +
      '</summary>' +
      '<ol class="ui-trace__steps">' +
        '<li class="ui-trace__step" data-status="running" data-trace-cycle-step>' +
          '<span class="ui-trace__marker" aria-hidden="true"></span>' +
          '<div class="ui-trace__step-body">' +
            '<div class="ui-trace__step-title">Загрузка документа <span class="ui-trace__tool">fetch_doc</span></div>' +
            '<p class="ui-trace__step-text">Статус меняется атрибутом <code>data-status</code> — маркер и цвет обновляются только через CSS.</p>' +
            '<span class="ui-trace__step-meta">0,8 с</span>' +
          '</div>' +
        '</li>' +
      '</ol>' +
    '</details>';

  var preview =
    '<div class="sc-stack" style="gap:14px;width:100%;max-width:760px">' +
      mainTrace +
      '<div class="sc-row" style="gap:8px;flex-wrap:wrap;align-items:center">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-trace-toggle-err>Раскрыть пример с ошибкой</button>' +
        '<span class="sc-label">Клик по summary раскрывает трейс; вложенный detail «Аргументы вызова» раскрывается отдельно</span>' +
      '</div>' +
      '<p class="sc-events" data-trace-out role="status" aria-live="polite">details/summary — нативная клавиатура (Enter/Space), состояние open</p>' +
    '</div>';

  var code = [
    '<details class="ui-trace" data-ui-trace open>',
    '  <summary class="ui-trace__summary">',
    '    <span class="ui-trace__title">Сборка маршрута NOVA → USDX</span>',
    '    <span class="ui-trace__meta">4 шага · 4,8 с</span>',
    '    <span class="ui-trace__chevron" aria-hidden="true"><!-- svg → --></span>',
    '  </summary>',
    '  <ol class="ui-trace__steps">',
    '    <li class="ui-trace__step" data-status="done">',
    '      <span class="ui-trace__marker" aria-hidden="true"></span>',
    '      <div class="ui-trace__step-body">',
    '        <div class="ui-trace__step-title">Поиск пулов <span class="ui-trace__tool">search_pools</span></div>',
    '        <p class="ui-trace__step-text">Найдено 4 пула с ликвидностью выше $1 млн.</p>',
    '        <span class="ui-trace__step-meta">1,2 с</span>',
    '        <details class="ui-trace__detail"><summary>Аргументы вызова</summary><pre>…</pre></details>',
    '      </div>',
    '    </li>',
    '    <li class="ui-trace__step" data-status="running">…</li>',
    '    <li class="ui-trace__step" data-status="pending">…</li>',
    '    <li class="ui-trace__step" data-status="error">…</li>',
    '  </ol>',
    '</details>'
  ].join('\n');

  var statuses =
    '<div class="sc-stack" style="gap:14px;width:100%;max-width:760px">' +
      errorTrace +
      cycleTrace +
      '<div class="sc-row" style="gap:8px;flex-wrap:wrap;align-items:center">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-trace-cycle>Следующий статус шага</button>' +
        '<span class="sc-label">pending → running → done → error → pending: маркеры рисуются CSS без иконок в разметке</span>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Трейс шагов агента: статусы и вложенные детали',
      'CSS-only компонент на нативном <code>&lt;details class="ui-trace" data-ui-trace&gt;</code>. В <code>summary.ui-trace__summary</code> — заголовок (<code>__title</code>), метаданные (<code>__meta</code>, например число шагов и время) и шеврон (<code>__chevron</code> со svg-стрелкой; поворачивается при <code>open</code>). Шаги — <code>&lt;ol class="ui-trace__steps"&gt;</code> с элементами <code>.ui-trace__step[data-status="pending|running|done|error"]</code>: маркер слева (точка, вращающееся кольцо, галочка или крестик — рисуются псевдоэлементами, иконки в разметке не нужны), заголовок (<code>__step-title</code>) с чипом инструмента (<code>__tool</code>), описание (<code>__step-text</code>), время (<code>__step-meta</code>) и вложенный детальный блок (<code>__detail</code> — обычный <code>div</code> или <code>&lt;details&gt;</code> с <code>&lt;pre&gt;</code>). Между шагами проводится вертикальная линия, у выполненных — зеленоватая; у шага с ошибкой заголовок и маркер красные. Вся логика раскрытия — нативная: <code>Enter/Space</code>, состояние <code>open</code>, без JS.',
      SC.example(preview, code, { col: true })) +
    SC.section('Все статусы и живое переключение',
      'Статусы шага: <code>pending</code> — приглушённая точка, <code>running</code> — акцентное кольцо с вращением (отключается при <code>prefers-reduced-motion</code>), <code>done</code> — галочка в <code>--ui-success-soft</code>, <code>error</code> — крестик в <code>--ui-danger-soft</code> и красный заголовок. Меняйте <code>data-status</code> по мере выполнения шагов — перерисовка не требуется. Вложенный <code>&lt;details class="ui-trace__detail"&gt;</code> получает собственный маркер-шеврон и моноширинный блок кода с переносами; обычный <code>div.ui-trace__detail</code> выглядит как статичный детальный блок. В RTL шевроны зеркалируются, линия и отступы логические.',
      SC.example(statuses, '<li class="ui-trace__step" data-status="running">\n  <span class="ui-trace__marker" aria-hidden="true"></span>\n  <div class="ui-trace__step-body">…</div>\n</li>', { col: true })) +
    SC.section('Когда использовать',
      '<p class="sc-note"><b>Trace</b> — для прозрачности работы агента: какие инструменты вызывались, с какими аргументами, сколько занял каждый шаг и где произошла ошибка. В ленте чата вставляйте трейс в <code>.ui-message__attachments</code> (см. <a class="ui-link" href="#/message-scroller">MessageScroller</a>). Для одной раскрывающейся секции общего назначения используйте <a class="ui-link" href="#/collapsible">Collapsible</a>, для аккордеона из нескольких — <a class="ui-link" href="#/accordion">Accordion</a>. <b>Доступность:</b> <code>details/summary</code> даёт нативное состояние раскрытия и клавиатуру; <code>summary</code> имеет <code>min-height: 48px</code> и видимый <code>:focus-visible</code>; маркеры декоративные (<code>aria-hidden="true"</code>), статус читается из текста и атрибута; <code>&lt;ol&gt;</code> сообщает позицию шага.</p>');

  var errEl = root.querySelector('[data-trace-err]');
  var stepEl = root.querySelector('[data-trace-cycle-step]');
  var out = root.querySelector('[data-trace-out]');
  var statusesCycle = ['pending', 'running', 'done', 'error'];

  root.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-trace-toggle-err]') && errEl) {
      errEl.open = !errEl.open;
      if (out) out.textContent = 'ui-trace (ошибка) → open: ' + errEl.open;
      return;
    }
    if (t.closest('[data-trace-cycle]') && stepEl) {
      var cur = stepEl.getAttribute('data-status') || 'pending';
      var next = statusesCycle[(statusesCycle.indexOf(cur) + 1) % statusesCycle.length];
      stepEl.setAttribute('data-status', next);
      if (out) out.textContent = 'Шаг трейса → data-status="' + next + '"';
    }
  });
  root.addEventListener('toggle', function (e) {
    var d = e.target;
    if (d && d.matches && d.matches('details.ui-trace') && out) {
      var title = d.querySelector('.ui-trace__title');
      out.textContent = 'details.ui-trace «' + (title ? title.textContent : '') + '» → open: ' + d.open;
    }
  }, true);
};
