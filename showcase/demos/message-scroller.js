/* showcase · демо «MessageScroller» — лента AI-чата с автопрокруткой, кнопкой «К новым сообщениям» и композицией Message/Attachment/CodeBlock/Trace */
UIKIT_DEMOS['message-scroller'] = function (root) {
  function msg(role, html, opts) {
    opts = opts || {};
    var isUser = role === 'user';
    var isSystem = role === 'system';
    var avatar = isUser
      ? '<span class="ui-message__avatar" aria-hidden="true">' + SC.icon('user') + '</span>'
      : '<span class="ui-message__avatar" aria-hidden="true">AI</span>';
    return '<article class="ui-message" data-role="' + role + '"' + (opts.continued ? ' data-continued' : '') + (opts.streaming ? ' data-streaming' : '') + (opts.plain ? ' data-variant="plain"' : '') + '>' +
      (isSystem ? '' : avatar) +
      '<div class="ui-message__main">' +
        (isSystem ? '' : '<header class="ui-message__head"><span class="ui-message__name">' + (isUser ? 'Вы' : 'Ассистент') + '</span><time class="ui-message__time" datetime="' + (opts.time || '12:04') + '">' + (opts.time || '12:04') + '</time></header>') +
        '<div class="ui-message__bubble">' + html + '</div>' +
      '</div>' +
    '</article>';
  }

  var traceHtml =
    '<details class="ui-trace" data-ui-trace open>' +
      '<summary class="ui-trace__summary">' +
        '<span class="ui-trace__title">Проверка маршрута</span>' +
        '<span class="ui-trace__meta">3 шага · 4,2 с</span>' +
        '<span class="ui-trace__chevron" aria-hidden="true">' + SC.icon('arrow-right') + '</span>' +
      '</summary>' +
      '<ol class="ui-trace__steps">' +
        '<li class="ui-trace__step" data-status="done">' +
          '<span class="ui-trace__marker" aria-hidden="true"></span>' +
          '<div class="ui-trace__step-body">' +
            '<div class="ui-trace__step-title">Поиск пулов <span class="ui-trace__tool">search_pools</span></div>' +
            '<p class="ui-trace__step-text">Найдено 4 пула с ликвидностью выше $1 млн.</p>' +
            '<span class="ui-trace__step-meta">1,2 с</span>' +
          '</div>' +
        '</li>' +
        '<li class="ui-trace__step" data-status="done">' +
          '<span class="ui-trace__marker" aria-hidden="true"></span>' +
          '<div class="ui-trace__step-body">' +
            '<div class="ui-trace__step-title">Расчёт котировки <span class="ui-trace__tool">quote_route</span></div>' +
            '<p class="ui-trace__step-text">Комиссия маршрута 0,05%, сеть 0,02%, проскальзывание 0,3%.</p>' +
            '<span class="ui-trace__step-meta">1,6 с</span>' +
            '<details class="ui-trace__detail"><summary>Аргументы вызова</summary><pre>{ "from": "NOVA", "to": "USDX", "amount": 1000 }</pre></details>' +
          '</div>' +
        '</li>' +
        '<li class="ui-trace__step" data-status="done">' +
          '<span class="ui-trace__marker" aria-hidden="true"></span>' +
          '<div class="ui-trace__step-body">' +
            '<div class="ui-trace__step-title">Сборка транзакции <span class="ui-trace__tool">build_tx</span></div>' +
            '<p class="ui-trace__step-text">Транзакция подписана и готова к отправке.</p>' +
            '<span class="ui-trace__step-meta">1,4 с</span>' +
          '</div>' +
        '</li>' +
      '</ol>' +
    '</details>';

  var codeHtml =
    '<div class="ui-code" data-ui-code-block data-language="JS" data-title="Отправка сообщения в чат" data-line-numbers="true"><pre><code>' + SC.esc([
      'const scroller = UIKit.get(el, "message-scroller");',
      'scroller.scrollToBottom({ smooth: true });',
      'el.addEventListener("ui:message-scroller:atbottom", (e) => {',
      '  console.log("at bottom:", e.detail.atBottom);',
      '});'
    ].join('\n')) + '</code></pre></div>';

  var attachHtml =
    '<div class="ui-attachment" data-size="sm">' +
      '<span class="ui-attachment__icon" aria-hidden="true">' + SC.icon('chart') + '</span>' +
      '<span class="ui-attachment__body">' +
        '<span class="ui-attachment__name">route-quote.json</span>' +
        '<span class="ui-attachment__meta">JSON · 1,8 КБ</span>' +
      '</span>' +
      '<button type="button" class="ui-attachment__remove" aria-label="Удалить вложение route-quote.json">' + SC.icon('x') + '</button>' +
    '</div>';

  var initial =
    msg('user', '<div class="ui-message__text">Собери маршрут для 1 000 NOVA → USDX и проверь комиссии</div>', { time: '12:03' }) +
    msg('assistant', '<div class="ui-message__text">Проверил три пула. Лучший маршрут — через <b>Nova</b>: комиссия 0,05%, сеть 0,02%. Вот шаги проверки:</div>' +
      '<div class="ui-message__attachments">' + traceHtml + '</div>', { time: '12:04' }) +
    msg('user', '<div class="ui-message__text">Покажи, как подключить SDK</div>', { time: '12:05' }) +
    msg('assistant', '<div class="ui-message__text">Минимальный пример и котировка во вложении:</div>' +
      '<div class="ui-message__attachments">' + codeHtml + attachHtml + '</div>', { time: '12:05' }) +
    msg('assistant', '<div class="ui-message__text">Если нужно, пришлю полный пример с обработкой ошибок и повторами.</div>', { time: '12:05', continued: true }) +
    msg('user', '<div class="ui-message__text">Отлично, спасибо! Пришли ещё пример с телефоном.</div>', { time: '12:06' });

  var preview =
    '<div class="sc-stack" style="gap:12px;width:100%;max-width:780px">' +
      '<div class="ui-message-scroller" data-ui-message-scroller data-ms-main style="--ui-scroller-h: 480px">' +
        '<div class="ui-message-scroller__viewport" data-scroller-viewport>' +
          '<div class="ui-message-scroller__content" data-scroller-content role="log" aria-live="polite" aria-label="Диалог с ассистентом">' +
            initial +
          '</div>' +
        '</div>' +
      '</div>' +
      '<form class="sc-row" data-ms-form style="gap:8px;align-items:center;flex-wrap:wrap" autocomplete="off">' +
        '<input type="text" class="ui-input" data-ms-input placeholder="Напишите сообщение…" aria-label="Текст сообщения" style="flex:1 1 220px" maxlength="240">' +
        '<button type="submit" class="ui-btn" data-variant="primary" data-ms-send>Отправить</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-ms-reply>Ответ ассистента</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-ms-top>Прокрутить вверх</button>' +
      '</form>' +
      '<p class="sc-events" data-ms-out role="status" aria-live="polite">Лента у низа — новые сообщения удерживают прокрутку внизу</p>' +
    '</div>';

  var code = [
    '<div class="ui-message-scroller" data-ui-message-scroller style="--ui-scroller-h: 480px">',
    '  <div class="ui-message-scroller__viewport" data-scroller-viewport>',
    '    <div class="ui-message-scroller__content" data-scroller-content role="log" aria-live="polite">',
    '      <div class="ui-message-group">…Message / Attachment / CodeBlock / Trace…</div>',
    '    </div>',
    '  </div>',
    '</div>',
    '',
    '<script>',
    '  const scroller = UIKit.get(el, "message-scroller");',
    '  // content.appendChild(newMessage) — если пользователь внизу (following), лента сама доскроллится;',
    '  // если он читает выше, появится кнопка «К новым сообщениям».',
    '  scroller.scrollToBottom({ smooth: true });',
    '  scroller.scrollTo(targetEl);',
    '  el.addEventListener("ui:message-scroller:atbottom", (e) => console.log(e.detail.atBottom));',
    '</script>'
  ].join('\n');

  root.innerHTML =
    SC.section('Лента сообщений: автопрокрутка и «К новым сообщениям»',
      'Компонент <code>.ui-message-scroller[data-ui-message-scroller]</code> — прокручиваемый viewport с лентой <code>__content</code> (<code>role="log" aria-live="polite"</code>). Пока пользователь у нижнего края (<code>data-at-bottom="true"</code>, допуск <code>data-threshold="48"</code>), новые узлы и стриминг текста удерживают ленту внизу: <code>MutationObserver</code> и <code>ResizeObserver</code> вызывают доскролл в ближайшем кадре. Как только пользователь прокрутил вверх, следование прекращается и JS показывает кнопку <code>.ui-message-scroller__jump[data-scroller-jump]</code> («К новым сообщениям», текст из <code>data-jump-label</code> или локали <code>message-scroller.jump</code>); при новых сообщениях она получает акцентное свечение (<code>data-has-new="true"</code>). Клик по кнопке плавно возвращает к низу и возобновляет следование. Высота задаётся <code>--ui-scroller-h</code> (по умолчанию 420px), <code>data-start="top"</code> отключает стартовую прокрутку вниз. Viewport получает <code>tabindex="0"</code> и <code>aria-label</code>, чтобы прокручиваться с клавиатуры (<code>↑/↓/PgUp/PgDn/Home/End</code>).',
      SC.example(preview, code, { col: true })) +
    SC.section('Композиция AI-чата',
      'В ленте собраны все элементы набора: <a class="ui-link" href="#/message">Message</a> (роли assistant/user, <code>data-continued</code>), <a class="ui-link" href="#/trace">Trace</a> (раскрываемый трейс шагов с вложенными деталями), <a class="ui-link" href="#/code-block">CodeBlock</a> (шапка, нумерация строк, копирование) и <a class="ui-link" href="#/attachment">Attachment</a> (компактное вложение с удалением) — всё внутри <code>.ui-message__attachments</code>. Стриминг ответа: добавьте сообщение с <code>data-streaming</code> и дописывайте текст в <code>.ui-message__text</code> — лента будет следовать за ним, пока пользователь внизу.',
      SC.example(
        '<div class="sc-stack" style="gap:14px;width:100%;max-width:620px">' +
          '<div class="ui-message-group">' +
            msg('user', '<div class="ui-message__text">Короткий вопрос: какая комиссия у маршрута?</div>', { time: '12:10' }) +
            msg('assistant', '<div class="ui-message__text">0,05% маршрут + 0,02% сеть.</div>', { time: '12:10' }) +
          '</div>' +
          '<div class="sc-row" style="gap:8px;flex-wrap:wrap">' + attachHtml + '</div>' +
        '</div>',
        '<div class="ui-message__attachments">\n  <div class="ui-attachment" data-size="sm">…</div>\n</div>',
        { col: true })) +
    SC.section('API, события и доступность',
      '<p class="sc-note"><b>API:</b> <code>UIKit.get(el, "message-scroller") → { scrollToBottom({ smooth }), scrollTo(target, { smooth }), refresh(), isAtBottom, following }</code>. <code>scrollTo</code> принимает число (scrollTop), элемент или селектор внутри ленты. <b>Событие:</b> <code>ui:message-scroller:atbottom { atBottom }</code> — при изменении положения у нижнего края. <b>Микротексты:</b> <code>UIKit.locale</code> — <code>message-scroller.label</code>, <code>message-scroller.jump</code>. <b>Доступность:</b> лента — <code>role="log" aria-live="polite" aria-relevant="additions text"</code>, viewport фокусируем и подписан, кнопка перехода — настоящая <code>&lt;button&gt;</code> с <code>aria-label</code> и тач-таргетом 44px; при <code>prefers-reduced-motion</code> плавная прокрутка заменяется мгновенной. Без JS лента остаётся обычной прокручиваемой областью (CSS задаёт <code>overflow-y: auto</code> и высоту).</p>');

  var mainEl = root.querySelector('[data-ms-main]');
  var contentEl = root.querySelector('[data-scroller-content]');
  var viewportEl = root.querySelector('[data-scroller-viewport]');
  var out = root.querySelector('[data-ms-out]');
  var form = root.querySelector('[data-ms-form]');
  var input = root.querySelector('[data-ms-input]');
  var replyTimer = 0;
  var replyInterval = 0;
  SC.onCleanup(function () {
    if (replyTimer) clearTimeout(replyTimer);
    if (replyInterval) clearInterval(replyInterval);
  });
  function api() { return mainEl ? UIKit.get(mainEl, 'message-scroller') : null; }
  function log(msg) { if (out) out.textContent = msg; }
  function nowTime() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  root.addEventListener('ui:message-scroller:atbottom', function (e) {
    if (!mainEl || e.target !== mainEl) return;
    var at = !!(e.detail && e.detail.atBottom);
    log('ui:message-scroller:atbottom → ' + at + (at ? ' (следование возобновлено)' : ' (лента выше низа — показана кнопка «К новым сообщениям»)'));
  });

  root.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-ms-top]')) {
      var a = api();
      if (a) a.scrollTo(0, { smooth: false });
      log('scrollTo(0) → лента прокручена вверх, кнопка «К новым сообщениям» видна');
      return;
    }
    if (t.closest('[data-ms-reply]')) {
      startReply();
    }
  });

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = input ? input.value.trim() : '';
      if (!text) { if (input) input.focus(); return; }
      if (contentEl) {
        contentEl.insertAdjacentHTML('beforeend', msg('user', '<div class="ui-message__text"></div>', { time: nowTime() }));
        var last = contentEl.lastElementChild;
        var textEl = last ? last.querySelector('.ui-message__text') : null;
        if (textEl) textEl.textContent = text;
      }
      if (input) input.value = '';
      var a = api();
      if (a) a.scrollToBottom({ smooth: true });
      log('Сообщение добавлено → scrollToBottom() возвращает ленту к низу');
    });
  }

  function startReply() {
    if (!contentEl) return;
    if (replyTimer) { clearTimeout(replyTimer); replyTimer = 0; }
    if (replyInterval) { clearInterval(replyInterval); replyInterval = 0; }
    contentEl.insertAdjacentHTML('beforeend',
      msg('assistant', '<div class="ui-message__text"></div><span class="ui-message__typing" aria-hidden="true"><i></i><i></i><i></i></span>', { time: nowTime(), streaming: true }));
    var article = contentEl.lastElementChild;
    var textEl = article ? article.querySelector('.ui-message__text') : null;
    var full = 'Готово: собрал маршрут через Nova, комиссия 0,05% + 0,02% сети. Транзакция появится в кошельке через пару секунд.';
    var pos = 0;
    var a = api();
    if (a) a.scrollToBottom({ smooth: true });
    log('Стриминг ответа: data-streaming, текст дописывается — лента следует за низом');
    replyTimer = setTimeout(function () {
      replyTimer = 0;
      replyInterval = setInterval(function () {
        if (!article || !article.isConnected) {
          clearInterval(replyInterval);
          replyInterval = 0;
          return;
        }
        pos = Math.min(full.length, pos + 4);
        if (textEl) textEl.textContent = full.slice(0, pos);
        if (pos >= full.length) {
          clearInterval(replyInterval);
          replyInterval = 0;
          article.removeAttribute('data-streaming');
          log('Ответ завершён → data-streaming снят, лента остаётся у низа');
        }
      }, 45);
    }, 350);
  }

};
