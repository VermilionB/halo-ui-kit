/* showcase · демо «Combobox» — поле с фильтруемым списком */
UIKIT_DEMOS['combobox'] = function (root) {
  function option(value, label, meta, keywords, extra) {
    return '<button type="button" class="ui-combobox__option" role="option" data-value="' + value + '" data-keywords="' + (keywords || '') + '"' + (extra || '') + '>' +
      '<span class="ui-combobox__option-label">' + label + '</span><span class="ui-combobox__option-meta">' + meta + '</span></button>';
  }

  var preview =
    '<form class="sc-stack" style="gap:12px;width:100%;max-width:380px" data-combobox-form novalidate>' +
      '<span class="sc-label">Строгий выбор · data-mode="strict" (по умолчанию) · data-name="pool"</span>' +
      '<div class="ui-combobox" data-ui-combobox data-name="pool" data-value="nova" data-cb-main>' +
        '<div class="ui-combobox__control">' +
          '<input class="ui-combobox__input" data-combobox-input type="text" placeholder="Найдите пул…" aria-label="Пул ликвидности" autocomplete="off">' +
        '</div>' +
        '<div class="ui-combobox__popup" data-combobox-list role="listbox" hidden>' +
          option('nova', 'Nova', '7,4%', 'nova лидер ликвидность') +
          option('aqua', 'Aqua', '6,8%', 'aqua стабильный') +
          option('delta', 'Delta', '8,1%', 'delta высокий apy') +
          option('lyra', 'Lyra', '5,9%', 'lyra низкий риск') +
          option('orbit', 'Orbit', '7,0%', 'orbit новый') +
          option('vela', 'Vela', '6,4%', 'vela стейкинг', ' disabled') +
        '</div>' +
      '</div>' +
      '<label class="ui-field__label" for="cb-note">Комментарий к выбору (форма)</label>' +
      '<input class="ui-input" id="cb-note" name="note" type="text" placeholder="Необязательно">' +
      '<p class="sc-events" data-cb-out role="status" aria-live="polite">Выбрано: nova · Nova</p>' +
    '</form>';

  var code = [
    '<div class="ui-combobox" data-ui-combobox data-name="pool" data-value="nova">',
    '  <div class="ui-combobox__control">',
    '    <input class="ui-combobox__input" data-combobox-input type="text"',
    '           placeholder="Найдите пул…" aria-label="Пул ликвидности" autocomplete="off">',
    '  </div>',
    '  <div class="ui-combobox__popup" data-combobox-list role="listbox" hidden>',
    '    <button type="button" class="ui-combobox__option" role="option" data-value="nova">',
    '      <span class="ui-combobox__option-label">Nova</span>',
    '      <span class="ui-combobox__option-meta">7,4%</span>',
    '    </button>',
    '    <button type="button" class="ui-combobox__option" role="option" data-value="aqua">Aqua</button>',
    '  </div>',
    '</div>',
    '',
    '<script>',
    '  const cb = UIKit.get(el, "combobox");',
    '  el.addEventListener("ui:combobox:change", (e) => console.log(e.detail.value, e.detail.label));',
    '  cb.setOptions([{ value: "nova", label: "Nova", meta: "7,4%" }]);',
    '  cb.setValue("aqua");',
    '</script>'
  ].join('\n');

  var free =
    '<div class="sc-stack" style="gap:12px;width:100%;max-width:380px">' +
      '<span class="sc-label">Свободный ввод · data-mode="free" · можно ввести своё значение</span>' +
      '<div class="ui-combobox" data-ui-combobox data-mode="free" data-name="tag" data-value="Nova" data-cb-free>' +
        '<div class="ui-combobox__control">' +
          '<input class="ui-combobox__input" data-combobox-input type="text" placeholder="Тег или заметка…" aria-label="Тег портфеля" autocomplete="off">' +
        '</div>' +
        '<div class="ui-combobox__popup" data-combobox-list role="listbox" hidden>' +
          option('Nova', 'Nova', 'пул', 'nova пул') +
          option('Стейкинг', 'Стейкинг', 'тег', 'стейкинг staking') +
          option('Риск', 'Риск', 'тег', 'риск risk') +
        '</div>' +
      '</div>' +
      '<div class="sc-row" style="gap:8px;flex-wrap:wrap">' +
        '<span class="sc-label">data-size="sm":</span>' +
        '<div class="ui-combobox" data-ui-combobox data-size="sm" data-mode="free" data-clearable="false" style="max-width:220px">' +
          '<div class="ui-combobox__control">' +
            '<input class="ui-combobox__input" data-combobox-input type="text" placeholder="Без кнопки очистки" aria-label="Метка" autocomplete="off">' +
          '</div>' +
          '<div class="ui-combobox__popup" data-combobox-list role="listbox" hidden>' +
            option('alpha', 'Alpha', '', 'alpha') +
            option('beta', 'Beta', '', 'beta') +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Фильтруемый список в поле',
      'Combobox объединяет текстовое поле и список: <code>.ui-combobox[data-ui-combobox]</code> → <code>.ui-combobox__control &gt; input.ui-combobox__input[data-combobox-input]</code> и <code>.ui-combobox__popup[data-combobox-list][role="listbox"]</code> с кнопками-опциями <code>.ui-combobox__option[role="option"][data-value]</code> (можно с <code>.ui-combobox__option-label</code> и <code>__meta</code>). JS создаёт кнопки очистки и раскрытия (если их нет), скрытый <code>input[type=hidden]</code> для формы из <code>data-name</code>, связывает <code>aria-expanded/controls/activedescendant</code> и фильтрует опции по подстроке (регистр и ё/е нормализуются, ищет по <code>data-label</code>, <code>data-keywords</code> и <code>data-value</code>). Клавиатура: <code>↓/↑</code> открывают и двигают активную строку, <code>Home/End</code>, <code>Enter</code> выбирает, <code>Esc</code> закрывает и возвращает текст, <code>Tab</code> закрывает. В строгом режиме <code>data-mode="strict"</code> (по умолчанию) значение всегда из списка — несовпавший текст при уходе сбрасывается; скрытый input синхронизируется с выбранным <code>data-value</code>.',
      SC.example(preview, code, { col: true })) +
    SC.section('Свободный ввод и размеры',
      'С <code>data-mode="free"</code> разрешено произвольное значение: если текст не совпал с опцией, скрытый input получает сам текст, а событие <code>ui:combobox:change</code> летит на каждый ввод. <code>data-clearable="false"</code> убирает кнопку очистки, <code>data-size="sm"</code> уменьшает высоту до 36px, <code>data-disabled</code> блокирует поле. Для динамических данных используйте <code>setOptions([{ value, label, meta, keywords, disabled }])</code>; <code>data-mode="strict"</code> удобен для выбора пула/валюты, <code>free</code> — для тегов и поисковых строк с подсказками.',
      SC.example(free, '<div class="ui-combobox" data-ui-combobox data-mode="free" data-name="tag">…</div>', { col: true })) +
    SC.section('API и события',
      '<p class="sc-note">API: <code>UIKit.get(el, "combobox") → { value, label, open(), close(), toggle(), setOptions(list), setValue(v, { silent }), refresh() }</code>. События (всплывают): <code>ui:combobox:open { reason }</code>, <code>ui:combobox:close { reason }</code> (<code>select</code> · <code>escape</code> · <code>blur</code> · <code>outside</code> · <code>toggle</code> · <code>tab</code> · <code>resize</code> · <code>scroll</code> · <code>api</code>), <code>ui:combobox:change { value, label, source }</code> (<code>select</code> · <code>input</code> · <code>clear</code> · <code>blur</code> · <code>api</code>). Если в разметке есть свой <code>[data-combobox-toggle]</code> или <code>[data-combobox-clear]</code>, JS переиспользует их; <code>[data-combobox-value]</code> — готовый скрытый input для формы.</p>');

  function bindOut() {
    var out = root.querySelector('[data-cb-out]');
    root.addEventListener('ui:combobox:change', function (e) {
      if (out && e.target.matches('[data-cb-main]')) out.textContent = 'ui:combobox:change → value: ' + e.detail.value + ' · label: «' + e.detail.label + '» · source: ' + e.detail.source;
    });
    root.addEventListener('ui:combobox:close', function (e) {
      if (out && e.target.matches('[data-cb-main]') && e.detail.reason !== 'select') out.textContent = 'ui:combobox:close → reason: ' + e.detail.reason;
    });
  }
  bindOut();
};
