/* showcase · демо «FileUpload» — зона загрузки файлов drag-and-drop */
UIKIT_DEMOS['file-upload'] = function (root) {
  var preview =
    '<div class="sc-stack" style="max-width:580px;width:100%;gap:14px">' +
      '<div class="ui-upload" data-ui-upload data-upload-main data-title="Перетащите файлы сюда или нажмите, чтобы выбрать" data-hint="PDF, CSV или изображения · до 10 МБ · не больше 5 файлов" data-accept=".pdf,.csv,.png,.jpg,.jpeg" data-max-size="10" data-max-files="5" data-multiple></div>' +
      '<div class="sc-row">' +
        '<button type="button" class="ui-btn" data-variant="secondary" data-size="sm" data-upload-demo>' + SC.icon('plus') + ' Добавить демо-файлы</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost" data-size="sm" data-upload-clear>clear()</button>' +
      '</div>' +
      '<p class="sc-events" data-upload-out role="status" aria-live="polite">События: ui:file-upload:add / reject / remove / clear</p>' +
    '</div>';

  var code = [
    '<div class="ui-upload" data-ui-upload',
    '     data-title="Перетащите файлы сюда или нажмите, чтобы выбрать"',
    '     data-hint="PDF, CSV или изображения · до 10 МБ"',
    '     data-accept=".pdf,.csv,.png,.jpg" data-max-size="10" data-max-files="5" data-multiple></div>',
    '',
    '<script>',
    '  const upload = UIKit.get(el, "file-upload");',
    '  el.addEventListener("ui:file-upload:add", (e) => send(e.detail.files));',
    '  el.addEventListener("ui:file-upload:reject", (e) => console.warn(e.detail.reason));',
    '  // api.files, api.add(fileList), api.remove(i), api.clear(), api.open()',
    '</script>'
  ].join('\n');

  var single =
    '<div class="sc-stack" style="max-width:420px;width:100%;gap:6px">' +
      '<span class="sc-label">Один файл (без data-multiple) · новый заменяет старый</span>' +
      '<div class="ui-upload" data-ui-upload data-upload-single data-title="Загрузите аватар" data-hint="PNG или JPG до 2 МБ" data-accept=".png,.jpg,.jpeg" data-max-size="2"></div>' +
    '</div>';

  root.innerHTML =
    SC.section('Dropzone со списком файлов',
      'Разметка — один пустой контейнер <code>.ui-upload[data-ui-upload]</code> с атрибутами <code>data-title</code>, <code>data-hint</code>, <code>data-accept</code> (расширения <code>.pdf</code>, MIME <code>application/pdf</code>, шаблоны <code>image/*</code>), <code>data-max-size</code> (МБ на файл), <code>data-max-files</code> и <code>data-multiple</code>. JS строит большую кнопку-зону (Enter/Space открывают диалог выбора), скрытый <code>input[type=file]</code>, список выбранных файлов с размером и кнопками удаления и <code>sr-only</code> статус (<code>aria-live="polite"</code>). Файлы можно перетаскивать в зону: при drag-over она подсвечивается акцентом, пунктир становится сплошным, иконка приподнимается. Валидация: тип, размер, дубликаты, лимит количества — отклонённые файлы не попадают в список, а причина уходит событием <code>ui:file-upload:reject</code> и озвучивается статусом.',
      SC.example(preview, code, { col: true })) +
    SC.section('Одиночный режим',
      'Без <code>data-multiple</code> в контейнере хранится один файл: новый выбор или drop заменяет предыдущий (события <code>add</code> и <code>remove</code> при этом не смешиваются — при замене приходит только <code>add</code>). Кнопка «Добавить демо-файлы» в первом примере использует <code>api.add([new File(…)])</code> — так файлы можно добавлять программно (например, из буфера или после съёмки камерой).',
      SC.example(single, '<div class="ui-upload" data-ui-upload data-accept=".png,.jpg" data-max-size="2"></div>', { col: true })) +
    SC.section('API, события и доступность',
      '<p class="sc-note">API: <code>UIKit.get(el, "file-upload") → { files, add(fileList|array), remove(i), clear(), open() }</code> (<code>files</code> — массив <code>File</code>). События (всплывают): <code>ui:file-upload:add { files }</code>, <code>ui:file-upload:reject { name, reason, maxMb?, maxFiles? }</code> (<code>reason</code>: <code>type</code> · <code>size</code> · <code>duplicate</code> · <code>count</code>), <code>ui:file-upload:remove { file, name, index }</code>, <code>ui:file-upload:clear {}</code>. Зона — настоящая <code>&lt;button&gt;</code> с видимым <code>:focus-visible</code>; после выбора файла фокус остаётся на зоне. Компонент не загружает файлы на сервер — это делает приложение по событию <code>add</code>. При <code>prefers-reduced-motion</code> переходы подсветки мгновенные.</p>');

  var main = root.querySelector('[data-upload-main]');
  var out = root.querySelector('[data-upload-out]');
  function log(t) { if (out) out.textContent = t; }
  root.addEventListener('ui:file-upload:add', function (e) {
    if (e.target !== main) return;
    log('ui:file-upload:add → ' + e.detail.files.map(function (f) { return f.name; }).join(', '));
  });
  root.addEventListener('ui:file-upload:reject', function (e) {
    if (e.target !== main) return;
    log('ui:file-upload:reject → ' + JSON.stringify(e.detail));
  });
  root.addEventListener('ui:file-upload:remove', function (e) {
    if (e.target !== main) return;
    log('ui:file-upload:remove → ' + e.detail.name + ' (осталось ' + UIKit.get(main, 'file-upload').files.length + ')');
  });
  root.addEventListener('ui:file-upload:clear', function (e) {
    log('ui:file-upload:clear → список очищен');
  });
  root.addEventListener('click', function (e) {
    var demo = e.target.closest && e.target.closest('[data-upload-demo]');
    if (demo) {
      var api = main && UIKit.get(main, 'file-upload');
      if (!api) return;
      var mk = function (bytes, name, type) {
        var arr = new Uint8Array(bytes);
        for (var i = 0; i < arr.length; i++) arr[i] = (i * 31 + 7) & 255;
        return new File([arr], name, { type: type });
      };
      api.add([
        mk(24576, 'portfolio-q4.pdf', 'application/pdf'),
        mk(860, 'transactions.csv', 'text/csv'),
        mk(120000, 'allocation-chart.png', 'image/png'),
        mk(64, 'notes.txt', 'text/plain')
      ]);
      return;
    }
    if (e.target.closest && e.target.closest('[data-upload-clear]')) {
      var api2 = main && UIKit.get(main, 'file-upload');
      if (api2) api2.clear();
    }
  });
};
