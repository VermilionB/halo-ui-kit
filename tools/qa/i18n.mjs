/* ui-kit · qa · i18n: UIKit.locale */
export const name = 'i18n';
export const weight = 376;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ i18n: UIKit.locale — дефолты, переопределение до монтирования ══ */
  log('▸ i18n: UIKit.locale (переопределение микротекстов до монтирования, интерполяция, reset)');
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    const localeHtml = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/dist/ui-kit.css">
<script src="/dist/ui-kit.js"></script>
<script>
window.__localeDefaults = Object.keys(UIKit.locale.get()).length;
UIKit.locale.set({
  'select.label': 'Choose a value',
  'select.placeholder': 'Pick one…',
  'select.empty': 'No options',
  'stepper.label': 'Number',
  'stepper.decrease': 'Decrease',
  'stepper.increase': 'Increase',
  'slider.label': 'Value',
  'slider.rangeMin': '{label} — min',
  'slider.rangeMax': '{label} — max',
  'pagination.label': 'Pages',
  'pagination.prev': 'Previous page',
  'pagination.next': 'Next page',
  'pagination.page': 'Page {n}',
  'pagination.current': 'Page {n}, current',
  'file-upload.title': 'Choose a file',
  'file-upload.listLabel': 'Selected files',
  'file-upload.remove': 'Remove file {name}',
  'file-upload.added': 'Files added: {count}.',
  'file-upload.addedRejected': 'Added: {added}. Rejected: {rejected}.',
  'file-upload.removed': 'File “{name}” removed.',
  'file-upload.cleared': 'File list cleared.',
  'file-upload.rejectType': 'File “{name}”: invalid type.',
  'file-upload.rejectSize': 'File “{name}” exceeds {max} {unit}.',
  'file-upload.rejectDuplicate': 'File “{name}” already added.',
  'file-upload.rejectCount': 'File limit reached: {max}.',
  'file-upload.rejectGeneric': 'File “{name}” not added.',
  'file-upload.unitB': 'B', 'file-upload.unitKb': 'KB', 'file-upload.unitMb': 'MB',
  'command-palette.label': 'Command palette',
  'command-palette.list': 'Commands',
  'command-palette.defaultGroup': 'Commands',
  'command-palette.emptyTitle': 'Nothing found',
  'command-palette.emptyText': 'Try another query.',
  'confirm.label': 'Confirmation',
  'confirm.title': 'Confirm action?',
  'confirm.ok': 'Confirm',
  'confirm.cancel': 'Cancel',
  'toast.region': 'Notifications',
  'toast.close': 'Close notification',
  'header.open': 'Open menu',
  'header.close': 'Close menu',
  'popover.label': 'Popover',
  'gauge.label': 'Gauge value',
  'globe.label': 'Globe',
  'prompt-bar.recording': 'Recording. Press again to finish.',
  'prompt-bar.recorded': 'Recording finished.',
  'prompt-bar.recordEmpty': 'Recording finished — no text recognized.',
  'prompt-bar.sent': 'Prompt sent, waiting for response.',
  'dropdown-menu.label': 'Menu',
  'resizable.label': 'Resize panels',
  'resizable.value': '{value}%',
  'input-otp.label': 'Verification code',
  'combobox.label': 'Pick from list',
  'combobox.toggle': 'Open list',
  'combobox.clear': 'Clear',
  'combobox.empty': 'Nothing found',
  'calendar.label': 'Calendar',
  'calendar.prev': 'Previous month',
  'calendar.next': 'Next month',
  'date-picker.label': 'Date',
  'date-picker.placeholder': 'Pick a date',
  'date-picker.placeholderRange': 'Pick a range',
  'date-picker.toggle': 'Open calendar',
  'date-picker.clear': 'Clear date',
  'context-menu.label': 'Context menu',
  'hover-card.label': 'Details',
  'data-table.selected': 'Selected: {count}',
  'data-table.clear': 'Clear selection',
  'data-table.empty': 'No data',
  'data-table.loading': 'Loading data…',
  'data-table.selectAll': 'Select all rows',
  'data-table.selectRow': 'Select row {name}',
  'data-table.sort': 'Sort: {label}',
  'data-table.pages': 'Table pages',
  'data-table.range': 'Showing {from}–{to} of {total}',
  'chart.label': 'Chart',
  'chart.noData': 'No data to display',
  'chart.series': 'Value',
  'chart.hint': 'Use left/right arrows to explore values',
  'message-scroller.label': 'Message feed',
  'message-scroller.jump': 'Jump to new messages',
  'code-block.label': 'Code',
  'code-block.copy': 'Copy',
  'code-block.copied': 'Copied',
  'code-block.error': 'Copy failed',
  'code-block.copyLabel': 'Copy code to clipboard'
});
</script>
</head>
<body class="ui-root" style="padding:16px;display:flex;flex-direction:column;gap:12px">
<header class="ui-header" data-ui-header>
  <div class="ui-header__in">
    <a class="ui-header__brand" href="#">Brand</a>
    <nav class="ui-header__nav" aria-label="Primary"><a class="ui-header__link" href="#">Section</a></nav>
    <button type="button" class="ui-btn ui-icon-btn ui-header__burger" data-header-toggle aria-expanded="false">≡</button>
  </div>
</header>
<select class="ui-select" id="fx-select"></select>
<div class="ui-stepper" data-ui-stepper data-min="0" data-max="10" data-value="2"></div>
<div class="ui-slider" data-ui-slider data-range data-min="0" data-max="100" data-value="20,80"></div>
<nav class="ui-pagination" data-ui-pagination data-pages="5" data-page="2"></nav>
<div class="ui-upload" data-ui-upload></div>
<div data-ui-dropdown>
  <button type="button" data-dropdown-trigger aria-haspopup="menu"></button>
  <div class="ui-dropdown" data-dropdown-menu hidden><button type="button" class="ui-dropdown__item" role="menuitem">Item</button></div>
</div>
<div data-ui-popover>
  <button type="button" data-popover-trigger aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="8"/></svg></button>
  <div class="ui-popover" data-popover-panel hidden>Popover body</div>
</div>
<div class="ui-gauge" data-ui-gauge data-value="40" style="width:180px"></div>
<div class="ui-globe" data-ui-globe data-dots="80" style="width:120px;height:120px"></div>
<form class="ui-prompt" data-ui-prompt-bar novalidate>
  <textarea class="ui-prompt__input" data-prompt-input aria-label="Prompt"></textarea>
  <button type="submit" data-prompt-send aria-label="Send">Send</button>
  <p class="ui-sr-only" data-prompt-status role="status" aria-live="polite"></p>
</form>
<button type="button" data-ui-confirm>Delete</button>
<div class="ui-cmd" data-ui-command-palette hidden>
  <div class="ui-cmd__dialog"><input class="ui-cmd__input" data-cmd-input type="text" aria-label="Search"><div class="ui-cmd__list" data-cmd-list></div></div>
</div>
<div class="ui-resizable" data-ui-resizable data-value="40" style="min-height:80px"><div class="ui-resizable__panel">A</div><div class="ui-resizable__panel">B</div></div>
<div class="ui-otp" data-ui-input-otp data-length="4"></div>
<div class="ui-combobox" data-ui-combobox>
  <div class="ui-combobox__control"><input class="ui-combobox__input" data-combobox-input type="text" autocomplete="off"></div>
  <div class="ui-combobox__popup" data-combobox-list role="listbox" hidden></div>
</div>
<div class="ui-calendar" data-ui-calendar data-value="2026-12-23" data-today="2026-12-23" data-locale="en-US" data-week-start="0"></div>
<div class="ui-date-picker" data-ui-date-picker data-mode="single" data-today="2026-12-23">
  <div class="ui-date-picker__control"><input class="ui-date-picker__input" data-date-picker-input type="text"></div>
</div>
<div class="ui-context-menu" data-ui-context-menu>
  <div class="ui-context-menu__area" tabindex="0">Area</div>
  <div class="ui-context-menu__menu" data-context-menu role="menu" hidden><button type="button" class="ui-context-menu__item" role="menuitem" data-value="x">X</button></div>
</div>
<div class="ui-hover-card" data-ui-hover-card>
  <button type="button" class="ui-hover-card__trigger" data-hover-card-trigger aria-label="Target"></button>
  <div class="ui-hover-card__panel" data-hover-card-panel hidden>Body</div>
</div>
<div class="ui-data-table" data-ui-data-table data-page-size="2" data-selectable data-selected="a">
  <table class="ui-table" data-table-el>
    <thead><tr><th data-sortable data-key="pool">Pool</th><th class="ui-table__num" data-sortable data-key="apy" data-sort-type="number">APY</th></tr></thead>
    <tbody><tr data-row-key="a"><td data-label="Pool">Alpha</td><td data-label="APY" class="ui-table__num" data-sort-value="7.4">7.4%</td></tr></tbody>
  </table>
</div>
<div class="ui-chart" data-ui-chart data-type="line" data-title="FX" data-labels="A,B" data-values="1,2"></div>
<div class="ui-message-scroller" data-ui-message-scroller style="--ui-scroller-h:200px">
  <div class="ui-message-scroller__viewport" data-scroller-viewport>
    <div class="ui-message-scroller__content" data-scroller-content></div>
  </div>
</div>
<div class="ui-code" data-ui-code-block data-language="JS"><pre><code>const a = 1;</code></pre></div>
</body></html>`;
    await page.route(BASE + '/__qa/locale.html', (route) => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: localeHtml }));
    await page.goto(BASE + '/__qa/locale.html', { waitUntil: 'load' });
    await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));
    await sleep(550);

    const baseInfo = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const sel = q('#fx-select');
      UIKit.get(sel, 'select').open();
      const l = {
        defaults: window.__localeDefaults,
        select: {
          trigLabel: sel.closest('.ui-select-wrap').querySelector('.ui-select__trigger').getAttribute('aria-label'),
          placeholder: sel.closest('.ui-select-wrap').querySelector('.ui-select__value').textContent,
          empty: (q('.ui-select__popup .ui-select__empty') || {}).textContent || ''
        },
        stepper: {
          input: q('[data-ui-stepper] input').getAttribute('aria-label'),
          down: q('[data-ui-stepper] [data-step-dir="-1"]').getAttribute('aria-label'),
          up: q('[data-ui-stepper] [data-step-dir="1"]').getAttribute('aria-label')
        },
        slider: [...document.querySelectorAll('[data-ui-slider] .ui-slider__thumb')].map((t) => t.getAttribute('aria-label')),
        pag: {
          nav: q('[data-ui-pagination]').getAttribute('aria-label'),
          prev: q('[data-ui-pagination] [data-nav="prev"]').getAttribute('aria-label'),
          next: q('[data-ui-pagination] [data-nav="next"]').getAttribute('aria-label'),
          cur: q('[data-ui-pagination] [aria-current="page"]').getAttribute('aria-label'),
          p3: q('[data-ui-pagination] [data-page="3"]').getAttribute('aria-label')
        },
        upload: {
          title: q('[data-ui-upload] .ui-upload__title').textContent,
          listLabel: q('[data-ui-upload] .ui-upload__list').getAttribute('aria-label')
        },
        dropdown: q('[data-dropdown-menu]').getAttribute('aria-label'),
        popover: q('[data-popover-panel]').getAttribute('aria-label'),
        gauge: q('[data-ui-gauge] svg').getAttribute('aria-label'),
        globe: q('[data-ui-globe] canvas').getAttribute('aria-label'),
        cmd: {
          dialog: q('.ui-cmd__dialog').getAttribute('aria-label'),
          list: q('[data-cmd-list]').getAttribute('aria-label')
        }
      };
      UIKit.get(sel, 'select').close();
      const ua = UIKit.get(q('[data-ui-upload]'), 'file-upload');
      ua.add([new File([new Uint8Array(500)], 'a.pdf', { type: 'application/pdf' })]);
      l.upload.size = q('[data-ui-upload] .ui-upload__size').textContent;
      l.upload.removeLabel = q('[data-ui-upload] .ui-upload__remove').getAttribute('aria-label');
      l.upload.statusAdded = q('[data-ui-upload] [role="status"]').textContent;
      ua.add([new File([new Uint8Array(500)], 'a.pdf', { type: 'application/pdf' })]);
      l.upload.statusDup = q('[data-ui-upload] [role="status"]').textContent;
      ua.clear();
      l.upload.statusCleared = q('[data-ui-upload] [role="status"]').textContent;
      UIKit.toast.show({ title: 'Saved', duration: 0 });
      l.toast = { region: q('.ui-toast-region').getAttribute('aria-label'), close: q('.ui-toast__close').getAttribute('aria-label') };
      UIKit.toast.closeAll();
      const pal = UIKit.get(q('[data-ui-command-palette]'), 'command-palette');
      pal.setCommands([{ label: 'Do thing' }]);
      pal.open();
      l.cmd.group = q('.ui-cmd__group').textContent;
      l.cmd.item = q('.ui-cmd__item .ui-cmd__label').textContent;
      const ci = q('[data-cmd-input]');
      ci.value = 'zzz';
      ci.dispatchEvent(new Event('input', { bubbles: true }));
      l.cmd.emptyTitle = q('.ui-cmd__empty-title').textContent;
      l.cmd.emptyText = q('.ui-cmd__empty-text').textContent;
      pal.close();
      /* Новые компоненты итерации 2: ключи локали */
      const rs = q('[data-ui-resizable] .ui-resizable__handle');
      l.resizable = { label: rs.getAttribute('aria-label'), text: rs.getAttribute('aria-valuetext') };
      l.otp = q('.ui-otp__input').getAttribute('aria-label');
      const cb = q('[data-ui-combobox]');
      const cbApi = UIKit.get(cb, 'combobox');
      cbApi.open();
      const cbe = cb.querySelector('.ui-combobox__empty');
      l.combobox = {
        input: cb.querySelector('[data-combobox-input]').getAttribute('aria-label'),
        toggle: cb.querySelector('.ui-combobox__toggle').getAttribute('aria-label'),
        clear: cb.querySelector('.ui-combobox__clear').getAttribute('aria-label'),
        empty: cbe && !cbe.hidden ? cbe.textContent : ''
      };
      cbApi.close();
      const cal = [...document.querySelectorAll('.ui-calendar')].find((x) => !x.closest('.ui-date-picker__popup'));
      l.calendar = {
        label: cal.getAttribute('aria-label'),
        prev: cal.querySelector('[data-calendar-prev]').getAttribute('aria-label'),
        next: cal.querySelector('[data-calendar-next]').getAttribute('aria-label')
      };
      const dp = q('[data-ui-date-picker]');
      const dpi = dp.querySelector('[data-date-picker-input]');
      l.datePicker = {
        label: dpi.getAttribute('aria-label'),
        ph: dpi.getAttribute('placeholder'),
        toggle: dp.querySelector('.ui-date-picker__toggle').getAttribute('aria-label'),
        clear: dp.querySelector('.ui-date-picker__clear').getAttribute('aria-label')
      };
      l.contextMenu = q('.ui-context-menu__menu').getAttribute('aria-label');
      l.hoverCard = q('.ui-hover-card__panel').getAttribute('aria-label');
      /* Новые компоненты итерации 3: ключи локали */
      const dt = q('[data-ui-data-table]');
      l.dataTable = {
        summary: dt.querySelector('.ui-data-table__summary').textContent,
        clear: dt.querySelector('.ui-data-table__clear').textContent,
        selectAll: dt.querySelector('[data-table-select-all]').getAttribute('aria-label'),
        selectRow: dt.querySelector('[data-table-select]').getAttribute('aria-label'),
        sort: dt.querySelector('.ui-data-table__sort').getAttribute('aria-label'),
        pages: dt.querySelector('.ui-pagination').getAttribute('aria-label'),
        range: dt.querySelector('[data-table-range]').textContent
      };
      const ch = q('[data-ui-chart]');
      l.chart = { label: ch.getAttribute('aria-label'), hint: ch.querySelector('.ui-chart__plot').getAttribute('aria-label') };
      const msc = q('[data-ui-message-scroller]');
      l.ms = { label: msc.querySelector('[data-scroller-content]').getAttribute('aria-label'), jump: msc.querySelector('[data-scroller-jump] span').textContent };
      const cbk = q('[data-ui-code-block]');
      l.codeBlock = { label: cbk.getAttribute('aria-label'), copy: cbk.querySelector('.ui-code__copy-text').textContent, copyLabel: cbk.querySelector('.ui-code__copy').getAttribute('aria-label') };
      l.extra = {
        dtEmpty: UIKit.locale.t('data-table.empty'),
        dtLoading: UIKit.locale.t('data-table.loading'),
        chartNoData: UIKit.locale.t('chart.noData'),
        chartSeries: UIKit.locale.t('chart.series'),
        codeCopied: UIKit.locale.t('code-block.copied'),
        codeError: UIKit.locale.t('code-block.error')
      };
      return l;
    });
    await sleep(300);

    /* Header: aria-label открытия/закрытия из locale */
    await page.locator('[data-header-toggle]').click();
    await sleep(300);
    const hOpen = await page.locator('[data-header-toggle]').getAttribute('aria-label');
    await page.locator('[data-header-toggle]').click();
    await sleep(300);
    const hClosed = await page.locator('[data-header-toggle]').getAttribute('aria-label');

    /* Pagination перерисовывается с новыми подписями */
    const pagNext = await page.evaluate(() => {
      const nav = document.querySelector('[data-ui-pagination]');
      UIKit.get(nav, 'pagination').next();
      return nav.querySelector('[aria-current="page"]').getAttribute('aria-label');
    });

    /* PromptBar: live-объявление */
    const promptStatus = await page.evaluate(() => {
      const ta = document.querySelector('[data-ui-prompt-bar] [data-prompt-input]');
      ta.value = 'hello';
      document.querySelector('[data-ui-prompt-bar]').requestSubmit();
      return document.querySelector('[data-prompt-status]').textContent;
    });

    /* Confirm: дефолтные подписи из locale */
    await page.locator('[data-ui-confirm]').click();
    await sleep(360);
    const confirmInfo = await page.evaluate(() => {
      const m = document.querySelector('.ui-modal.ui-confirm');
      const panel = m && m.querySelector('.ui-modal__panel');
      return {
        title: m && m.querySelector('.ui-modal__title') ? m.querySelector('.ui-modal__title').textContent : '',
        cancel: m && m.querySelector('[data-confirm-cancel]') ? m.querySelector('[data-confirm-cancel]').textContent : '',
        ok: m && m.querySelector('[data-confirm-ok]') ? m.querySelector('[data-confirm-ok]').textContent : '',
        inertMain: document.querySelector('header').hasAttribute('inert'),
        panelInert: panel ? panel.hasAttribute('inert') : null
      };
    });
    await page.locator('[data-confirm-cancel]').click();
    await sleep(380);

    /* API: интерполяция, get без ключа, переопределение null, reset */
    const api = await page.evaluate(() => {
      UIKit.locale.set({ 'select.placeholder': 'One {x}' });
      const interp = UIKit.locale.t('select.placeholder', { x: 'two' });
      const missing = UIKit.locale.get('pagination.page');
      UIKit.locale.set({ 'select.placeholder': null });
      const removed = UIKit.locale.t('select.placeholder');
      UIKit.locale.set({ 'select.placeholder': 'Again' });
      const viaSetNull = (UIKit.locale.set(null), UIKit.locale.t('select.placeholder'));
      const afterReset = UIKit.locale.t('select.placeholder');
      return { interp, missing, removed, viaSetNull, afterReset, unknown: UIKit.locale.t('no.such.key') };
    });

    const okLocale = baseInfo.defaults === 87
      && baseInfo.select.trigLabel === 'Choose a value' && baseInfo.select.placeholder === 'Pick one…' && baseInfo.select.empty === 'No options'
      && baseInfo.stepper.input === 'Number' && baseInfo.stepper.down === 'Decrease' && baseInfo.stepper.up === 'Increase'
      && baseInfo.slider.join('|') === 'Value — min|Value — max'
      && baseInfo.pag.nav === 'Pages' && baseInfo.pag.prev === 'Previous page' && baseInfo.pag.next === 'Next page' && baseInfo.pag.cur === 'Page 2, current' && baseInfo.pag.p3 === 'Page 3'
      && baseInfo.upload.title === 'Choose a file' && baseInfo.upload.listLabel === 'Selected files' && baseInfo.upload.size === '500 B'
      && baseInfo.upload.removeLabel === 'Remove file a.pdf' && baseInfo.upload.statusAdded === 'Files added: 1.' && baseInfo.upload.statusDup === 'File “a.pdf” already added.' && baseInfo.upload.statusCleared === 'File list cleared.'
      && baseInfo.dropdown === 'Menu' && baseInfo.popover === 'Popover' && baseInfo.gauge === 'Gauge value' && baseInfo.globe === 'Globe'
      && baseInfo.cmd.dialog === 'Command palette' && baseInfo.cmd.list === 'Commands' && baseInfo.cmd.group === 'Commands' && baseInfo.cmd.item === 'Do thing'
      && baseInfo.cmd.emptyTitle === 'Nothing found' && baseInfo.cmd.emptyText === 'Try another query.'
      && baseInfo.toast.region === 'Notifications' && baseInfo.toast.close === 'Close notification'
      && hOpen === 'Close menu' && hClosed === 'Open menu'
      && pagNext === 'Page 3, current' && promptStatus === 'Prompt sent, waiting for response.'
      && confirmInfo.title === 'Confirm action?' && confirmInfo.cancel === 'Cancel' && confirmInfo.ok === 'Confirm' && confirmInfo.inertMain === true && confirmInfo.panelInert === false
      && baseInfo.resizable.label === 'Resize panels' && baseInfo.resizable.text === '40%' && baseInfo.otp === 'Verification code'
      && baseInfo.combobox.input === 'Pick from list' && baseInfo.combobox.toggle === 'Open list' && baseInfo.combobox.clear === 'Clear' && baseInfo.combobox.empty === 'Nothing found'
      && baseInfo.calendar.label === 'Calendar' && baseInfo.calendar.prev === 'Previous month' && baseInfo.calendar.next === 'Next month'
      && baseInfo.datePicker.label === 'Date' && baseInfo.datePicker.ph === 'Pick a date' && baseInfo.datePicker.toggle === 'Open calendar' && baseInfo.datePicker.clear === 'Clear date'
      && baseInfo.contextMenu === 'Context menu' && baseInfo.hoverCard === 'Details'
      && baseInfo.dataTable.summary === 'Selected: 1' && baseInfo.dataTable.clear === 'Clear selection'
      && baseInfo.dataTable.selectAll === 'Select all rows' && baseInfo.dataTable.selectRow === 'Select row Alpha'
      && baseInfo.dataTable.sort === 'Sort: Pool' && baseInfo.dataTable.pages === 'Table pages' && baseInfo.dataTable.range === 'Showing 1–1 of 1'
      && baseInfo.chart.label.indexOf('Chart: FX') === 0 && baseInfo.chart.label.indexOf('Use left/right arrows to explore values') !== -1 && baseInfo.chart.hint === baseInfo.chart.label
      && baseInfo.ms.label === 'Message feed' && baseInfo.ms.jump === 'Jump to new messages'
      && baseInfo.codeBlock.label === 'JS' && baseInfo.codeBlock.copy === 'Copy' && baseInfo.codeBlock.copyLabel === 'Copy code to clipboard'
      && baseInfo.extra.dtEmpty === 'No data' && baseInfo.extra.dtLoading === 'Loading data…' && baseInfo.extra.chartNoData === 'No data to display' && baseInfo.extra.chartSeries === 'Value'
      && baseInfo.extra.codeCopied === 'Copied' && baseInfo.extra.codeError === 'Copy failed'
      && api.interp === 'One two' && api.missing === 'Page {n}' && api.removed === 'Выберите…' && api.viaSetNull === 'Выберите…' && api.afterReset === 'Выберите…' && api.unknown === 'no.such.key';
    if (!okLocale) fail('i18n: ' + JSON.stringify({ baseInfo, hOpen, hClosed, pagNext, promptStatus, confirmInfo, api }).slice(0, 1800));
    else ok('i18n: UIKit.locale — 87 дефолтов, set() до монтирования переопределяет Select/Stepper/Slider/Pagination/FileUpload/Dropdown/Popover/Gauge/Globe/CommandPalette/Toast/Header/PromptBar/Confirm/Resizable/InputOTP/Combobox/Calendar/DatePicker/ContextMenu/HoverCard/DataTable/Chart/MessageScroller/CodeBlock; {name}-интерполяция, set(null)/reset() возвращают русские дефолты, живой рендер пагинации и confirm используют словарь');
    if (errors.length) fail('i18n: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('i18n: консоль чистая');
    await context.close();
  }
}
