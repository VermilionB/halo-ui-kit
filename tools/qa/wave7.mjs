/* ui-kit · qa · Волна 7: итерация 3 (данные, AI-чат) */
export const name = 'wave7';
export const weight = 438;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ Волна 7 — итерация 3: данные, AI-чат и RTL ═════════════════════ */
  log('▸ Волна 7 — итерация 3 (DataTable, Chart, MessageScroller, CodeBlock, Message, Attachment, Trace)');
  {
    const w7 = ['data-table', 'chart', 'message', 'message-scroller', 'attachment', 'code-block', 'trace'];
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    let rendered = 0;
    for (const id of w7) {
      await goto(page, '/showcase/#/' + id);
      await sleep(180);
      const info = await page.evaluate(() => ({
        secs: document.querySelectorAll('.sc-sec').length,
        leaked: /\bundefined\b|\bNaN\b/.test((document.querySelector('.sc-page-body') || {}).innerText || '')
      }));
      const o = await noOverflow(page);
      if (info.secs >= 2 && !o.overflow && !info.leaked) rendered++;
      else fail(`волна 7 «${id}»: демо не отрисовано/переполнение/утечка ` + JSON.stringify({ info, o }));
    }
    ok(`волна 7: ${rendered}/${w7.length} новых страниц открылись без переполнения и утечек`);

    /* ── DataTable ─────────────────────────────────────────────────── */
    await goto(page, '/showcase/#/data-table');
    await sleep(280);
    const dt0 = await page.evaluate(() => {
      const r = document.querySelector('[data-dt-main]');
      const api = UIKit.get(r, 'data-table');
      const vis = () => [...r.querySelectorAll('tbody tr')].filter((tr) => !tr.hidden);
      const all = r.querySelector('[data-table-select-all]');
      const e = document.querySelector('[data-dt-empty]');
      return {
        api: !!api, rows: vis().length, first: vis()[0] && vis()[0].getAttribute('data-row-key'),
        sort: api && api.sort, aria: r.querySelector('th[data-key="apy"]').getAttribute('aria-sort'),
        pages: api && api.pages, page: api && api.page,
        selected: api && api.selected, sum: r.querySelector('.ui-data-table__summary').textContent,
        range: r.querySelector('[data-table-range]').textContent, pagerBtns: r.querySelectorAll('.ui-pagination button').length,
        allInd: all.indeterminate, allChecked: all.checked,
        rowSel: r.querySelector('tr[data-row-key="nova"]').classList.contains('is-selected'),
        rowChecked: r.querySelector('tr[data-row-key="nova"] [data-table-select]').checked,
        rowLabel: r.querySelector('tr[data-row-key="nova"] [data-table-select]').getAttribute('aria-label'),
        empty: {
          api: !!UIKit.get(e, 'data-table'), box: !!e.querySelector('.ui-empty'),
          title: (e.querySelector('.ui-empty__title') || {}).textContent,
          text: (e.querySelector('.ui-empty__text') || {}).textContent,
          footHidden: (e.querySelector('.ui-data-table__foot') || {}).hidden
        }
      };
    });
    const dtOk0 = dt0.api && dt0.rows === 5 && dt0.first === 'pulse' && dt0.sort && dt0.sort.key === 'apy' && dt0.sort.dir === 'desc'
      && dt0.aria === 'descending' && dt0.pages === 3 && dt0.page === 1 && dt0.selected.length === 1 && dt0.selected[0] === 'nova'
      && dt0.sum === 'Выбрано: 1' && dt0.range === 'Показано 1–5 из 12' && dt0.pagerBtns > 0 && dt0.allInd === true && dt0.allChecked === false
      && dt0.rowSel === true && dt0.rowChecked === true && /Nova/.test(dt0.rowLabel)
      && dt0.empty.api && dt0.empty.box && dt0.empty.title === 'Пул не найден' && /фильтр/i.test(dt0.empty.text || '') && dt0.empty.footHidden === true;
    if (!dtOk0) fail('data-table: инициализация/пустое состояние → ' + JSON.stringify(dt0).slice(0, 1200));
    else ok('data-table: сортировка apy:desc (aria-sort, 5 строк, 3 страницы), выбор nova (indeterminate, счётчик, диапазон), пустое состояние EmptyState');

    /* сортировка: asc → desc → none */
    const dtSort = async () => {
      await page.click('[data-dt-main] th[data-key="pool"] .ui-data-table__sort');
      await sleep(120);
      return page.evaluate(() => {
        const r = document.querySelector('[data-dt-main]');
        const api = UIKit.get(r, 'data-table');
        const vis = [...r.querySelectorAll('tbody tr')].filter((tr) => !tr.hidden);
        return { sort: api.sort, aria: r.querySelector('th[data-key="pool"]').getAttribute('aria-sort'), apyAria: r.querySelector('th[data-key="apy"]').getAttribute('aria-sort'), first: vis[0] && vis[0].getAttribute('data-row-key'), out: document.querySelector('[data-dt-out]').textContent };
      });
    };
    const dts1 = await dtSort();
    const dts2 = await dtSort();
    const dts3 = await dtSort();
    if (!(dts1.sort.key === 'pool' && dts1.sort.dir === 'asc' && dts1.aria === 'ascending' && dts1.apyAria === 'none' && dts1.first === 'aqua' && dts1.out.includes('pool:asc')
      && dts2.sort.dir === 'desc' && dts2.aria === 'descending' && dts2.first === 'zephyr' && dts2.out.includes('pool:desc')
      && dts3.sort.key === null && dts3.sort.dir === null && dts3.aria === 'none' && dts3.first === 'nova' && dts3.out.includes('без сортировки'))) {
      fail('data-table: цикл сортировки → ' + JSON.stringify({ dts1, dts2, dts3 }));
    } else ok('data-table: сортировка по клику asc → desc → none, aria-sort переключается, исходный порядок строк восстанавливается');

    /* выбор строк */
    await page.click('[data-dt-main] [data-table-select-all]');
    await sleep(120);
    const dtSel1 = await page.evaluate(() => { const r = document.querySelector('[data-dt-main]'); const api = UIKit.get(r, 'data-table'); const all = r.querySelector('[data-table-select-all]'); return { n: api.selected.length, checked: all.checked, ind: all.indeterminate, sum: r.querySelector('.ui-data-table__summary').textContent, clearHidden: r.querySelector('.ui-data-table__clear').hidden, out: document.querySelector('[data-dt-out]').textContent }; });
    await page.click('[data-dt-main] .ui-data-table__clear');
    await sleep(120);
    const dtSel2 = await page.evaluate(() => { const r = document.querySelector('[data-dt-main]'); const api = UIKit.get(r, 'data-table'); return { n: api.selected.length, anyChecked: [...r.querySelectorAll('tbody [data-table-select]')].some((c) => c.checked), sum: r.querySelector('.ui-data-table__summary').textContent, clearHidden: r.querySelector('.ui-data-table__clear').hidden, out: document.querySelector('[data-dt-out]').textContent }; });
    const dtRowDelta = page.locator('[data-dt-main] tr[data-row-key="delta"] [data-table-select]');
    await dtRowDelta.click();
    await sleep(100);
    const dtSel3 = await page.evaluate(() => { const r = document.querySelector('[data-dt-main]'); const api = UIKit.get(r, 'data-table'); return { sel: api.selected, rowCls: r.querySelector('tr[data-row-key="delta"]').classList.contains('is-selected'), allInd: r.querySelector('[data-table-select-all]').indeterminate }; });
    await page.evaluate(() => UIKit.get(document.querySelector('[data-dt-main]'), 'data-table').clearSelection());
    await sleep(80);
    if (!(dtSel1.n === 12 && dtSel1.checked && !dtSel1.ind && /12/.test(dtSel1.sum) && dtSel1.out.includes('12')
      && dtSel2.n === 0 && !dtSel2.anyChecked && /0/.test(dtSel2.sum) && dtSel2.clearHidden === true && /выбрано 0|очищен/.test(dtSel2.out)
      && dtSel3.sel.length === 1 && dtSel3.sel[0] === 'delta' && dtSel3.rowCls && dtSel3.allInd)) {
      fail('data-table: выбор строк → ' + JSON.stringify({ dtSel1, dtSel2, dtSel3 }));
    } else ok('data-table: select-all (12, indeterminate), сброс выбора, выбор строки delta, clearSelection() через API');

    /* пагинация и размер страницы */
    await page.evaluate(() => { const btns = [...document.querySelectorAll('[data-dt-main] .ui-pagination button')]; const b = btns.find((x) => x.textContent.trim() === '2'); if (b) b.click(); });
    await sleep(150);
    const dtP1 = await page.evaluate(() => { const r = document.querySelector('[data-dt-main]'); const api = UIKit.get(r, 'data-table'); return { page: api.page, rows: [...r.querySelectorAll('tbody tr')].filter((tr) => !tr.hidden).length, range: r.querySelector('[data-table-range]').textContent, out: document.querySelector('[data-dt-out]').textContent }; });
    await page.evaluate(() => UIKit.get(document.querySelector('[data-dt-main]'), 'data-table').setPageSize(4));
    await sleep(120);
    const dtP2 = await page.evaluate(() => { const r = document.querySelector('[data-dt-main]'); const api = UIKit.get(r, 'data-table'); return { page: api.page, pages: api.pages, rows: [...r.querySelectorAll('tbody tr')].filter((tr) => !tr.hidden).length, range: r.querySelector('[data-table-range]').textContent, pagerBtns: r.querySelectorAll('.ui-pagination button').length }; });
    await page.evaluate(() => UIKit.get(document.querySelector('[data-dt-main]'), 'data-table').setPage(3));
    await sleep(120);
    const dtP3 = await page.evaluate(() => { const r = document.querySelector('[data-dt-main]'); const api = UIKit.get(r, 'data-table'); return { page: api.page, rows: [...r.querySelectorAll('tbody tr')].filter((tr) => !tr.hidden).length, range: r.querySelector('[data-table-range]').textContent, out: document.querySelector('[data-dt-out]').textContent }; });
    await page.evaluate(() => { const a = UIKit.get(document.querySelector('[data-dt-main]'), 'data-table'); a.setPageSize(5); a.setPage(1); });
    await sleep(100);
    if (!(dtP1.page === 2 && dtP1.rows === 5 && dtP1.range.includes('6–10') && dtP1.out.includes('страница 2 из 3')
      && dtP2.page === 1 && dtP2.pages === 3 && dtP2.rows === 4 && dtP2.range.includes('1–4') && dtP2.pagerBtns > 0
      && dtP3.page === 3 && dtP3.rows === 4 && dtP3.range.includes('9–12') && dtP3.out.includes('страница 3 из 3'))) {
      fail('data-table: пагинация → ' + JSON.stringify({ dtP1, dtP2, dtP3 }));
    } else ok('data-table: встроенный Pagination (клик по странице 2), setPageSize(4) → 3 страницы, setPage(3) → строки 9–12');

    /* загрузка */
    await page.click('[data-dt-load]');
    await sleep(150);
    const dtL1 = await page.evaluate(() => {
      const r = document.querySelector('[data-dt-main]');
      const l = r.querySelector('.ui-data-table__loading');
      const lr = l.querySelector('.ui-data-table__loading-row');
      const rr = r.querySelector('tbody tr:not([hidden])');
      const lcs = getComputedStyle(l);
      return {
        busy: r.getAttribute('aria-busy'), hidden: l.hidden, sk: l.querySelectorAll('.ui-skeleton').length,
        head: l.querySelectorAll('.ui-data-table__loading-head').length, rows: l.querySelectorAll('.ui-data-table__loading-row').length,
        rowH: Math.round(lr.getBoundingClientRect().height), realRowH: Math.round(rr.getBoundingClientRect().height),
        inert: r.querySelector('.ui-data-table__scroll').hasAttribute('inert'),
        opaque: lcs.backgroundColor !== 'rgba(0, 0, 0, 0)' && lcs.backdropFilter === 'none',
        tracks: (l.style.getPropertyValue('--ui-data-table-cols').match(/minmax/g) || []).length
      };
    });
    await sleep(1050);
    const dtL2 = await page.evaluate(() => { const r = document.querySelector('[data-dt-main]'); const l = r.querySelector('.ui-data-table__loading'); return { busy: r.getAttribute('aria-busy'), hidden: l.hidden, out: document.querySelector('[data-dt-out]').textContent, inert: r.querySelector('.ui-data-table__scroll').hasAttribute('inert') }; });
    const dtLOk = dtL1.busy === 'true' && dtL1.hidden === false && dtL1.sk >= 30 && dtL1.head === 1 && dtL1.rows === 5 && Math.abs(dtL1.rowH - dtL1.realRowH) <= 2 && dtL1.inert === true && dtL1.opaque && dtL1.tracks === 6
      && dtL2.busy === 'false' && dtL2.hidden === true && dtL2.inert === false && dtL2.out.includes('снова доступны');
    if (!dtLOk) fail('data-table: загрузка → ' + JSON.stringify({ dtL1, dtL2 }));
    else ok('data-table: setLoading(true) → aria-busy="true", непрозрачный скелетон (шапка + 5 строк высотой с реальные, 36 полос по 6 колонкам шапки), таблица inert; false → данные снова доступны');

    /* ── Chart ─────────────────────────────────────────────────────── */
    await goto(page, '/showcase/#/chart');
    await sleep(450);
    const ch0 = await page.evaluate(() => {
      const r = document.querySelector('[data-chart-main]');
      const api = UIKit.get(r, 'chart');
      const plot = r.querySelector('.ui-chart__plot');
      const tb = r.querySelector('.ui-chart__table');
      const cols = [...tb.querySelectorAll('thead th')].map((x) => x.textContent);
      return {
        api: !!api, areas: r.querySelectorAll('.ui-chart__area').length, lines: r.querySelectorAll('.ui-chart__line').length,
        legend: [...r.querySelectorAll('.ui-chart__legend-item')].map((x) => x.textContent),
        xlabels: r.querySelectorAll('.ui-chart__xlabel').length, ticks: r.querySelectorAll('.ui-chart__tick').length,
        rows: tb.querySelectorAll('tbody tr').length, cols, caption: (tb.querySelector('caption') || {}).textContent || '',
        sr: tb.classList.contains('ui-sr-only'), plotRole: plot.getAttribute('role'), plotTab: plot.getAttribute('tabindex'),
        plotLabel: plot.getAttribute('aria-label'), svgRole: r.querySelector('.ui-chart__svg').getAttribute('role'),
        barChart: { bars: document.querySelector('[data-chart-bar]').querySelectorAll('.ui-chart__bar').length, legend: document.querySelector('[data-chart-bar]').querySelectorAll('.ui-chart__legend-item').length, type: document.querySelector('[data-chart-bar]').getAttribute('data-type') },
        lineChart: { lines: document.querySelector('[data-chart-line]').querySelectorAll('.ui-chart__line').length, legend: document.querySelector('[data-chart-line]').querySelectorAll('.ui-chart__legend-item').length, type: document.querySelector('[data-chart-line]').getAttribute('data-type') }
      };
    });
    const chOk0 = ch0.api && ch0.areas === 2 && ch0.lines === 2 && ch0.legend.join('|') === 'TVL|Стейкинг' && ch0.xlabels === 7 && ch0.ticks === 5
      && ch0.rows === 7 && ch0.cols.length === 3 && ch0.cols[1] === 'TVL' && ch0.cols[2] === 'Стейкинг' && ch0.caption === 'Ликвидность протокола'
      && ch0.sr && ch0.plotRole === 'group' && ch0.plotTab === '0' && /Ликвидность протокола/.test(ch0.plotLabel) && /стрелки/.test(ch0.plotLabel) && ch0.svgRole === 'img'
      && ch0.barChart.bars === 12 && ch0.barChart.legend === 2 && ch0.barChart.type === 'bar'
      && ch0.lineChart.lines === 3 && ch0.lineChart.legend === 3 && ch0.lineChart.type === 'line';
    if (!chOk0) fail('chart: инициализация → ' + JSON.stringify(ch0).slice(0, 1200));
    else ok('chart: area (2 серии, легенда, 7 подписей X, 5 делений Y, скрытая таблица с caption/scope), bar (12 столбцов), line (3 серии)');

    /* клавиатура и тултип */
    await page.evaluate(() => document.querySelector('[data-chart-main] .ui-chart__plot').focus());
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await sleep(120);
    const chKb = await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); const tip = r.querySelector('.ui-chart__tooltip'); return { hover: r.hasAttribute('data-hover'), open: tip.getAttribute('data-open'), text: tip.textContent, out: document.querySelector('[data-chart-out]').textContent, rows: tip.querySelectorAll('.ui-chart__tooltip-row').length }; });
    await page.keyboard.press('End');
    await sleep(100);
    const chEnd = await page.evaluate(() => ({ out: document.querySelector('[data-chart-out]').textContent }));
    await page.keyboard.press('Escape');
    await sleep(100);
    const chEsc = await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); return { hover: r.hasAttribute('data-hover'), open: r.querySelector('.ui-chart__tooltip').getAttribute('data-open') }; });
    const chPlot = await page.locator('[data-chart-main] .ui-chart__plot').boundingBox();
    await page.mouse.move(chPlot.x + chPlot.width * 0.55, chPlot.y + chPlot.height * 0.5);
    await sleep(140);
    const chPtr = await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); return { open: r.querySelector('.ui-chart__tooltip').getAttribute('data-open'), out: document.querySelector('[data-chart-out]').textContent }; });
    await page.mouse.move(10, 10);
    await sleep(120);
    if (!(chKb.hover && chKb.open === 'true' && chKb.rows === 2 && /TVL/.test(chKb.text) && /Стейкинг/.test(chKb.text) && chKb.out.includes('#1') && chKb.out.includes('Вт')
      && chEnd.out.includes('#6') && chEsc.hover === false && chEsc.open === 'false' && chPtr.open === 'true')) {
      fail('chart: тултип/клавиатура → ' + JSON.stringify({ chKb, chEnd, chEsc, chPtr }).slice(0, 800));
    } else ok('chart: тултип по ←/→/End, Esc скрывает, наведение мыши открывает тултип, событие ui:chart:point с index/label/values');

    /* setData: типы, серия, пустые данные, сброс */
    await page.click('[data-chart-type="bar"]');
    await sleep(250);
    const chBar = await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); return { bars: r.querySelectorAll('.ui-chart__bar').length, type: r.getAttribute('data-type'), pressed: [...document.querySelectorAll('[data-chart-type]')].map((b) => b.getAttribute('aria-pressed')) }; });
    await page.click('[data-chart-extra]');
    await sleep(250);
    const chExtra = await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); return { legend: r.querySelectorAll('.ui-chart__legend-item').length, bars: r.querySelectorAll('.ui-chart__bar').length }; });
    await page.click('[data-chart-empty]');
    await sleep(200);
    const chEmpty = await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); const e = r.querySelector('.ui-chart__empty'); return { empty: !e.hidden, text: e.textContent, svgHidden: r.querySelector('.ui-chart__svg').hidden, out: document.querySelector('[data-chart-out]').textContent }; });
    await page.click('[data-chart-reset]');
    await sleep(300);
    const chReset = await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); return { type: r.getAttribute('data-type'), lines: r.querySelectorAll('.ui-chart__line').length, bars: r.querySelectorAll('.ui-chart__bar').length, legend: r.querySelectorAll('.ui-chart__legend-item').length, areas: r.querySelectorAll('.ui-chart__area').length }; });
    if (!(chBar.bars === 14 && chBar.type === 'bar' && chBar.pressed.join(',') === 'false,true,false'
      && chExtra.legend === 3 && chExtra.bars === 21
      && chEmpty.empty && chEmpty.svgHidden && chEmpty.text === 'Нет данных для отображения' && chEmpty.out.includes('chart.noData')
      && chReset.type === 'area' && chReset.lines === 2 && chReset.bars === 0 && chReset.legend === 2 && chReset.areas === 2)) {
      fail('chart: setData → ' + JSON.stringify({ chBar, chExtra, chEmpty, chReset }));
    } else ok('chart: setData({ type:"bar" }) → 14 столбцов, +серия «Награды» → 21 столбец и 3 легенды, пустые данные → chart.noData, сброс → area');

    /* ResizeObserver: адаптация подписей X к ширине */
    const xlBefore = await page.evaluate(() => document.querySelector('[data-chart-main]').querySelectorAll('.ui-chart__xlabel').length);
    await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); r.dataset.prevWidth = r.style.width; r.style.width = '380px'; });
    await sleep(350);
    const xlAfter = await page.evaluate(() => document.querySelector('[data-chart-main]').querySelectorAll('.ui-chart__xlabel').length);
    await page.evaluate(() => { const r = document.querySelector('[data-chart-main]'); r.style.width = r.dataset.prevWidth || ''; });
    await sleep(300);
    if (!(xlBefore === 7 && xlAfter < xlBefore && xlAfter >= 3)) fail(`chart: ResizeObserver не адаптировал подписи X (${xlBefore} → ${xlAfter})`);
    else ok(`chart: ResizeObserver перерисовывает график по ширине (подписи X: ${xlBefore} → ${xlAfter} на 380px)`);

    /* ── MessageScroller ───────────────────────────────────────────── */
    await goto(page, '/showcase/#/message-scroller');
    await sleep(650);
    const ms0 = await page.evaluate(() => {
      const r = document.querySelector('[data-ms-main]');
      const vp = r.querySelector('.ui-message-scroller__viewport');
      const ct = r.querySelector('[data-scroller-content]');
      const api = UIKit.get(r, 'message-scroller');
      const j = r.querySelector('[data-scroller-jump]');
      return {
        api: !!api, following: api.following, at: r.getAttribute('data-at-bottom'), dist: vp.scrollHeight - vp.scrollTop - vp.clientHeight,
        jump: !!j, jumpHidden: j.hidden, jumpH: Math.round(j.getBoundingClientRect().height), jumpLabel: j.getAttribute('aria-label'),
        role: ct.getAttribute('role'), live: ct.getAttribute('aria-live'), vpTab: vp.getAttribute('tabindex'), vpLabel: ct.getAttribute('aria-label'),
        vpOverflow: getComputedStyle(vp).overflowY, code: r.querySelectorAll('.ui-code').length, trace: r.querySelectorAll('.ui-trace').length, att: r.querySelectorAll('.ui-attachment').length,
        msgs: ct.querySelectorAll('.ui-message').length, details: r.querySelectorAll('.ui-trace__detail').length
      };
    });
    const msOk0 = ms0.api && ms0.following && ms0.at === 'true' && ms0.dist <= 1 && ms0.jump && ms0.jumpHidden
      && ms0.role === 'log' && ms0.live === 'polite' && ms0.vpTab === '0' && !!ms0.vpLabel && ms0.vpOverflow === 'auto'
      && ms0.code === 1 && ms0.trace === 1 && ms0.att === 1 && ms0.msgs === 6 && ms0.details === 1;
    if (!msOk0) fail('message-scroller: инициализация → ' + JSON.stringify(ms0).slice(0, 1000));
    else ok('message-scroller: старт у низа (following, data-at-bottom, jump скрыт 44px), role=log/aria-live=polite, композиция Message+Trace+CodeBlock+Attachment');

    await page.click('[data-ms-top]');
    await sleep(200);
    const ms1 = await page.evaluate(() => { const r = document.querySelector('[data-ms-main]'); const vp = r.querySelector('.ui-message-scroller__viewport'); const api = UIKit.get(r, 'message-scroller'); const j = r.querySelector('[data-scroller-jump]'); return { top: vp.scrollTop, following: api.following, at: r.getAttribute('data-at-bottom'), jumpHidden: j.hidden, jumpH: Math.round(j.getBoundingClientRect().height), out: document.querySelector('[data-ms-out]').textContent }; });
    const topBefore = ms1.top;
    await page.evaluate(() => { const c = document.querySelector('[data-ms-main] [data-scroller-content]'); const d = document.createElement('article'); d.className = 'ui-message'; d.setAttribute('data-role', 'assistant'); d.innerHTML = '<span class="ui-message__avatar" aria-hidden="true">AI</span><div class="ui-message__main"><div class="ui-message__bubble"><div class="ui-message__text">Фоновое сообщение, пока пользователь читает выше</div></div></div>'; c.appendChild(d); });
    await sleep(280);
    const ms2 = await page.evaluate(() => { const r = document.querySelector('[data-ms-main]'); const vp = r.querySelector('.ui-message-scroller__viewport'); const api = UIKit.get(r, 'message-scroller'); const j = r.querySelector('[data-scroller-jump]'); return { top: vp.scrollTop, following: api.following, jumpHidden: j.hidden, hasNew: j.getAttribute('data-has-new'), out: document.querySelector('[data-ms-out]').textContent }; });
    if (!(ms1.top < 10 && ms1.following === false && ms1.at === 'false' && ms1.jumpHidden === false && ms1.jumpH >= 44 && ms1.out.includes('вверх')
      && Math.abs(ms2.top - topBefore) < 5 && ms2.following === false && ms2.jumpHidden === false && ms2.hasNew === 'true')) {
      fail('message-scroller: уход вверх + новое сообщение → ' + JSON.stringify({ ms1, ms2 }));
    } else ok('message-scroller: прокрутка вверх останавливает следование, новое сообщение не дёргает позицию и включает data-has-new на кнопке');

    await page.click('[data-ms-main] [data-scroller-jump]');
    await sleep(950);
    const ms3 = await page.evaluate(() => { const r = document.querySelector('[data-ms-main]'); const vp = r.querySelector('.ui-message-scroller__viewport'); const api = UIKit.get(r, 'message-scroller'); return { dist: vp.scrollHeight - vp.scrollTop - vp.clientHeight, following: api.following, at: r.getAttribute('data-at-bottom'), jumpHidden: r.querySelector('[data-scroller-jump]').hidden, out: document.querySelector('[data-ms-out]').textContent }; });
    const msCountBefore = await page.evaluate(() => document.querySelectorAll('[data-ms-main] .ui-message').length);
    await page.fill('[data-ms-input]', 'Проверка нового сообщения');
    await page.click('[data-ms-send]');
    await sleep(450);
    const ms4 = await page.evaluate(() => { const r = document.querySelector('[data-ms-main]'); const vp = r.querySelector('.ui-message-scroller__viewport'); const texts = [...r.querySelectorAll('.ui-message__text')]; return { count: r.querySelectorAll('.ui-message').length, last: texts[texts.length - 1].textContent, dist: vp.scrollHeight - vp.scrollTop - vp.clientHeight }; });
    const inputVal = await page.inputValue('[data-ms-input]');
    await page.click('[data-ms-reply]');
    await sleep(800);
    const ms5 = await page.evaluate(() => { const r = document.querySelector('[data-ms-main]'); const st = [...r.querySelectorAll('.ui-message[data-streaming]')]; return { streaming: st.length, len: st[0] ? st[0].querySelector('.ui-message__text').textContent.length : 0, typingVisible: st[0] ? getComputedStyle(st[0].querySelector('.ui-message__typing')).display !== 'none' : false }; });
    await sleep(2500);
    const ms6 = await page.evaluate(() => { const r = document.querySelector('[data-ms-main]'); const vp = r.querySelector('.ui-message-scroller__viewport'); const api = UIKit.get(r, 'message-scroller'); return { streaming: r.querySelectorAll('.ui-message[data-streaming]').length, dist: vp.scrollHeight - vp.scrollTop - vp.clientHeight, following: api.following, out: document.querySelector('[data-ms-out]').textContent }; });
    if (!(ms3.dist <= 1 && ms3.following && ms3.at === 'true' && ms3.jumpHidden === true && ms3.out.includes('возобновлено')
      && ms4.count === msCountBefore + 1 && ms4.last === 'Проверка нового сообщения' && ms4.dist <= 1 && inputVal === ''
      && ms5.streaming === 1 && ms5.len > 0 && ms5.typingVisible === false
      && ms6.streaming === 0 && ms6.dist <= 1 && ms6.following && ms6.out.includes('завершён'))) {
      fail('message-scroller: jump/отправка/стриминг → ' + JSON.stringify({ ms3, ms4, inputVal, ms5, ms6 }));
    } else ok('message-scroller: кнопка возвращает к низу и возобновляет следование, форма добавляет сообщение и скроллит, стриминг ответа удерживает ленту внизу');

    /* ── CodeBlock ─────────────────────────────────────────────────── */
    await goto(page, '/showcase/#/code-block');
    await sleep(320);
    const cb0 = await page.evaluate(() => {
      const r = document.querySelector('[data-code-main]');
      const api = UIKit.get(r, 'code-block');
      const gutter = r.querySelector('.ui-code__gutter');
      const noNum = document.querySelector('.ui-code[data-line-numbers="false"]');
      const long = [...document.querySelectorAll('.ui-code')].find((x) => !x.hasAttribute('data-language') && !x.hasAttribute('data-title'));
      const pre = long ? long.querySelector('.ui-code__pre') : null;
      return {
        api: !!api, head: !!r.querySelector('.ui-code__head'), lang: r.querySelector('.ui-code__lang').textContent, title: r.querySelector('.ui-code__title').textContent,
        gutterLines: gutter.textContent.split('\n').length, gutterHidden: gutter.hidden, gutterAria: gutter.getAttribute('aria-hidden'), gutterSel: getComputedStyle(gutter).userSelect,
        statusRole: r.querySelector('.ui-code__status').getAttribute('role'),
        copyText: r.querySelector('.ui-code__copy-text').textContent, copyLabel: r.querySelector('.ui-code__copy').getAttribute('aria-label'),
        code: api.code, codeLines: api.code.split('\n').length, hasDigitPrefix: /^1\s/.test(api.code),
        role: r.getAttribute('role'), label: r.getAttribute('aria-label'),
        noNum: noNum ? { hidden: noNum.querySelector('.ui-code__gutter').hidden, lang: noNum.querySelector('.ui-code__lang').textContent } : null,
        long: long ? { lang: long.querySelector('.ui-code__lang').textContent, scrollable: pre.scrollWidth > pre.clientWidth + 2, label: long.getAttribute('aria-label') } : null,
        pageOverflow: document.documentElement.scrollWidth > innerWidth + 1
      };
    });
    const cbOk0 = cb0.api && cb0.head && cb0.lang === 'JS' && cb0.title === 'Копирование и API' && cb0.gutterLines === 8 && !cb0.gutterHidden && cb0.gutterAria === 'true' && cb0.gutterSel === 'none'
      && cb0.statusRole === 'status' && cb0.copyText === 'Копировать' && cb0.codeLines === 8 && !cb0.hasDigitPrefix && cb0.role === 'group' && cb0.label === 'Копирование и API'
      && cb0.noNum && cb0.noNum.hidden === true && cb0.noNum.lang === 'HTML'
      && cb0.long && cb0.long.lang === 'Код' && cb0.long.scrollable && cb0.long.label === 'Код' && cb0.pageOverflow === false;
    if (!cbOk0) fail('code-block: инициализация → ' + JSON.stringify({ ...cb0, code: (cb0.code || '').slice(0, 60) }).slice(0, 1100));
    else ok('code-block: шапка (язык/заголовок), жёлоб 8 строк (aria-hidden, user-select:none), role=group, data-line-numbers="false", длинная строка скроллится внутри');

    await page.click('[data-code-main] .ui-code__copy');
    await sleep(320);
    const cb1 = await page.evaluate(() => { const r = document.querySelector('[data-code-main]'); return { copied: r.querySelector('.ui-code__copy').getAttribute('data-copied'), txt: r.querySelector('.ui-code__copy-text').textContent, status: r.querySelector('.ui-code__status').textContent, out: document.querySelector('[data-code-out]').textContent, codeLen: UIKit.get(r, 'code-block').code.length }; });
    const apiCopy = await page.evaluate(() => UIKit.get(document.querySelector('[data-code-main]'), 'code-block').copy());
    await sleep(1950);
    const cb2 = await page.evaluate(() => { const r = document.querySelector('[data-code-main]'); return { copied: r.querySelector('.ui-code__copy').getAttribute('data-copied'), txt: r.querySelector('.ui-code__copy-text').textContent, status: r.querySelector('.ui-code__status').textContent }; });
    /* ошибка копирования: clipboard отклонён и execCommand=false */
    await page.evaluate(() => {
      window.__origExec = document.execCommand;
      document.execCommand = () => false;
      try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true }); } catch (e) { /* noop */ }
    });
    await page.click('[data-code-main] .ui-code__copy');
    await sleep(350);
    const cb3 = await page.evaluate(() => { const r = document.querySelector('[data-code-main]'); return { copied: r.querySelector('.ui-code__copy').getAttribute('data-copied'), txt: r.querySelector('.ui-code__copy-text').textContent, status: r.querySelector('.ui-code__status').textContent, out: document.querySelector('[data-code-out]').textContent }; });
    if (!(cb1.copied === 'true' && cb1.txt === 'Скопировано' && cb1.status === 'Скопировано' && cb1.out.includes('ui:code-block:copy') && cb1.out.includes('8 строк') && apiCopy === true
      && cb2.copied === 'false' && cb2.txt === 'Копировать' && cb2.status === ''
      && cb3.copied === 'false' && cb3.txt === 'Копировать' && cb3.status === 'Не удалось скопировать' && cb3.out.includes('ui:code-block:error'))) {
      fail('code-block: копирование → ' + JSON.stringify({ cb1, apiCopy, cb2, cb3 }));
    } else ok('code-block: копирование по клику и через API copy(), «Скопировано» сбрасывается через ~1,8 с; при отказе clipboard/фолбэка — ui:code-block:error и текст ошибки');

    /* ── Message ───────────────────────────────────────────────────── */
    await goto(page, '/showcase/#/message');
    await sleep(320);
    const mg = await page.evaluate(() => {
      const cont = document.querySelector('.ui-message[data-continued]');
      const av = cont.querySelector('.ui-message__avatar');
      const streaming = document.querySelector('[data-msg-stream]');
      const text = streaming.querySelector('.ui-message__text');
      const plain = document.querySelector('.ui-message[data-variant="plain"] .ui-message__bubble');
      const bubble = document.querySelector('.ui-message[data-role="assistant"]:not([data-variant]) .ui-message__bubble');
      const emptyStream = [...document.querySelectorAll('.ui-message[data-streaming]')].find((m) => !m.querySelector('.ui-message__text').textContent.trim());
      return {
        msgs: document.querySelectorAll('.ui-message').length,
        roles: [...new Set([...document.querySelectorAll('.ui-message')].map((m) => m.getAttribute('data-role')))].sort().join(','),
        continued: document.querySelectorAll('.ui-message[data-continued]').length,
        avDisplay: getComputedStyle(av).display,
        headDisplay: getComputedStyle(cont.querySelector('.ui-message__head')).display,
        caret: getComputedStyle(text, '::after').content,
        typingEmpty: emptyStream ? getComputedStyle(emptyStream.querySelector('.ui-message__typing')).display : null,
        typingEmptyDots: emptyStream ? emptyStream.querySelectorAll('.ui-message__typing i').length : 0,
        typingInText: getComputedStyle(streaming.querySelector('.ui-message__typing')).display,
        plainShadow: getComputedStyle(plain).boxShadow, plainBg: getComputedStyle(plain).backgroundColor,
        bubbleShadow: getComputedStyle(bubble).boxShadow,
        groups: document.querySelectorAll('.ui-message-group').length,
        listItems: document.querySelectorAll('.ui-message__text ul li').length
      };
    });
    const mgOk = mg.msgs >= 8 && mg.roles === 'assistant,system,user' && mg.continued === 1 && mg.avDisplay === 'none' && mg.headDisplay === 'none'
      && mg.caret !== 'none' && mg.caret !== 'normal' && mg.typingEmpty === 'inline-flex' && mg.typingEmptyDots === 3 && mg.typingInText === 'none'
      && mg.plainShadow === 'none' && (mg.plainBg === 'rgba(0, 0, 0, 0)' || mg.plainBg === 'transparent') && mg.bubbleShadow !== 'none' && mg.groups >= 2 && mg.listItems === 3;
    if (!mgOk) fail('message: роли/варианты/стриминг → ' + JSON.stringify(mg).slice(0, 1000));
    else ok('message: роли assistant/user/system, data-continued скрывает аватар и шапку, plain без пузыря, data-streaming — курсор и три точки набора');

    await page.click('[data-msg-stream-toggle]');
    await sleep(120);
    const mgT1 = await page.evaluate(() => ({ streaming: document.querySelector('[data-msg-stream]').hasAttribute('data-streaming'), btn: document.querySelector('[data-msg-stream-toggle]').textContent, out: document.querySelector('[data-msg-out]').textContent }));
    await page.click('[data-msg-stream-toggle]');
    await sleep(100);
    const mgT2 = await page.evaluate(() => document.querySelector('[data-msg-stream]').hasAttribute('data-streaming'));
    if (!(mgT1.streaming === false && mgT1.out.includes('снят') && mgT2 === true)) fail('message: переключатель стриминга → ' + JSON.stringify({ mgT1, mgT2 }));
    else ok('message: интерактивный пример переключает data-streaming (курсор и точки набора скрываются/возвращаются)');

    /* ── Attachment ────────────────────────────────────────────────── */
    await goto(page, '/showcase/#/attachment');
    await sleep(300);
    const at = await page.evaluate(() => {
      const all = [...document.querySelectorAll('.ui-attachment')];
      const up = all.filter((x) => x.getAttribute('data-state') === 'uploading');
      const firstUp = up[0];
      const prog = firstUp.querySelector('.ui-attachment__progress');
      const bar = firstUp.querySelector('.ui-attachment__progress-bar');
      const err = all.find((x) => x.getAttribute('data-state') === 'error');
      const ready = all.find((x) => !x.hasAttribute('data-state'));
      const out = document.querySelector('[data-att-out]');
      const before = out ? out.textContent : '';
      const rm = ready ? ready.querySelector('.ui-attachment__remove') : null;
      if (rm) rm.click();
      return {
        total: all.length, uploading: up.length, error: all.filter((x) => x.getAttribute('data-state') === 'error').length, sm: all.filter((x) => x.getAttribute('data-size') === 'sm').length,
        ratio: Math.round(bar.getBoundingClientRect().width / prog.getBoundingClientRect().width * 100),
        progRole: prog.getAttribute('role'), progNow: prog.getAttribute('aria-valuenow'),
        errNameColor: err ? getComputedStyle(err.querySelector('.ui-attachment__name')).color : '',
        errStatus: err ? err.querySelector('.ui-attachment__status').textContent : '',
        readyRemove: rm ? rm.getAttribute('aria-label') : '', outBefore: before, outAfter: out ? out.textContent : '',
        readOnlyRemoveHidden: all[3] && all[3].querySelector('.ui-attachment__remove') ? all[3].querySelector('.ui-attachment__remove').hidden : null
      };
    });
    const atOk = at.total === 9 && at.uploading === 3 && at.error === 1 && at.sm === 2 && (at.ratio >= 60 && at.ratio <= 68) && at.progRole === 'progressbar' && at.progNow === '64'
      && at.errStatus.includes('Не удалось загрузить') && at.readyRemove.includes('report-q4.pdf') && at.outAfter.includes('report-q4.pdf') && at.readOnlyRemoveHidden === true;
    if (!atOk) fail('attachment: состояния → ' + JSON.stringify(at));
    else ok('attachment: 9 карточек (ready/uploading/error, sm), полоса прогресса 64% (role=progressbar), ошибка красная, кнопка удаления срабатывает и скрывается атрибутом hidden');

    /* ── Trace ─────────────────────────────────────────────────────── */
    await goto(page, '/showcase/#/trace');
    await sleep(300);
    const tr0 = await page.evaluate(() => {
      const main = document.querySelector('[data-trace-main]');
      const err = document.querySelector('[data-trace-err]');
      const stepStatuses = [...new Set([...document.querySelectorAll('.ui-trace__step')].map((s) => s.getAttribute('data-status')))].sort().join(',');
      return {
        traces: document.querySelectorAll('.ui-trace').length, stepStatuses, mainOpen: main.open, errOpen: err.open,
        markers: document.querySelectorAll('.ui-trace__step .ui-trace__marker').length,
        tools: document.querySelectorAll('.ui-trace__tool').length,
        detailCount: document.querySelectorAll('.ui-trace__detail').length,
        detailOpen: main.querySelector('details.ui-trace__detail').open,
        summaryMinH: Math.round(main.querySelector('.ui-trace__summary').getBoundingClientRect().height),
        chevOpen: getComputedStyle(main.querySelector('.ui-trace__chevron')).transform,
        chevClosed: getComputedStyle(err.querySelector('.ui-trace__chevron')).transform
      };
    });
    await page.click('[data-trace-toggle-err]');
    await sleep(120);
    const tr1 = await page.evaluate(() => ({ open: document.querySelector('[data-trace-err]').open, out: document.querySelector('[data-trace-out]').textContent }));
    await page.click('[data-trace-main] details.ui-trace__detail > summary');
    await sleep(120);
    const tr2 = await page.evaluate(() => ({ detailOpen: document.querySelector('[data-trace-main] details.ui-trace__detail').open }));
    await page.click('[data-trace-main] .ui-trace__summary');
    await sleep(160);
    const tr3 = await page.evaluate(() => ({ open: document.querySelector('[data-trace-main]').open, out: document.querySelector('[data-trace-out]').textContent }));
    await page.click('[data-trace-cycle]');
    await sleep(100);
    const tr4 = await page.evaluate(() => document.querySelector('[data-trace-cycle-step]').getAttribute('data-status'));
    await page.click('[data-trace-cycle]');
    await sleep(100);
    const tr5 = await page.evaluate(() => ({ st: document.querySelector('[data-trace-cycle-step]').getAttribute('data-status'), out: document.querySelector('[data-trace-out]').textContent }));
    const trOk = tr0.traces === 3 && tr0.stepStatuses === 'done,error,pending,running' && tr0.mainOpen && !tr0.errOpen && tr0.markers === 7 && tr0.tools >= 5 && tr0.detailCount === 2 && !tr0.detailOpen
      && tr0.summaryMinH >= 48 && tr0.chevOpen !== tr0.chevClosed && tr1.open === true && tr1.out.includes('open: true') && tr2.detailOpen === true && tr3.open === false && tr3.out.includes('open: false')
      && tr4 === 'done' && tr5.st === 'error' && tr5.out.includes('data-status="error"');
    if (!trOk) fail('trace: состояния/details → ' + JSON.stringify({ tr0, tr1, tr2, tr3, tr4, tr5 }).slice(0, 1100));
    else ok('trace: 3 трейса, все 4 статуса шагов, summary ≥48px, open-состояние и шеврон, вложенный details раскрывается, переключение data-status (running → done → error)');

    if (errors.length) fail('волна 7 (desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 7 (desktop): консоль чистая');
    await context.close();
  }
}
