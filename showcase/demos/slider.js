/* showcase · демо «Slider» — ползунок значения и диапазона */
UIKIT_DEMOS['slider'] = function (root) {
  var preview =
    '<div class="sc-stack" style="max-width:540px;width:100%;gap:18px">' +
      '<div class="sc-stack" style="gap:2px">' +
        '<div class="sc-row" style="justify-content:space-between"><span class="sc-label">Комиссия маршрута</span><span class="ui-text-mono ui-text-body-sm" data-slider-com-out>40%</span></div>' +
        '<div class="ui-slider" data-ui-slider data-slider-single data-min="0" data-max="100" data-step="1" data-value="40" data-suffix="%" data-label="Комиссия маршрута"></div>' +
      '</div>' +
      '<div class="sc-stack" style="gap:2px">' +
        '<div class="sc-row" style="justify-content:space-between"><span class="sc-label">Диапазон APY</span><span class="ui-text-mono ui-text-body-sm" data-slider-range-out>4,5% — 9%</span></div>' +
        '<div class="ui-slider" data-ui-slider data-slider-range data-range data-min="0" data-max="15" data-step="0.5" data-value="4.5,9" data-suffix="%" data-label="Диапазон APY"></div>' +
      '</div>' +
      '<div class="sc-stack" style="gap:2px">' +
        '<div class="sc-row" style="justify-content:space-between"><span class="sc-label">Заблокировано (data-disabled)</span><span class="ui-text-mono ui-text-body-sm">60%</span></div>' +
        '<div class="ui-slider" data-ui-slider data-value="60" data-suffix="%" data-label="Заблокировано" data-disabled></div>' +
      '</div>' +
      '<div class="sc-row">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-slider-set="72">API: set(72)</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-slider-set="3,12">API: диапазон 3—12</button>' +
      '</div>' +
      '<p class="sc-events" data-slider-out role="status" aria-live="polite">События: ui:slider:input (в процессе) / ui:slider:change (отпускание, клавиатура)</p>' +
    '</div>';

  var code = [
    '<!-- Одиночное значение -->',
    '<div class="ui-slider" data-ui-slider data-min="0" data-max="100" data-step="1" data-value="40"',
    '     data-suffix="%" data-label="Комиссия маршрута"></div>',
    '',
    '<!-- Диапазон: data-range и два значения через запятую -->',
    '<div class="ui-slider" data-ui-slider data-range data-min="0" data-max="15" data-step="0.5"',
    '     data-value="4.5,9" data-suffix="%" data-label="Диапазон APY"></div>',
    '',
    '<script>',
    '  const slider = UIKit.get(el, "slider");',
    '  slider.value;              // 40 (или [4.5, 9])',
    '  slider.set(72);            // set([3, 12]); { silent: true } — без события',
    '  el.addEventListener("ui:slider:change", (e) => console.log(e.detail.values));',
    '</script>'
  ].join('\n');

  root.innerHTML =
    SC.section('Значение и диапазон',
      'Разметка минимальная: пустой <code>.ui-slider[data-ui-slider]</code> с <code>data-min</code>, <code>data-max</code>, <code>data-step</code>, <code>data-value</code> (для диапазона — <code>data-range</code> и <code>data-value="a,b"</code>), <code>data-suffix</code> и <code>data-label</code>. JS строит трек, акцентное заполнение и бегунки <code>role="slider"</code> с <code>aria-valuemin/max/now/valuetext</code> (в <code>aria-valuenow</code> — машинное число, в <code>aria-valuetext</code> — «40%»). Перетаскивание следует за пальцем/курсором напрямую (pointer capture), клик по треку переставляет значение (у диапазона — ближайший бегунок), при drag бегунок слегка увеличивается и растёт ореол. Клавиатура: <code>←/↓</code> — минус шаг, <code>→/↑</code> — плюс шаг, <code>PageUp/PageDown</code> — ×10, <code>Home/End</code> — края (у диапазона бегунки не перескакивают друг друга).',
      SC.example(preview, code, { col: true })) +
    SC.section('API и события',
      '<p class="sc-note">API: <code>UIKit.get(el, "slider") → { value, values, set(v, { silent }), refresh() }</code>; у одиночного <code>value</code> — число, у диапазона — <code>[a, b]</code>. События: <code>ui:slider:input { value, values }</code> — во время перетаскивания (для «живого» превью), <code>ui:slider:change { value, values }</code> — при отпускании и на каждый шаг с клавиатуры (для сохранения/запроса). Шаг с дробными значениями выводится с запятой («4,5%»), в <code>aria-valuenow</code> остаётся точка. <code>data-disabled</code> отключает взаимодействие, при <code>prefers-reduced-motion</code> переходы бегунка мгновенные.</p>') +
    SC.section('Практика',
      '<p class="sc-note">Для диапазона цен/APY подписывайте края значениями (как в демо) — пользователю важно видеть обе границы. Не используйте слайдер для точных чисел (сумма перевода, количество) — для этого есть <a class="ui-link" href="#/stepper">Stepper</a> и <a class="ui-link" href="#/input">Input</a>. Для кольцевого регулятора (доля, процент) — <a class="ui-link" href="#/gauge">Gauge</a>.</p>');

  var single = root.querySelector('[data-slider-single]');
  var rangeEl = root.querySelector('[data-slider-range]');
  var comOut = root.querySelector('[data-slider-com-out]');
  var rangeOut = root.querySelector('[data-slider-range-out]');
  var out = root.querySelector('[data-slider-out]');
  var fmt = function (n) { return String(n).replace('.', ','); };
  root.addEventListener('ui:slider:change', function (e) {
    if (e.target === single && comOut) comOut.textContent = fmt(e.detail.value) + '%';
    if (e.target === rangeEl && rangeOut) rangeOut.textContent = fmt(e.detail.values[0]) + '% — ' + fmt(e.detail.values[1]) + '%';
    if (out) out.textContent = 'ui:slider:change → ' + JSON.stringify(e.detail);
  });
  root.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-slider-set]');
    if (!b) return;
    var v = b.getAttribute('data-slider-set');
    if (v.indexOf(',') !== -1) {
      var apiR = rangeEl && UIKit.get(rangeEl, 'slider');
      if (apiR) apiR.set(v.split(',').map(parseFloat));
    } else {
      var apiS = single && UIKit.get(single, 'slider');
      if (apiS) apiS.set(parseFloat(v));
    }
  });
};
