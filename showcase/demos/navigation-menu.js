/* showcase · демо «NavigationMenu» — навигация с выпадающими мега-панелями */
UIKIT_DEMOS['navigation-menu'] = function (root) {
  var chev = '<svg class="ui-icon ui-navigation-menu__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  function link(href, icon, title, desc, current) {
    return '<a class="ui-navigation-menu__link" href="' + href + '"' + (current ? ' aria-current="page"' : '') + '>' +
      '<span class="ui-navigation-menu__link-title">' + SC.icon(icon) + title + '</span>' +
      '<span class="ui-navigation-menu__link-desc">' + desc + '</span></a>';
  }

  var preview =
    '<div class="sc-stack" style="gap:12px;width:100%;align-items:center">' +
      '<nav class="ui-navigation-menu" data-ui-navigation-menu aria-label="Основная навигация" data-nav-main style="width:100%;max-width:820px">' +
        '<ul class="ui-navigation-menu__list">' +
          '<li class="ui-navigation-menu__item">' +
            '<button type="button" class="ui-navigation-menu__trigger" data-nav-trigger>Продукт ' + chev + '</button>' +
            '<div class="ui-navigation-menu__panel" data-nav-panel hidden>' +
              link('#/dashboard', 'chart', 'Портфель', 'Дашборд, графики и инсайты в реальном времени') +
              link('#/prompt-bar', 'sparkles', 'Ассистент', 'Промпт-бар, план действий и ответы в цифрах') +
              link('#/welcome', 'wallet', 'Доход', 'Стейкинг, награды и разблокировка') +
              link('#/tokens', 'globe', 'Сети', 'Маршруты обмена между пулами') +
              '<div class="ui-navigation-menu__foot"><span>TVL $4,82 млн · 128 маршрутов · 6 пулов</span><a class="ui-link" href="#/dashboard">Открыть дашборд →</a></div>' +
            '</div>' +
          '</li>' +
          '<li class="ui-navigation-menu__item">' +
            '<button type="button" class="ui-navigation-menu__trigger" data-nav-trigger>Решения ' + chev + '</button>' +
            '<div class="ui-navigation-menu__panel" data-nav-panel hidden>' +
              link('#/pricing', 'wallet', 'Для команд', 'Тарифы, лимиты и совместный доступ') +
              link('#/table', 'sliders', 'Для аналитиков', 'Таблицы, отчёты и экспорт данных') +
              link('#/card', 'sparkles', 'Для агентов', 'Гайд, рецепты и готовые блоки') +
            '</div>' +
          '</li>' +
          '<li class="ui-navigation-menu__item"><a class="ui-navigation-menu__trigger" href="#/pricing">Тарифы</a></li>' +
          '<li class="ui-navigation-menu__item"><a class="ui-navigation-menu__trigger" href="#/intro">Документация</a></li>' +
        '</ul>' +
      '</nav>' +
      '<p class="sc-events" data-nav-out role="status" aria-live="polite">Наведите или нажмите на «Продукт» / «Решения» · Esc — закрыть</p>' +
    '</div>';

  var code = [
    '<nav class="ui-navigation-menu" data-ui-navigation-menu aria-label="Основная навигация">',
    '  <ul class="ui-navigation-menu__list">',
    '    <li class="ui-navigation-menu__item">',
    '      <button type="button" class="ui-navigation-menu__trigger" data-nav-trigger>',
    '        Продукт <svg class="ui-icon ui-navigation-menu__chevron" …>…</svg>',
    '      </button>',
    '      <div class="ui-navigation-menu__panel" data-nav-panel hidden>',
    '        <a class="ui-navigation-menu__link" href="/portfolio">',
    '          <span class="ui-navigation-menu__link-title">Портфель</span>',
    '          <span class="ui-navigation-menu__link-desc">Дашборд и инсайты</span>',
    '        </a>',
    '        <div class="ui-navigation-menu__foot">…</div>',
    '      </div>',
    '    </li>',
    '    <li class="ui-navigation-menu__item"><a class="ui-navigation-menu__trigger" href="/pricing">Тарифы</a></li>',
    '  </ul>',
    '</nav>',
    '',
    '<script>',
    '  const nav = UIKit.get(el, "navigation-menu");',
    '  nav.open(0); nav.close();',
    '  el.addEventListener("ui:navigation-menu:open", (e) => console.log(e.detail.index));',
    '</script>'
  ].join('\n');

  root.innerHTML =
    SC.section('Навигация с мега-панелями',
      'Разметка: <code>nav.ui-navigation-menu[data-ui-navigation-menu][aria-label]</code> → список <code>.ui-navigation-menu__list</code> с пунктами <code>.ui-navigation-menu__item</code>. Пункт с выпадающей панелью содержит кнопку <code>.ui-navigation-menu__trigger[data-nav-trigger]</code> (с шевроном <code>.ui-navigation-menu__chevron</code>) и панель <code>.ui-navigation-menu__panel[data-nav-panel]</code> со ссылками <code>.ui-navigation-menu__link</code> (<code>__link-title</code> + <code>__link-desc</code>, опционально <code>.ui-navigation-menu__foot</code>). Обычные пункты — просто ссылки <code>&lt;a class="ui-navigation-menu__trigger"&gt;</code>. JS связывает <code>aria-expanded/controls</code>, открывает панель по наведению (на десктопе) и по клику/<code>Enter/Space</code>, переключает панели при переходе между пунктами и закрывает с задержкой <code>data-close-delay</code> (180ms), когда курсор уходит с меню. Панель позиционируется относительно <code>.ui-navigation-menu</code> и занимает всю его ширину; сетка ссылок — <code>auto-fit minmax(200px, 1fr)</code>, так что 3–6 ссылок раскладываются в колонки автоматически. Клавиатура: <code>←/→</code> — соседние триггеры (если меню открыто, следующая панель открывается и получает фокус), <code>↓</code> — открыть и перейти к первой ссылке, <code>Enter/Space</code> — открыть/закрыть, внутри панели <code>↑/↓</code> двигают фокус по ссылкам, <code>Esc</code> закрывает и возвращает фокус на триггер, <code>Tab</code> уходит из меню и закрывает его. Клик вне — закрытие. На ширине ≤ 768px список становится вертикальным, панели встраиваются в поток под триггером (аккордеон), высота триггеров и ссылок — 44px. События: <code>ui:navigation-menu:open { index, reason }</code>, <code>ui:navigation-menu:close { reason }</code> (<code>switch</code> при переходе между панелями); API: <code>UIKit.get(el, "navigation-menu") → { open(i), close(), isOpen, index }</code>.',
      SC.example(preview, code, { col: true })) +
    SC.section('Когда использовать',
      '<p class="sc-note"><b>NavigationMenu</b> — для сайта или лендинга с 2–4 разделами и мега-панелями (продукт, решения, ресурсы). Для одной кнопки с меню действий используйте <a class="ui-link" href="#/dropdown-menu">DropdownMenu</a>, для набора ссылок без выпадающих панелей — <a class="ui-link" href="#/header">Header</a> или <a class="ui-link" href="#/breadcrumbs">Breadcrumbs</a>. На мобильных не дублируйте мега-меню в шапке: используйте <a class="ui-link" href="#/header">Header</a> с бургер-панелью или <a class="ui-link" href="#/drawer">Drawer</a>.</p>');

  var out = root.querySelector('[data-nav-out]');
  root.addEventListener('ui:navigation-menu:open', function (e) {
    if (e.target.matches('[data-nav-main]') && out) out.textContent = 'ui:navigation-menu:open → index: ' + e.detail.index + ', reason: ' + e.detail.reason;
  });
  root.addEventListener('ui:navigation-menu:close', function (e) {
    if (e.target.matches('[data-nav-main]') && out) out.textContent = 'ui:navigation-menu:close → reason: ' + e.detail.reason;
  });
};
