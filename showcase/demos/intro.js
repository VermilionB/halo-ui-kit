/* showcase · демо «Обзор» (intro) */
UIKIT_DEMOS['intro'] = function (root) {
  var esc = SC.esc;
  var manifest = window.UIKIT_MANIFEST || { groups: [] };
  var items = manifest.groups.reduce(function (acc, g) { return acc.concat(g.items || []); }, []);

  function waveStats(wave) {
    var list = items.filter(function (it) { return it.wave === wave; });
    return { total: list.length, ready: list.filter(function (it) { return it.status === 'ready'; }).length };
  }
  var w0 = { total: items.filter(function (it) { return !it.wave; }).length, ready: items.filter(function (it) { return !it.wave && it.status === 'ready'; }).length };

  var waves = [
    { n: '0', title: 'Фундамент', desc: 'Токены, темы, ядро, витрина', s: w0 },
    { n: '1', title: 'Базовые и формы', desc: 'Кнопки, бейджи, поля, переключатели', s: waveStats(1) },
    { n: '2', title: 'Эффекты и блоки', desc: 'DotField, Odometer, PromptBar, Dashboard, Pricing…', s: waveStats(2) },
    { n: '3', title: 'Демо «Halo»', desc: 'Сквозной сценарий на ките: промпт → портфель → тарифы', s: null },
    { n: '4', title: 'Остальные группы', desc: 'Навигация, контент, оверлеи, тяжёлые формы', s: waveStats(4) },
    { n: '5', title: 'Доводка и v1.0', desc: 'A11y-аудит, смоуки, документация, релиз', s: null }
  ];

  var wavesHtml = waves.map(function (w) {
    var pct = w.s && w.s.total ? Math.round((w.s.ready / w.s.total) * 100) : 0;
    var note = w.s ? w.s.ready + ' / ' + w.s.total + ' готово' : (w.n === '3' ? 'после волны 2' : 'финал');
    return '<div class="sc-wave"><b>Волна ' + w.n + ' · ' + esc(w.title) + '</b><span>' + esc(w.desc) + '</span>' +
      '<div class="sc-wave__bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>' +
      '<span>' + note + '</span></div>';
  }).join('');

  var quickCode = [
    '<!-- 1. Шрифты (необязательно: есть системный фолбэк) -->',
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@500&display=swap">',
    '',
    '<!-- 2. Стили кита -->',
    '<link rel="stylesheet" href="dist/ui-kit.css">',
    '',
    '<!-- 3. Тема и акцент — на <html> или любом контейнере -->',
    '<html lang="ru" data-ui-theme="dark" data-ui-accent="violet">',
    '<body class="ui-root">',
    '  <!-- разметка компонентов: классы ui-* + data-ui-* -->',
    '',
    '  <!-- 4. Скрипт кита — один раз, до </body> -->',
    '  <script src="dist/ui-kit.js"><\/script>',
    '</body>'
  ].join('\n');

  var icons = {
    unity: '<path d="M12 3 3 7.5 12 12l9-4.5L12 3z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16.5 12 21l9-4.5"/>',
    tokens: '<path d="M12 3c4.5 4 7 7 7 10.5a7 7 0 0 1-14 0C5 10 7.5 7 12 3z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>',
    themes: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    a11y: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 10h.01M11 10h.01M15 10h.01M7.5 14h9"/>',
    fallback: '<path d="M12 3 4 6v6c0 4.5 3.2 7.6 8 9 4.8-1.4 8-4.5 8-9V6l-8-3z"/><path d="m9 12 2 2 4-4.5"/>',
    zero: '<path d="M4 8h16v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/><path d="M9 13h6"/>'
  };
  function icon(k) {
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[k] + '</svg>';
  }

  var features = [
    { k: 'unity', t: 'Один визуальный язык', d: 'Общие материалы, состояния, типографика и motion. Любая комбинация компонентов выглядит как один продукт.' },
    { k: 'tokens', t: 'Только токены', d: 'Цвета, отступы, радиусы и тайминги живут в tokens.css. Raw-значения в компонентах ловит чекер.' },
    { k: 'themes', t: 'Темы и акценты', d: 'Dark и light через color-scheme и light-dark(), три акцента. Скоуп — на любом контейнере, вплоть до светлой карточки в тёмной странице.' },
    { k: 'a11y', t: 'Доступность', d: 'Реальные button и input, клавиатура, ARIA, focus-visible, тач-таргеты 44px и prefers-reduced-motion.' },
    { k: 'fallback', t: 'Прогрессивное улучшение', d: 'Без JS, WebGL2 или сетевых шрифтов интерфейс остаётся красивым и рабочим.' },
    { k: 'zero', t: 'Zero dependencies', d: 'Один CSS и один JS, глобал UIKit, работа с file:// и встраивание в React, Vue, Next и чистый HTML.' }
  ];

  root.innerHTML =
    '<section class="sc-hero">' +
      '<div class="sc-hero__copy">' +
        '<span class="sc-hero__badge"><i aria-hidden="true"></i>zero-dependency · vanilla css &amp; js</span>' +
        '<h2 class="ui-text-display-2 ui-text-gradient">Премиальный UI-кит для выразительных интерфейсов</h2>' +
        '<p class="ui-text-lead sc-hero__lead">Токены, примитивы, формы, эффекты и крупные блоки в одном визуальном языке. Тёмная и светлая темы, три акцента, доступность и ноль зависимостей.</p>' +
        '<div class="sc-hero__actions">' +
          '<a class="ui-btn" data-variant="primary" href="#/tokens">Смотреть токены →</a>' +
          '<a class="ui-btn" data-variant="secondary" href="../demo/index.html">Демо «Halo» →</a>' +
          '<button type="button" class="ui-btn" data-variant="ghost" data-scroll="#sc-quickstart">Быстрый старт</button>' +
        '</div>' +
        '<div class="sc-hero__stats">' +
          '<div class="sc-stat"><b>0</b><span>зависимостей</span></div>' +
          '<div class="sc-stat"><b>2</b><span>темы</span></div>' +
          '<div class="sc-stat"><b>3</b><span>акцента</span></div>' +
          '<div class="sc-stat"><b>AA</b><span>ориентир контраста</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="sc-hero__visual">' +
        '<div class="sc-art" role="img" aria-label="Живой предпросмотр материалов: цифры, полоса и цвета меняются вместе с темой и акцентом">' +
          '<div class="sc-art__top"><div class="sc-art__dots" aria-hidden="true"><i></i><i></i><i></i></div><span class="sc-art__label">material preview</span></div>' +
          '<div class="sc-art__number ui-text-display-2 ui-text-gradient ui-text-mono">98.2%</div>' +
          '<div class="sc-art__caption">Здоровье сети · обновляется в реальном времени</div>' +
          '<div class="sc-art__bar" aria-hidden="true"><i></i></div>' +
          '<div class="sc-art__foot">' +
            '<span class="sc-art__chip"><i style="background:var(--ui-accent)"></i><span data-art-label>violet · dark</span></span>' +
            '<span class="sc-art__chip"><i style="background:var(--ui-accent-soft)"></i>accent-soft</span>' +
            '<span class="sc-art__chip"><i style="background:var(--ui-surface)"></i>surface</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>' +

    SC.section('Принципы', 'Шесть правил, на которых держится единство библиотеки.',
      '<div class="sc-features">' +
        features.map(function (f) {
          return '<article class="sc-feature"><div class="sc-feature__icon">' + icon(f.k) + '</div><h3>' + esc(f.t) + '</h3><p>' + esc(f.d) + '</p></article>';
        }).join('') +
      '</div>'
    ) +

    SC.section('Быстрый старт', 'Два файла — и кит работает. Подключите тему и акцент на <code>&lt;html&gt;</code> или на любом контейнере.',
      SC.example('', quickCode)
    ) +

    SC.section('Дорожная карта', 'Библиотека растёт волнами: каждая заканчивается рабочими, документированными компонентами. Счётчики обновляются автоматически из манифеста витрины.',
      '<div class="sc-waves">' + wavesHtml + '</div>'
    );

  /* Живой предпросмотр в hero */
  function updateArt() {
    var el = root.querySelector('[data-art-label]');
    if (el) el.textContent = UIKit.accent.get() + ' · ' + UIKit.theme.resolved();
  }
  updateArt();
  document.addEventListener('ui:themechange', updateArt);
  SC.onCleanup(function () { document.removeEventListener('ui:themechange', updateArt); });

  /* Плавный скролл к секции внутри страницы (не трогаем hash-роутер) */
  root.querySelectorAll('[data-scroll]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = document.querySelector(btn.getAttribute('data-scroll'));
      if (target) target.scrollIntoView({ behavior: UIKit.motion.reduced ? 'auto' : 'smooth', block: 'start' });
    });
  });
};
