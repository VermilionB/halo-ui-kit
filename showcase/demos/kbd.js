/* showcase · демо «Kbd» */
UIKIT_DEMOS['kbd'] = function (root) {
  var single =
    '<div class="sc-row">' +
      '<kbd class="ui-kbd">K</kbd>' +
      '<kbd class="ui-kbd">A</kbd>' +
      '<kbd class="ui-kbd">Z</kbd>' +
      '<kbd class="ui-kbd">0</kbd>' +
      '<kbd class="ui-kbd" data-size="sm">Esc</kbd>' +
    '</div>';

  var combos =
    '<div class="sc-row" style="gap:18px">' +
      '<span class="sc-row" style="width:auto;gap:4px"><kbd class="ui-kbd">⌘</kbd><kbd class="ui-kbd">K</kbd></span>' +
      '<span class="sc-row" style="width:auto;gap:4px"><kbd class="ui-kbd">Ctrl</kbd><span class="ui-text-dim">+</span><kbd class="ui-kbd">Enter</kbd></span>' +
      '<span class="sc-row" style="width:auto;gap:4px"><kbd class="ui-kbd">Shift</kbd><span class="ui-text-dim">+</span><kbd class="ui-kbd">?</kbd></span>' +
      '<span class="sc-row" style="width:auto;gap:4px"><kbd class="ui-kbd">↑</kbd><kbd class="ui-kbd">↓</kbd></span>' +
    '</div>';

  var hint =
    '<div class="sc-row" style="justify-content:space-between;max-width:420px;padding:12px 14px;border-radius:var(--ui-radius-md);background:var(--ui-surface);box-shadow:inset 0 0 0 1px var(--ui-line)">' +
      '<span class="ui-text-body-sm ui-text-muted">Открыть командную палитру</span>' +
      '<span class="sc-row" style="width:auto;gap:4px"><kbd class="ui-kbd">⌘</kbd><kbd class="ui-kbd">K</kbd></span>' +
    '</div>';

  root.innerHTML =
    SC.section('Клавиши', 'Семантический <code>&lt;kbd class="ui-kbd"&gt;</code> в моноширинном Geist Mono с «толщиной» клавиши. Размер <code>sm</code> — для плотных строк.',
      SC.example(single, single)) +

    SC.section('Сочетания', 'Сочетания собираются из нескольких <code>.ui-kbd</code> и разделителя <code>+</code>.',
      SC.example(combos, combos)) +

    SC.section('В интерфейсе', 'Типовая строка подсказки с хоткеем справа.',
      SC.example(hint, hint)) +

    SC.section('Разметка', '',
      SC.example('', '<span>Открыть поиск</span>\n<kbd class="ui-kbd">Ctrl</kbd> <span>+</span> <kbd class="ui-kbd">K</kbd>'));
};
