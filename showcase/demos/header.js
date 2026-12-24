/* showcase · демо «Header» — шапка сайта с мобильным меню */
UIKIT_DEMOS['header'] = function (root) {
  var logo = '<svg viewBox="0 0 32 32" width="26" height="26" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="13" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="16" r="6" fill="var(--ui-accent)"/></svg>';

  var preview =
    '<div style="position:relative;overflow:hidden;border-radius:var(--ui-radius-xl);box-shadow:inset 0 0 0 1px var(--ui-line);width:100%;background:var(--ui-bg)">' +
      '<header class="ui-header" data-ui-header data-header-main>' +
        '<div class="ui-header__in">' +
          '<a class="ui-header__brand" href="#/header">' + logo + 'Halo</a>' +
          '<nav class="ui-header__nav" aria-label="Основная навигация">' +
            '<a class="ui-header__link" href="#/header" aria-current="page">Возможности</a>' +
            '<a class="ui-header__link" href="#/header">Тарифы</a>' +
            '<a class="ui-header__link" href="#/header">Дашборд</a>' +
          '</nav>' +
          '<div class="ui-header__actions">' +
            '<button type="button" class="ui-btn" data-variant="primary" data-size="sm">Начать</button>' +
            '<button type="button" class="ui-btn ui-icon-btn ui-header__burger" data-header-toggle aria-label="Открыть меню" aria-expanded="false">' +
              '<svg data-burger="open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>' +
              '<svg data-burger="close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</header>' +
      '<div style="height:250px;padding:26px 24px;background:radial-gradient(80% 120% at 15% 0%, var(--ui-mist-1), transparent 70%), radial-gradient(60% 90% at 95% 30%, var(--ui-mist-2), transparent 70%), var(--ui-bg-sunken)">' +
        '<div class="ui-text-h3">Контент страницы под шапкой</div>' +
        '<p class="ui-text-body-sm ui-text-muted" style="max-width:48ch;margin-top:6px">На десктопе ссылки навигации в строке. На ширине ≤ 900px они прячутся, а кнопка-бургер открывает панель меню под шапкой — проверьте на 390px.</p>' +
      '</div>' +
    '</div>' +
    '<p class="sc-events" data-header-out role="status" aria-live="polite">События: ui:header:open / close</p>';

  var code = [
    '<header class="ui-header" data-ui-header>',
    '  <div class="ui-header__in">',
    '    <a class="ui-header__brand" href="/">…логотип и название…</a>',
    '    <nav class="ui-header__nav" aria-label="Основная навигация">',
    '      <a class="ui-header__link" href="/features" aria-current="page">Возможности</a>',
    '      <a class="ui-header__link" href="/pricing">Тарифы</a>',
    '    </nav>',
    '    <div class="ui-header__actions">',
    '      <button type="button" class="ui-btn" data-variant="primary" data-size="sm">Начать</button>',
    '      <button type="button" class="ui-btn ui-icon-btn ui-header__burger" data-header-toggle',
    '              aria-label="Открыть меню" aria-expanded="false">',
    '        <svg data-burger="open" …>…</svg><svg data-burger="close" …>…</svg>',
    '      </button>',
    '    </div>',
    '  </div>',
    '  <!-- панель мобильного меню [data-header-panel] можно не указывать: JS соберёт её из ссылок .ui-header__nav -->',
    '</header>'
  ].join('\n');

  root.innerHTML =
    SC.section('Шапка с мобильным меню',
      'Sticky-шапка с полупрозрачным фоном и blur. Разметка: <code>.ui-header[data-ui-header]</code> → <code>.ui-header__in</code> с брендом (<code>__brand</code>), навигацией (<code>__nav</code> → <code>__link</code>, активный пункт — <code>aria-current="page"</code>), действиями (<code>__actions</code>) и кнопкой-бургером <code>[data-header-toggle]</code> с двумя иконками (<code>data-burger="open"</code> / <code>"close"</code> — меняются местами по <code>aria-expanded</code>). На ≤ 900px навигация скрывается; JS собирает панель <code>.ui-header__panel</code> с клонами ссылок и кладёт её под шапку. Панель закрывается по клику на ссылку, клику вне шапки, <code>Esc</code> и при переходе на десктопную ширину; <code>aria-expanded</code> и <code>aria-label</code> бургера синхронизируются.',
      SC.example(preview, code, { col: true })) +
    SC.section('Своя панель и API',
      '<p class="sc-note">Если нужно положить в мобильное меню что-то кроме ссылок (например, кнопки входа), укажите свою панель <code>&lt;div class="ui-header__panel" data-header-panel hidden&gt;…&lt;/div&gt;</code> — JS использует её вместо автогенерации. API: <code>UIKit.get(el, "header") → { open(), close(), toggle(), isOpen }</code>; события <code>ui:header:open</code>, <code>ui:header:close</code>. Активную ссылку можно подсветить и без перехода — <code>aria-current="page"</code> на <code>.ui-header__link</code>. На мобильных ссылки панели — 44px высотой; бургер — <code>ui-btn ui-icon-btn</code>.</p>') +
    SC.section('Совместимость',
      '<p class="sc-note">Шапка использует токены фона, линий и размытия — одинаково выглядит в тёмной и светлой темах и следует акценту. Для приложений с боковой навигацией используйте <a class="ui-link" href="#/sidebar">Sidebar</a>, для подвала сайта — <a class="ui-link" href="#/footer">Footer</a>.</p>');

  var out = root.querySelector('[data-header-out]');
  root.addEventListener('ui:header:open', function () {
    if (out) out.textContent = 'ui:header:open → мобильное меню открыто';
  });
  root.addEventListener('ui:header:close', function () {
    if (out) out.textContent = 'ui:header:close → мобильное меню закрыто';
  });
};
