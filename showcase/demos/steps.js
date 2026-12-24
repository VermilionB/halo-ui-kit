/* showcase · демо «Steps» — шаги и вертикальный таймлайн */
UIKIT_DEMOS['steps'] = function (root) {
  var check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var cross = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  var horizontal =
    '<ol class="ui-steps" data-steps-h style="width:100%;max-width:720px">' +
      '<li class="ui-steps__item" data-state="done">' +
        '<span class="ui-steps__marker" aria-hidden="true">' + check + '</span>' +
        '<div class="ui-steps__content"><span class="ui-steps__title">Кошелёк</span><span class="ui-steps__text">0x7a…f3 подключён</span></div>' +
      '</li>' +
      '<li class="ui-steps__item" data-state="active" aria-current="step">' +
        '<span class="ui-steps__marker" aria-hidden="true">2</span>' +
        '<div class="ui-steps__content"><span class="ui-steps__title">Маршрут</span><span class="ui-steps__text">NOVA → USDX · 3 пула</span></div>' +
      '</li>' +
      '<li class="ui-steps__item">' +
        '<span class="ui-steps__marker" aria-hidden="true">3</span>' +
        '<div class="ui-steps__content"><span class="ui-steps__title">Подтверждение</span><span class="ui-steps__text">Подпишите в кошельке</span></div>' +
      '</li>' +
      '<li class="ui-steps__item">' +
        '<span class="ui-steps__marker" aria-hidden="true">4</span>' +
        '<div class="ui-steps__content"><span class="ui-steps__title">Обмен</span><span class="ui-steps__text">Средства придут на счёт</span></div>' +
      '</li>' +
    '</ol>';

  var code = [
    '<ol class="ui-steps">',
    '  <li class="ui-steps__item" data-state="done">',
    '    <span class="ui-steps__marker" aria-hidden="true"><!-- галочка или цифра --></span>',
    '    <div class="ui-steps__content"><span class="ui-steps__title">Кошелёк</span><span class="ui-steps__text">Подключён</span></div>',
    '  </li>',
    '  <li class="ui-steps__item" data-state="active" aria-current="step">…</li>',
    '  <li class="ui-steps__item">…</li>              <!-- предстоящий шаг -->',
    '  <li class="ui-steps__item" data-state="error">…</li>',
    '</ol>',
    '',
    '<!-- На ширине ≤ 560px горизонтальные шаги автоматически становятся вертикальными -->'
  ].join('\n');

  var timeline =
    '<ol class="ui-steps ui-steps--vertical" style="width:100%;max-width:520px">' +
      '<li class="ui-steps__item" data-state="done">' +
        '<span class="ui-steps__marker" aria-hidden="true">' + check + '</span>' +
        '<div class="ui-steps__content"><span class="ui-steps__time">09:42</span><span class="ui-steps__title">Маршрут построен</span><span class="ui-steps__text">NOVA → USDX · 3 пула · комиссия 0,05%</span></div>' +
      '</li>' +
      '<li class="ui-steps__item" data-state="done">' +
        '<span class="ui-steps__marker" aria-hidden="true">' + check + '</span>' +
        '<div class="ui-steps__content"><span class="ui-steps__time">09:43</span><span class="ui-steps__title">Обмен подтверждён</span><span class="ui-steps__text">$2 400 000 переведены в USDX</span></div>' +
      '</li>' +
      '<li class="ui-steps__item" data-state="error">' +
        '<span class="ui-steps__marker" aria-hidden="true">' + cross + '</span>' +
        '<div class="ui-steps__content"><span class="ui-steps__time">09:45</span><span class="ui-steps__title">Вывод отклонён</span><span class="ui-steps__text">Сеть Aqua вернула ошибку газа — попробуйте увеличить лимит</span></div>' +
      '</li>' +
      '<li class="ui-steps__item" data-state="active" aria-current="step">' +
        '<span class="ui-steps__marker" aria-hidden="true">4</span>' +
        '<div class="ui-steps__content"><span class="ui-steps__time">09:47</span><span class="ui-steps__title">Повторная попытка</span><span class="ui-steps__text">Ожидаем подтверждения в кошельке</span></div>' +
      '</li>' +
    '</ol>';

  var tcode = [
    '<ol class="ui-steps ui-steps--vertical">',
    '  <li class="ui-steps__item" data-state="done">',
    '    <span class="ui-steps__marker" aria-hidden="true">✓</span>',
    '    <div class="ui-steps__content">',
    '      <span class="ui-steps__time">09:42</span>',
    '      <span class="ui-steps__title">Маршрут построен</span>',
    '      <span class="ui-steps__text">NOVA → USDX · 3 пула</span>',
    '    </div>',
    '  </li>',
    '  <li class="ui-steps__item" data-state="error">…</li>',
    '  <li class="ui-steps__item" data-state="active" aria-current="step">…</li>',
    '</ol>'
  ].join('\n');

  root.innerHTML =
    SC.section('Горизонтальные шаги',
      'Список <code>&lt;ol class="ui-steps"&gt;</code> с пунктами <code>.ui-steps__item</code>: маркер (<code>.ui-steps__marker</code> — цифра или SVG-галочка) и контент (<code>.ui-steps__content</code> → <code>__title</code>, <code>__text</code>). Состояния задаёт <code>data-state</code>: <code>done</code> (акцентная заливка и линия), <code>active</code> (кольцо акцента, <code>aria-current="step"</code>), <code>error</code> (danger-кольцо), без атрибута — предстоящий шаг. Коннекторы рисуются псевдоэлементом и окрашиваются вслед за выполненными шагами. На узких экранах (≤ 560px) шаги автоматически перестраиваются в вертикальную колонку.',
      SC.example(horizontal, code, { col: true })) +
    SC.section('Вертикальный таймлайн',
      'Модификатор <code>.ui-steps--vertical</code> превращает список в таймлайн: маркеры выстраиваются в левую колонку с вертикальной линией, а в контент добавляется время <code>.ui-steps__time</code> (моно-капс). Подходит для истории транзакций, логов маршрута и статусов заявки.',
      SC.example(timeline, tcode, { col: true })) +
    SC.section('Доступность',
      '<p class="sc-note">Это упорядоченный список — используйте <code>&lt;ol&gt;</code>, чтобы скринридер объявлял количество шагов. Активный шаг помечайте <code>aria-current="step"</code>. Маркеры декоративны (<code>aria-hidden="true"</code>): смысл несёт текст. Если шаги кликабельны (переход к пройденному шагу), делайте маркер или заголовок настоящей кнопкой/ссылкой.</p>');
};
