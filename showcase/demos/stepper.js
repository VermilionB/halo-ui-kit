/* showcase · демо «Stepper» — числовое поле со счётчиком */
UIKIT_DEMOS['stepper'] = function (root) {
  var preview =
    '<div class="sc-row" style="flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:26px 32px">' +
      '<div class="sc-stack" style="gap:6px;align-items:flex-start">' +
        '<span class="sc-label">Количество маршрутов · 1–12</span>' +
        '<div class="ui-stepper" data-ui-stepper data-stepper-a data-min="1" data-max="12" data-step="1" data-value="3" data-label="Количество маршрутов"></div>' +
      '</div>' +
      '<div class="sc-stack" style="gap:6px;align-items:flex-start">' +
        '<span class="sc-label">Лимит газа · шаг 5%</span>' +
        '<div class="ui-stepper" data-ui-stepper data-stepper-b data-min="0" data-max="100" data-step="5" data-value="25" data-suffix="%" data-label="Лимит газа"></div>' +
      '</div>' +
      '<div class="sc-stack" style="gap:6px;align-items:flex-start">' +
        '<span class="sc-label">Компактный · шаг 0,5</span>' +
        '<div class="ui-stepper" data-ui-stepper data-size="sm" data-min="0" data-max="20" data-step="0.5" data-value="2.5" data-label="Плечо"></div>' +
      '</div>' +
    '</div>' +
    '<div class="sc-row" style="justify-content:center">' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-stepper-set="9">API: set(9)</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-stepper-up>API: stepUp()</button>' +
    '</div>' +
    '<p class="sc-events" data-stepper-out role="status" aria-live="polite">Событие: ui:stepper:change { value, previous }</p>';

  var code = [
    '<!-- Пустой контейнер: JS строит кнопки «−/+», поле и единицу измерения -->',
    '<div class="ui-stepper" data-ui-stepper data-min="1" data-max="12" data-step="1" data-value="3"',
    '     data-label="Количество маршрутов"></div>',
    '',
    '<!-- С суффиксом и компактным размером -->',
    '<div class="ui-stepper" data-ui-stepper data-size="sm" data-min="0" data-max="100" data-step="5"',
    '     data-value="25" data-suffix="%" data-label="Лимит газа"></div>',
    '',
    '<script>',
    '  const stepper = UIKit.get(el, "stepper");',
    '  stepper.set(9);  stepper.stepUp();  stepper.stepDown();',
    '  el.addEventListener("ui:stepper:change", (e) => console.log(e.detail.value));',
    '</script>'
  ].join('\n');

  root.innerHTML =
    SC.section('Число со счётчиком',
      'Разметка минимальная: <code>.ui-stepper[data-ui-stepper]</code> с <code>data-min</code>, <code>data-max</code>, <code>data-step</code>, <code>data-value</code>, <code>data-suffix</code> и <code>data-label</code>. JS строит кнопки «−/+» (44px-пилюля: 36px кнопки + паддинг 4px; на мобильных кнопки 40px), поле ввода с <code>role="spinbutton"</code>, <code>aria-valuemin/max/now/valuetext</code> и единицу измерения. Кнопки блокируются на границах <code>min</code>/<code>max</code> (если <code>data-max</code> не задан — верхней границы нет). В поле можно печатать: значение применяется по <code>Enter</code> или потере фокуса, приводится к шагу и границам; <code>Esc</code> возвращает текущее значение. Клавиатура: <code>↑/→</code> — плюс шаг, <code>↓/←</code> — минус шаг, <code>PageUp/PageDown</code> — ×10, <code>Home/End</code> — границы. Дробные значения показываются с запятой («2,5»), в <code>aria-valuenow</code> — машинное число.',
      SC.example(preview, code, { col: true })) +
    SC.section('API и события',
      '<p class="sc-note">API: <code>UIKit.get(el, "stepper") → { value, set(v, { silent }), stepUp(), stepDown(), refresh() }</code>. Событие: <code>ui:stepper:change { value, previous }</code> — летит при клике по кнопкам, шаге с клавиатуры и применении введённого числа (если значение изменилось). <code>data-disabled</code> блокирует кнопки и поле. Фокус на поле выделяет текст, чтобы сразу ввести новое число. При <code>prefers-reduced-motion</code> нажатие кнопок без масштабирования.</p>') +
    SC.section('Практика',
      '<p class="sc-note">Stepper — для небольших целых/дробных величин с понятным шагом: количество, плечо, лимит газа, срок. Для больших сумм и произвольных значений используйте <a class="ui-link" href="#/input">Input</a> с <code>inputmode="numeric"</code> и <a class="ui-link" href="#/field">Field</a>; для выбора из диапазона — <a class="ui-link" href="#/slider">Slider</a>.</p>');

  var a = root.querySelector('[data-stepper-a]');
  var out = root.querySelector('[data-stepper-out]');
  root.addEventListener('ui:stepper:change', function (e) {
    var label = e.target.getAttribute && e.target.getAttribute('data-label');
    if (out) out.textContent = 'ui:stepper:change → ' + (label ? label + ': ' : '') + JSON.stringify(e.detail);
  });
  root.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-stepper-set], [data-stepper-up]');
    if (!b) return;
    var api = a && UIKit.get(a, 'stepper');
    if (!api) return;
    if (b.hasAttribute('data-stepper-set')) api.set(parseFloat(b.getAttribute('data-stepper-set')));
    else api.stepUp();
  });
};
