/* showcase · демо «Pagination» — постраничная навигация */
UIKIT_DEMOS['pagination'] = function (root) {
  var preview =
    '<div class="sc-stack" style="align-items:center;gap:14px;width:100%">' +
      '<nav class="ui-pagination" data-ui-pagination data-pages="12" data-page="5" aria-label="Страницы транзакций" data-page-main style="width:100%"></nav>' +
      '<p class="sc-events" data-page-out role="status" aria-live="polite">Страница 5 из 12</p>' +
    '</div>';

  var code = [
    '<!-- JS сам рисует кнопки: назад · страницы с многоточиями · вперёд -->',
    '<nav class="ui-pagination" data-ui-pagination data-pages="12" data-page="5" aria-label="Страницы"></nav>',
    '',
    '<script>',
    '  const pag = UIKit.get(el, "pagination");',
    '  pag.set(7);            // next(), prev(), setPages(n)',
    '  el.addEventListener("ui:pagination:change", (e) => loadPage(e.detail.page));',
    '</script>'
  ].join('\n');

  var narrow =
    '<div class="sc-stack" style="gap:8px;width:100%;max-width:340px">' +
      '<span class="sc-label">Узкий контейнер · 340px → компактный режим (1 … 5 … 12)</span>' +
      '<nav class="ui-pagination" data-ui-pagination data-pages="12" data-page="5" aria-label="Страницы (компактно)" data-page-narrow style="width:100%"></nav>' +
    '</div>';

  var ncode = [
    '<!-- На ширине контейнера < 420px пагинация сама переходит в компактный вид: 1 … 5 … 12 -->',
    '<nav class="ui-pagination" data-ui-pagination data-pages="12" data-page="5" aria-label="Страницы"></nav>',
    '',
    '<!-- Клавиатура: ← / → — предыдущая / следующая страница -->'
  ].join('\n');

  root.innerHTML =
    SC.section('Страницы и многоточия',
      'Пустой <code>&lt;nav class="ui-pagination" data-ui-pagination&gt;</code> с <code>data-pages</code> и <code>data-page</code> — JS рисует кнопки «назад», номера с многоточиями и «вперёд». Текущая страница помечена <code>aria-current="page"</code>, у всех кнопок есть <code>aria-label</code>. Клавиатура: <code>←/→</code> — предыдущая/следующая, фокус остаётся на кнопке текущей страницы после перерисовки; <code>Tab</code> обходит кнопки по очереди. Событие <code>ui:pagination:change { page, pages, previous }</code> сообщает приложению, какую страницу загрузить.',
      SC.example(preview, code, { col: true })) +
    SC.section('Компактный режим',
      'При ширине контейнера меньше 420px (например, на 390px) пагинация перестраивается: вместо соседних страниц остаются только текущая и края (<code>1 … 5 … 12</code>) — 7 кнопок по 44px помещаются в экран без переноса. Режим пересчитывается через <code>ResizeObserver</code>.',
      SC.example(narrow, ncode, { col: true })) +
    SC.section('API и практика',
      '<p class="sc-note">API: <code>UIKit.get(el, "pagination") → { page, pages, set(n), next(), prev(), setPages(n) }</code>. Компонент не хранит данные — только состояние страницы; список элементов рендерит приложение по событию <code>ui:pagination:change</code>. Для больших выборок показывайте рядом «Показано 41–50 из 118». Не дублируйте пагинацию сверху и снизу длинного списка без необходимости — достаточно снизу.</p>');

  var main = root.querySelector('[data-page-main]');
  var narrowEl = root.querySelector('[data-page-narrow]');
  var out = root.querySelector('[data-page-out]');
  function sync() {
    if (!out || !main) return;
    var api = UIKit.get(main, 'pagination');
    if (api) out.textContent = 'ui:pagination:change → страница ' + api.page + ' из ' + api.pages;
  }
  root.addEventListener('ui:pagination:change', sync);
  /* начальный текст и узкий экземпляр получают состояние после монтирования */
  void narrowEl;
};
