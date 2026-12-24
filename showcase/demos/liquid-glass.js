/* showcase · демо «LiquidGlass» */
UIKIT_DEMOS['liquid-glass'] = function (root) {
  var stage =
    '<div class="lg-stage" data-lg-stage>' +
      '<div class="ui-dot-field" data-ui-dot-field data-gap="16" aria-hidden="true"></div>' +
      '<div class="lg-row">' +
        '<span class="ui-liquid-glass lg-pill" data-ui-liquid-glass data-lg-webgl>WebGL2 · жидкое стекло</span>' +
        '<span class="ui-liquid-glass lg-pill" data-ui-liquid-glass data-webgl="false">CSS-фолбэк</span>' +
        '<span class="lg-mode" data-lg-mode>режим: …</span>' +
      '</div>' +
      '<div class="ui-liquid-glass lg-panel" data-ui-liquid-glass data-shape="panel">' +
        '<h3>Панель на жидком стекле</h3>' +
        '<p>Шейдер рисует скруглённую форму: мягкий градиент, медленные жидкие блики, акцентную каустику, свечение за указателем и светящуюся кромку. Наведите курсор — свет следует за ним.</p>' +
      '</div>' +
    '</div>';

  var code = [
    '<div class="ui-liquid-glass" data-ui-liquid-glass>',
    '  <span>WebGL2 · жидкое стекло</span>',
    '</div>',
    '',
    '<!-- панель вместо пилюли -->',
    '<div class="ui-liquid-glass" data-ui-liquid-glass data-shape="panel">…</div>',
    '',
    '<!-- принудительно CSS-фолбэк -->',
    '<div class="ui-liquid-glass" data-ui-liquid-glass data-webgl="false">…</div>'
  ].join('\n');

  root.innerHTML =
    SC.section('Жидкое стекло',
      'Адаптация шейдера Liquid Button: вместо сцены 1080×1080 компонент рисует скруглённую форму самого элемента (радиус берётся из <code>border-radius</code>). Цвета — из токенов (<code>--ui-surface</code>, <code>--ui-accent</code>, <code>--ui-bg</code>), поэтому стекло корректно выглядит в тёмной и светлой темах и следует акценту. Если WebGL2 недоступен или контекст потерян, включается CSS-стекло (<code>backdrop-filter</code> + градиентная рамка) — справа показан именно этот режим.',
      SC.example(stage, code, { dots: false })) +

    SC.section('Поведение и производительность',
      '<p class="sc-note">Один canvas на элемент, DPR ≤ 2, рендер только пока элемент видим (IntersectionObserver + общий тикер). При <code>prefers-reduced-motion</code> рисуется статичный кадр, свечение за указателем обновляется без анимации. <code>destroy()</code> освобождает буфер, программу и WebGL-контекст. Контент лежит поверх канваса обычными DOM-элементами — кнопки, поля и ссылки внутри остаются доступными с клавиатуры. API: <code>UIKit.get(el, "liquid-glass").mode → "webgl" | "css"</code>.</p>');

  /* Показать фактический режим после монтирования (MutationObserver ядра — микрозадача)
     и добавить купол света для фонового поля точек */
  setTimeout(function () {
    var label = root.querySelector('[data-lg-mode]');
    if (!label) return;
    var el = root.querySelector('[data-lg-webgl]');
    var api = el && UIKit.get(el, 'liquid-glass');
    label.textContent = 'режим: ' + (api ? api.mode : 'css') + ' + css-фолбэк рядом';
    var stage = root.querySelector('[data-lg-stage]');
    var bg = stage && stage.querySelector('[data-ui-dot-field]');
    var dots = bg && UIKit.get(bg, 'dot-field');
    if (dots && stage) {
      var w = stage.clientWidth, h = stage.clientHeight;
      dots.setZones([{ type: 'dome', x: w * 0.28, y: h * 1.05, r: Math.min(w, h) * 0.55, strength: 1 }]);
    }
  }, 0);
};
