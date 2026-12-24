/* showcase · демо «CommandPalette» — командная палитра ⌘K */
UIKIT_DEMOS['command-palette'] = function (root) {
  var preview =
    '<div class="sc-stack" style="align-items:center;gap:12px">' +
      '<button type="button" class="ui-btn" data-variant="primary" data-cmd-open>' + SC.icon('search') + ' Открыть палитру <span style="display:inline-flex;gap:4px;margin-left:6px"><kbd class="ui-kbd" data-size="sm">⌘</kbd><kbd class="ui-kbd" data-size="sm">K</kbd></span></button>' +
      '<p class="ui-text-caption ui-text-dim">или нажмите ⌘K / Ctrl+K в любом месте страницы</p>' +
      '<p class="sc-events" data-cmd-out role="status" aria-live="polite">События: ui:command-palette:open / run / close</p>' +
    '</div>' +
    '<div class="ui-cmd" data-ui-command-palette hidden>' +
      '<div class="ui-cmd__dialog" role="dialog" aria-modal="true" aria-label="Командная палитра">' +
        '<div class="ui-cmd__search">' +
          '<span class="ui-cmd__search-icon" aria-hidden="true">' + SC.icon('search') + '</span>' +
          '<input class="ui-cmd__input" data-cmd-input type="text" placeholder="Поиск команд…" aria-label="Поиск команд">' +
          '<kbd class="ui-kbd ui-cmd__esc" data-size="sm">Esc</kbd>' +
        '</div>' +
        '<div class="ui-cmd__list" data-cmd-list role="listbox" aria-label="Команды"></div>' +
        '<div class="ui-cmd__foot">' +
          '<span class="ui-cmd__foot-item"><kbd class="ui-kbd" data-size="sm">↑</kbd><kbd class="ui-kbd" data-size="sm">↓</kbd> выбрать</span>' +
          '<span class="ui-cmd__foot-item"><kbd class="ui-kbd" data-size="sm">↵</kbd> выполнить</span>' +
          '<span class="ui-cmd__foot-item"><kbd class="ui-kbd" data-size="sm">Esc</kbd> закрыть</span>' +
          '<span class="ui-cmd__foot-item ui-cmd__foot-brand">ui-kit · command-palette</span>' +
        '</div>' +
      '</div>' +
    '</div>';

  var code = [
    '<div class="ui-cmd" data-ui-command-palette hidden>',
    '  <div class="ui-cmd__dialog" role="dialog" aria-modal="true" aria-label="Командная палитра">',
    '    <div class="ui-cmd__search">',
    '      <span class="ui-cmd__search-icon" aria-hidden="true"><!-- svg лупы --></span>',
    '      <input class="ui-cmd__input" data-cmd-input type="text" placeholder="Поиск команд…" aria-label="Поиск команд">',
    '      <kbd class="ui-kbd ui-cmd__esc" data-size="sm">Esc</kbd>',
    '    </div>',
    '    <div class="ui-cmd__list" data-cmd-list role="listbox" aria-label="Команды"></div>',
    '    <div class="ui-cmd__foot">…подсказки клавиш…</div>',
    '  </div>',
    '</div>',
    '',
    '<script>',
    '  const palette = UIKit.get(el, "command-palette");',
    '  palette.setCommands([',
    '    { id: "portfolio", label: "Открыть портфель", group: "Навигация", hint: "G P",',
    '      keywords: "портфель tvl", icon: "<svg …>…</svg>", run: () => go("/portfolio") },',
    '    { id: "month", label: "Показать портфель за месяц", group: "Действия", keywords: "30 дней" }',
    '  ]);',
    '  el.addEventListener("ui:command-palette:run", (e) => console.log(e.detail));',
    '  // [data-cmd-open] на кнопке — открыть палитру; data-hotkey="false" — отключить ⌘K',
    '</script>'
  ].join('\n');

  root.innerHTML =
    SC.section('Палитра команд',
      'Модальная палитра в стиле «command menu»: открывается по <kbd class="ui-kbd" data-size="sm">⌘K</kbd> / <kbd class="ui-kbd" data-size="sm">Ctrl+K</kbd> в любом месте страницы (отключается <code>data-hotkey="false"</code>) или кликом по <code>[data-cmd-open]</code>. Команды задаёт приложение через API <code>setCommands([{ id, label, group, keywords, hint, icon, run }])</code>; поиск идёт по названию, группе и ключевым словам без учёта регистра и ё/е, результаты группируются заголовками. Палитра запирает фокус в диалоге (<code>UIKit.overlays.trapFocus</code>) и прокрутку страницы, ввод остаётся в поле: <code>↑/↓</code> двигают активную строку (<code>aria-activedescendant</code>), <code>Enter</code> выполняет, <code>Esc</code> или клик по фону закрывают с возвратом фокуса. При пустом результате показывается подсказка «Ничего не найдено».',
      SC.example(preview, code, { col: true })) +
    SC.section('Команды и события',
      '<p class="sc-note">Пункт команды: <code>{ id, label, group, keywords, hint, icon, run, keepOpen }</code>. <code>icon</code> — строка SVG (необязательно), <code>hint</code> — подсказка клавиш справа, <code>run({ api, close })</code> вызывается после закрытия палитры (фокус уже возвращён), <code>keepOpen: true</code> оставляет палитру открытой. События (всплывают от корня палитры): <code>ui:command-palette:open {}</code>, <code>ui:command-palette:run { id, label, index }</code>, <code>ui:command-palette:close { reason }</code> (<code>run</code> · <code>escape</code> · <code>backdrop</code> · <code>hotkey</code> · <code>api</code>). API: <code>UIKit.get(el, "command-palette") → { open(), close(), toggle(), setCommands(list), isOpen }</code>. Один экземпляр на страницу; на мобильных диалог занимает почти весь экран, поле — 16px (без зума в iOS).',
      SC.example(
        '<p class="ui-text-body-sm ui-text-muted" style="margin:0;max-width:62ch">Команды в демо: «Открыть портфель» (G затем P), «Открыть пулы», «Открыть маршруты», «Тарифы и подписка», «Показать портфель за месяц», «Показать портфель за год», «Переключить тему». Попробуйте запросы <code>пул</code>, <code>тариф</code>, <code>тема</code>.</p>',
        '<div class="ui-cmd" data-ui-command-palette>…</div>', { col: true })) +
    SC.section('Когда использовать',
      '<p class="sc-note"><b>CommandPalette</b> — быстрый доступ к действиям и разделам с клавиатуры для «продвинутых» пользователей; основной интерфейс при этом остаётся самодостаточным (все команды доступны и мышью). Для выбора одного значения из списка используйте <a class="ui-link" href="#/select">Select</a>, для группы из 3–6 действий — <a class="ui-link" href="#/dropdown-menu">DropdownMenu</a>.</p>');

  var out = root.querySelector('[data-cmd-out]');
  var log = function (t) { if (out) out.textContent = t; };
  var ico = {
    chart: SC.icon('chart'), globe: SC.icon('globe'), route: SC.icon('arrow-right'), wallet: SC.icon('wallet'),
    spark: SC.icon('sparkles'), sun: SC.icon('sun'), plus: SC.icon('plus'), user: SC.icon('user')
  };
  var paletteEl = root.querySelector('[data-ui-command-palette]');
  var commands = [
    { id: 'portfolio', label: 'Открыть портфель', group: 'Навигация', hint: 'G P', keywords: 'портфель обзор tvl', icon: ico.chart },
    { id: 'pools', label: 'Открыть пулы ликвидности', group: 'Навигация', hint: 'G L', keywords: 'пулы ликвидность apy nova', icon: ico.globe },
    { id: 'routes', label: 'Открыть маршруты', group: 'Навигация', hint: 'G R', keywords: 'маршруты обмен swap', icon: ico.route },
    { id: 'pricing', label: 'Тарифы и подписка', group: 'Навигация', hint: 'G B', keywords: 'тарифы цена подписка', icon: ico.wallet },
    { id: 'month', label: 'Показать портфель за месяц', group: 'Действия', keywords: 'портфель месяц 30 дней доходность', icon: ico.spark, run: function () { log('Действие: портфель переключён на 30 дней'); } },
    { id: 'year', label: 'Показать портфель за год', group: 'Действия', keywords: 'портфель год 12 месяцев доходность', icon: ico.spark },
    { id: 'deposit', label: 'Пополнить портфель', group: 'Действия', keywords: 'пополнить внести депозит', icon: ico.plus },
    { id: 'invite', label: 'Пригласить участника', group: 'Действия', keywords: 'пригласить команда доступ', icon: ico.user },
    { id: 'theme', label: 'Переключить тему', group: 'Интерфейс', hint: 'T', keywords: 'тема светлая тёмная theme', icon: ico.sun, run: function () { UIKit.theme.toggle(); } }
  ];
  /* Команды передаём в момент монтирования палитры (событие ui:command-palette:mount) */
  root.addEventListener('ui:command-palette:mount', function (e) {
    if (e.target !== paletteEl) return;
    e.detail.api.setCommands(commands);
  });
  root.addEventListener('ui:command-palette:open', function (e) {
    if (e.target === paletteEl) log('ui:command-palette:open → палитра открыта (Esc — закрыть)');
  });
  root.addEventListener('ui:command-palette:run', function (e) {
    if (e.target === paletteEl) log('ui:command-palette:run → ' + JSON.stringify(e.detail));
  });
  root.addEventListener('ui:command-palette:close', function (e) {
    if (e.target !== paletteEl) return;
    log('ui:command-palette:close → reason: ' + (e.detail && e.detail.reason));
  });
};
