/* showcase · демо «AspectRatio» — контейнер с фиксированным соотношением сторон */
UIKIT_DEMOS['aspect-ratio'] = function (root) {
  var preview =
    '<div class="sc-stack" style="gap:12px;width:100%;max-width:520px">' +
      '<div class="ui-aspect" style="--ui-aspect: 16 / 9; background: radial-gradient(120% 140% at 12% 0%, var(--ui-mist-1), transparent 62%), radial-gradient(90% 120% at 100% 100%, var(--ui-mist-2), transparent 64%), var(--ui-bg-sunken)">' +
        '<div class="ui-aspect__content">' +
          '<span class="ui-aspect__label">16 / 9 · видео и обложки</span>' +
          '<span class="ui-text-h3">Портфель в реальном времени</span>' +
        '</div>' +
      '</div>' +
      '<p class="sc-note" style="margin:0">Высота вычисляется браузером через <code>aspect-ratio</code> — контент ниже не прыгает при загрузке медиа.</p>' +
    '</div>';

  var code = [
    '<div class="ui-aspect" style="--ui-aspect: 16 / 9">',
    '  <img src="cover.jpg" alt="Обложка портфеля">',
    '</div>',
    '',
    '<!-- или произвольный контент поверх пропорции -->',
    '<div class="ui-aspect" style="--ui-aspect: 4 / 3">',
    '  <div class="ui-aspect__content">…</div>',
    '</div>'
  ].join('\n');

  function tile(ratio, title, label, extra) {
    return '<div class="ui-aspect" style="--ui-aspect: ' + ratio + ';' + (extra || '') + '">' +
      '<div class="ui-aspect__content"><span class="ui-aspect__label">' + label + '</span><b>' + title + '</b></div>' +
    '</div>';
  }

  var set =
    '<div class="sc-grid" style="--ui-grid-min:170px;width:100%;max-width:820px">' +
      tile('1 / 1', 'Квадрат', '1 / 1 · аватары, плитки', 'background: radial-gradient(90% 90% at 20% 15%, var(--ui-accent-soft), transparent 70%), var(--ui-bg-sunken);') +
      tile('4 / 3', 'Классика', '4 / 3 · фото и превью', 'background: radial-gradient(90% 90% at 80% 10%, var(--ui-mist-2), transparent 70%), var(--ui-bg-sunken);') +
      tile('21 / 9', 'Широкий баннер', '21 / 9 · hero-обложки', 'background: linear-gradient(120deg, var(--ui-accent-soft), transparent 60%), var(--ui-bg-sunken);') +
      tile('3 / 4', 'Вертикаль', '3 / 4 · сторис и постеры', 'background: radial-gradient(80% 100% at 50% 0%, var(--ui-mist-1), transparent 70%), var(--ui-bg-sunken);') +
    '</div>';

  var contain =
    '<div class="sc-row" style="gap:14px;flex-wrap:wrap;justify-content:center">' +
      '<div style="width:min(100%,300px)">' +
        '<div class="ui-aspect" data-fit="contain" style="--ui-aspect: 16 / 9; background: var(--ui-bg-sunken)">' +
          '<div class="ui-aspect__content" style="justify-content:center;align-items:center;text-align:center;background: radial-gradient(50% 70% at 50% 45%, var(--ui-accent-soft), transparent 75%)">' +
            '<span class="ui-aspect__label">contain</span><b>Логотип целиком</b>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div style="width:160px">' +
        '<div class="ui-aspect" data-variant="circle" style="--ui-aspect: 1 / 1; --ui-aspect-radius: var(--ui-radius-full); background: radial-gradient(100% 100% at 30% 20%, var(--ui-accent-soft), var(--ui-bg-sunken))">' +
          '<div class="ui-aspect__content" style="align-items:center;justify-content:center;padding:0"><b>MR</b></div>' +
        '</div>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Пропорция без сдвигов',
      'CSS-only контейнер <code>.ui-aspect</code> резервирует место под медиа до его загрузки. Соотношение задаётся CSS-переменной <code>--ui-aspect</code> (по умолчанию <code>16 / 9</code>; можно <code>1 / 1</code>, <code>4 / 3</code>, <code>21 / 9</code> — inline-стиль разрешён для CSS-переменных). Прямые потомки <code>img</code>, <code>video</code>, <code>iframe</code>, <code>svg</code>, <code>canvas</code> и <code>.ui-aspect__content</code> растягиваются ровно на контейнер; для изображений работает <code>object-fit: cover</code> (или <code>data-fit="contain"</code>).',
      SC.example(preview, code, { col: true })) +
    SC.section('Пропорции и вписывание',
      'Набор типовых соотношений: квадрат, <code>4:3</code>, широкий <code>21:9</code> и вертикаль <code>3:4</code>. Справа — <code>data-fit="contain"</code> (медиа целиком, без обрезки) и круглый вариант <code>data-variant="circle"</code> (радиус <code>--ui-aspect-radius</code>, удобно для аватаров и иконок). Контент <code>.ui-aspect__content</code> — flex-колонка с выравниванием по низу; для центрирования добавьте свои <code>align-items/justify-content</code>.',
      SC.example(set, '<div class="ui-aspect" style="--ui-aspect: 4 / 3"><div class="ui-aspect__content">…</div></div>', { col: true })) +
    SC.section('Вписывание и круг',
      '<p class="sc-note">Скругление задаёт <code>--ui-aspect-radius</code> (по умолчанию <code>--ui-radius-lg</code>); <code>data-variant="plain"</code> убирает тень и уменьшает радиус. Компонент не задаёт внешних отступов — сетку и зазоры делайте через <code>.ui-stack</code>, <code>.ui-grid</code> или <code>.ui-cluster</code>.</p>' +
      SC.example(contain, '<div class="ui-aspect" data-fit="contain" style="--ui-aspect: 16 / 9">…</div>', { col: true }));
};
