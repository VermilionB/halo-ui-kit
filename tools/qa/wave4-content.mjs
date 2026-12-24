/* ui-kit · qa · Волна 4: контент */
export const name = 'wave4-content';
export const weight = 152;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ Волна 4 — контент (Card, Stat, Steps, Table, EmptyState, Accordion) ══ */
  log('▸ Волна 4 — контент (Card, Stat, Steps, Table, EmptyState, Accordion)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    const c4 = ['card', 'accordion', 'table', 'stat', 'steps', 'empty-state'];
    let clean = 0;
    for (const id of c4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(450);
      const has = await page.evaluate(() => !!document.querySelector('.sc-sec'));
      const o = await noOverflow(page);
      if (has && !o.overflow) clean++; else fail(`волна 4 «${id}»: демо не отрисовано или переполнение`);
    }
    ok(`волна 4 (контент): ${clean}/${c4.length} страниц открылись без переполнения`);

    /* Card */
    await goto(page, '/showcase/#/card');
    await sleep(500);
    const cd = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.ui-card')];
      const glass = document.querySelector('.ui-card[data-variant="glass"]');
      const grad = document.querySelector('.ui-card[data-variant="gradient"]');
      const inter = document.querySelector('.ui-card[data-interactive]');
      const media = document.querySelector('.ui-card__media');
      const mCard = media.closest('.ui-card');
      const ar = mCard.getBoundingClientRect(), mr = media.getBoundingClientRect();
      return { n: cards.length, glassBf: getComputedStyle(glass).backdropFilter, gradBorder: getComputedStyle(grad).borderTopWidth, interTag: inter && inter.tagName, interHref: inter && inter.getAttribute('href'), media: document.querySelectorAll('.ui-card__media').length, mediaInside: mr.left >= ar.left - 0.5 && mr.right <= ar.right + 0.5 && mr.top >= ar.top - 0.5 && mr.bottom <= ar.bottom + 0.5 };
    });
    if (cd.n < 5 || !/blur/.test(cd.glassBf) || cd.gradBorder !== '1px' || cd.interTag !== 'A' || !cd.interHref || cd.media < 1 || !cd.mediaInside) fail('card: ' + JSON.stringify(cd));
    else ok('card: solid/glass/gradient (blur + рамка 1px), медиа внутри границ карточки, интерактивная карточка-ссылка');

    /* Stat */
    await goto(page, '/showcase/#/stat');
    await sleep(1500);
    const st = await page.evaluate(() => {
      const odo = document.querySelector('.ui-stat [data-ui-odometer]');
      return { stats: document.querySelectorAll('.ui-stat').length, odometer: odo ? Math.round(UIKit.get(odo, 'odometer').value) : -1, sr: odo ? odo.querySelector('.ui-odometer__sr').textContent.replace(/[\u00a0\u202f]/g, ' ') : '', spark: document.querySelector('.ui-stat__spark') ? getComputedStyle(document.querySelector('.ui-stat__spark')).display : 'none', downs: document.querySelectorAll('.ui-stat__delta[data-trend="down"]').length, small: document.querySelectorAll('.ui-stat[data-size="sm"]').length };
    });
    if (st.stats < 5 || st.odometer !== 4820316 || st.sr.trim() !== '$4 820 316' || st.spark !== 'block' || st.downs < 1 || st.small < 2) fail('stat: ' + JSON.stringify(st));
    else ok('stat: 5 карточек, Odometer в значении (4 820 316), дельта up/down, спарклайн, компактный размер');

    /* Steps */
    await goto(page, '/showcase/#/steps');
    await sleep(500);
    const sp = await page.evaluate(() => {
      const s = document.querySelector('[data-steps-h]');
      return { dir: getComputedStyle(s).flexDirection, items: s.querySelectorAll('.ui-steps__item').length, doneBg: getComputedStyle(s.querySelector('[data-state="done"] .ui-steps__marker')).backgroundColor, activeShadow: getComputedStyle(s.querySelector('[data-state="active"] .ui-steps__marker')).boxShadow, timeline: getComputedStyle(document.querySelector('.ui-steps--vertical')).flexDirection, error: document.querySelectorAll('.ui-steps--vertical [data-state="error"]').length };
    });
    await shot(page, 'w4b-steps');
    if (sp.dir !== 'row' || sp.items !== 4 || sp.doneBg === 'rgba(0, 0, 0, 0)' || sp.activeShadow === 'none' || sp.timeline !== 'column' || sp.error !== 1) fail('steps: ' + JSON.stringify(sp));
    else ok('steps: горизонтальные 4 шага (done/active), вертикальный таймлайн с error-состоянием');

    /* EmptyState */
    await goto(page, '/showcase/#/empty-state');
    await sleep(450);
    const es = await page.evaluate(() => ({ n: document.querySelectorAll('.ui-empty').length, small: document.querySelectorAll('.ui-empty[data-size="sm"]').length, actions: document.querySelectorAll('.ui-empty__actions .ui-btn').length, iconBg: getComputedStyle(document.querySelector('.ui-empty__icon')).backgroundColor }));
    if (es.n !== 3 || es.small !== 2 || es.actions < 2 || es.iconBg === 'rgba(0, 0, 0, 0)') fail('empty-state: ' + JSON.stringify(es));
    else ok('empty-state: базовый + 2 компактных, действия и акцентная иконка');

    /* Accordion */
    await goto(page, '/showcase/#/accordion');
    await sleep(500);
    const ac0 = await page.evaluate(() => {
      const root = document.querySelector('[data-acc-main]');
      const items = [...root.querySelectorAll('.ui-accordion__item')];
      return { open: items.map((i) => i.classList.contains('is-open')), h: items.map((i) => Math.round(i.querySelector('.ui-accordion__panel').getBoundingClientRect().height)), expanded: items.map((i) => i.querySelector('.ui-accordion__trigger').getAttribute('aria-expanded')), icons: root.querySelectorAll('.ui-accordion__icon').length, regions: root.querySelectorAll('[role="region"]').length };
    });
    await page.locator('[data-acc-main] .ui-accordion__trigger').nth(1).click();
    await sleep(430);
    const ac1 = await page.evaluate(() => {
      const root = document.querySelector('[data-acc-main]');
      const items = [...root.querySelectorAll('.ui-accordion__item')];
      return { open: items.map((i) => i.classList.contains('is-open')), h: items.map((i) => Math.round(i.querySelector('.ui-accordion__panel').getBoundingClientRect().height)), out: document.querySelector('[data-acc-out]').textContent, api: UIKit.get(root, 'accordion').openIndexes };
    });
    await page.locator('[data-acc-main] .ui-accordion__trigger').nth(1).focus();
    await page.keyboard.press('ArrowDown');
    const acFocus = await page.evaluate(() => document.activeElement.textContent.trim().slice(0, 26));
    await page.keyboard.press('Enter');
    await sleep(430);
    const ac2 = await page.evaluate(() => UIKit.get(document.querySelector('[data-acc-main]'), 'accordion').openIndexes);
    await page.locator('[data-acc-act="open"]').click();
    await sleep(430);
    const ac3 = await page.evaluate(() => { const root = document.querySelector('[data-acc-main]'); const items = [...root.querySelectorAll('.ui-accordion__item')]; return { idxs: UIKit.get(root, 'accordion').openIndexes, h2: Math.round(items[2].querySelector('.ui-accordion__panel').getBoundingClientRect().height) }; });
    await shot(page, 'w4b-accordion');
    /* multiple: открываем два раздела подряд */
    const multiRoot = page.locator('.ui-accordion[data-multiple="true"]');
    await multiRoot.locator('.ui-accordion__trigger').nth(0).click();
    await sleep(380);
    await multiRoot.locator('.ui-accordion__trigger').nth(1).click();
    await sleep(430);
    const acm = await page.evaluate(() => { const r = document.querySelector('.ui-accordion[data-multiple="true"]'); return UIKit.get(r, 'accordion').openIndexes; });
    if (JSON.stringify(ac0.open) !== '[true,false,false,false]' || ac0.h[0] <= 0 || ac0.h[1] !== 0 || ac0.expanded.join() !== 'true,false,false,false' || ac0.icons !== 4 || ac0.regions !== 4 || JSON.stringify(ac1.open) !== '[false,true,false,false]' || ac1.h[0] !== 0 || ac1.h[1] <= 0 || !/"openIndexes":\[1\]/.test(ac1.out) || JSON.stringify(ac1.api) !== '[1]' || !/период разблокир/.test(acFocus) || JSON.stringify(ac2) !== '[2]' || JSON.stringify(ac3.idxs) !== '[2]' || ac3.h2 <= 0 || JSON.stringify(acm) !== '[0,1]') fail('accordion: ' + JSON.stringify({ ac0, ac1, acFocus, ac2, ac3, acm }));
    else ok('accordion: один открытый раздел (0 → 1 → 2), высоты 0↔контент, событие/API, ↑/↓ и Enter, data-multiple открывает несколько');

    /* Table (desktop) */
    await goto(page, '/showcase/#/table');
    await sleep(500);
    const td0 = await page.evaluate(() => {
      const wrap = document.querySelector('[data-table-stack]');
      return { display: getComputedStyle(wrap.querySelector('table')).display, rows: wrap.querySelectorAll('tbody tr').length, numAlign: getComputedStyle(wrap.querySelector('td.ui-table__num')).textAlign, caption: !!document.querySelector('.ui-table__caption') };
    });
    await shot(page, 'w4b-table');
    if (td0.display !== 'table' || td0.rows !== 4 || !/^(right|end)$/.test(td0.numAlign) || !td0.caption) fail('table (1440): ' + JSON.stringify(td0));
    else ok('table: 4 строки, табличная раскладка, числовая колонка вправо, caption');

    if (errors.length) fail('волна 4 (контент, desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4 (контент): консоль чистая');
    await context.close();
  }

  /* Волна 4, контент — мобильный 390 */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    const c4 = ['card', 'accordion', 'table', 'stat', 'steps', 'empty-state'];
    let clean = 0;
    for (const id of c4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(380);
      const o = await noOverflow(page);
      if (!o.overflow) clean++; else fail(`волна 4 «${id}» 390: горизонтальный скролл (${o.sw} > ${o.iw})`);
    }
    ok(`волна 4, контент (390): ${clean}/${c4.length} страниц без горизонтального скролла`);
    await goto(page, '/showcase/#/table');
    await sleep(500);
    const tb = await page.evaluate(() => {
      const wrap = document.querySelector('[data-table-stack]');
      const row = wrap.querySelector('tbody tr');
      const td = wrap.querySelector('tbody td');
      const sw = document.querySelectorAll('.ui-table-wrap')[1];
      return { rowDisplay: getComputedStyle(row).display, rowDir: getComputedStyle(row).flexDirection, tdDisplay: getComputedStyle(td).display, label: getComputedStyle(td, '::before').content, theadPos: getComputedStyle(wrap.querySelector('thead')).position, scroll: { cw: sw.clientWidth, sw: sw.scrollWidth }, pageOw: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    await shot(page, 'w4b-table-390');
    if (tb.rowDisplay !== 'flex' || tb.rowDir !== 'column' || tb.tdDisplay !== 'flex' || tb.label !== '"Пул"' || tb.theadPos !== 'absolute' || !(tb.scroll.sw > tb.scroll.cw) || tb.pageOw) fail('table 390: ' + JSON.stringify(tb));
    else ok('table 390: stack-режим — строки-карточки с подписями data-label; scroll-режим прокручивается внутри обёртки');
    await goto(page, '/showcase/#/steps');
    await sleep(450);
    const sp = await page.evaluate(() => ({ dir: getComputedStyle(document.querySelector('[data-steps-h]')).flexDirection }));
    await shot(page, 'w4b-steps-390');
    if (sp.dir !== 'column') fail('steps 390: горизонтальные шаги не перестроились в колонку (' + sp.dir + ')');
    else ok('steps 390: горизонтальные шаги автоматически стали вертикальными');
    await goto(page, '/showcase/#/accordion');
    await sleep(500);
    await page.locator('[data-acc-main] .ui-accordion__trigger').nth(2).click();
    await sleep(430);
    const acm = await page.evaluate(() => { const r = document.querySelector('[data-acc-main]'); const it = r.querySelectorAll('.ui-accordion__item')[2]; return { idxs: UIKit.get(r, 'accordion').openIndexes, h: Math.round(it.querySelector('.ui-accordion__panel').getBoundingClientRect().height), ow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await shot(page, 'w4b-accordion-390');
    if (JSON.stringify(acm.idxs) !== '[2]' || acm.h <= 0 || acm.ow) fail('accordion 390: ' + JSON.stringify(acm));
    else ok('accordion 390: раскрытие третьего раздела работает, переполнения нет');
    if (errors.length) fail('волна 4 (контент, 390): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4, контент (390): консоль чистая');
    await context.close();
  }
}
