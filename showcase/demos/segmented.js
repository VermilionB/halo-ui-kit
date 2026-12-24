/* showcase · демо «Segmented» — жидкий бегунок (JS-компонент) */
UIKIT_DEMOS['segmented'] = function (root) {
  var period =
    '<div class="sc-stack" style="max-width:420px;align-items:flex-start">' +
      '<div class="ui-segmented" id="seg-main" data-ui-segmented role="radiogroup" aria-label="Период оплаты">' +
        '<span class="ui-segmented__knob" aria-hidden="true"><span class="ui-segmented__knob-in"></span></span>' +
        '<button type="button" class="ui-segmented__item" role="radio" aria-checked="true" data-value="monthly">Помесячно</button>' +
        '<button type="button" class="ui-segmented__item" role="radio" aria-checked="false" data-value="yearly">За год <em>−20%</em></button>' +
      '</div>' +
      '<div class="sc-row">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-seg-api="monthly">API: set(\'monthly\')</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-seg-api="yearly">API: set(\'yearly\')</button>' +
      '</div>' +
      '<p class="sc-events" data-seg-out role="status" aria-live="polite">Значение: monthly</p>' +
    '</div>';

  var sizes = [
    '<div class="ui-segmented" data-ui-segmented data-size="sm" role="radiogroup" aria-label="Вид графика (sm)">',
    '  <span class="ui-segmented__knob" aria-hidden="true"><span class="ui-segmented__knob-in"></span></span>',
    '  <button type="button" class="ui-segmented__item" role="radio" aria-checked="true" data-value="line">Линия</button>',
    '  <button type="button" class="ui-segmented__item" role="radio" aria-checked="false" data-value="bars">Столбцы</button>',
    '</div>',
    '',
    '<div class="ui-segmented" data-ui-segmented role="radiogroup" aria-label="Вид графика (md)">',
    '  <span class="ui-segmented__knob" aria-hidden="true"><span class="ui-segmented__knob-in"></span></span>',
    '  <button type="button" class="ui-segmented__item" role="radio" aria-checked="true" data-value="24h">24H</button>',
    '  <button type="button" class="ui-segmented__item" role="radio" aria-checked="false" data-value="7d">7D</button>',
    '  <button type="button" class="ui-segmented__item" role="radio" aria-checked="false" data-value="30d">30D</button>',
    '  <button type="button" class="ui-segmented__item" role="radio" aria-checked="false" data-value="1y">1Y</button>',
    '</div>',
    '',
    '<div class="ui-segmented" data-ui-segmented data-size="lg" role="radiogroup" aria-label="Вид графика (lg)">',
    '  <span class="ui-segmented__knob" aria-hidden="true"><span class="ui-segmented__knob-in"></span></span>',
    '  <button type="button" class="ui-segmented__item" role="radio" aria-checked="true" data-value="a">Портфель</button>',
    '  <button type="button" class="ui-segmented__item" role="radio" aria-checked="false" data-value="b">Сравнение</button>',
    '</div>'
  ].join('\n');

  var block =
    '<div class="ui-segmented" data-ui-segmented data-block data-value="pro" role="radiogroup" aria-label="Тариф" style="max-width:440px">' +
      '<span class="ui-segmented__knob" aria-hidden="true"><span class="ui-segmented__knob-in"></span></span>' +
      '<button type="button" class="ui-segmented__item" role="radio" aria-checked="false" data-value="start">Старт</button>' +
      '<button type="button" class="ui-segmented__item" role="radio" aria-checked="true" data-value="pro">Про</button>' +
      '<button type="button" class="ui-segmented__item" role="radio" aria-checked="false" data-value="scale">Масштаб</button>' +
    '</div>';

  root.innerHTML =
    SC.section('Период оплаты',
      'Жидкий бегунок едет по <code>--ui-ease-liquid</code> за <code>--ui-dur-liquid</code> (520ms) и в пути растягивается <code>scaleX</code> до 1.11 — как переключатель в Lumora. Клавиатура: <code>←/→</code>, <code>Home/End</code>, <code>Tab</code> — внутри группы. Событие <code>ui:segmented:change</code>, API — <code>UIKit.get(el, "segmented")</code>.',
      SC.example(period, period)) +

    SC.section('Размеры',
      'Три размера: <code>sm</code> 36px, <code>md</code> 44px (по умолчанию), <code>lg</code> 52px. Без JS активный пункт всё равно залит акцентом (см. CSS-фолбэк).',
      SC.example(sizes, sizes)) +

    SC.section('На всю ширину',
      '<code>data-block</code> растягивает переключатель и уравнивает пункты. Начальный выбор можно задать атрибутом <code>data-value="pro"</code> на корне.',
      SC.example(block, block)) +

    SC.section('Разметка и API', '',
      SC.example('',
        '<div class="ui-segmented" data-ui-segmented role="radiogroup" aria-label="Период">\n' +
        '  <span class="ui-segmented__knob" aria-hidden="true"><span class="ui-segmented__knob-in"></span></span>\n' +
        '  <button type="button" class="ui-segmented__item" role="radio" aria-checked="true" data-value="monthly">Помесячно</button>\n' +
        '  <button type="button" class="ui-segmented__item" role="radio" aria-checked="false" data-value="yearly">За год <em>−20%</em></button>\n' +
        '</div>\n\n' +
        '<script>\n' +
        '  // Событие (всплывает)\n' +
        '  segmentedEl.addEventListener("ui:segmented:change", (e) => {\n' +
        '    console.log(e.detail.value, e.detail.index, e.detail.previous);\n' +
        '  });\n\n' +
        '  // API\n' +
        '  UIKit.get(segmentedEl, "segmented").set("yearly");\n' +
        '</script>\n\n' +
        '<!-- если элементы добавили в DOM позже — UIKit сам смонтирует их (MutationObserver) -->'));

  /* ── Интерактив: события и API ────────────────────────────────────── */
  var out = root.querySelector('[data-seg-out]');
  root.addEventListener('ui:segmented:change', function (e) {
    if (out) out.textContent = 'ui:segmented:change → ' + JSON.stringify(e.detail);
  });
  root.querySelectorAll('[data-seg-api]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var seg = root.querySelector('#seg-main');
      var api = seg && UIKit.get(seg, 'segmented');
      if (api) api.set(btn.getAttribute('data-seg-api'));
    });
  });
};
