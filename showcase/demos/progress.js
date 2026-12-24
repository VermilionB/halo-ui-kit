/* showcase · демо «Progress» — полоса и кольцо прогресса */
UIKIT_DEMOS['progress'] = function (root) {
  var bars =
    '<div class="sc-stack" style="max-width:540px;width:100%">' +
      '<div class="ui-progress" data-ui-progress data-value="64" data-label="Загрузка портфеля" data-progress-main></div>' +
      '<div class="ui-progress" data-ui-progress data-value="92" data-tone="success" data-label="Синхронизация"></div>' +
      '<div class="ui-progress" data-ui-progress data-value="38" data-tone="warning" data-label="Квота запросов"></div>' +
      '<div class="ui-progress" data-ui-progress data-value="12" data-tone="danger" data-label="Свободное место"></div>' +
      '<div class="ui-progress" data-ui-progress data-indeterminate data-label="Ожидание ответа сети"></div>' +
      '<div class="sc-row">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-progress-set="24">API: 24%</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-progress-set="86">API: 86%</button>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-progress-set="100">API: 100%</button>' +
      '</div>' +
      '<p class="sc-events" data-progress-out role="status" aria-live="polite">UIKit.get(el, "progress").set(v) → событие ui:progress:change</p>' +
    '</div>';

  var code = [
    '<div class="ui-progress" data-ui-progress data-value="64" data-label="Загрузка портфеля"></div>',
    '<div class="ui-progress" data-ui-progress data-value="92" data-tone="success" data-label="Синхронизация"></div>',
    '',
    '<!-- Без значения — бегущая полоса -->',
    '<div class="ui-progress" data-ui-progress data-indeterminate data-label="Ожидание ответа сети"></div>',
    '',
    '<script>',
    '  const progress = UIKit.get(el, "progress");',
    '  progress.set(86);                 // плавная анимация заполнения (--ui-dur-slow)',
    '  progress.setIndeterminate(true);  // включить/выключить бегущую полосу',
    '</script>'
  ].join('\n');

  var rings =
    '<div class="sc-row" style="gap:28px;flex-wrap:wrap;justify-content:center">' +
      '<div class="sc-stack" style="align-items:center;gap:8px;width:auto">' +
        '<div class="ui-progress ui-progress--ring" data-ui-progress data-value="72" data-caption="готово" aria-label="Готовность отчёта" style="--ui-progress-size:132px"></div>' +
        '<span class="ui-text-caption ui-text-dim">accent · 72%</span>' +
      '</div>' +
      '<div class="sc-stack" style="align-items:center;gap:8px;width:auto">' +
        '<div class="ui-progress ui-progress--ring" data-ui-progress data-value="92" data-tone="success" data-caption="надёжность" aria-label="Надёжность" data-size="132"></div>' +
        '<span class="ui-text-caption ui-text-dim">success · data-size="132"</span>' +
      '</div>' +
      '<div class="sc-stack" style="align-items:center;gap:8px;width:104px">' +
        '<div class="ui-progress ui-progress--ring" data-ui-progress data-value="45" data-tone="danger" data-caption="риск" aria-label="Риск" style="--ui-progress-size:104px"></div>' +
        '<span class="ui-text-caption ui-text-dim">danger · 104px</span>' +
      '</div>' +
    '</div>';

  var rcode = [
    '<div class="ui-progress ui-progress--ring" data-ui-progress',
    '     data-value="72" data-caption="готово" aria-label="Готовность отчёта"',
    '     style="--ui-progress-size: 132px"></div>',
    '',
    '<!-- data-size="132" задаёт размер числом; data-caption — подпись под числом -->'
  ].join('\n');

  root.innerHTML =
    SC.section('Полоса',
      'Разметка минимальная: пустой <code>.ui-progress</code> с <code>data-ui-progress</code> — JS сам строит подпись, значение и трек. <code>data-value</code>, <code>data-max</code> (100), <code>data-tone</code>, <code>data-label</code>, <code>data-indeterminate</code>. Заполнение едет по <code>--ui-dur-slow</code> с ease-out; <code>role="progressbar"</code> и <code>aria-valuemin/max/now</code> ставятся автоматически.',
      SC.example(bars, code, { col: true })) +
    SC.section('Кольцо',
      'Модификатор <code>.ui-progress--ring</code>: SVG-кольцо с <code>pathLength="100"</code> и процентом в центре. Размер — <code>--ui-progress-size</code> или <code>data-size</code>; подпись — <code>data-caption</code>. Число масштабируется через container query, поэтому кольцо читается на любом размере.',
      SC.example(rings, rcode, { col: true })) +
    SC.section('API и доступность',
      '<p class="sc-note">API: <code>UIKit.get(el, "progress") → { value, indeterminate, set(v), setIndeterminate(bool), refresh() }</code>. Событие <code>ui:progress:change { value, percent }</code>. Для скринридеров: <code>role="progressbar"</code>, <code>aria-valuemin</code>, <code>aria-valuemax</code>, <code>aria-valuenow</code> (у неопределённого прогресса <code>aria-valuenow</code> снимается), подпись берётся из <code>data-label</code> или <code>aria-label</code>. При <code>prefers-reduced-motion</code> переходы и бегущая полоса отключены.</p>');

  var out = root.querySelector('[data-progress-out]');
  root.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-progress-set]');
    if (!btn) return;
    var main = root.querySelector('[data-progress-main]');
    var api = main && UIKit.get(main, 'progress');
    if (api) api.set(parseFloat(btn.getAttribute('data-progress-set')));
  });
  root.addEventListener('ui:progress:change', function (e) {
    if (!out) return;
    out.textContent = 'ui:progress:change → ' + JSON.stringify(e.detail);
  });
};
