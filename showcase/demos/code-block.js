/* showcase · демо «CodeBlock» — блок кода: шапка, нумерация строк, копирование с фолбэком */
UIKIT_DEMOS['code-block'] = function (root) {
  var jsCode = [
    'const block = UIKit.get(el, "code-block");',
    '',
    'el.addEventListener("ui:code-block:copy", (e) => {',
    '  console.log("Скопировано символов:", e.detail.code.length);',
    '});',
    '',
    'await block.copy();',
    'block.code; // текущий исходный код без номеров строк'
  ].join('\n');

  var htmlCode = [
    '<div class="ui-code" data-ui-code-block data-language="HTML" data-line-numbers="false">',
    '  <pre><code>&lt;script src="dist/ui-kit.js"&gt;&lt;/script&gt;</code></pre>',
    '</div>'
  ].join('\n');

  var longCode = [
    'const route = await client.quote({ from: "NOVA", to: "USDX", amount: 1000, slippage: 0.005, pools: ["nova", "aqua", "delta"], referrer: "ui-kit-demo", deadline: 1790000000 }); // длинная строка прокручивается внутри блока, страница не переполняется'
  ].join('\n');

  var preview =
    '<div class="sc-stack" style="gap:12px;width:100%;max-width:780px">' +
      '<div class="ui-code" data-ui-code-block data-code-main data-language="JS" data-title="Копирование и API">' +
        '<pre><code>' + SC.esc(jsCode) + '</code></pre>' +
      '</div>' +
      '<div class="sc-row" style="gap:8px;flex-wrap:wrap;align-items:center">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-code-api>Вызвать copy() через API</button>' +
        '<span class="sc-label">Кнопка в шапке создаётся JS; после успеха — «Скопировано» и галочка на 1,8 с</span>' +
      '</div>' +
      '<p class="sc-events" data-code-out role="status" aria-live="polite">ui:code-block:copy → код в буфере, детали в событии</p>' +
    '</div>';

  var code = [
    '<div class="ui-code" data-ui-code-block data-language="JS" data-title="Подключение">',
    '  <pre><code>const block = UIKit.get(el, "code-block");',
    'await block.copy();</code></pre>',
    '</div>',
    '',
    '<script>',
    '  const block = UIKit.get(el, "code-block");',
    '  el.addEventListener("ui:code-block:copy", (e) => console.log(e.detail.code));',
    '  el.addEventListener("ui:code-block:error", (e) => console.warn(e.detail.error));',
    '</script>'
  ].join('\n');

  var variants =
    '<div class="sc-stack" style="gap:16px;width:100%;max-width:780px">' +
      '<div class="ui-code" data-ui-code-block data-language="HTML" data-title="Без нумерации строк" data-line-numbers="false">' +
        '<pre><code>' + SC.esc(htmlCode) + '</code></pre>' +
      '</div>' +
      '<div class="ui-code" data-ui-code-block>' +
        '<pre><code>' + SC.esc(longCode) + '</code></pre>' +
      '</div>' +
      '<span class="sc-label">data-line-numbers="false" — без жёлоба; без data-language/data-title — метка «Код» и aria-label; длинная строка прокручивается горизонтально</span>' +
    '</div>';

  root.innerHTML =
    SC.section('Блок кода: шапка, строки, копирование',
      'Компонент <code>.ui-code[data-ui-code-block]</code> оборачивает семантический <code>&lt;pre&gt;&lt;code&gt;</code>. JS строит шапку с меткой языка (<code>data-language</code>), заголовком (<code>data-title</code>) и кнопкой копирования, жёлоб нумерации строк (отключается <code>data-line-numbers="false"</code>), live-регион <code>role="status"</code> и переносит <code>&lt;pre&gt;</code> в тело <code>__body</code> с горизонтальной прокруткой. Копирование: сначала <code>navigator.clipboard.writeText</code>, при недоступности/отказе — фолбэк через скрытую <code>textarea</code> и <code>execCommand("copy")</code>. После успеха кнопка показывает «Скопировано» и галочку на 1,8 с, статус объявляется скринридеру, уходит событие <code>ui:code-block:copy { code }</code>; при неудаче — <code>ui:code-block:error { code, error }</code> и текст ошибки в статусе.',
      SC.example(preview, code, { col: true })) +
    SC.section('Варианты: без номеров, без шапки, длинные строки',
      'Нумерация строк включена по умолчанию и рисуется отдельным жёлобом <code>__gutter</code> (<code>aria-hidden="true"</code>, <code>user-select: none</code>), поэтому копируется и возвращается через API чистый код без цифр. Код и жёлоб остаются <code>direction: ltr</code> даже в RTL-интерфейсе. Шапка собирается всегда — кнопка копирования доступна и без языка/заголовка (метка по умолчанию — ключ <code>code-block.label</code>). Длинные строки прокручиваются внутри <code>&lt;pre&gt;</code>, не растягивая страницу; на ≤ 560px кнопка копирования увеличивается до 44px. Ведущий и хвостовые переводы строк нормализуются, чтобы в разметке можно было удобно переносить код.',
      SC.example(variants, '<div class="ui-code" data-ui-code-block data-language="HTML" data-line-numbers="false">\n  <pre><code>…</code></pre>\n</div>', { col: true })) +
    SC.section('API, события и доступность',
      '<p class="sc-note"><b>API:</b> <code>UIKit.get(el, "code-block") → { copy() → Promise&lt;boolean&gt;, code }</code>. <b>События:</b> <code>ui:code-block:copy { code }</code>, <code>ui:code-block:error { code, error }</code>. <b>Микротексты:</b> <code>UIKit.locale</code> — <code>code-block.copy</code>, <code>code-block.copied</code>, <code>code-block.error</code>, <code>code-block.label</code>, <code>code-block.copyLabel</code>. <b>Доступность:</b> корень получает <code>role="group"</code> и <code>aria-label</code> (заголовок/язык), кнопка копирования — настоящая <code>&lt;button&gt;</code> с <code>aria-label</code> и <code>aria-hidden</code>-иконками, результат дублируется в <code>role="status" aria-live="polite"</code>. Подсветка синтаксиса не входит в компонент — вставляйте готовые токены/разметку внутрь <code>&lt;code&gt;</code>, если она нужна (нумерация строк при этом считается по переводам строк текста).</p>');

  var mainEl = root.querySelector('[data-code-main]');
  var out = root.querySelector('[data-code-out]');
  function api() { return mainEl ? UIKit.get(mainEl, 'code-block') : null; }

  root.addEventListener('ui:code-block:copy', function (e) {
    if (!mainEl || e.target !== mainEl) return;
    var code = e.detail && e.detail.code ? e.detail.code : '';
    if (out) out.textContent = 'ui:code-block:copy → ' + code.split('\n').length + ' строк, ' + code.length + ' символов';
  });
  root.addEventListener('ui:code-block:error', function (e) {
    if (!mainEl || e.target !== mainEl) return;
    if (out) out.textContent = 'ui:code-block:error → ' + ((e.detail && e.detail.error) || 'буфер обмена недоступен');
  });
  root.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-code-api]') : null;
    if (!btn) return;
    var a = api();
    if (a && typeof a.copy === 'function') {
      a.copy().then(function (ok) {
        if (out) out.textContent = (ok ? 'API copy() → true' : 'API copy() → false') + ' · code: ' + a.code.split('\n').length + ' строк';
      });
    }
  });
};
