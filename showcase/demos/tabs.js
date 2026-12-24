/* showcase · демо «Tabs» — вкладки с жидким бегунком */
UIKIT_DEMOS['tabs'] = function (root) {
  var line =
    '<div class="ui-tabs" data-ui-tabs data-tabs-main style="width:100%;max-width:680px">' +
      '<div class="ui-tabs__list" role="tablist" aria-label="Разделы портфеля">' +
        '<button type="button" class="ui-tabs__tab" data-value="overview" aria-selected="true">Обзор</button>' +
        '<button type="button" class="ui-tabs__tab" data-value="pools">Пулы</button>' +
        '<button type="button" class="ui-tabs__tab" data-value="routes">Маршруты</button>' +
        '<button type="button" class="ui-tabs__tab" data-value="history" disabled>История</button>' +
      '</div>' +
      '<div class="ui-tabs__panel" data-tab-panel="overview">' +
        '<div class="ui-alert" data-tone="info"><span class="ui-alert__icon" aria-hidden="true">' + SC.icon('info') + '</span><div class="ui-alert__body"><div class="ui-alert__title">Обзор портфеля</div><div class="ui-alert__text">TVL $4 820 316 · средний APY 7,4% · 128 активных маршрутов. Данные за 7 дней.</div></div></div>' +
      '</div>' +
      '<div class="ui-tabs__panel" data-tab-panel="pools">' +
        '<div class="ui-cluster"><span class="ui-badge" data-variant="success">Nova · 8,6%</span><span class="ui-badge" data-variant="success">Vela · 8,1%</span><span class="ui-badge" data-variant="warning">Delta · 7,6%</span><span class="ui-badge">Lyra · 6,9%</span></div>' +
      '</div>' +
      '<div class="ui-tabs__panel" data-tab-panel="routes">' +
        '<p class="ui-text-body-sm ui-text-muted" style="margin:0">Лучший маршрут недели — NOVA → USDX: 3 пула, комиссия 0,05%, время исполнения 1,8 с.</p>' +
      '</div>' +
      '<div class="ui-tabs__panel" data-tab-panel="history">' +
        '<p class="ui-text-body-sm ui-text-muted" style="margin:0">История операций (вкладка отключена: <code>disabled</code>).</p>' +
      '</div>' +
    '</div>' +
    '<div class="sc-row" style="justify-content:center">' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-tabs-set="overview">API: select("overview")</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-tabs-set="routes">API: select("routes")</button>' +
    '</div>' +
    '<p class="sc-events" data-tabs-out role="status" aria-live="polite">Событие: ui:tabs:change { index, value, previous }</p>';

  var code = [
    '<div class="ui-tabs" data-ui-tabs>',
    '  <div class="ui-tabs__list" role="tablist" aria-label="Разделы портфеля">',
    '    <button type="button" class="ui-tabs__tab" data-value="overview" aria-selected="true">Обзор</button>',
    '    <button type="button" class="ui-tabs__tab" data-value="pools">Пулы</button>',
    '    <button type="button" class="ui-tabs__tab" data-value="routes">Маршруты</button>',
    '  </div>',
    '  <div class="ui-tabs__panel" data-tab-panel="overview">…</div>',
    '  <div class="ui-tabs__panel" data-tab-panel="pools">…</div>',
    '  <div class="ui-tabs__panel" data-tab-panel="routes">…</div>',
    '</div>',
    '',
    '<!-- JS: link id/aria-controls/aria-labelledby, role="tab"/"tabpanel", бегунок, клавиатура ←/→/Home/End -->',
    '<script>UIKit.get(el, "tabs").select("pools");</script>'
  ].join('\n');

  var pill =
    '<div class="ui-tabs" data-ui-tabs data-variant="pill" style="width:100%;max-width:520px">' +
      '<div class="ui-tabs__list" role="tablist" aria-label="Период">' +
        '<button type="button" class="ui-tabs__tab" data-value="24h">24 часа</button>' +
        '<button type="button" class="ui-tabs__tab" data-value="7d" aria-selected="true">7 дней</button>' +
        '<button type="button" class="ui-tabs__tab" data-value="30d">30 дней</button>' +
        '<button type="button" class="ui-tabs__tab" data-value="1y">Год</button>' +
      '</div>' +
      '<div class="ui-tabs__panel" data-tab-panel="24h"><p class="ui-text-h3" style="margin:0">+1,8%</p><p class="ui-text-body-sm ui-text-muted" style="margin:4px 0 0">За сутки · TVL $4 702 114</p></div>' +
      '<div class="ui-tabs__panel" data-tab-panel="7d"><p class="ui-text-h3" style="margin:0">+12,6%</p><p class="ui-text-body-sm ui-text-muted" style="margin:4px 0 0">За 7 дней · TVL $4 820 316</p></div>' +
      '<div class="ui-tabs__panel" data-tab-panel="30d"><p class="ui-text-h3" style="margin:0">+21,4%</p><p class="ui-text-body-sm ui-text-muted" style="margin:4px 0 0">За 30 дней · TVL $5 412 880</p></div>' +
      '<div class="ui-tabs__panel" data-tab-panel="1y"><p class="ui-text-h3" style="margin:0">+148%</p><p class="ui-text-body-sm ui-text-muted" style="margin:4px 0 0">За год · TVL $5 412 880</p></div>' +
    '</div>';

  var pcode = [
    '<!-- Вариант «пилюля»: акцентный бегунок внутри капсулы -->',
    '<div class="ui-tabs" data-ui-tabs data-variant="pill">',
    '  <div class="ui-tabs__list" role="tablist" aria-label="Период">',
    '    <button type="button" class="ui-tabs__tab" data-value="24h">24 часа</button>',
    '    <button type="button" class="ui-tabs__tab" data-value="7d" aria-selected="true">7 дней</button>',
    '    …',
    '  </div>',
    '  <div class="ui-tabs__panel" data-tab-panel="7d">…</div>',
    '</div>'
  ].join('\n');

  root.innerHTML =
    SC.section('Линия-бегунок',
      'Разметка: <code>.ui-tabs[data-ui-tabs]</code> → <code>.ui-tabs__list[role="tablist"]</code> с кнопками <code>.ui-tabs__tab[data-value]</code> и панели <code>.ui-tabs__panel[data-tab-panel]</code>. JS связывает вкладки и панели (<code>id</code>, <code>aria-controls</code>, <code>aria-selected</code>, <code>aria-labelledby</code>, <code>role="tab"</code>/<code>"tabpanel"</code>), прячет неактивные панели и двигает акцентный бегунок: он плавно перетекает к активной вкладке (<code>--ui-dur-liquid</code>, ease-out) и пересчитывается при ресайзе и загрузке шрифтов. Клавиатура: <code>←/→</code> (по кругу), <code>Home/End</code>; активная вкладка следует за фокусом (roving tabindex). Отключённые вкладки (<code>disabled</code>) пропускаются. Начальная вкладка — <code>aria-selected="true"</code> или первая.',
      SC.example(line, code, { col: true })) +
    SC.section('Пилюля-бегунок',
      '<code>data-variant="pill"</code> — бегунок становится акцентной пилюлей внутри капсулы (как у <a class="ui-link" href="#/segmented">Segmented</a>), текст активной вкладки — контрастный. Список вкладок прокручивается по горизонтали, если не помещается.',
      SC.example(pill, pcode, { col: true })) +
    SC.section('API и события',
      '<p class="sc-note">API: <code>UIKit.get(el, "tabs") → { value, index, select(valueOrIndex), refresh() }</code>. Событие: <code>ui:tabs:change { index, value, previous }</code>. Без JS видны все панели (контент не теряется); бегунок появляется только после монтирования. Для переключателей без контентных панелей (период, вид графика) используйте <a class="ui-link" href="#/segmented">Segmented</a>.</p>');

  var out = root.querySelector('[data-tabs-out]');
  root.addEventListener('ui:tabs:change', function (e) {
    if (out) out.textContent = 'ui:tabs:change → ' + JSON.stringify(e.detail);
  });
  root.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-tabs-set]');
    if (!b) return;
    var main = root.querySelector('[data-tabs-main]');
    var api = main && UIKit.get(main, 'tabs');
    if (api) api.select(b.getAttribute('data-tabs-set'));
  });
};
