/* showcase · демо «Gauge» */
UIKIT_DEMOS['gauge'] = function (root) {
  var gauges =
    '<div class="sc-row" style="justify-content:center;align-items:flex-start;gap:28px">' +
      '<div style="display:flex;flex-direction:column;align-items:center;gap:10px">' +
        '<div class="ui-gauge" data-ui-gauge data-gauge-main data-value="58" data-label="Шаг 02" data-caption="заблокировано" aria-label="Доля застейканного капитала"></div>' +
        '<span class="ui-text-caption ui-text-dim">Потяните маркер · ←/→ · Home/End</span>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;align-items:center;gap:10px">' +
        '<div class="ui-gauge" data-ui-gauge data-value="35" data-min="0" data-max="50" data-step="5" data-suffix=" мест" data-label="Команда" data-caption="из 50" data-animate="false" aria-label="Размер команды"></div>' +
        '<span class="ui-text-caption ui-text-dim">min 0 · max 50 · step 5 · без входа</span>' +
      '</div>' +
    '</div>' +
    '<div class="sc-row" style="justify-content:center;gap:8px">' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-gauge-set="25">API: 25%</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-gauge-set="73">API: 73%</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-gauge-set="100">API: 100%</button>' +
    '</div>' +
    '<p class="sc-events" data-gauge-out role="status" aria-live="polite">Покрутите шкалу — событие ui:gauge:change появится здесь.</p>';

  var code = [
    '<div class="ui-gauge" data-ui-gauge data-value="58"',
    '     data-label="Шаг 02" data-caption="заблокировано"',
    '     aria-label="Доля застейканного капитала"></div>',
    '',
    '<script>',
    '  el.addEventListener("ui:gauge:change", (e) => {',
    '    console.log(e.detail.value, e.detail.percent, e.detail.fraction);',
    '  });',
    '  UIKit.get(el, "gauge").set(73, { animate: true });',
    '</script>'
  ].join('\n');

  root.innerHTML =
    SC.section('Кольцевой слайдер',
      '72 деления, заполнение акцентом, у головы — шлейф из 6 затухающих делений, а ореол маркера растягивается по скорости движения. <b>Любое изменение значения анимируется:</b> <code>set()</code> — ease-out 520ms (отклик сразу, заполнение едет всю дистанцию и мягко дотормаживает), стрелки клавиатуры — 240ms ease-out, <code>PageUp/PageDown</code> — 320ms, <code>Home/End</code> — 360ms; анимации прерываемы — новое значение продолжает путь с текущей позиции. Перетаскивание мышью и пальцем (pointer capture) следует напрямую. Клавиатура: <code>←/→</code> — шаг, <code>PageUp/PageDown</code> — ×10, <code>Home/End</code> — края. На полотне — <code>role="slider"</code>, <code>aria-valuemin/max/now/text</code>, событие <code>ui:gauge:change</code> летит по ходу анимации. Вход — плавное заполнение от 0 за 700ms (отключается <code>data-animate="false"</code> или reduced-motion). Нажмите <b>API: 25%</b>, затем <b>API: 73%</b> — шкала плавно перейдёт между ними.',
      SC.example(gauges, code, { col: true })) +

    SC.section('Настройки и API',
      '<p class="sc-note"><code>data-value</code>, <code>data-min</code>, <code>data-max</code>, <code>data-step</code>, <code>data-suffix</code>, <code>data-label</code>, <code>data-caption</code>. Событие <code>ui:gauge:change { value, fraction, percent }</code>. API: <code>UIKit.get(el, "gauge") → { value, set(v, { animate, duration, easing, silent }), setLabel(text), setCaption(text) }</code> — <code>set(v)</code> анимирует по умолчанию, <code>{ animate: false }</code> ставит мгновенно. Размер задаётся шириной контейнера (по умолчанию до 240px), центр масштабируется через container units. При reduced-motion значения меняются мгновенно.</p>');
  var out = root.querySelector('[data-gauge-out]');
  root.addEventListener('ui:gauge:change', function (e) {
    if (!out) return;
    out.textContent = 'ui:gauge:change → ' + JSON.stringify(e.detail);
  });
  root.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-gauge-set]');
    if (!btn) return;
    var g = root.querySelector('[data-gauge-main]');
    var api = g && UIKit.get(g, 'gauge');
    if (api) api.set(parseFloat(btn.getAttribute('data-gauge-set')));
  });
};
