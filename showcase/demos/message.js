/* showcase · демо «Message» — сообщение AI-чата: роли, пузырь/plain, группы, стриминг */
UIKIT_DEMOS['message'] = function (root) {
  var avatarAi = '<span class="ui-message__avatar" aria-hidden="true">AI</span>';
  var avatarUser = '<span class="ui-message__avatar" aria-hidden="true">' + SC.icon('user') + '</span>';

  var preview =
    '<div class="sc-stack" style="width:100%;max-width:760px">' +
      '<div class="ui-message-group" role="log" aria-label="Пример переписки">' +
        '<article class="ui-message" data-role="assistant" aria-label="Ассистент, 12:04">' +
          avatarAi +
          '<div class="ui-message__main">' +
            '<header class="ui-message__head"><span class="ui-message__name">Ассистент</span><time class="ui-message__time" datetime="12:04">12:04</time></header>' +
            '<div class="ui-message__bubble"><div class="ui-message__text">Привет! Я собрал маршрут <b>NOVA → USDX</b> через пул Nova: комиссия 0,05%, ожидаемая доходность 7,4% годовых. Показать разбивку по шагам?</div></div>' +
            '<div class="ui-message__actions">' +
              '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm">' + SC.icon('copy') + ' Копировать</button>' +
              '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm">' + SC.icon('refresh') + ' Заново</button>' +
            '</div>' +
          '</div>' +
        '</article>' +
        '<article class="ui-message" data-role="user" aria-label="Вы, 12:05">' +
          avatarUser +
          '<div class="ui-message__main">' +
            '<header class="ui-message__head"><span class="ui-message__name">Вы</span><time class="ui-message__time" datetime="12:05">12:05</time></header>' +
            '<div class="ui-message__bubble"><div class="ui-message__text">Да, покажи шаги и комиссию сети</div></div>' +
          '</div>' +
        '</article>' +
        '<article class="ui-message" data-role="assistant" data-continued aria-label="Ассистент, 12:05">' +
          avatarAi +
          '<div class="ui-message__main">' +
            '<header class="ui-message__head"><span class="ui-message__name">Ассистент</span><time class="ui-message__time" datetime="12:05">12:05</time></header>' +
            '<div class="ui-message__bubble"><div class="ui-message__text">Маршрут состоит из одного шага. Комиссия сети — 0,02%, газ оплачивается в NOVA.</div></div>' +
          '</div>' +
        '</article>' +
        '<article class="ui-message" data-role="system" aria-label="Системное сообщение">' +
          '<div class="ui-message__main"><div class="ui-message__bubble"><div class="ui-message__text">Модель переключена на быстрый режим</div></div></div>' +
        '</article>' +
      '</div>' +
      '<p class="sc-events" data-msg-out role="status" aria-live="polite">Роли: assistant — старт с акцентом, user — конец с акцентной подложкой, system — компактная плашка</p>' +
    '</div>';

  var code = [
    '<div class="ui-message-group">',
    '  <article class="ui-message" data-role="assistant">',
    '    <span class="ui-message__avatar" aria-hidden="true">AI</span>',
    '    <div class="ui-message__main">',
    '      <header class="ui-message__head">',
    '        <span class="ui-message__name">Ассистент</span>',
    '        <time class="ui-message__time" datetime="12:04">12:04</time>',
    '      </header>',
    '      <div class="ui-message__bubble">',
    '        <div class="ui-message__text">Привет! Я собрал маршрут…</div>',
    '      </div>',
    '      <div class="ui-message__actions">',
    '        <button class="ui-btn" data-variant="ghost" data-size="sm">Копировать</button>',
    '      </div>',
    '    </div>',
    '  </article>',
    '  <article class="ui-message" data-role="user">…</article>',
    '  <article class="ui-message" data-role="assistant" data-continued>…</article>',
    '  <article class="ui-message" data-role="system">…</article>',
    '</div>'
  ].join('\n');

  var variants =
    '<div class="sc-stack" style="width:100%;max-width:760px">' +
      '<div class="ui-message-group" data-gap="sm">' +
        '<article class="ui-message" data-role="assistant" data-variant="plain" aria-label="Ассистент, plain-вариант">' +
          avatarAi +
          '<div class="ui-message__main">' +
            '<header class="ui-message__head"><span class="ui-message__name">Ассистент</span><time class="ui-message__time" datetime="12:06">12:06</time></header>' +
            '<div class="ui-message__bubble"><div class="ui-message__text"><p>Вариант <code>data-variant="plain"</code> убирает пузырь — для длинных ответов с форматированием:</p><ul><li>комиссия маршрута — <b>0,05%</b>;</li><li>комиссия сети — <b>0,02%</b>;</li><li>разблокировка стейкинга — <code>14 дней</code>.</li></ul></div></div>' +
            '<div class="ui-message__actions"><button type="button" class="ui-btn" data-variant="ghost" data-size="sm">' + SC.icon('copy') + ' Копировать</button></div>' +
          '</div>' +
        '</article>' +
        '<article class="ui-message" data-role="assistant" data-variant="plain" data-streaming data-msg-stream data-typing-text aria-label="Ассистент, печатает">' +
          avatarAi +
          '<div class="ui-message__main">' +
            '<header class="ui-message__head"><span class="ui-message__name">Ассистент</span><time class="ui-message__time" datetime="12:07">12:07</time></header>' +
            '<div class="ui-message__bubble"><div class="ui-message__text" data-msg-stream-text>Рекомендую начать с пула Nova — ликвидность $2,4 млн и стабильный APY 7,4%</div><span class="ui-message__typing" aria-hidden="true"><i></i><i></i><i></i></span></div>' +
          '</div>' +
        '</article>' +
        '<article class="ui-message" data-role="assistant" data-variant="plain" data-streaming aria-label="Ассистент, печатает без текста">' +
          avatarAi +
          '<div class="ui-message__main">' +
            '<header class="ui-message__head"><span class="ui-message__name">Ассистент</span><time class="ui-message__time" datetime="12:07">12:07</time></header>' +
            '<div class="ui-message__bubble"><div class="ui-message__text"></div><span class="ui-message__typing" aria-hidden="true"><i></i><i></i><i></i></span></div>' +
          '</div>' +
        '</article>' +
        '<article class="ui-message" data-role="user" data-variant="plain" aria-label="Вы, plain-вариант">' +
          avatarUser +
          '<div class="ui-message__main">' +
            '<header class="ui-message__head"><span class="ui-message__name">Вы</span><time class="ui-message__time" datetime="12:07">12:07</time></header>' +
            '<div class="ui-message__bubble"><div class="ui-message__text">А если сравнить с Delta?</div></div>' +
          '</div>' +
        '</article>' +
      '</div>' +
      '<div class="sc-row" style="gap:8px;flex-wrap:wrap;align-items:center">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-msg-stream-toggle>Переключить стриминг</button>' +
        '<span class="sc-label">data-streaming — курсор в конце текста; пустой текст показывает три точки набора</span>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Сообщение: роли, аватар, шапка, пузырь и действия',
      'CSS-only компонент <code>.ui-message</code> с ролями <code>data-role="assistant|user|system"</code>. Разметка семантическая: <code>&lt;article&gt;</code> на сообщение, <code>__avatar</code> (инициалы, иконка или фото), <code>__main</code> → <code>__head</code> (<code>__name</code>, <code>__time</code>), <code>__bubble</code> → <code>__text</code> и <code>__attachments</code> (сюда вкладываются <a class="ui-link" href="#/attachment">Attachment</a>, <a class="ui-link" href="#/code-block">CodeBlock</a>, <a class="ui-link" href="#/trace">Trace</a>), ниже — <code>__actions</code> с кнопками. У assistant пузырь с «хвостом» в стартовом углу, у user — зеркальный хвост и мягкая акцентная подложка, сообщение прижато к концу строки; system — компактная центрированная плашка. Группа сообщений — <code>.ui-message-group</code>; <code>data-continued</code> скрывает аватар и шапку у следующего сообщения того же автора. Все отступы и радиусы — логические (<code>margin-inline-*</code>, <code>border-start-*</code>), поэтому компонент зеркалируется в <code>dir="rtl"</code> без правок.',
      SC.example(preview, code, { col: true })) +
    SC.section('Plain-вариант и стриминг',
      '<code>data-variant="plain"</code> убирает фон, рамку и отступы пузыря — подходит для длинных ответов с абзацами, списками и <code>&lt;code&gt;</code>. Атрибут <code>data-streaming</code> добавляет мигающий курсор в конце текста; если текст пуст, вместо курсора видны три точки набора <code>.ui-message__typing</code> (aria-hidden). Анимации отключаются при <code>prefers-reduced-motion</code>. Содержимое <code>__text</code> сохраняет переносы строк (<code>white-space: pre-wrap</code>) и корректно переносит длинные слова.',
      SC.example(variants, '<article class="ui-message" data-role="assistant" data-variant="plain" data-streaming>\n  …\n</article>', { col: true })) +
    SC.section('Композиция и доступность',
      '<p class="sc-note"><b>Композиция:</b> <code>Message</code> — только представление; ленту с автопрокруткой и кнопкой «К новым сообщениям» даёт <a class="ui-link" href="#/message-scroller">MessageScroller</a>, вложения — <a class="ui-link" href="#/attachment">Attachment</a> и <a class="ui-link" href="#/code-block">CodeBlock</a>, шаги агента — <a class="ui-link" href="#/trace">Trace</a>. <b>Доступность:</b> сообщение — <code>&lt;article&gt;</code> с <code>aria-label</code> (автор и время) или видимой шапкой; время — <code>&lt;time datetime&gt;</code>; действия — настоящие кнопки с текстом или <code>aria-label</code>; live-объявления нового ответа обеспечивает контейнер <code>role="log" aria-live="polite"</code> у <a class="ui-link" href="#/message-scroller">MessageScroller</a>. Аватар декоративный (<code>aria-hidden="true"</code>), имя автора озвучивается в <code>__name</code>. Кнопки действий приглушены до наведения/фокуса и полностью доступны с клавиатуры (<code>:focus-within</code>).</p>');

  var out = root.querySelector('[data-msg-out]');
  var streamEl = root.querySelector('[data-msg-stream]');
  var streamTextEl = root.querySelector('[data-msg-stream-text]');
  var toggleBtn = root.querySelector('[data-msg-stream-toggle]');
  var chat = ['Рекомендую начать с пула Nova — ликвидность $2,4 млн и стабильный APY 7,4%', ' …и комиссия маршрута всего 0,05%.', ' Готов собрать транзакцию.'];
  var chatIdx = 0;
  var streamTimer = 0;
  SC.onCleanup(function () { if (streamTimer) clearInterval(streamTimer); });

  root.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-msg-stream-toggle]') : null;
    if (btn && streamEl && streamTextEl && toggleBtn) {
      if (streamEl.hasAttribute('data-streaming')) {
        streamEl.removeAttribute('data-streaming');
        toggleBtn.textContent = 'Включить стриминг';
        if (out) out.textContent = 'data-streaming снят — курсор и точки набора скрыты';
      } else {
        streamEl.setAttribute('data-streaming', '');
        toggleBtn.textContent = 'Выключить стриминг';
        if (out) out.textContent = 'data-streaming включён — курсор мигает в конце текста';
      }
      return;
    }
    var copyBtn = e.target && e.target.closest ? e.target.closest('.ui-message__actions .ui-btn') : null;
    if (copyBtn && out) {
      out.textContent = 'Нажато действие сообщения: «' + copyBtn.textContent.trim() + '» (в приложении — копирование/повтор ответа)';
    }
  });

  /* Небольшая живая демонстрация стриминга: текст дописывается по словам */
  function typeNext() {
    if (!streamEl || !streamTextEl || !streamEl.isConnected) return;
    var full = chat.join('');
    var cur = streamTextEl.textContent || '';
    if (cur.length >= full.length) {
      streamTimer = setTimeout(function () { streamTextEl.textContent = ''; typeNext(); }, 2400);
      return;
    }
    streamTextEl.textContent = full.slice(0, cur.length + 2);
    streamTimer = setTimeout(typeNext, 70);
  }
  if (streamEl && streamTextEl && window.matchMedia && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    streamEl.setAttribute('data-streaming', '');
    streamTimer = setTimeout(typeNext, 600);
  }
};
