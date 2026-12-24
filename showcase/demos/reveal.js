/* showcase · демо «Reveal» */
UIKIT_DEMOS['reveal'] = function (root) {
  var esc = SC.esc;

  function cardsHtml() {
    return [
      '<div class="sc-panel ui-reveal" data-ui-reveal data-reveal-y="28" data-reveal-blur="6" data-reveal-delay="0">',
      '  <span class="ui-badge" data-variant="accent">Шаг 1</span>',
      '  <h3 class="sc-panel__title">Появился из глубины</h3>',
      '  <p>Сдвиг 28px, blur 6px → 0, opacity 0 → 1 за <code>--ui-dur-reveal</code> (700ms), ease-out.</p>',
      '</div>'
    ].join('\n');
  }

  var grid = [
    ['Старт', '28px · blur 6 · задержка 0ms', ''],
    ['Про', '28px · blur 6 · задержка 70ms', ' data-reveal-delay="70"'],
    ['Масштаб', '28px · blur 6 · задержка 140ms', ' data-reveal-delay="140"']
  ].map(function (c, i) {
    return '<div class="sc-panel ui-reveal" data-ui-reveal data-reveal-y="28" data-reveal-blur="6" data-reveal-delay="' + (i * 70) + '">' +
      '<span class="ui-badge" data-variant="' + (i === 1 ? 'accent' : 'neutral') + '">' + esc(c[0]) + '</span>' +
      '<h3 class="sc-panel__title">Карточка ' + (i + 1) + '</h3>' +
      '<p>Каскад: каждая следующая появляется через <code>--ui-dur-stagger</code> = 70ms.</p></div>';
  }).join('\n');

  var cards = '<div class="sc-fields" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr))">' + grid + '</div>';

  var replayWrap =
    '<div class="sc-stack">' +
      '<div class="sc-row" style="justify-content:space-between">' +
        '<span class="sc-label">Живой пример · прокрутите страницу или перезапустите</span>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-reveal-replay>Проиграть ещё раз</button>' +
      '</div>' +
      '<div data-reveal-stage>' + cards + '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Появление при скролле',
      'Компонент <code>Reveal</code> анимирует элемент, когда тот попадает в зону видимости: <code>opacity</code> + <code>translateY</code> + <code>blur</code> с кривой <code>--ui-ease-out</code> (SPEC 4.5, паттерн 1). Атрибуты: <code>data-reveal-y</code>, <code>data-reveal-blur</code>, <code>data-reveal-delay</code>, <code>data-reveal-once="false"</code>.',
      SC.example(replayWrap, cards)) +

    SC.section('Прогрессивное улучшение и доступность',
      '<p class="sc-note">Если JavaScript отключён или включён <code>prefers-reduced-motion: reduce</code>, компонент вообще не выставляет состояние <code>data-reveal-state</code> — контент виден сразу, без задержек. Состояние <code>out</code> ставится только из JS, поэтому без скрипта ничего не прячется. После завершения анимации элемент получает <code>done</code> (без <code>will-change</code> и transition).</p>' +
      SC.example('', '<div class="ui-reveal" data-ui-reveal data-reveal-y="28" data-reveal-blur="6" data-reveal-delay="70">\n  …контент…\n</div>'));

  root.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-reveal-replay]');
    if (!btn) return;
    var stage = root.querySelector('[data-reveal-stage]');
    if (stage) stage.innerHTML = cards; /* новые узлы смонтирует MutationObserver ядра */
  });
};
