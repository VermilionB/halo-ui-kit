/* showcase · демо «DotField» */
UIKIT_DEMOS['dot-field'] = function (root) {
  var stage =
    '<div class="df-stage" data-df-stage>' +
      '<div class="ui-dot-field" data-ui-dot-field data-df-bg data-gap="14" data-pointer="true" aria-hidden="true"></div>' +
      '<div class="df-cards">' +
        '<div class="df-card df-card--featured" data-df-card="fill"><small>Тариф «Про»</small><b>$374</b><span>за год · −20%</span></div>' +
        '<div class="df-card" data-df-card="corners"><small>Старт</small><b>$19</b><span>в месяц</span></div>' +
        '<div class="df-card" data-df-card="corners"><small>Масштаб</small><b>$149</b><span>в месяц</span></div>' +
      '</div>' +
    '</div>';

  var controls =
    '<div class="sc-row" data-df-controls>' +
      '<span class="sc-label">Зоны подсветки</span>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-df-mode="all" aria-pressed="true">Карточки + купол</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-df-mode="cards" aria-pressed="false">Только карточки</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-df-mode="dome" aria-pressed="false">Только купол</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-df-mode="none" aria-pressed="false">Без зон</button>' +
    '</div>';

  var example = '<div class="sc-stack">' + controls + stage + '</div>';

  var code = [
    '<div class="ui-dot-field" data-ui-dot-field data-layer="background"',
    '     data-gap="14" data-size="1" data-intensity="1" aria-hidden="true"></div>',
    '',
    '<!-- API: зоны в CSS-px канваса -->',
    '<script>',
    '  const dots = UIKit.get(el, "dot-field");',
    '  dots.setZones([',
    '    { type: "dome", x: 600, y: 380, r: 180, strength: 1 },',
    '    { type: "box", x: 24, y: 26, w: 220, h: 288, mode: "fill", strength: 1 },',
    '    { type: "box", x: 258, y: 26, w: 220, h: 288, mode: "corners", side: "left" }',
    '  ]);',
    '</script>'
  ].join('\n');

  root.innerHTML =
    SC.section('Поле точек',
      'Canvas-фон с медленным «дыханием» света: купол, свечение под карточками, плавный поток и подсветка, следующая за указателем (радиус 170px). Цвета читаются из токенов (<code>--ui-line-strong</code>, <code>--ui-accent</code>) и обновляются при смене темы/акцента. DPR ≤ 2, пауза вне экрана, при <code>prefers-reduced-motion</code> — статичный кадр.',
      SC.example(example, code, { dots: false })) +

    SC.section('Зоны подсветки',
      '<p class="sc-note"><code>setZones([...])</code> принимает зоны в CSS-пикселях канваса: <code>dome {x,y,r,strength}</code> — светящийся купол; <code>box {x,y,w,h,mode:"fill",strength}</code> — мерцающий градиент внутри карточки; <code>box {mode:"corners", side:"left"|"right"}</code> — гауссово свечение от угла; <code>spot {x,y,r,strength}</code> — мягкое пятно. В примере зоны считаются из реальных координат карточек и пересчитываются при изменении размера. <code>data-pointer="false"</code> отключает реакцию на курсор, <code>data-gap</code>, <code>data-size</code>, <code>data-intensity</code>, <code>data-speed</code> настраивают поле.</p>', '') +

    SC.section('Поведение',
      '<p class="sc-note">Без JS поле остаётся пустым прозрачным блоком — фон страницы не ломается. При смене темы или акцента канвас немедленно перерисовывается новой палитрой (событие <code>ui:themechange</code>). На скрытой вкладке и вне экрана цикл анимации останавливается.</p>');

  /* ── Интерактив: пересчёт зон из карточек ──────────────────────────── */
  var stageEl = root.querySelector('[data-df-stage]');
  var bgEl = root.querySelector('[data-df-bg]');
  var mode = 'all';

  function computeZones() {
    if (!stageEl || !bgEl) return;
    var api = UIKit.get(bgEl, 'dot-field');
    if (!api) return;
    var sr = stageEl.getBoundingClientRect();
    var zones = [];
    if (mode === 'all' || mode === 'dome') {
      zones.push({ type: 'dome', x: sr.width * 0.5, y: sr.height * 0.46, r: Math.min(sr.width, sr.height) * 0.46, strength: 1 });
    }
    if (mode === 'all' || mode === 'cards') {
      root.querySelectorAll('[data-df-card]').forEach(function (card, i) {
        var r = card.getBoundingClientRect();
        var kind = card.getAttribute('data-df-card');
        var z = { type: 'box', x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height, strength: 1 };
        if (kind === 'fill') z.mode = 'fill';
        else { z.mode = 'corners'; z.side = i === 0 ? 'right' : 'left'; }
        zones.push(z);
      });
    }
    api.setZones(zones);
  }

  function syncPressed() {
    root.querySelectorAll('[data-df-mode]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-df-mode') === mode));
    });
  }

  syncPressed();
  requestAnimationFrame(function () { computeZones(); requestAnimationFrame(computeZones); });

  var ro = null;
  if (window.ResizeObserver && stageEl) {
    ro = new ResizeObserver(function () { computeZones(); });
    ro.observe(stageEl);
    SC.onCleanup(function () { ro.disconnect(); });
  }

  root.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-df-mode]');
    if (!btn) return;
    mode = btn.getAttribute('data-df-mode');
    syncPressed();
    computeZones();
  });
};
