/* showcase · демо «Dashboard» — финансовый дашборд Halo (порт из dashboard/component, русская версия) */
UIKIT_DEMOS['dashboard'] = function (root) {
  var dashHtml = [
    '<div class="ui-dashboard" data-ui-dashboard data-dash-demo data-fit-min="940">',
    '  <div class="ui-dashboard__viewport">',
    '    <div class="ui-dashboard__canvas">',
    '      <div class="ui-dashboard__mist ui-dashboard__mist--1" data-d="m1"></div>',
    '      <div class="ui-dashboard__mist ui-dashboard__mist--2" data-d="m2"></div>',
    '',
    '      <div class="ui-dashboard__brand" data-d="mark">',
    '        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="13" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="16" r="6" fill="var(--ui-accent)"/></svg>',
    '        <span>Halo</span>',
    '      </div>',
    '      <div class="ui-dashboard__nav" data-d="navs" role="tablist" aria-label="Разделы дашборда">',
    '        <div class="ui-dashboard__nav-pill" data-d="navOn" aria-hidden="true"></div>',
    '        <button type="button" role="tab" aria-selected="true">Обзор</button>',
    '        <button type="button" role="tab" aria-selected="false">Ликвидность</button>',
    '        <button type="button" role="tab" aria-selected="false">Маршруты</button>',
    '        <button type="button" role="tab" aria-selected="false">Доход</button>',
    '      </div>',
    '      <div class="ui-dashboard__wallet"><i aria-hidden="true"></i>0x7a…f3</div>',
    '      <div class="ui-dashboard__avatar" aria-hidden="true">MR</div>',
    '',
    '      <div class="ui-dashboard__label ui-dashboard__label--tvl">Общая заблокированная стоимость</div>',
    '      <div class="ui-dashboard__tvl" data-d="tvl"><span data-d="tvlN">$4 820 316</span><span class="ui-dashboard__delta" data-d="tvlP">+12,6%</span></div>',
    '      <div class="ui-dashboard__hs ui-dashboard__hs--1"><span class="ui-dashboard__label">Активные маршруты</span><b data-d="hs1">128</b></div>',
    '      <div class="ui-dashboard__hs ui-dashboard__hs--2"><span class="ui-dashboard__label">Средний APY</span><b data-d="hs2">7,4%</b></div>',
    '      <div class="ui-dashboard__hs ui-dashboard__hs--3"><span class="ui-dashboard__label">Валидаторы</span><b>1 284</b></div>',
    '',
    '      <section class="ui-dashboard__card ui-dashboard__card--a" data-d="cA" aria-label="Доходность">',
    '        <div class="ui-dashboard__mist ui-dashboard__mist--a" data-d="mA"></div>',
    '        <h3 class="ui-dashboard__ct">Доходность</h3>',
    '        <p class="ui-dashboard__cs" data-d="perfSub">Рост 12,6% за неделю</p>',
    '        <div class="ui-dashboard__period" data-d="per" role="tablist" aria-label="Период">',
    '          <div class="ui-dashboard__period-pill" data-d="perOn" aria-hidden="true"></div>',
    '          <button type="button" role="tab" aria-selected="false">24Ч</button>',
    '          <button type="button" role="tab" aria-selected="true">7Д</button>',
    '          <button type="button" role="tab" aria-selected="false">30Д</button>',
    '          <button type="button" role="tab" aria-selected="false">1Г</button>',
    '        </div>',
    '        <svg class="ui-dashboard__chart" data-d="chart" width="856" height="200" viewBox="0 0 856 200" role="img" aria-label="График доходности"></svg>',
    '        <div class="ui-dashboard__calls" data-d="calls"></div>',
    '      </section>',
    '',
    '      <section class="ui-dashboard__card ui-dashboard__card--c" data-d="cC" aria-label="Здоровье сети">',
    '        <h3 class="ui-dashboard__ct">Здоровье сети</h3>',
    '        <p class="ui-dashboard__cs">По всему миру</p>',
    '        <div class="ui-dashboard__hp" data-d="hp">0%</div>',
    '        <div class="ui-dashboard__label ui-dashboard__label--uptime">Аптайм за месяц</div>',
    '        <div class="ui-dashboard__uptime" data-d="up" aria-hidden="true"></div>',
    '        <div class="ui-globe ui-dashboard__globe" data-ui-globe data-d="globe" data-dots="420" data-speed="0.32" data-tilt="0.35" data-label="Глобус сети Halo"></div>',
    '        <svg class="ui-dashboard__orbit" data-d="orbit" width="260" height="260" viewBox="0 0 260 260" aria-hidden="true"></svg>',
    '        <div class="ui-dashboard__call ui-dashboard__call--node" data-d="gn1">Нода · Франкфурт <b>12 мс</b></div>',
    '        <div class="ui-dashboard__call ui-dashboard__call--node" data-d="gn2">Нода · Лиссабон <b>18 мс</b></div>',
    '      </section>',
    '',
    '      <section class="ui-dashboard__card ui-dashboard__card--d" data-d="cD" aria-label="Ликвидность пулов">',
    '        <h3 class="ui-dashboard__ct">Ликвидность</h3>',
    '        <p class="ui-dashboard__cs">По пулам · USD</p>',
    '        <div class="ui-dashboard__pils" data-d="pils"></div>',
    '      </section>',
    '',
    '      <section class="ui-dashboard__card ui-dashboard__card--e" data-d="cE" aria-label="Стейкинг">',
    '        <h3 class="ui-dashboard__ct">Стейкинг</h3>',
    '        <div class="ui-gauge ui-dashboard__gauge" data-ui-gauge data-d="gauge" data-value="58" data-label="Шаг 02" data-caption="заблокировано" aria-label="Доля застейканного капитала"></div>',
    '        <div class="ui-dashboard__stats">',
    '          <div><div class="ui-dashboard__label">APY</div><div class="ui-dashboard__statv" data-d="apy">8,3%</div></div>',
    '          <div><div class="ui-dashboard__label">Награды</div><div class="ui-dashboard__statv" data-d="rw">$18 421</div></div>',
    '          <div><div class="ui-dashboard__label">Разблокировка</div><div class="ui-dashboard__statv">14 дней</div></div>',
    '        </div>',
    '      </section>',
    '',
    '      <section class="ui-dashboard__card ui-dashboard__card--f" data-d="cF" aria-label="Лучший маршрут">',
    '        <h3 class="ui-dashboard__ct">Лучший маршрут</h3>',
    '        <p class="ui-dashboard__cs" data-d="rsub">NOVA → USDX · 3 пула</p>',
    '        <svg class="ui-dashboard__route" data-d="route" width="384" height="200" viewBox="0 0 384 200" aria-hidden="true"></svg>',
    '        <div class="ui-dashboard__nodes" data-d="rnodes"></div>',
    '      </section>',
    '    </div>',
    '  </div>',
    '  <p class="ui-dashboard__hint" aria-hidden="true">Проведите в сторону, чтобы увидеть весь дашборд →</p>',
    '</div>'
  ].join('\n');

  var controls =
    '<div class="sc-row" data-dash-controls style="gap:8px">' +
      '<span class="sc-label">API: подсветить зону или сменить период</span>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-dash-highlight="tvl">TVL</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-dash-highlight="chart">Доходность</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-dash-highlight="health">Здоровье сети</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-dash-highlight="pools">Пулы</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-dash-highlight="stake">Стейкинг</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-dash-highlight="route">Маршрут</button>' +
      '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-dash-highlight="">Сбросить</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-dash-period="2">setPeriod(30Д)</button>' +
    '</div>' +
    '<p class="sc-events" data-dash-out role="status" aria-live="polite">Наведите на график, покрутите глобус, потяните шкалу стейкинга, наведите на столбцы и карточку маршрута.</p>';

  var preview = '<div class="sc-stack" style="width:100%">' + dashHtml + controls + '</div>';

  var apiCode = [
    '<!-- разметка: полный шаблон — в showcase/demos/dashboard.js (порт Halo, дизайн-канвас 1440×880) -->',
    '<div class="ui-dashboard" data-ui-dashboard> … </div>',
    '',
    '<script>',
    '  const dash = UIKit.get(el, "dashboard");',
    '  dash.setPeriod(2);            // 0…3: 24Ч, 7Д, 30Д, 1Г',
    '  dash.highlight("stake");      // tvl | chart | health | pools | stake | route | null',
    '  dash.setPeriods([...]);       // свои данные: sub, tvl, pct, routes, apy, pts, pil, pv',
    '  el.addEventListener("ui:dashboard:period", (e) => console.log(e.detail));',
    '  el.addEventListener("ui:dashboard:nav", (e) => console.log(e.detail));',
    '  el.addEventListener("ui:dashboard:stake", (e) => console.log(e.detail));',
    '</script>'
  ].join('\n');

  root.innerHTML =
    SC.section('Дашборд Halo',
      'Порт исходного компонента Halo под конвенции кита: только токены (SVG/CSS перекрашиваются темой и акцентом), Gauge и Globe — отдельные переиспользуемые эффекты, общий тикер и пауза вне экрана. При ширине контейнера ≥ 1024px канвас 1440×880 масштабируется целиком; ниже — натуральная ширина с внутренним горизонтальным скроллом, чтобы текст оставался читаемым. Всё интерактивно: вкладки шапки, периоды 24Ч/7Д/30Д/1Г, наведение на график (тултип), вращение глобуса, перетаскивание шкалы стейкинга (APY и награды пересчитываются), наведение на столбцы и карточку маршрута.',
      SC.example(preview, apiCode, { dots: false, sandbox: dashHtml })) +

    SC.section('События и API',
      '<p class="sc-note">События: <code>ui:dashboard:nav { index, label }</code>, <code>ui:dashboard:period { index, label }</code>, <code>ui:dashboard:stake { percent }</code> (приходит из вложенного <code>Gauge</code>). API: <code>UIKit.get(el, "dashboard") → { setPeriod(i), setPeriods(list), highlight(zone), layout(), period }</code>. Данные по умолчанию — русские («Рост 12,6% за неделю» и т.д.), суммы в USD; свои периоды передаются через <code>setPeriods</code> (формат как в <code>DEFAULT_PERIODS</code>). При <code>prefers-reduced-motion</code> вход и ambient-движение отключены (статичные финальные состояния), но интерактив и подсветка работают.</p>');

  /* ── Интерактив демо ───────────────────────────────────────────────── */
  var dash = root.querySelector('[data-dash-demo]');
  var out = root.querySelector('[data-dash-out]');
  function log(text) { if (out) out.textContent = text; }
  function api() { return dash ? UIKit.get(dash, 'dashboard') : null; }

  root.addEventListener('ui:dashboard:period', function (e) {
    if (e.target !== dash) return;
    log('ui:dashboard:period → ' + JSON.stringify(e.detail));
  });
  root.addEventListener('ui:dashboard:nav', function (e) {
    if (e.target !== dash) return;
    log('ui:dashboard:nav → ' + JSON.stringify(e.detail));
  });
  root.addEventListener('ui:dashboard:stake', function (e) {
    if (e.target !== dash) return;
    log('ui:dashboard:stake → ' + JSON.stringify(e.detail));
  });
  root.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null;
    if (!t) return;
    var hl = t.closest('[data-dash-highlight]');
    if (hl) {
      var a = api();
      if (a) a.highlight(hl.getAttribute('data-dash-highlight') || null);
      return;
    }
    var per = t.closest('[data-dash-period]');
    if (per) {
      var a2 = api();
      if (a2) a2.setPeriod(parseInt(per.getAttribute('data-dash-period'), 10));
    }
  });
};
