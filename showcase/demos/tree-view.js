/* showcase · демо «TreeView» — дерево файлов: выбор, клавиатура, сворачивание */
UIKIT_DEMOS['tree-view'] = function (root) {
  var files =
    '<ul class="ui-tree" data-ui-tree data-tv-main data-label="Файлы проекта" data-selected="src/app" style="max-width:360px;width:100%">' +
      '<li class="ui-tree__item" data-value="src" data-open><span class="ui-tree__label">src</span>' +
        '<ul class="ui-tree__group">' +
          '<li class="ui-tree__item" data-value="src/app" data-open><span class="ui-tree__label">app</span>' +
            '<ul class="ui-tree__group">' +
              '<li class="ui-tree__item" data-value="src/app/page"><span class="ui-tree__label">page.tsx</span></li>' +
              '<li class="ui-tree__item" data-value="src/app/layout"><span class="ui-tree__label">layout.tsx</span></li>' +
            '</ul>' +
          '</li>' +
          '<li class="ui-tree__item" data-value="src/components"><span class="ui-tree__label">components</span>' +
            '<ul class="ui-tree__group">' +
              '<li class="ui-tree__item" data-value="src/components/button"><span class="ui-tree__label">Button.tsx</span></li>' +
              '<li class="ui-tree__item" data-value="src/components/tree"><span class="ui-tree__label">Tree.tsx</span></li>' +
            '</ul>' +
          '</li>' +
          '<li class="ui-tree__item" data-value="src/styles"><span class="ui-tree__label">styles.css</span></li>' +
        '</ul>' +
      '</li>' +
      '<li class="ui-tree__item" data-value="package.json"><span class="ui-tree__label">package.json</span></li>' +
      '<li class="ui-tree__item" data-value="README.md"><span class="ui-tree__label">README.md</span></li>' +
    '</ul>';

  var main =
    '<div class="sc-stack" style="gap:12px;align-items:flex-start;width:100%">' +
      files +
      '<div class="sc-row" style="gap:8px;flex-wrap:wrap">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-tv-select>API: select("README.md")</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-tv-open>API: expand("src/components", true)</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-tv-collapse>API: collapseAll()</button>' +
      '</div>' +
      '<p class="sc-events" role="status" aria-live="polite" data-tv-out>ui:tree-view:select → выбрано: src/app</p>' +
    '</div>';
  var mainCode = [
    '<ul class="ui-tree" data-ui-tree data-label="Файлы проекта" data-selected="src/app">',
    '  <li class="ui-tree__item" data-value="src" data-open>',
    '    <span class="ui-tree__label">src</span>',
    '    <ul class="ui-tree__group">',
    '      <li class="ui-tree__item" data-value="src/app"><span class="ui-tree__label">app</span>',
    '        <ul class="ui-tree__group">',
    '          <li class="ui-tree__item" data-value="src/app/page"><span class="ui-tree__label">page.tsx</span></li>',
    '        </ul>',
    '      </li>',
    '    </ul>',
    '  </li>',
    '  <li class="ui-tree__item" data-value="README.md"><span class="ui-tree__label">README.md</span></li>',
    '</ul>',
    '',
    '<script>',
    '  const tree = UIKit.get(el, "tree-view");',
    '  el.addEventListener("ui:tree-view:select", (e) => console.log(e.detail.value, e.detail.values));',
    '  tree.select("README.md"); tree.expand("src", true);',
    '</script>'
  ].join('\n');

  var multi =
    '<ul class="ui-tree" data-ui-tree data-tv-multi data-multiple data-label="Права доступа" data-selected="read,export" style="max-width:360px;width:100%">' +
      '<li class="ui-tree__item" data-value="documents" data-open><span class="ui-tree__label">Документы</span>' +
        '<ul class="ui-tree__group">' +
          '<li class="ui-tree__item" data-value="read"><span class="ui-tree__label">Чтение</span></li>' +
          '<li class="ui-tree__item" data-value="write"><span class="ui-tree__label">Редактирование</span></li>' +
          '<li class="ui-tree__item" data-value="delete"><span class="ui-tree__label">Удаление</span></li>' +
        '</ul>' +
      '</li>' +
      '<li class="ui-tree__item" data-value="reports" data-open><span class="ui-tree__label">Отчёты</span>' +
        '<ul class="ui-tree__group">' +
          '<li class="ui-tree__item" data-value="export"><span class="ui-tree__label">Экспорт</span></li>' +
          '<li class="ui-tree__item" data-value="schedule"><span class="ui-tree__label">Расписание</span></li>' +
        '</ul>' +
      '</li>' +
      '<li class="ui-tree__item" data-value="admin"><span class="ui-tree__label">Администрирование</span></li>' +
    '</ul>';
  var multiCode = [
    '<ul class="ui-tree" data-ui-tree data-multiple data-label="Права доступа" data-selected="read,export">',
    '  <li class="ui-tree__item" data-value="documents" data-open>',
    '    <span class="ui-tree__label">Документы</span>',
    '    <ul class="ui-tree__group">',
    '      <li class="ui-tree__item" data-value="read"><span class="ui-tree__label">Чтение</span></li>',
    '      <li class="ui-tree__item" data-value="write"><span class="ui-tree__label">Редактирование</span></li>',
    '    </ul>',
    '  </li>',
    '</ul>'
  ].join('\n');

  var sizes =
    '<div class="sc-row" style="gap:20px;flex-wrap:wrap;align-items:flex-start">' +
      '<ul class="ui-tree" data-ui-tree data-size="sm" data-label="Компактное дерево (sm)" style="width:200px">' +
        '<li class="ui-tree__item" data-value="a" data-open><span class="ui-tree__label">Компоненты</span>' +
          '<ul class="ui-tree__group"><li class="ui-tree__item" data-value="a1"><span class="ui-tree__label">Button</span></li><li class="ui-tree__item" data-value="a2"><span class="ui-tree__label">Badge</span></li></ul>' +
        '</li>' +
        '<li class="ui-tree__item" data-value="b"><span class="ui-tree__label">Токены</span></li>' +
      '</ul>' +
      '<ul class="ui-tree" data-ui-tree data-label="Обычное дерево (md)" style="width:200px">' +
        '<li class="ui-tree__item" data-value="c" data-open><span class="ui-tree__label">Навигация</span>' +
          '<ul class="ui-tree__group"><li class="ui-tree__item" data-value="c1"><span class="ui-tree__label">Header</span></li><li class="ui-tree__item" data-value="c2"><span class="ui-tree__label">Footer</span></li></ul>' +
        '</li>' +
        '<li class="ui-tree__item" data-value="d"><span class="ui-tree__label">Формы</span></li>' +
      '</ul>' +
    '</div>';
  var sizesCode = [
    '<ul class="ui-tree" data-ui-tree data-size="sm" data-label="Компактное дерево">…</ul>',
    '<ul class="ui-tree" data-ui-tree data-label="Обычное дерево">…</ul>'
  ].join('\n');

  root.innerHTML =
    SC.section('Дерево файлов',
      'Семантическое дерево <code>.ui-tree[data-ui-tree]</code> (роли <code>tree</code>/<code>treeitem</code>/<code>group</code>, <code>aria-expanded</code>, <code>aria-selected</code>). Roving tabindex: в Tab-порядке только активный пункт; <code>↑/↓</code> — видимые пункты, <code>→</code> — раскрыть или к первому ребёнку, <code>←</code> — свернуть или к родителю, <code>Home/End</code> — крайние, <code>Enter</code> — раскрыть/выбрать, <code>Space</code> — выбрать. Клик по шеврону сворачивает ветку, клик по названию выбирает. Начальное состояние — <code>data-open</code> у ветки и <code>data-selected</code> у корня.',
      SC.example(main, mainCode)) +
    SC.section('Множественный выбор',
      '<code>data-multiple</code> включает <code>aria-multiselectable="true"</code>: клик или <code>Space</code> переключает выбранные пункты, <code>ui:tree-view:select</code> отдаёт <code>{ value, values }</code>.',
      SC.example(multi, multiCode)) +
    SC.section('Размеры',
      '<code>data-size="sm"</code> — компактные строки 32px; по умолчанию <code>md</code> (36px).',
      SC.example(sizes, sizesCode));

  var mainEl = root.querySelector('[data-tv-main]');
  var multiEl = root.querySelector('[data-tv-multi]');
  var out = root.querySelector('[data-tv-out]');
  function api(el) { return el ? UIKit.get(el, 'tree-view') : null; }
  function log(msg) { if (out) out.textContent = msg; }
  root.addEventListener('ui:tree-view:select', function (e) {
    if (e.target === mainEl) log('ui:tree-view:select → выбрано: ' + ((e.detail && e.detail.values) || []).join(', '));
    else if (e.target === multiEl) log('ui:tree-view:select (multiple) → [' + ((e.detail && e.detail.values) || []).join(', ') + ']');
  });
  root.addEventListener('ui:tree-view:toggle', function (e) {
    if (e.target === mainEl) log('ui:tree-view:toggle → ' + e.detail.value + ': ' + (e.detail.expanded ? 'раскрыто' : 'свернуто'));
  });
  root.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var a = api(mainEl);
    if (!a) return;
    if (t.closest('[data-tv-select]')) { a.select('README.md'); log('tree.select("README.md") → выбрано: ' + a.values.join(', ')); }
    else if (t.closest('[data-tv-open]')) { a.expand('src/components', true); log('tree.expand("src/components", true)'); }
    else if (t.closest('[data-tv-collapse]')) { a.collapseAll(); log('tree.collapseAll() → все ветки свёрнуты'); }
  });
};
