/* showcase · демо «Resizable» — две панели с перетаскиваемым разделителем */
UIKIT_DEMOS['resizable'] = function (root) {
  var preview =
    '<div class="sc-stack" style="gap:10px;width:100%;max-width:760px">' +
      '<div class="ui-resizable" data-ui-resizable data-min="25" data-max="75" data-value="42" data-default="42" data-res-main>' +
        '<div class="ui-resizable__panel">' +
          '<div class="ui-text-overline" style="color:var(--ui-accent);margin-bottom:6px">Список пулов</div>' +
          '<div class="sc-stack" style="gap:6px">' +
            '<div class="ui-text-body-sm" style="color:var(--ui-text)"><b>Nova</b> · 7,4% APY</div>' +
            '<div class="ui-text-body-sm">Aqua · 6,8% APY</div>' +
            '<div class="ui-text-body-sm">Delta · 8,1% APY</div>' +
            '<div class="ui-text-body-sm">Lyra · 5,9% APY</div>' +
            '<div class="ui-text-body-sm">Orbit · 7,0% APY</div>' +
          '</div>' +
        '</div>' +
        '<div class="ui-resizable__panel">' +
          '<div class="ui-text-overline" style="color:var(--ui-accent);margin-bottom:6px">Детали выбранного пула</div>' +
          '<p style="margin:0 0 8px"><b style="color:var(--ui-text)">Nova / USDX</b> — пул с наибольшей ликвидностью за неделю. Комиссия маршрута — 0,05%, разблокировка стейкинга — 14 дней.</p>' +
          '<p style="margin:0">Потяните разделитель мышью или сфокусируйте его и используйте ←/→, Home/End; двойной клик возвращает 42%.</p>' +
        '</div>' +
      '</div>' +
      '<p class="sc-events" data-res-out role="status" aria-live="polite">Разделитель: 42% · drag или клавиатура ←/→, Shift — двойной шаг</p>' +
    '</div>';

  var code = [
    '<div class="ui-resizable" data-ui-resizable data-min="25" data-max="75" data-value="42">',
    '  <div class="ui-resizable__panel">Левая панель</div>',
    '  <div class="ui-resizable__panel">Правая панель</div>',
    '</div>',
    '',
    '<!-- Разделитель role="separator" и ручка создаются JS; можно задать свою разметку .ui-resizable__handle -->',
    '<script>',
    '  const r = UIKit.get(el, "resizable");',
    '  r.set(50);',
    '  el.addEventListener("ui:resizable:change", (e) => console.log(e.detail.value));',
    '</script>'
  ].join('\n');

  var vertical =
    '<div class="sc-stack" style="gap:10px;width:100%;max-width:600px">' +
      '<div class="ui-resizable" data-ui-resizable data-direction="vertical" data-min="20" data-max="80" data-value="45" style="--ui-resizable-h: 260px" data-res-v>' +
        '<div class="ui-resizable__panel">' +
          '<div class="ui-text-overline" style="color:var(--ui-accent);margin-bottom:6px">Сводка</div>' +
          '<div class="ui-text-body-sm">TVL портфеля — $4 820 316, средний APY — 7,4%, активных маршрутов — 128.</div>' +
        '</div>' +
        '<div class="ui-resizable__panel">' +
          '<div class="ui-text-overline" style="color:var(--ui-accent);margin-bottom:6px">Журнал</div>' +
          '<div class="ui-text-body-sm">12:42 · Покупка NOVA +1 240<br>11:08 · Обмен NOVA → USDX −480<br>09:15 · Награды стейкинга +$18,40</div>' +
        '</div>' +
      '</div>' +
      '<span class="sc-label">Вертикальный вариант · data-direction="vertical" · стрелки ↑/↓</span>' +
    '</div>';

  root.innerHTML =
    SC.section('Две панели и разделитель',
      'Компонент <code>.ui-resizable[data-ui-resizable]</code> содержит две панели <code>.ui-resizable__panel</code>; разделитель <code>.ui-resizable__handle[role="separator"]</code> с ручкой <code>__grip</code> создаётся JS, если его нет в разметке (свою разметку с <code>role="separator"</code> компонент тоже принимает). Размер первой панели задаёт CSS-переменная <code>--ui-resize</code> (по умолчанию 40%), ограничения — <code>data-min</code>/<code>data-max</code> (20/80), шаг клавиатуры — <code>data-step</code> (5), сброс по двойному клику — <code>data-default</code>. Перетаскивание работает через Pointer Events и <code>setPointerCapture</code>: мышь, палец и перо. Клавиатура: <code>←/→</code> (для горизонтального) или <code>↑/↓</code> (для вертикального), <code>Shift</code> удваивает шаг, <code>Home/End</code> — минимум/максимум. ARIA: <code>role="separator"</code>, <code>aria-orientation</code>, <code>aria-valuemin/max/now/valuetext</code>. События <code>ui:resizable:input { value }</code> во время перетаскивания и <code>ui:resizable:change { value }</code> по завершении/клавиатуре.',
      SC.example(preview, code, { col: true })) +
    SC.section('Вертикальный вариант',
      'С <code>data-direction="vertical"</code> панели складываются в колонку, разделитель становится горизонтальным, а высота контейнера задаётся <code>--ui-resizable-h</code> (по умолчанию 360px). На ≤ 560px отступы панелей и минимальная высота уменьшаются. <code>data-disabled</code> отключает перетаскивание и клавиатуру, оставляя статичную раскладку.',
      SC.example(vertical, '<div class="ui-resizable" data-ui-resizable data-direction="vertical" style="--ui-resizable-h: 260px">…</div>', { col: true })) +
    SC.section('API и доступность',
      '<p class="sc-note">API: <code>UIKit.get(el, "resizable") → { value, set(v, { silent }), refresh() }</code>. Значение — процент первой панели, округляется до целого и зажимается в <code>data-min…data-max</code>. Работает внутри модалок и сайдбаров (порталов нет), не блокирует прокрутку страницы и уважает <code>prefers-reduced-motion</code>. Для трёх и более панелей используйте несколько <code>Resizable</code> или вложенные контейнеры.</p>');

  var out = root.querySelector('[data-res-out]');
  root.addEventListener('ui:resizable:input', function (e) {
    if (e.target.matches('[data-res-main]') && out) out.textContent = 'ui:resizable:input → value: ' + e.detail.value + '%';
  });
  root.addEventListener('ui:resizable:change', function (e) {
    if (e.target.matches('[data-res-main]') && out) out.textContent = 'ui:resizable:change → value: ' + e.detail.value + '% (клавиатура/отпускание)';
  });
};
