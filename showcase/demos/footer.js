/* showcase · демо «Footer» — подвал сайта */
UIKIT_DEMOS['footer'] = function (root) {
  var logo = '<svg viewBox="0 0 32 32" width="26" height="26" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="13" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="16" r="6" fill="var(--ui-accent)"/></svg>';
  var col = function (title, links) {
    return '<div class="ui-footer__col"><div class="ui-footer__title">' + title + '</div>' +
      links.map(function (l) { return '<a class="ui-footer__link" href="#/footer">' + l + '</a>'; }).join('') +
    '</div>';
  };

  var footer =
    '<footer class="ui-footer" style="border-radius:var(--ui-radius-xl);overflow:hidden;box-shadow:inset 0 0 0 1px var(--ui-line);width:100%">' +
      '<div class="ui-footer__in">' +
        '<div class="ui-footer__brand">' +
          '<a class="ui-footer__logo" href="#/footer">' + logo + 'Halo</a>' +
          '<p class="ui-footer__about">AI-ассистент для портфеля ликвидности: следит за доходностью, рисками и маршрутами обмена.</p>' +
          '<span class="ui-badge" data-variant="success" data-size="sm"><i class="ui-badge__dot" aria-hidden="true"></i>Все системы работают</span>' +
        '</div>' +
        '<nav class="ui-footer__cols" aria-label="Подвал сайта">' +
          col('Продукт', ['Возможности', 'Тарифы', 'Дашборд', 'Обновления']) +
          col('Ресурсы', ['Документация', 'API', 'Статус', 'Сообщество']) +
          col('Компания', ['О нас', 'Блог', 'Карьера', 'Контакты']) +
        '</nav>' +
      '</div>' +
      '<div class="ui-footer__bottom">' +
        '<div class="ui-footer__in ui-footer__bottom-in">' +
          '<span>© 2026 Halo. Все права защищены.</span>' +
          '<div class="ui-footer__legal">' +
            '<a class="ui-footer__link" href="#/footer">Конфиденциальность</a>' +
            '<a class="ui-footer__link" href="#/footer">Условия</a>' +
            '<span class="ui-footer__status"><i aria-hidden="true"></i>uptime 99,98%</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</footer>';

  var code = [
    '<footer class="ui-footer">',
    '  <div class="ui-footer__in">                                  <!-- верх: бренд + колонки -->',
    '    <div class="ui-footer__brand">',
    '      <a class="ui-footer__logo" href="/">…логотип… Halo</a>',
    '      <p class="ui-footer__about">Короткое описание продукта.</p>',
    '    </div>',
    '    <nav class="ui-footer__cols" aria-label="Подвал сайта">',
    '      <div class="ui-footer__col">',
    '        <div class="ui-footer__title">Продукт</div>',
    '        <a class="ui-footer__link" href="/features">Возможности</a>',
    '        <a class="ui-footer__link" href="/pricing">Тарифы</a>',
    '      </div>',
    '      …',
    '    </nav>',
    '  </div>',
    '  <div class="ui-footer__bottom">',
    '    <div class="ui-footer__in ui-footer__bottom-in">',
    '      <span>© 2026 Halo</span>',
    '      <div class="ui-footer__legal">',
    '        <a class="ui-footer__link" href="/privacy">Конфиденциальность</a>',
    '        <span class="ui-footer__status"><i></i>uptime 99,98%</span>',
    '      </div>',
    '    </div>',
    '  </div>',
    '</footer>'
  ].join('\n');

  root.innerHTML =
    SC.section('Подвал с колонками ссылок',
      'CSS-only: <code>.ui-footer</code> → <code>.ui-footer__in</code> (сетка: бренд + колонки), <code>.ui-footer__brand</code> (логотип <code>__logo</code>, описание <code>__about</code>, бейдж статуса), <code>.ui-footer__cols</code> с колонками <code>__col</code> (заголовок <code>__title</code> — моно-капс, ссылки <code>__link</code>), нижняя полоса <code>__bottom</code> / <code>__bottom-in</code> с копирайтом и юридическими ссылками (<code>__legal</code>, статус <code>__status</code>). Ширина контента — <code>--ui-container-max</code>, отступы — <code>--ui-gutter</code>.',
      SC.example(footer, code, { col: true })) +
    SC.section('Адаптив и доступность',
      '<p class="sc-note">На ширине ≤ 760px верхняя часть складывается в одну колонку, а колонки ссылок перестраиваются в сетку <code>auto-fit minmax(140px, 1fr)</code>; нижняя полоса переносится по строкам. Навигация подвала обёрнута в <code>&lt;nav aria-label="Подвал сайта"&gt;</code>, ссылки — настоящие <code>&lt;a&gt;</code> с видимым <code>:focus-visible</code>. Не дублируйте в подвале всю навигацию шапки — оставьте 2–4 группы по 3–5 ссылок.</p>');
};
