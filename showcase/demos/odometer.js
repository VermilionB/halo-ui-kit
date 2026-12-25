/* showcase · демо «Odometer» */
UIKIT_DEMOS['odometer'] = function (root) {
  var plans = [
    { name: 'Старт', m: 19, y: 182 },
    { name: 'Про', m: 39, y: 374 },
    { name: 'Масштаб', m: 149, y: 1430 }
  ];

  var prices =
    '<div class="sc-stack" style="max-width:560px">' +
      '<div class="sc-row" style="justify-content:space-between">' +
        '<span class="sc-label">Цены тарифов · период</span>' +
        '<div class="sc-row" style="width:auto;gap:6px">' +
          '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-odo-period="monthly" aria-pressed="true">Помесячно</button>' +
          '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-odo-period="yearly" aria-pressed="false">За год</button>' +
        '</div>' +
      '</div>' +
      '<div class="sc-fields" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr))">' +
        plans.map(function (p, i) {
          return '<div class="sc-panel" style="gap:4px">' +
            '<span class="ui-text-body-sm ui-text-muted">' + p.name + '</span>' +
            '<span class="ui-odometer" style="font-size:36px;font-weight:600;letter-spacing:-.02em" data-ui-odometer data-odo-plan="' + i + '" data-prefix="$" data-value="' + p.m + '" data-duration="900">$' + p.m + '</span>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';

  var counter =
    '<div class="sc-stack" style="max-width:560px">' +
      '<div class="sc-panel">' +
        '<span class="sc-label">TVL портфеля · count-up при появлении</span>' +
        '<span class="ui-odometer" style="font-size:44px;font-weight:600;letter-spacing:-.025em" data-ui-odometer data-odo-counter data-prefix="$" data-value="4820316" data-animate>$4 820 316</span>' +
        '<div class="sc-row">' +
          '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-odo-delta="-250000">− $250 000</button>' +
          '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-odo-delta="250000">+ $250 000</button>' +
          '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-odo-delta="0" data-odo-reset>Сброс</button>' +
        '</div>' +
      '</div>' +
      '<div class="sc-panel" style="flex-direction:row;align-items:center;justify-content:space-between;gap:16px">' +
        '<div><div class="sc-label">Здоровье сети · 1 знак после запятой</div>' +
        '<span class="ui-odometer" style="font-size:30px;font-weight:600" data-ui-odometer data-odo-dec data-value="98.2" data-decimals="1" data-suffix="%">98,2%</span></div>' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-odo-dec-toggle>99,6%</button>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Цены и счётчики',
      'Катушки цифр: единицы крутятся непрерывно, старшие разряды проворачиваются только в момент переноса (как в механическом одометре). Цифры всегда чёткие, без размытия — движение читается вращением катушек; ведущие нули схлопываются по ширине, поэтому <code>$19 ↔ $182</code> и <code>$39 ↔ $374</code> перестраиваются на лету. Числа — <code>tabular-nums</code>.',
      SC.example(prices, '<span class="ui-odometer"\n      data-ui-odometer\n      data-prefix="$"\n      data-value="39"\n      data-duration="900">$39</span>')) +

    SC.section('Формат и API',
      'Префикс, суффикс, <code>data-decimals</code> (дробная часть), <code>data-locale</code> (по умолчанию <code>ru-RU</code>), <code>data-duration</code> (700ms). <code>data-animate</code> запускает count-up от нуля при появлении. Для скринридеров внутри живёт <code>.ui-odometer__sr</code> с итоговым значением, катушки скрыты <code>aria-hidden</code>. Событие <code>ui:odometer:done</code>, API: <code>UIKit.get(el, "odometer").set(value, { duration, easing })</code>.',
      SC.example(counter, '<span class="ui-odometer" data-ui-odometer data-value="98.2" data-decimals="1" data-suffix="%">98,2%</span>\n\n<script>\n  const odo = UIKit.get(el, "odometer");\n  odo.set(182, { duration: 900, easing: UIKit.util.easeInOutQuint });\n</script>')) +

    SC.section('Движение и доступность',
      '<p class="sc-note">При <code>prefers-reduced-motion: reduce</code> и при <code>set(v, { animate: false })</code> значение устанавливается мгновенно. Без JS в разметке остаётся обычный текст (например, <code>$39</code>).</p>');

  /* ── Интерактив ─────────────────────────────────────────────────────── */
  function getApi(el) { return el ? UIKit.get(el, 'odometer') : null; }
  function syncPressed(period) {
    root.querySelectorAll('[data-odo-period]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-odo-period') === period));
    });
  }
  var period = 'monthly';
  root.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null;
    if (!t) return;

    var pBtn = t.closest('[data-odo-period]');
    if (pBtn) {
      period = pBtn.getAttribute('data-odo-period');
      syncPressed(period);
      root.querySelectorAll('[data-odo-plan]').forEach(function (el) {
        var i = parseInt(el.getAttribute('data-odo-plan'), 10);
        var api = getApi(el);
        if (api) api.set(period === 'yearly' ? plans[i].y : plans[i].m, { duration: 900, easing: UIKit.util.easeInOutQuint });
      });
      return;
    }

    var reset = t.closest('[data-odo-reset]');
    if (reset) {
      getApi(root.querySelector('[data-odo-counter]')) && getApi(root.querySelector('[data-odo-counter]')).set(4820316);
      return;
    }
    var dBtn = t.closest('[data-odo-delta]');
    if (dBtn) {
      var counterEl = root.querySelector('[data-odo-counter]');
      var api = getApi(counterEl);
      if (!api) return;
      api.set(Math.max(0, api.value + parseFloat(dBtn.getAttribute('data-odo-delta'))));
      return;
    }
    var decBtn = t.closest('[data-odo-dec-toggle]');
    if (decBtn) {
      var decEl = root.querySelector('[data-odo-dec]');
      var dApi = getApi(decEl);
      if (!dApi) return;
      var next = dApi.value > 98.5 ? 98.2 : 99.6;
      decBtn.textContent = next > 98.5 ? '99,6%' : '98,2%';
      dApi.set(next, { duration: 800 });
    }
  });
};
