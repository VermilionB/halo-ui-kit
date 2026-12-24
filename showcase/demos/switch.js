/* showcase · демо «Switch» */
UIKIT_DEMOS['switch'] = function (root) {
  var basic = [
    '<label class="ui-switch"><input type="checkbox" role="switch" name="sw1"><span>Выключен</span></label>',
    '<label class="ui-switch"><input type="checkbox" role="switch" name="sw2" checked><span>Включён</span></label>',
    '<label class="ui-switch"><input type="checkbox" role="switch" name="sw3" checked disabled><span>Включён, недоступен</span></label>',
    '<label class="ui-switch"><input type="checkbox" role="switch" name="sw4" disabled><span>Недоступен</span></label>'
  ].join('\n');

  var settings =
    '<div class="sc-panel" style="max-width:460px">' +
      '<h3 class="sc-panel__title">Автоматизация</h3>' +
      '<label class="ui-switch" style="justify-content:space-between;width:100%">' +
        '<span style="display:flex;flex-direction:column;gap:2px"><b style="font-weight:500">Автостейкинг</b><span class="ui-text-caption ui-text-muted">Отправлять свободный баланс в пул с лучшим APY</span></span>' +
        '<input type="checkbox" role="switch" name="auto-stake" data-switch="stake" checked>' +
      '</label>' +
      '<hr class="ui-divider">' +
      '<label class="ui-switch" style="justify-content:space-between;width:100%">' +
        '<span style="display:flex;flex-direction:column;gap:2px"><b style="font-weight:500">Уведомления о наградах</b><span class="ui-text-caption ui-text-muted">Пуш и email при начислении</span></span>' +
        '<input type="checkbox" role="switch" name="rewards" data-switch="rewards" checked>' +
      '</label>' +
      '<hr class="ui-divider">' +
      '<label class="ui-switch" style="justify-content:space-between;width:100%">' +
        '<span style="display:flex;flex-direction:column;gap:2px"><b style="font-weight:500">Тестовый режим</b><span class="ui-text-caption ui-text-muted">Сделки без реальных средств</span></span>' +
        '<input type="checkbox" role="switch" name="paper" data-switch="paper">' +
      '</label>' +
      '<p class="sc-events" data-switch-out role="status" aria-live="polite">Автостейкинг: вкл · Уведомления: вкл · Тестовый режим: выкл</p>' +
    '</div>';

  root.innerHTML =
    SC.section('Состояния',
      '<code>&lt;input type="checkbox" role="switch"&gt;</code> в <code>&lt;label class="ui-switch"&gt;</code>. Бегунок едет по кривой <code>--ui-ease-liquid</code>, а при нажатии слегка растягивается — тот же жидкий жест, что у переключателя Lumora. Высота строки ≥ 44px.',
      SC.example(basic, basic)) +

    SC.section('В реальном интерфейсе',
      'Список настроек: подпись с пояснением слева, переключатель справа. Статус обновляется по <code>change</code>.',
      SC.example(settings, settings)) +

    SC.section('Разметка', '',
      SC.example('', '<label class="ui-switch">\n  <input type="checkbox" role="switch" name="autostake" checked>\n  <span>Автостейкинг</span>\n</label>'));

  /* ── Интерактив панели настроек ───────────────────────────────────── */
  var out = root.querySelector('[data-switch-out]');
  if (out) {
    var names = { stake: 'Автостейкинг', rewards: 'Уведомления', paper: 'Тестовый режим' };
    var sync = function () {
      var parts = [];
      root.querySelectorAll('[data-switch]').forEach(function (el) {
        parts.push(names[el.getAttribute('data-switch')] + ': ' + (el.checked ? 'вкл' : 'выкл'));
      });
      out.textContent = parts.join(' · ');
    };
    root.querySelectorAll('[data-switch]').forEach(function (el) { el.addEventListener('change', sync); });
    sync();
  }
};
