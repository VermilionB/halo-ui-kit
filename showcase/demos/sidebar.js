/* showcase · демо «Sidebar» — боковая панель приложения */
UIKIT_DEMOS['sidebar'] = function (root) {
  var link = function (icon, label, current, badge) {
    return '<a class="ui-sidebar__link" href="#/sidebar"' + (current ? ' aria-current="page"' : '') + '>' +
      SC.icon(icon) + '<span>' + label + '</span>' + (badge ? '<span class="ui-sidebar__badge">' + badge + '</span>' : '') +
    '</a>';
  };
  var burger = '<button type="button" class="ui-btn ui-icon-btn sc-sb-burger" data-variant="ghost" data-sidebar-toggle="sc-sidebar-demo" aria-label="Открыть меню"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>';

  var preview =
    '<style>.sc-sb-burger{display:none}@media (max-width:900px){.sc-sb-burger{display:inline-grid}}</style>' +
    '<div style="display:flex;width:100%;height:440px;position:relative;overflow:hidden;border-radius:var(--ui-radius-xl);box-shadow:inset 0 0 0 1px var(--ui-line);background:var(--ui-bg)">' +
      '<aside class="ui-sidebar" data-ui-sidebar id="sc-sidebar-demo" aria-label="Навигация приложения">' +
        '<div class="ui-sidebar__head">' +
          '<span class="ui-sidebar__title">Halo</span>' +
          '<button type="button" class="ui-btn ui-icon-btn ui-sidebar__close" data-variant="ghost" data-sidebar-close aria-label="Закрыть меню">' + SC.icon('x') + '</button>' +
        '</div>' +
        '<nav class="ui-sidebar__nav" aria-label="Разделы">' +
          '<div class="ui-sidebar__group">' +
            '<div class="ui-sidebar__label">Портфель</div>' +
            link('chart', 'Обзор', true) +
            link('wallet', 'Пулы', false, '6') +
            link('arrow-right', 'Маршруты') +
          '</div>' +
          '<div class="ui-sidebar__group">' +
            '<div class="ui-sidebar__label">Аналитика</div>' +
            link('globe', 'Отчёты') +
            link('sliders', 'Настройки') +
          '</div>' +
        '</nav>' +
        '<div class="ui-sidebar__foot">v1.0.0 · демо-приложение</div>' +
      '</aside>' +
      '<div style="flex:1;min-width:0;display:flex;flex-direction:column">' +
        '<div style="display:flex;align-items:center;gap:10px;height:56px;padding:0 16px;box-shadow:inset 0 -1px 0 var(--ui-line)">' + burger +
          '<span class="ui-text-body-sm ui-text-muted">Портфель / <b style="color:var(--ui-text);font-weight:500">Обзор</b></span>' +
        '</div>' +
        '<div style="flex:1;overflow:auto;padding:20px 18px;background:radial-gradient(80% 100% at 100% 0%, var(--ui-mist-2), transparent 70%), var(--ui-bg-sunken)">' +
          '<div class="ui-text-h3">Контент приложения</div>' +
          '<p class="ui-text-body-sm ui-text-muted" style="max-width:44ch;margin:6px 0 14px">На десктопе сайдбар — колонка в потоке. На ширине ≤ 900px он выезжает слева поверх контента: кнопка-бургер в этой псевдо-шапке открывает его (на 1440px кнопка скрыта, на 390px — видна).</p>' +
          '<div class="ui-card" data-variant="glass" style="max-width:320px"><div class="ui-card__head"><h3 class="ui-card__title">TVL портфеля</h3><p class="ui-card__desc">7 дней · +12,6%</p></div></div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<p class="sc-events" data-sidebar-out role="status" aria-live="polite">События: ui:sidebar:open / close</p>';

  var code = [
    '<aside class="ui-sidebar" data-ui-sidebar id="app-sidebar" aria-label="Навигация">',
    '  <div class="ui-sidebar__head">',
    '    <span class="ui-sidebar__title">Halo</span>',
    '    <button type="button" class="ui-btn ui-icon-btn ui-sidebar__close" data-variant="ghost" data-sidebar-close aria-label="Закрыть меню">…</button>',
    '  </div>',
    '  <nav class="ui-sidebar__nav">',
    '    <div class="ui-sidebar__group">',
    '      <div class="ui-sidebar__label">Портфель</div>',
    '      <a class="ui-sidebar__link" href="/" aria-current="page"><!-- svg --><span>Обзор</span></a>',
    '      <a class="ui-sidebar__link" href="/pools"><!-- svg --><span>Пулы</span><span class="ui-sidebar__badge">6</span></a>',
    '    </div>',
    '  </nav>',
    '  <div class="ui-sidebar__foot">v1.0.0</div>',
    '</aside>',
    '',
    '<!-- кнопка в контенте (видна на ≤ 900px): значение = id сайдбара -->',
    '<button type="button" class="ui-btn ui-icon-btn" data-sidebar-toggle="app-sidebar" aria-label="Открыть меню">…</button>'
  ].join('\n');

  root.innerHTML =
    SC.section('Каркас приложения с сайдбаром',
      'Разметка: <code>&lt;aside class="ui-sidebar" data-ui-sidebar id="…"&gt;</code> с шапкой (<code>__head</code> + кнопка закрытия <code>[data-sidebar-close]</code>), прокручиваемой навигацией (<code>__nav</code> → группы <code>__group</code> с подписью <code>__label</code> и ссылками <code>__link</code>, активная — <code>aria-current="page"</code>, счётчик — <code>__badge</code>) и подвалом (<code>__foot</code>). На десктопе сайдбар — колонка в потоке шириной <code>--ui-sidebar-w</code> (248px). На ширине ≤ 900px он становится off-canvas: выезжает слева с затемнением-фоном (JS создаёт backdrop), блокирует прокрутку страницы, запирает фокус и закрывается по <code>Esc</code>, клику по фону, крестику, клику по ссылке и при возврате на десктопную ширину. Кнопка-переключатель в контенте: <code>[data-sidebar-toggle="id сайдбара"]</code>.',
      SC.example(preview, code, { col: true })) +
    SC.section('API и события',
      '<p class="sc-note">API: <code>UIKit.get(el, "sidebar") → { open(), close(), toggle(), isOpen }</code>. События: <code>ui:sidebar:open {}</code>, <code>ui:sidebar:close {}</code>. Компонент использует <code>UIKit.overlays</code> (lockScroll, trapFocus), поэтому ведёт себя так же предсказуемо, как <a class="ui-link" href="#/drawer">Drawer</a>. Для разового выдвижного меню настроек лучше подойдёт <code>Drawer</code>, для постоянной навигации приложения — <code>Sidebar</code>.</p>') +
    SC.section('Практика',
      '<p class="sc-note">Группируйте ссылки по 4–7 пунктов с подписями <code>.ui-sidebar__label</code>; активный раздел подсвечивается акцентом (<code>aria-current="page"</code>). На мобильных пункты становятся 44px высотой. Сайдбар не должен быть единственным способом навигации на мобильных — бургер всегда остаётся в шапке приложения.</p>');

  var out = root.querySelector('[data-sidebar-out]');
  root.addEventListener('ui:sidebar:open', function () { if (out) out.textContent = 'ui:sidebar:open → меню открыто (off-canvas на ≤ 900px)'; });
  root.addEventListener('ui:sidebar:close', function () { if (out) out.textContent = 'ui:sidebar:close → меню закрыто'; });
};
