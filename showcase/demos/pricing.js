/* showcase · демо «Pricing» — секция тарифов (потоковая раскладка по мотивам Lumora) */
UIKIT_DEMOS['pricing'] = function (root) {
  var html = [
    '<section class="ui-pricing" data-ui-pricing data-pricing-demo>',
    '  <div class="ui-dot-field ui-pricing__bg" data-ui-dot-field data-gap="14" aria-hidden="true"></div>',
    '  <header class="ui-pricing__head">',
    '    <span class="ui-pricing__pill"><i aria-hidden="true"></i>Планы для любой команды</span>',
    '    <h2 class="ui-pricing__title">Простые тарифы. Серьёзный результат.</h2>',
    '    <div class="ui-pricing__switch">',
    '      <div class="ui-segmented" data-ui-segmented role="radiogroup" aria-label="Период оплаты">',
    '        <span class="ui-segmented__knob" aria-hidden="true"><span class="ui-segmented__knob-in"></span></span>',
    '        <button type="button" class="ui-segmented__item" role="radio" aria-checked="true" data-value="monthly">Помесячно</button>',
    '        <button type="button" class="ui-segmented__item" role="radio" aria-checked="false" data-value="yearly">За год <em>−20%</em></button>',
    '      </div>',
    '    </div>',
    '  </header>',
    '  <div class="ui-pricing__grid" data-pricing-grid></div>',
    '</section>',
    '<p class="sc-events" data-pricing-out role="status" aria-live="polite">Переключите период — цены прокрутятся одометром; выберите тариф — появится событие ui:pricing:select.</p>'
  ].join('\n');

  var code = [
    '<section class="ui-pricing" data-ui-pricing>',
    '  <div class="ui-dot-field ui-pricing__bg" data-ui-dot-field data-layer="background" aria-hidden="true"></div>',
    '  <header class="ui-pricing__head">',
    '    <span class="ui-pricing__pill"><i aria-hidden="true"></i>Планы для любой команды</span>',
    '    <h2 class="ui-pricing__title">Простые тарифы. Серьёзный результат.</h2>',
    '    <div class="ui-pricing__switch">',
    '      <div class="ui-segmented" data-ui-segmented role="radiogroup" aria-label="Период оплаты">',
    '        <span class="ui-segmented__knob" aria-hidden="true"><span class="ui-segmented__knob-in"></span></span>',
    '        <button type="button" class="ui-segmented__item" role="radio" aria-checked="true" data-value="monthly">Помесячно</button>',
    '        <button type="button" class="ui-segmented__item" role="radio" aria-checked="false" data-value="yearly">За год <em>−20%</em></button>',
    '      </div>',
    '    </div>',
    '  </header>',
    '  <div class="ui-pricing__grid" data-pricing-grid></div>',
    '</section>',
    '',
    '<script>',
    '  const pricing = UIKit.get(el, "pricing");',
    '  el.addEventListener("ui:pricing:select", (e) => {',
    '    // { index, plan, period, price }',
    '  });',
    '  pricing.setPlans([{ name: "Старт", monthly: 19, yearly: 182,',
    '    desc: "…", features: ["…"], featured: false, badge: "" }, …]);',
    '</script>'
  ].join('\n');

  /* Для песочницы — только сама секция тарифов (без демо-строки статуса .sc-events) */
  var sectionMarkup = html.slice(0, html.indexOf('</section>') + '</section>'.length);

  root.innerHTML =
    SC.section('Тарифы с жидким переключателем',
      'Карточки строятся из данных (<code>DEFAULT_PLANS</code> или <code>setPlans([...])</code>). Переключатель периода — компонент <code>Segmented</code> (жидкий бегунок, клавиатура). При смене периода цены крутятся <code>Odometer</code> с <code>--ui-ease-liquid</code> за 900ms, подписи «/ мес ↔ / год» и условия оплаты плавно меняются местами. Карточки входят через <code>Reveal</code> (каскад 80ms, translate 28px + blur 6px), фон — <code>DotField</code> с подсветкой от реальных координат карточек (fill для популярного тарифа, свечение углов у остальных). Раскладка потоковая: <code>container-type: inline-size</code>, 3 колонки → 1 колонка при ширине блока ≤ 880px.',
      SC.example(html, code, { dots: false, sandbox: sectionMarkup })) +

    SC.section('Выбор тарифа и API',
      '<p class="sc-note">Выбор тарифа: карточка получает <code>data-selected="true"</code>, кнопка — <code>aria-pressed="true"</code> и подпись «Выбран», событие <code>ui:pricing:select { index, plan, period, price }</code>. Событие периода — <code>ui:pricing:period { period, index }</code>. API: <code>UIKit.get(el, "pricing") → { period, selected, plans, setPeriod("monthly"|"yearly"), setPlans(list), select(i), refreshZones() }</code>. Своё приложение может на <code>ui:pricing:select</code> показать <code>ui-toast</code> (волна 4) или открыть оплату. При reduced-motion все изменения мгновенные, без прокрутки цифр.</p>');

  /* ── Интерактив демо: журнал событий ───────────────────────────────── */
  var pricing = root.querySelector('[data-pricing-demo]');
  var out = root.querySelector('[data-pricing-out]');
  function log(text) { if (out) out.textContent = text; }
  root.addEventListener('ui:pricing:period', function (e) {
    if (e.target !== pricing) return;
    log('ui:pricing:period → ' + JSON.stringify(e.detail));
  });
  root.addEventListener('ui:pricing:select', function (e) {
    if (e.target !== pricing) return;
    log('ui:pricing:select → ' + JSON.stringify(e.detail));
  });
};
