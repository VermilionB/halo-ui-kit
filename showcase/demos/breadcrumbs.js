/* showcase · демо «Breadcrumbs» — хлебные крошки */
UIKIT_DEMOS['breadcrumbs'] = function (root) {
  var crumb = function (trail, compact) {
    return '<nav class="ui-breadcrumbs"' + (compact ? ' data-compact' : '') + ' aria-label="Хлебные крошки">' +
      '<ol class="ui-breadcrumbs__list">' +
        trail.map(function (c, i) {
          var last = i === trail.length - 1;
          return '<li class="ui-breadcrumbs__item">' +
            (last
              ? '<span class="ui-breadcrumbs__current" aria-current="page">' + c + '</span>'
              : '<a class="ui-breadcrumbs__link" href="#/breadcrumbs">' + c + '</a>') +
          '</li>';
        }).join('') +
      '</ol>' +
    '</nav>';
  };

  var basic = '<div class="sc-stack" style="max-width:620px;width:100%">' +
    '<span class="sc-label">Обычный путь</span>' + crumb(['Главная', 'Портфель', 'Маршруты']) +
  '</div>';

  var code = [
    '<nav class="ui-breadcrumbs" aria-label="Хлебные крошки">',
    '  <ol class="ui-breadcrumbs__list">',
    '    <li class="ui-breadcrumbs__item"><a class="ui-breadcrumbs__link" href="/">Главная</a></li>',
    '    <li class="ui-breadcrumbs__item"><a class="ui-breadcrumbs__link" href="/portfolio">Портфель</a></li>',
    '    <li class="ui-breadcrumbs__item"><span class="ui-breadcrumbs__current" aria-current="page">Маршруты</span></li>',
    '  </ol>',
    '</nav>'
  ].join('\n');

  var long =
    '<div class="sc-stack" style="max-width:620px;width:100%">' +
      '<span class="sc-label">Длинный путь · переносится</span>' +
      crumb(['Главная', 'Портфель', 'Аналитика', 'Отчёты', 'Налоговый отчёт за декабрь']) +
    '</div>' +
    '<div class="sc-stack" style="max-width:620px;width:100%">' +
      '<span class="sc-label">data-compact · на ≤ 560px остаются первый и текущий пункты</span>' +
      crumb(['Главная', 'Портфель', 'Аналитика', 'Отчёты', 'Налоговый отчёт'], true) +
    '</div>';

  var lcode = [
    '<!-- Длинный путь переносится по строкам (flex-wrap), текущий пункт обрезается многоточием -->',
    '<nav class="ui-breadcrumbs" aria-label="Хлебные крошки">…</nav>',
    '',
    '<!-- data-compact: на ширине ≤ 560px промежуточные пункты скрываются -->',
    '<nav class="ui-breadcrumbs" data-compact aria-label="Хлебные крошки">…</nav>'
  ].join('\n');

  root.innerHTML =
    SC.section('Путь по разделам',
      'Семантическая навигация: <code>&lt;nav aria-label&gt;</code> + упорядоченный список <code>&lt;ol&gt;</code>. Ссылки — <code>.ui-breadcrumbs__link</code>, текущая страница — <code>.ui-breadcrumbs__current</code> с <code>aria-current="page"</code> (это не ссылка). Разделители-слэши рисуются псевдоэлементом <code>::before</code> и не попадают в текст для скринридеров. Длинные названия переносятся по строкам, текущий пункт обрезается многоточием.',
      SC.example(basic, code, { col: true })) +
    SC.section('Длинный путь и адаптив',
      'На узких экранах <code>data-compact</code> на <code>&lt;nav&gt;</code> скрывает промежуточные пункты (≤ 560px) — остаются первый и текущий, путь не занимает пол-экрана. Без <code>data-compact</code> список просто переносится.',
      SC.example(long, lcode, { col: true })) +
    SC.section('Практика',
      '<p class="sc-note">Крошки уместны на вложенных страницах (3+ уровня), но не на главной. Последний пункт — текст, а не ссылка; у <code>ol</code> не убирайте семантику списка. Для больших путей с глубокой вложенностью в приложениях в паре с крошками хорошо работает кнопка «Назад» в <a class="ui-link" href="#/header">Header</a>.</p>');
};
