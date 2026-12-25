/* showcase · демо «PromptBar + PlanCard» */
UIKIT_DEMOS['prompt-bar'] = function (root) {
  var icoPlus = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  var icoMic = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/></svg>';
  var icoStop = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" stroke="none"/></svg>';
  var icoUp = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
  var icoCheck = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  var bar =
    '<form class="ui-prompt" data-ui-prompt-bar data-prompt-demo novalidate data-transcript="Покажи портфель за месяц">' +
      '<div class="ui-prompt__bar ui-liquid-glass" data-ui-liquid-glass>' +
        '<button type="button" class="ui-prompt__icon-btn" data-prompt-action="attach" aria-label="Добавить вложение">' +
          '<span class="ui-prompt__ic">' + icoPlus + '</span>' +
        '</button>' +
        '<div class="ui-prompt__field">' +
          '<textarea class="ui-prompt__input" data-prompt-input rows="1" placeholder="Спросите Halo…" aria-label="Запрос к ассистенту"></textarea>' +
          '<div class="ui-prompt__rec" aria-hidden="true">' +
            '<span class="ui-prompt__rec-dot"></span>' +
            '<span class="ui-prompt__rec-time" data-prompt-rec-time>0:00</span>' +
            '<span class="ui-prompt__wave" data-prompt-wave></span>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="ui-prompt__icon-btn" data-prompt-action="mic" aria-label="Голосовой ввод" aria-pressed="false">' +
          '<span class="ui-prompt__ic ui-prompt__ic--mic">' + icoMic + '</span>' +
          '<span class="ui-prompt__ic ui-prompt__ic--stop">' + icoStop + '</span>' +
        '</button>' +
        '<button type="submit" class="ui-prompt__send" data-prompt-send aria-label="Отправить запрос">' +
          '<span class="ui-prompt__ic ui-prompt__ic--up">' + icoUp + '</span>' +
          '<span class="ui-prompt__ic ui-prompt__ic--check">' + icoCheck + '</span>' +
          '<span class="ui-prompt__spinner" aria-hidden="true"></span>' +
        '</button>' +
      '</div>' +
      '<div class="ui-plan-card" data-prompt-plan hidden></div>' +
      '<p class="ui-sr-only" data-prompt-status role="status" aria-live="polite"></p>' +
    '</form>' +
    '<p class="sc-events" data-prompt-out role="status" aria-live="polite">Введите запрос и нажмите Enter (Shift+Enter — перенос). Или нажмите микрофон: пойдёт симуляция записи, а по завершении подставится «Покажи портфель за месяц» из data-transcript.</p>';

  var code = [
    '<form class="ui-prompt" data-ui-prompt-bar data-transcript="Покажи портфель за месяц">',
    '  <div class="ui-prompt__bar ui-liquid-glass" data-ui-liquid-glass>',
    '    <button type="button" class="ui-prompt__icon-btn" data-prompt-action="attach" aria-label="Вложение">＋</button>',
    '    <div class="ui-prompt__field">',
    '      <textarea class="ui-prompt__input" data-prompt-input rows="1" placeholder="Спросите Halo…"></textarea>',
    '      <div class="ui-prompt__rec" aria-hidden="true">…точка, таймер, волна…</div>',
    '    </div>',
    '    <button type="button" class="ui-prompt__icon-btn" data-prompt-action="mic" aria-label="Голосовой ввод">…</button>',
    '    <button type="submit" class="ui-prompt__send" data-prompt-send aria-label="Отправить">…</button>',
    '  </div>',
    '  <div class="ui-plan-card" data-prompt-plan hidden></div>',
    '</form>',
    '',
    '<script>',
    '  const prompt = UIKit.get(el, "prompt-bar");',
    '  el.addEventListener("ui:prompt-bar:submit", (e) => {',
    '    // e.detail = { text, source: "text" | "voice" }; можно отменить через e.preventDefault()',
    '    prompt.showPlan({',
    '      eyebrow: "План · 3 шага", title: "Собираю сводку по портфелю",',
    '      items: [ { meta: "Шаг 1", text: "Смотрю позиции и пулы", note: "0.4 с" } ]',
    '    });',
    '    setTimeout(() => prompt.setBusy(false), 1400);',
    '  });',
    '  el.addEventListener("ui:prompt-bar:recordend", (e) => console.log(e.detail.text));',
    '</script>'
  ].join('\n');

  /* Разметка формы для песочницы + мини-сценарий: по submit сбрасываем sending, чтобы можно было отправлять снова */
  var formMarkup = bar.slice(0, bar.indexOf('</form>') + '</form>'.length);
  var sandboxBar = formMarkup +
    '\n<script>\n' +
    '  var sbPrompt = document.querySelector(".ui-prompt[data-ui-prompt-bar]");\n' +
    '  if (sbPrompt) sbPrompt.addEventListener("ui:prompt-bar:submit", function (e) {\n' +
    '    if (e.defaultPrevented) return;\n' +
    '    setTimeout(function () { var api = UIKit.get(sbPrompt, "prompt-bar"); if (api) api.setBusy(false); }, 700);\n' +
    '  });\n' +
    '<\/script>';

  root.innerHTML =
    SC.section('Промпт-бар с записью и планом',
      'Композиция трёх возможностей кита: <code>LiquidGlass</code> (стекло бара, WebGL2 + CSS-фолбэк), реальный <code>textarea</code> с авто-ростом и <code>PlanCard</code> с каскадным появлением. Состояния: <code>idle → recording → sending</code>. Кнопка микрофона запускает симуляцию записи (таймер и волна — CSS-анимации); повторное нажатие или галочка завершают её, подставляя <code>data-transcript</code>, если поле пустое (замените на реальный SpeechRecognition в своём приложении).',
      SC.example(bar, code, { sandbox: sandboxBar })) +

    SC.section('События и API',
      '<p class="sc-note">События (всплывают): <code>ui:prompt-bar:submit { text, source }</code> — отменяемое; если не отменено, поле очищается и включается состояние <code>sending</code>, поэтому приложение обязано вызвать <code>setBusy(false)</code> по завершении. <code>ui:prompt-bar:recordstart</code>, <code>ui:prompt-bar:recordend { text, simulated }</code>, <code>ui:prompt-bar:attach</code>, <code>ui:prompt-bar:statechange { state }</code>, <code>ui:prompt-bar:planshow/planhide</code>. API: <code>UIKit.get(el, "prompt-bar") → { value, state, setValue(text), focus(), setBusy(bool), startRecording(), stopRecording(), showPlan({ eyebrow, title, items:[{meta,text,note}] }), hidePlan() }</code>. Enter — отправить, Shift+Enter — перенос. При reduced-motion волна и переходы статичны.</p>');

  /* ── Интерактив демо: имитация ассистента ──────────────────────────── */
  var form = root.querySelector('[data-prompt-demo]');
  var out = root.querySelector('[data-prompt-out]');
  var timers = [];
  function log(text) { if (out) out.textContent = text; }
  SC.onCleanup(function () { timers.forEach(clearTimeout); });

  root.addEventListener('ui:prompt-bar:statechange', function (e) {
    if (e.target !== form) return;
    form.setAttribute('data-demo-state', e.detail.state);
  });
  root.addEventListener('ui:prompt-bar:recordstart', function (e) {
    if (e.target !== form) return;
    log('Запись началась… нажмите микрофон ещё раз, чтобы завершить.');
  });
  root.addEventListener('ui:prompt-bar:recordend', function (e) {
    if (e.target !== form) return;
    log('ui:prompt-bar:recordend → ' + JSON.stringify(e.detail));
    var input = form.querySelector('[data-prompt-input]');
    if (input) input.focus();
  });
  root.addEventListener('ui:prompt-bar:attach', function (e) {
    if (e.target !== form) return;
    log('ui:prompt-bar:attach → приложение может открыть выбор файла или показать меню.');
  });
  root.addEventListener('ui:prompt-bar:submit', function (e) {
    if (e.target !== form) return;
    var detail = e.detail || {};
    var api = UIKit.get(form, 'prompt-bar');
    log('ui:prompt-bar:submit → запрос «' + detail.text + '» (' + detail.source + '). Ассистент «думает»…');
    timers.forEach(clearTimeout);
    timers = [];
    if (api) {
      api.showPlan({
        eyebrow: 'План · 3 шага',
        title: 'Собираю сводку: ' + detail.text,
        items: [
          { meta: 'Шаг 1', text: 'Смотрю позиции и пулы ликвидности', note: '0.4 с' },
          { meta: 'Шаг 2', text: 'Считаю доходность за период', note: '0.5 с' },
          { meta: 'Шаг 3', text: 'Готовлю ответ и обновляю график', note: '0.5 с' }
        ]
      });
    }
    timers.push(setTimeout(function () {
      var a = UIKit.get(form, 'prompt-bar');
      if (a) a.setBusy(false);
      log('Готово: ответ по запросу «' + detail.text + '» сформирован (демо). План остаётся до следующего запроса.');
    }, 1500));
  });
};
