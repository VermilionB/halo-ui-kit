/* showcase · демо «TagInput» — поле ввода тегов-чипов */
UIKIT_DEMOS['tag-input'] = function (root) {
  var main =
    '<div class="sc-stack" style="gap:12px;align-items:flex-start;width:100%;max-width:560px">' +
      '<div class="ui-tag-input" data-ui-tag-input data-ti-main data-name="skills" data-value="Figma, React" data-max="6" data-label="Навыки" data-placeholder="Добавить навык…"></div>' +
      '<div class="sc-row" style="gap:8px;flex-wrap:wrap">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-ti-add>API: add("Vue")</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-ti-remove>API: remove("React")</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-ti-clear>API: clear()</button>' +
      '</div>' +
      '<p class="sc-events" role="status" aria-live="polite" data-ti-out>ui:tag-input:change → появление тегов и значения скрытого input[name="skills"]</p>' +
    '</div>';
  var mainCode = [
    '<div class="ui-tag-input" data-ui-tag-input data-name="skills"',
    '     data-value="Figma, React" data-max="6" data-label="Навыки"',
    '     data-placeholder="Добавить навык…"></div>',
    '',
    '<script>',
    '  const ti = UIKit.get(el, "tag-input");',
    '  el.addEventListener("ui:tag-input:change", (e) => console.log(e.detail.values));',
    '  ti.add("Vue"); ti.remove("React"); ti.clear();',
    '</script>'
  ].join('\n');

  var sizes =
    '<div class="sc-stack" style="gap:14px;align-items:flex-start;width:100%;max-width:560px">' +
      '<div class="ui-tag-input" data-ui-tag-input data-size="sm" data-value="sm, чипы" data-label="Малый размер" data-placeholder="Добавить…"></div>' +
      '<div class="ui-tag-input" data-ui-tag-input data-value="md, по умолчанию" data-label="Средний размер" data-placeholder="Добавить…"></div>' +
      '<div class="ui-tag-input" data-ui-tag-input data-size="lg" data-value="lg, крупный" data-label="Крупный размер" data-placeholder="Добавить…"></div>' +
    '</div>';
  var sizesCode = [
    '<div class="ui-tag-input" data-ui-tag-input data-size="sm" data-value="sm, чипы"></div>',
    '<div class="ui-tag-input" data-ui-tag-input data-value="md, по умолчанию"></div>',
    '<div class="ui-tag-input" data-ui-tag-input data-size="lg" data-value="lg, крупный"></div>'
  ].join('\n');

  var states =
    '<div class="sc-stack" style="gap:14px;align-items:flex-start;width:100%;max-width:560px">' +
      '<div class="ui-tag-input" data-ui-tag-input data-value="Figma, Sketch, Framer" data-max="3" data-label="Лимит 3 тега" data-placeholder="Лимит исчерпан…"></div>' +
      '<div class="ui-tag-input" data-ui-tag-input data-value="Недоступно, для чтения" data-disabled data-label="Недоступное поле" data-placeholder="Недоступно"></div>' +
      '<div class="ui-tag-input" data-ui-tag-input data-name="tags" data-value="один, два" data-label="Скрытый input name=tags" data-placeholder="Добавить тег…"></div>' +
    '</div>';
  var statesCode = [
    '<!-- лимит: при превышении data-full + live-сообщение, ввод не блокируется -->',
    '<div class="ui-tag-input" data-ui-tag-input data-value="Figma, Sketch, Framer" data-max="3"></div>',
    '',
    '<!-- недоступное поле -->',
    '<div class="ui-tag-input" data-ui-tag-input data-value="Недоступно" data-disabled></div>',
    '',
    '<!-- для формы: скрытый input[name="tags"] со значениями через запятую -->',
    '<div class="ui-tag-input" data-ui-tag-input data-name="tags" data-value="один, два"></div>'
  ].join('\n');

  root.innerHTML =
    SC.section('Поле тегов',
      'Компонент <code>.ui-tag-input[data-ui-tag-input]</code> собирает чипы-теги: <code>Enter</code> или <code>,</code> добавляет тег, <code>Backspace</code> в пустом поле удаляет последний, кнопки <code>×</code> удаляют по клику, вставка списка через запятую добавляет несколько тегов. Дубликаты и лимит <code>data-max</code> не добавляются и озвучиваются через <code>role="status"</code>. Для формы создаётся скрытый <code>input[type="hidden"]</code> с <code>name</code> из <code>data-name</code>.',
      SC.example(main, mainCode)) +
    SC.section('Размеры',
      '<code>data-size="sm"</code> · по умолчанию <code>md</code> · <code>data-size="lg"</code>; высота поля совпадает с <code>Input</code>/<code>Select</code> того же размера.',
      SC.example(sizes, sizesCode)) +
    SC.section('Лимит, недоступность и форма',
      '<code>data-max="3"</code> подсвечивает поле и не даёт добавить четвёртый тег; <code>data-disabled</code> отключает ввод и кнопки удаления; <code>data-name</code> даёт значение в <code>FormData</code>.',
      SC.example(states, statesCode));

  var mainEl = root.querySelector('[data-ti-main]');
  var out = root.querySelector('[data-ti-out]');
  function api() { return mainEl ? UIKit.get(mainEl, 'tag-input') : null; }
  function logChange(values) {
    if (!out) return;
    var hidden = mainEl.querySelector('input[type="hidden"]');
    out.textContent = 'ui:tag-input:change → [' + values.join(', ') + '] · input[name="' + (hidden ? hidden.name : '') + '"] = "' + (hidden ? hidden.value : '') + '"';
  }
  root.addEventListener('ui:tag-input:change', function (e) {
    if (e.target === mainEl) logChange((e.detail && e.detail.values) || []);
  });
  root.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var a = api();
    if (!a) return;
    if (t.closest('[data-ti-add]')) { a.add('Vue'); logChange(a.values); }
    else if (t.closest('[data-ti-remove]')) { a.remove('React'); logChange(a.values); }
    else if (t.closest('[data-ti-clear]')) { a.clear(); logChange(a.values); }
  });
};
