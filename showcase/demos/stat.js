/* showcase · демо «Stat» — карточки показателей */
UIKIT_DEMOS['stat'] = function (root) {
  var up = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
  var down = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
  var grid = 'display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));width:100%';

  var stats =
    '<div style="' + grid + '">' +
      '<div class="ui-stat">' +
        '<div class="ui-stat__head"><span class="ui-stat__label">TVL портфеля</span><span class="ui-stat__delta" data-trend="up">' + up + '12,6%</span></div>' +
        '<div class="ui-stat__value"><span class="ui-odometer" data-ui-odometer data-value="4820316" data-prefix="$" data-animate="true">$4 820 316</span></div>' +
        '<div class="ui-stat__note">За 7 дней · 128 активных маршрутов</div>' +
      '</div>' +
      '<div class="ui-stat">' +
        '<div class="ui-stat__head"><span class="ui-stat__label">Средний APY</span><span class="ui-stat__delta" data-trend="up">' + up + '0,3 п.п.</span></div>' +
        '<div class="ui-stat__value">7,4%</div>' +
        '<div class="ui-stat__note">По всем пулам · 7 дней</div>' +
      '</div>' +
      '<div class="ui-stat">' +
        '<div class="ui-stat__head"><span class="ui-stat__label">Комиссия маршрута</span><span class="ui-stat__delta" data-trend="down">' + down + '0,02%</span></div>' +
        '<div class="ui-stat__value">0,05%<small>средняя</small></div>' +
        '<div class="ui-stat__note">Лучший маршрут — NOVA → USDX</div>' +
      '</div>' +
    '</div>';

  var code = [
    '<div class="ui-stat">',
    '  <div class="ui-stat__head">',
    '    <span class="ui-stat__label">TVL портфеля</span>',
    '    <span class="ui-stat__delta" data-trend="up"><!-- svg-стрелка --> 12,6%</span>',
    '  </div>',
    '  <div class="ui-stat__value">',
    '    <span class="ui-odometer" data-ui-odometer data-value="4820316" data-prefix="$" data-animate="true">$4 820 316</span>',
    '  </div>',
    '  <div class="ui-stat__note">За 7 дней · 128 активных маршрутов</div>',
    '</div>',
    '',
    '<!-- Дельта: data-trend="up|down|flat" (или data-tone="neutral") -->',
    '<!-- Размер: data-size="sm"; дополнительно: .ui-stat__spark (svg), .ui-stat__foot -->'
  ].join('\n');

  var spark =
    '<svg class="ui-stat__spark" viewBox="0 0 120 36" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 30 L15 26 L30 28 L45 20 L60 22 L75 14 L90 17 L105 8 L120 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';

  var extra =
    '<div class="sc-row" style="align-items:stretch;justify-content:center;flex-wrap:wrap;gap:14px">' +
      '<div class="ui-stat" data-size="sm" style="min-width:220px;flex:0 1 280px">' +
        '<div class="ui-stat__head"><span class="ui-stat__label">Застейкано</span><span class="ui-stat__delta" data-trend="flat">58%</span></div>' +
        '<div class="ui-stat__value">$2 795 783</div>' +
        spark +
        '<div class="ui-stat__note">Разблокировка через 14 дней</div>' +
      '</div>' +
      '<div class="ui-stat" data-size="sm" style="min-width:220px;flex:0 1 280px">' +
        '<div class="ui-stat__head"><span class="ui-stat__label">Здоровье сети</span><span class="ui-stat__delta" data-trend="up">' + up + '0,4%</span></div>' +
        '<div class="ui-stat__value">98,2%</div>' +
        '<div class="ui-stat__note">Аптайм за месяц · 1 284 валидатора</div>' +
        '<div class="ui-stat__foot"><span class="ui-badge" data-variant="success" data-size="sm"><i class="ui-badge__dot" aria-hidden="true"></i>Все ноды онлайн</span></div>' +
      '</div>' +
    '</div>';

  var ecode = [
    '<!-- Компактная карточка со спарклайном и футером -->',
    '<div class="ui-stat" data-size="sm">',
    '  <div class="ui-stat__head">',
    '    <span class="ui-stat__label">Застейкано</span>',
    '    <span class="ui-stat__delta" data-trend="flat">58%</span>',
    '  </div>',
    '  <div class="ui-stat__value">$2 795 783</div>',
    '  <svg class="ui-stat__spark" viewBox="0 0 120 36" preserveAspectRatio="none">…</svg>',
    '  <div class="ui-stat__note">Разблокировка через 14 дней</div>',
    '</div>'
  ].join('\n');

  root.innerHTML =
    SC.section('Показатели',
      'Карточка метрики: метка (<code>.ui-stat__label</code>, моно-капс), значение (<code>.ui-stat__value</code> — сюда естественно встраивается <a class="ui-link" href="#/odometer">Odometer</a> для count-up), дельта (<code>.ui-stat__delta</code>: <code>data-trend="up"</code> — success, <code>"down"</code> — danger, <code>"flat"</code> или <code>data-tone="neutral"</code> — нейтрально) и пояснение (<code>.ui-stat__note</code>). Всё на токенах — тема и акцент применяются автоматически.',
      SC.example(stats, code, { col: true })) +
    SC.section('Компактный размер, спарклайн и футер',
      'Модификатор <code>data-size="sm"</code> уменьшает отступы и кегль — для сайдбаров и плотных сеток. Слот <code>.ui-stat__spark</code> принимает SVG-спарклайн (растягивается по ширине, цвет — <code>currentColor</code>), <code>.ui-stat__foot</code> — бейджи и ссылки. Внутри значения можно использовать <code>&lt;small&gt;</code> для единицы измерения.',
      SC.example(extra, ecode, { col: true })) +
    SC.section('Практика',
      '<p class="sc-note">Числа форматируйте под локаль проекта: для русского — <code>Intl.NumberFormat("ru-RU")</code> (неразрывные пробелы в разрядах). Для анимированного появления значения ставьте на <code>.ui-odometer</code> атрибут <code>data-animate="true"</code> — счётчик доедет от нуля при попадании в экран. Отрицательную дельту показывайте со знаком минус и <code>data-trend="down"</code>, нулевую — <code>data-trend="flat"</code>.</p>');
};
