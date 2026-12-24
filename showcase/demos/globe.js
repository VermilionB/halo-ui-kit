/* showcase · демо «Globe» */
UIKIT_DEMOS['globe'] = function (root) {
  var demo =
    '<div class="sc-panel" style="align-items:center;gap:8px;padding-block:30px">' +
      '<div class="ui-globe" data-ui-globe data-globe-main data-label="Глобус сети Halo" data-dots="520" data-speed="0.35" style="--ui-globe-size:280px"></div>' +
      '<span class="ui-text-body-sm ui-text-muted">Потяните глобус — он раскрутится по инерции и плавно вернётся к дрейфу</span>' +
      '<div class="sc-row" style="justify-content:center;gap:8px;margin-top:8px">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-globe-speed="0.1">Медленно</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-globe-speed="0.35">Обычно</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-globe-speed="1.2">Быстро</button>' +
      '</div>' +
    '</div>';

  var code = [
    '<div class="ui-globe" data-ui-globe data-dots="520"',
    '     data-speed="0.35" data-label="Глобус сети Halo"',
    '     style="--ui-globe-size:280px"></div>'
  ].join('\n');

  root.innerHTML =
    SC.section('Точечный глобус',
      'Сфера из 520 точек (равномерное распределение по Фибоначчи) на canvas: свечение, глубина по Z (передние точки ярче и крупнее), плавное появление-«мерцание» и вращение ~0.35 рад/с. Перетаскивание мышью или пальцем задаёт скорость; после отпускания инерция затухает и возвращается к базовой. Цвета — из <code>--ui-accent</code> и <code>--ui-text</code>, следуют теме и акценту. Вне экрана и на скрытой вкладке цикл останавливается, при <code>prefers-reduced-motion</code> — статичный кадр (перетаскивание продолжает работать без инерции).',
      SC.example(demo, code)) +

    SC.section('Параметры и API',
      '<p class="sc-note">Атрибуты: <code>data-dots</code> (80–1600), <code>data-speed</code> (рад/с), <code>data-tilt</code>, <code>data-radius</code> (доля от меньшей стороны), <code>data-label</code> (для <code>aria-label</code>). API: <code>UIKit.get(el, "globe") → { setSpeed(v), spin(v), refresh() }</code>. Размер — через CSS-переменную <code>--ui-globe-size</code> или ширину контейнера; соотношение сторон 1:1.</p>');

  root.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-globe-speed]');
    if (!btn) return;
    var el = root.querySelector('[data-globe-main]');
    var api = el && UIKit.get(el, 'globe');
    if (api) api.setSpeed(parseFloat(btn.getAttribute('data-globe-speed')));
  });
};
