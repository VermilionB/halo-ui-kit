/* showcase · демо «Select» — нативный select + кастомный списокlist (JS-улучшение) */
UIKIT_DEMOS['select'] = function (root) {
  var sizes = [
    '<div class="ui-select-wrap" data-size="sm" style="width:190px">',
    '  <select class="ui-select" data-size="sm" aria-label="Малый размер"><option>sm · 36px</option><option>Вариант 2</option></select>',
    '</div>',
    '<div class="ui-select-wrap" style="width:210px">',
    '  <select class="ui-select" aria-label="Средний размер"><option>md · 44px</option><option>Вариант 2</option></select>',
    '</div>',
    '<div class="ui-select-wrap" style="width:230px">',
    '  <select class="ui-select" data-size="lg" aria-label="Большой размер"><option>lg · 52px</option><option>Вариант 2</option></select>',
    '</div>'
  ].join('\n');

  var groups = [
    '<div class="ui-select-wrap" style="max-width:300px;width:100%">',
    '  <select class="ui-select" id="sel-asset" aria-label="Актив">',
    '    <optgroup label="Ликвидные пары">',
    '      <option value="nova">NOVA — Nova</option>',
    '      <option value="aqua">AQUA — Aqua</option>',
    '      <option value="delta">DELTA — Delta</option>',
    '    </optgroup>',
    '    <optgroup label="Стабильные">',
    '      <option value="usdx">USDX</option>',
    '      <option value="usdc">USDC</option>',
    '    </optgroup>',
    '  </select>',
    '</div>'
  ].join('\n');

  var states = [
    '<div class="ui-field" style="width:230px">',
    '  <label class="ui-field__label" for="sel-ok">Сеть</label>',
    '  <div class="ui-select-wrap"><select class="ui-select" id="sel-ok"><option>Основная сеть</option><option>Optimism</option><option>Arbitrum</option></select></div>',
    '  <p class="ui-field__hint">Комиссия перевода — 0,4 $.</p>',
    '</div>',
    '',
    '<div class="ui-field" data-state="invalid" style="width:230px">',
    '  <label class="ui-field__label" for="sel-bad">Валюта</label>',
    '  <div class="ui-select-wrap"><select class="ui-select" id="sel-bad" aria-invalid="true" aria-describedby="sel-bad-err"><option value="">Выберите валюту</option></select></div>',
    '  <p class="ui-field__error" id="sel-bad-err">Выберите валюту перевода.</p>',
    '</div>',
    '',
    '<div class="ui-field" data-state="disabled" aria-disabled="true" style="width:230px">',
    '  <label class="ui-field__label" for="sel-dis">Тариф</label>',
    '  <div class="ui-select-wrap"><select class="ui-select" id="sel-dis" disabled><option>Про · годовой</option></select></div>',
    '  <p class="ui-field__hint">Недоступно для изменения.</p>',
    '</div>'
  ].join('\n');

  var payout = [
    '<div class="sc-panel" style="max-width:460px" data-select-demo>',
    '  <h3 class="sc-panel__title">Выплата наград</h3>',
    '  <div class="ui-field">',
    '    <label class="ui-field__label" for="sel-payout">Периодичность</label>',
    '    <div class="ui-select-wrap">',
    '      <select class="ui-select" id="sel-payout">',
    '        <option value="weekly">Раз в неделю</option>',
    '        <option value="monthly">Раз в месяц</option>',
    '        <option value="threshold">При накоплении 100 $</option>',
    '        <option value="manual" disabled>Только вручную — скоро</option>',
    '      </select>',
    '    </div>',
    '    <p class="ui-field__hint">Награды приходят автоматически в выбранный день.</p>',
    '  </div>',
    '  <div class="sc-actions">',
    '    <button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-select-open>API: open()</button>',
    '    <button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-select-set="threshold">API: выбрать «100 $»</button>',
    '  </div>',
    '  <p class="sc-events" data-select-out role="status" aria-live="polite">Откройте список кликом, Enter или стрелками. Попробуйте печать с клавиатуры — поиск по названию.</p>',
    '</div>'
  ].join('\n');

  var code = [
    '<!-- Разметка остаётся нативной: <option> и <optgroup> — источник данных и значения формы -->',
    '<div class="ui-select-wrap">',
    '  <select class="ui-select" id="payout" name="payout">',
    '    <option value="weekly">Раз в неделю</option>',
    '    <option value="monthly">Раз в месяц</option>',
    '  </select>',
    '</div>',
    '',
    '<script>',
    '  // select.js сам находит select.ui-select, строит триггер (combobox) и listbox в body.',
    '  // Значение и reset остаются за нативным select: FormData и событие change работают как обычно.',
    '  const sel = document.querySelector("#payout");',
    '  sel.addEventListener("change", () => console.log(sel.value));',
    '',
    '  const api = UIKit.get(sel, "select"); // { value, open(), close(), refresh() }',
    '  api.open();',
    '',
    '  // отключить улучшение и оставить нативный список:',
    '  // <select class="ui-select" data-native="true">…</select>',
    '</script>'
  ].join('\n');

  var glassBg = 'width:100%;max-width:760px;padding:22px;border-radius:var(--ui-radius-xl);background:radial-gradient(70% 90% at 12% 8%, var(--ui-mist-1), transparent 70%), radial-gradient(60% 80% at 92% 96%, var(--ui-mist-2), transparent 70%), var(--ui-bg-sunken)';
  var glassForm =
    '<div style="' + glassBg + '">' +
      '<div class="ui-stack" style="gap:14px">' +
        '<div style="display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));align-items:start">' +
          '<div class="ui-field"><label class="ui-field__label" for="sc-glass-asset">Актив</label>' +
            '<div class="ui-select-wrap"><select class="ui-select" id="sc-glass-asset" data-variant="glass" data-glass-select><option value="nova">NOVA — Nova</option><option value="vela">VELA — Vela</option><option value="usdx">USDX</option></select></div></div>' +
          '<div class="ui-field"><label class="ui-field__label" for="sc-glass-amount">Сумма</label>' +
            '<input class="ui-input" id="sc-glass-amount" data-variant="glass" type="text" inputmode="decimal" value="2 400" placeholder="0,00"></div>' +
          '<div class="ui-field"><span class="ui-field__label">Плечо</span>' +
            '<div class="ui-stepper" data-ui-stepper data-variant="glass" data-min="1" data-max="10" data-step="0.5" data-value="2.5" data-label="Плечо"></div></div>' +
        '</div>' +
        '<div class="ui-field"><label class="ui-field__label" for="sc-glass-note">Комментарий к обмену</label>' +
          '<textarea class="ui-textarea" id="sc-glass-note" data-variant="glass" rows="2" placeholder="Например: обменять половину позиции" data-ui-textarea></textarea></div>' +
      '</div>' +
    '</div>';

  var glassCode = [
    '<!-- Стекло для полей: data-variant="glass" (Input, Textarea, Select, Stepper) -->',
    '<div class="ui-select-wrap"><select class="ui-select" data-variant="glass">…</select></div>',
    '<input class="ui-input" data-variant="glass" placeholder="0,00">',
    '<textarea class="ui-textarea" data-variant="glass" rows="2"></textarea>',
    '<div class="ui-stepper" data-ui-stepper data-variant="glass"',
    '     data-min="1" data-max="10" data-step="0.5" data-value="2.5" data-label="Плечо"></div>',
    '',
    '<!-- Материал задаётся токенами --ui-glass-* в tokens.css:',
    '     --ui-glass-bg, --ui-glass-line, --ui-glass-highlight,',
    '     --ui-glass-blur, --ui-glass-saturate, --ui-glass-shadow -->'
  ].join('\n');

  var tinted =
    '<div class="ui-stack" style="gap:14px;width:100%;max-width:760px">' +
      '<div style="--ui-glass-bg: linear-gradient(160deg, color-mix(in srgb, var(--ui-accent) 30%, transparent), color-mix(in srgb, var(--ui-accent) 10%, transparent)); --ui-glass-line: color-mix(in srgb, var(--ui-accent) 48%, var(--ui-line-glass)); display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:center;padding:22px;border-radius:var(--ui-radius-xl);background:radial-gradient(70% 90% at 18% 8%, var(--ui-mist-1), transparent 70%), var(--ui-bg-sunken)">' +
        '<div class="ui-select-wrap" style="width:230px"><select class="ui-select" data-variant="glass" aria-label="Актив (акцентное стекло)"><option>NOVA — Nova</option><option>VELA — Vela</option><option>USDX</option></select></div>' +
        '<input class="ui-input" data-variant="glass" style="width:210px" type="text" placeholder="Акцентное стекло" aria-label="Поле с акцентным стеклом">' +
      '</div>' +
      '<div class="sc-row" style="justify-content:center">' +
        '<input class="ui-input" style="max-width:280px;--ui-input-bg: var(--ui-accent-soft);--ui-input-line: color-mix(in srgb, var(--ui-accent) 45%, var(--ui-line-strong));--ui-input-gloss: inset 0 1px 0 var(--ui-highlight);" type="text" value="Свои --ui-input-*" aria-label="Пример своих компонентных переменных">' +
      '</div>' +
    '</div>';

  var glassCode2 = [
    '<!-- 1. Токены материала на контейнере: меняют все glass-элементы внутри -->',
    '<section style="--ui-glass-bg: linear-gradient(160deg, color-mix(in srgb, var(--ui-accent) 30%, transparent),',
    '                                    color-mix(in srgb, var(--ui-accent) 10%, transparent));',
    '                --ui-glass-line: color-mix(in srgb, var(--ui-accent) 48%, var(--ui-line-glass))">',
    '  <div class="ui-select-wrap"><select class="ui-select" data-variant="glass">…</select></div>',
    '  <input class="ui-input" data-variant="glass" placeholder="Акцентное стекло">',
    '</section>',
    '',
    '<!-- 2. Точечно поверхность поля: компонентные переменные -->',
    '<input class="ui-input" style="--ui-input-bg: var(--ui-accent-soft);',
    '                             --ui-input-line: color-mix(in srgb, var(--ui-accent) 45%, var(--ui-line-strong));',
    '                             --ui-input-gloss: inset 0 1px 0 var(--ui-highlight);">'
  ].join('\n');

  root.innerHTML =
    SC.section('Кастомный список',
      'Разметка остаётся нативной: <code>&lt;select class="ui-select"&gt;</code> с обычными <code>&lt;option&gt;</code> и <code>&lt;optgroup&gt;</code>. Скрипт <code>select.js</code> строит кнопку-триггер (<code>role="combobox"</code>) и список (<code>role="listbox"</code>) в стиле кита, а нативный select остаётся в форме источником значения (<code>name/value</code>, <code>required</code>, <code>disabled</code>, <code>reset</code>, <code>FormData</code>). Список портал-ом в <code>body</code> — его не режут <code>overflow: hidden</code> и карточки; тёмная/светлая тема и акцент наследуются. Клавиатура: <code>↑/↓</code>, <code>Home/End</code>, <code>Enter/Space</code>, <code>Esc</code>, <code>Tab</code>, поиск по первым буквам. Без JS — стилизованный нативный select.',
      SC.example(payout, code, { dots: false })) +

    SC.section('Размеры', 'Три размера — 36 / 44 / 52px, как у остальных контролов. Триггер повторяет материал поля ввода.',
      SC.example(sizes, sizes)) +

    SC.section('Группы опций', 'Нативные <code>&lt;optgroup&gt;</code> превращаются в заголовки групп списка; недоступные опции остаются видны, но не выбираются.',
      SC.example(groups, groups)) +

    SC.section('Состояния', 'Ошибка, подсказка и недоступность работают через <code>.ui-field</code> и нативные атрибуты: триггер получает <code>aria-invalid</code>, <code>disabled</code>, <code>aria-describedby</code> и <code>aria-required</code>.',
      SC.example(states, states)) +

    SC.section('Стекло: data-variant="glass" и токены материала',
      'Стекло — общий материал кита: токены <code>--ui-glass-bg</code>, <code>--ui-glass-line</code>, <code>--ui-glass-highlight</code>, <code>--ui-glass-blur</code>, <code>--ui-glass-saturate</code>, <code>--ui-glass-shadow</code> (определены в <code>tokens.css</code>). Атрибут <code>data-variant="glass"</code> включает его у <code>Input</code>, <code>Textarea</code>, <code>Select</code> (триггер и портальный список) и <code>Stepper</code>; тем же токенам следуют <code>Button</code>, <code>Card</code> и CSS-фолбэк <code>LiquidGlass</code>. Токены наследуются: переопределите <code>--ui-glass-*</code> на <code>:root</code>, секции или обёртке — и все glass-компоненты внутри сменят материал (для <code>Select</code> токены с обёртки копируются на портал-список при открытии). Точечно поверхность поля настраивается компонентными переменными <code>--ui-input-bg</code>, <code>--ui-input-line</code>, <code>--ui-input-line-hover</code>, <code>--ui-input-gloss</code> (у Stepper — <code>--ui-stepper-bg/line/gloss</code>).',
      SC.example(glassForm, glassCode, { col: true })) +

    SC.section('Свои токены стекла',
      'Пример ниже переопределяет <code>--ui-glass-bg</code> и <code>--ui-glass-line</code> на контейнере: селект (включая раскрытый список), поле и остальные glass-элементы внутри становятся акцентными. Второй пример — точечная настройка через компонентные переменные <code>--ui-input-*</code>.',
      SC.example(tinted, glassCode2, { col: true })) +

    SC.section('События и API',
      '<p class="sc-note">При выборе меняется нативный <code>select.value</code> и всплывает нативное событие <code>change</code> на самом <code>&lt;select&gt;</code> (его слушают формы и фреймворки), плюс <code>ui:select:change { value, index, label }</code>. API: <code>UIKit.get(el, "select") → { value, open(), close(), refresh() }</code>. Доступность: <code>role="combobox"</code> с <code>aria-expanded</code>, <code>aria-controls</code>, <code>aria-activedescendant</code>; подпись берётся из <code>&lt;label for&gt;</code> или <code>aria-label</code>. <code>data-native="true"</code> на select отключает улучшение.</p>');

  /* ── Интерактив демо: журнал событий и API ────────────────────────── */
  var out = root.querySelector('[data-select-out]');
  if (out) {
    root.addEventListener('change', function (e) {
      var sel = e.target;
      if (sel && sel.matches && sel.matches('select.ui-select')) {
        var opt = sel.options[sel.selectedIndex];
        out.textContent = 'change → value: "' + sel.value + '", label: «' + (opt ? opt.textContent.trim() : '') + '»';
      }
    });
  }
  root.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null;
    if (!t) return;
    var panel = t.closest('[data-select-demo]');
    if (!panel) return;
    var sel = panel.querySelector('#sel-payout');
    var api = sel && UIKit.get(sel, 'select');
    if (!api) return;
    if (t.closest('[data-select-open]')) api.open();
    if (t.closest('[data-select-set]')) {
      sel.value = t.closest('[data-select-set]').getAttribute('data-select-set');
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      api.refresh();
    }
  });
};
