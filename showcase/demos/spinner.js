/* showcase · демо «Spinner» */
UIKIT_DEMOS['spinner'] = function (root) {
  var sizes = [
    '<span class="ui-spinner" data-size="sm" data-tone="accent" role="status" aria-label="Загрузка"></span>',
    '<span class="ui-spinner" data-tone="accent" role="status" aria-label="Загрузка"></span>',
    '<span class="ui-spinner" data-size="lg" data-tone="accent" role="status" aria-label="Загрузка"></span>',
    '<span class="ui-spinner" data-size="xl" data-tone="accent" role="status" aria-label="Загрузка"></span>'
  ].join('\n');

  var tones = [
    '<span class="ui-spinner" data-tone="accent" aria-hidden="true"></span>',
    '<span class="ui-spinner" data-tone="muted" aria-hidden="true"></span>',
    '<span class="ui-spinner" style="color:var(--ui-success)" aria-hidden="true"></span>',
    '<span class="ui-spinner" aria-hidden="true"></span>'
  ].join('\n');

  var buttonMix =
    '<div class="sc-row">' +
      '<button type="button" class="ui-btn" data-variant="primary" data-state="loading" aria-busy="true">Отправляем</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-state="loading" aria-busy="true">Секунду</button>' +
      '<span class="ui-text-body-sm ui-text-muted" style="display:inline-flex;align-items:center;gap:8px"><span class="ui-spinner" data-size="sm" data-tone="accent" aria-hidden="true"></span>Загружаем данные портфеля…</span>' +
    '</div>';

  root.innerHTML =
    SC.section('Размеры',
      'CSS-only спиннер: вращение <code>.8s linear</code> (как в исходниках), цвет наследуется от <code>currentColor</code>. Размеры: <code>sm</code> 14 · по умолчанию 18 · <code>lg</code> 24 · <code>xl</code> 32. Для скринридеров — <code>role="status"</code> и <code>aria-label="Загрузка"</code>.',
      SC.example(sizes, sizes)) +

    SC.section('Тон и контекст',
      '<code>data-tone="accent|muted|contrast"</code> или любой <code>color</code> на контейнере. При <code>prefers-reduced-motion</code> вращение останавливается — статичный индикатор остаётся видимым.',
      SC.example(tones, tones)) +

    SC.section('В интерфейсе',
      'Для кнопок используйте встроенное состояние <code>data-state="loading"</code> у Button — спиннер появится сам.',
      SC.example(buttonMix, buttonMix)) +

    SC.section('Разметка', '',
      SC.example('', '<span class="ui-spinner" data-size="sm" data-tone="accent" role="status" aria-label="Загрузка"></span>'));
};
