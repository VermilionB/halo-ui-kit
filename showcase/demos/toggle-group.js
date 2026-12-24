/* showcase · демо «ToggleGroup» — группа двухсостоянийных кнопок */
UIKIT_DEMOS['toggle-group'] = function (root) {
  var preview =
    '<div class="sc-stack" style="align-items:center;gap:14px;width:100%">' +
      '<div class="ui-toggle-group" data-ui-toggle-group data-tg-main role="group" aria-label="Вид портфеля">' +
        '<button type="button" class="ui-toggle ui-toggle-group__item" data-value="grid" aria-pressed="true">' + SC.icon('chart') + ' Сетка</button>' +
        '<button type="button" class="ui-toggle ui-toggle-group__item" data-value="list" aria-pressed="false">' + SC.icon('menu') + ' Список</button>' +
        '<button type="button" class="ui-toggle ui-toggle-group__item" data-value="table" aria-pressed="false">' + SC.icon('sliders') + ' Таблица</button>' +
      '</div>' +
      '<p class="sc-events" data-tg-out role="status" aria-live="polite">Один выбранный пункт · стрелки ←/→ перемещают и выбирают</p>' +
    '</div>';

  var code = [
    '<div class="ui-toggle-group" data-ui-toggle-group role="group" aria-label="Вид портфеля">',
    '  <button type="button" class="ui-toggle ui-toggle-group__item" data-value="grid" aria-pressed="true">Сетка</button>',
    '  <button type="button" class="ui-toggle ui-toggle-group__item" data-value="list" aria-pressed="false">Список</button>',
    '  <button type="button" class="ui-toggle ui-toggle-group__item" data-value="table" aria-pressed="false">Таблица</button>',
    '</div>',
    '',
    '<script>',
    '  const g = UIKit.get(el, "toggle-group");',
    '  g.set("list"); // в single value — строка; в multiple — массив',
    '  el.addEventListener("ui:toggle-group:change", (e) => console.log(e.detail.values));',
    '</script>'
  ].join('\n');

  var multiple =
    '<div class="sc-stack" style="gap:14px;width:100%;max-width:560px;align-items:flex-start">' +
      '<span class="sc-label">data-multiple — можно выбрать несколько</span>' +
      '<div class="ui-toggle-group" data-ui-toggle-group data-multiple data-tg-multi role="group" aria-label="Слои графика">' +
        '<button type="button" class="ui-toggle ui-toggle-group__item" data-value="tvl" aria-pressed="true">TVL</button>' +
        '<button type="button" class="ui-toggle ui-toggle-group__item" data-value="apy" aria-pressed="true">APY</button>' +
        '<button type="button" class="ui-toggle ui-toggle-group__item" data-value="routes" aria-pressed="false">Маршруты</button>' +
        '<button type="button" class="ui-toggle ui-toggle-group__item" data-value="risk" aria-pressed="false" disabled>Риск</button>' +
      '</div>' +
      '<span class="sc-label">data-orientation="vertical" + data-allow-empty</span>' +
      '<div class="ui-toggle-group" data-ui-toggle-group data-orientation="vertical" data-allow-empty role="group" aria-label="Уведомления">' +
        '<button type="button" class="ui-toggle ui-toggle-group__item" data-value="apy" aria-pressed="true">Изменения APY</button>' +
        '<button type="button" class="ui-toggle ui-toggle-group__item" data-value="routes" aria-pressed="false">Маршруты</button>' +
        '<button type="button" class="ui-toggle ui-toggle-group__item" data-value="digest" aria-pressed="false">Дайджест</button>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Один из списка и несколько',
      'Группа <code>.ui-toggle-group[data-ui-toggle-group][role="group"]</code> с кнопками <code>.ui-toggle.ui-toggle-group__item[data-value]</code> и <code>aria-pressed</code>. В обычном режиме выбран ровно один пункт (roving tabindex: в Tab-порядке только активный, <code>←/→/↑/↓</code> двигают фокус и выбор, <code>Home/End</code> — к краям). С <code>data-multiple</code> можно выбрать несколько пунктов, <code>data-allow-empty</code> разрешает снять выбор в одиночном режиме, <code>data-orientation="vertical"</code> строит колонку, <code>data-size</code> и <code>data-block</code> меняют размер и ширину. Событие <code>ui:toggle-group:change { value, values }</code> (в multiple <code>value = null</code>, <code>values</code> — массив).',
      SC.example(preview, code, { col: true })) +
    SC.section('Мультивыбор, вертикаль и disabled',
      'Мультивыбор удобен для слоёв графика, фильтров и колонок таблицы: каждый пункт остаётся в Tab-порядке и переключается <code>Enter/Space</code>. Вертикальная группа подходит для настроек в узкой колонке; <code>data-allow-empty</code> позволяет снять единственный выбранный пункт. <code>disabled</code> на пункте блокирует клик и пропускается стрелками.',
      SC.example(multiple, '<div class="ui-toggle-group" data-ui-toggle-group data-multiple role="group" aria-label="Слои">…</div>', { col: true })) +
    SC.section('API и отличия',
      '<p class="sc-note">API: <code>UIKit.get(el, "toggle-group") → { value, values, set(v, { silent }), refresh() }</code>. В single <code>set("list")</code> и <code>value</code> — строка; в multiple <code>set(["tvl", "apy"])</code> и <code>values</code> — массив. Для взаимоисключающего выбора с «жидким» бегунком используйте <a class="ui-link" href="#/segmented">Segmented</a>, для независимых переключателей — <a class="ui-link" href="#/toggle">Toggle</a>.</p>');

  var out = root.querySelector('[data-tg-out]');
  root.addEventListener('ui:toggle-group:change', function (e) {
    if (out && e.target.matches('[data-tg-main]')) out.textContent = 'ui:toggle-group:change → value: ' + e.detail.value + ', values: [' + e.detail.values.join(', ') + ']';
  });
};
