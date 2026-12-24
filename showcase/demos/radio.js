/* showcase · демо «Radio» */
UIKIT_DEMOS['radio'] = function (root) {
  var group = [
    '<fieldset class="ui-field" style="max-width:420px">',
    '  <legend class="ui-field__label" style="margin-bottom:4px">Тариф</legend>',
    '  <label class="ui-radio">',
    '    <input type="radio" name="rr-plan" value="start">',
    '    <span><b>Старт</b> — 19 $/мес · для первых идей</span>',
    '  </label>',
    '  <label class="ui-radio">',
    '    <input type="radio" name="rr-plan" value="pro" checked>',
    '    <span><b>Про</b> — 39 $/мес · для регулярных отчётов</span>',
    '  </label>',
    '  <label class="ui-radio">',
    '    <input type="radio" name="rr-plan" value="scale">',
    '    <span><b>Масштаб</b> — 149 $/мес · для команд и больших объёмов</span>',
    '  </label>',
    '  <label class="ui-radio">',
    '    <input type="radio" name="rr-plan" value="custom" disabled>',
    '    <span><b>Индивидуальный</b> — скоро</span>',
    '  </label>',
    '  <p class="ui-field__hint">Стрелки ↑/↓ переводят выбор внутри группы — это нативное поведение радиокнопок.</p>',
    '</fieldset>',
    '',
    '<fieldset class="ui-field" style="max-width:420px">',
    '  <legend class="ui-field__label" style="margin-bottom:4px">Вид выплат</legend>',
    '  <div class="sc-row" style="gap:4px 14px">',
    '    <label class="ui-radio"><input type="radio" name="rr-payout" value="weekly" checked><span>Раз в неделю</span></label>',
    '    <label class="ui-radio"><input type="radio" name="rr-payout" value="monthly"><span>Раз в месяц</span></label>',
    '  </div>',
    '</fieldset>'
  ].join('\n');

  var panel =
    '<div class="sc-panel" style="max-width:460px">' +
      '<h3 class="sc-panel__title">Способ вывода</h3>' +
      '<fieldset class="ui-field">' +
        '<legend class="ui-sr-only">Способ вывода средств</legend>' +
        '<label class="ui-radio"><input type="radio" name="rr-withdraw" value="wallet" checked><span><b>Крипто-кошелёк</b> · 0,4 $ · мгновенно</span></label>' +
        '<label class="ui-radio"><input type="radio" name="rr-withdraw" value="card"><span><b>Банковская карта</b> · 1,2% · 1–2 дня</span></label>' +
        '<label class="ui-radio"><input type="radio" name="rr-withdraw" value="bank" disabled><span><b>Банковский счёт</b> · скоро</span></label>' +
      '</fieldset>' +
      '<p class="sc-events" data-radio-out role="status" aria-live="polite">Выбрано: Крипто-кошелёк</p>' +
    '</div>';

  root.innerHTML =
    SC.section('Группа',
      'Нативные <code>&lt;input type="radio"&gt;</code> с одинаковым <code>name</code> внутри <code>&lt;fieldset&gt;</code> с <code>&lt;legend&gt;</code>. Без JS: выбор, стрелки, форма — всё работает нативно.',
      SC.example(group, group)) +

    SC.section('В реальном интерфейсе',
      'Панель выбора способа вывода: обновляем статус по событию <code>change</code> (как в вашем приложении).',
      SC.example(panel, panel)) +

    SC.section('Разметка', '',
      SC.example('', '<label class="ui-radio">\n  <input type="radio" name="plan" value="pro" checked>\n  <span>Про — 39 $/мес</span>\n</label>'));

  /* ── Интерактив: статус выбранного способа вывода ─────────────────── */
  var out = root.querySelector('[data-radio-out]');
  var form = panel ? root.querySelector('input[name="rr-withdraw"]') : null;
  if (out && form) {
    var labels = { wallet: 'Крипто-кошелёк', card: 'Банковская карта', bank: 'Банковский счёт' };
    root.querySelectorAll('input[name="rr-withdraw"]').forEach(function (r) {
      r.addEventListener('change', function () {
        if (r.checked) out.textContent = 'Выбрано: ' + labels[r.value];
      });
    });
  }
};
