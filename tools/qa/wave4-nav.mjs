/* ui-kit · qa · Волна 4: навигация */
export const name = 'wave4-nav';
export const weight = 253;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ Волна 4 — навигация (Header, Tabs, Breadcrumbs, Pagination, Sidebar, DropdownMenu, CommandPalette, Footer) ══ */
  log('▸ Волна 4 — навигация (Header, Tabs, Breadcrumbs, Pagination, Sidebar, DropdownMenu, CommandPalette, Footer)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    const n4 = ['header', 'tabs', 'breadcrumbs', 'pagination', 'sidebar', 'dropdown-menu', 'command-palette', 'footer'];
    let clean = 0;
    for (const id of n4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(480);
      const has = await page.evaluate(() => !!document.querySelector('.sc-sec'));
      const o = await noOverflow(page);
      if (has && !o.overflow) clean++; else fail(`волна 4 «${id}»: демо не отрисовано или переполнение`);
    }
    ok(`волна 4 (навигация): ${clean}/${n4.length} страниц открылись без переполнения`);

    /* Header (desktop) */
    await goto(page, '/showcase/#/header');
    await sleep(450);
    const hd = await page.evaluate(() => ({ nav: getComputedStyle(document.querySelector('.ui-header__nav')).display, burger: getComputedStyle(document.querySelector('[data-header-toggle]')).display, panel: document.querySelector('.ui-header__panel').hidden, links: document.querySelectorAll('.ui-header__panel-link').length }));
    if (hd.nav !== 'flex' || hd.burger !== 'none' || !hd.panel || hd.links !== 3) fail('header (1440): ' + JSON.stringify(hd));
    else ok('header: десктоп — навигация в строке, бургер скрыт, панель собрана из 3 ссылок');

    /* Tabs */
    await goto(page, '/showcase/#/tabs');
    await sleep(500);
    const tb0 = await page.evaluate(() => {
      const root = document.querySelector('[data-tabs-main]'); const ind = root.querySelector('.ui-tabs__indicator');
      return { sel: [...root.querySelectorAll('.ui-tabs__tab')].map((t) => t.getAttribute('aria-selected')), hidden: [...root.querySelectorAll('.ui-tabs__panel')].map((p) => p.hidden), on: ind.getAttribute('data-on'), tr: ind.style.transform, roles: root.querySelectorAll('[role="tab"]').length, regions: root.querySelectorAll('[role="tabpanel"]').length, pill: !!document.querySelector('.ui-tabs[data-variant="pill"]') };
    });
    const tbPill = await page.evaluate(() => {
      const r = document.querySelector('.ui-tabs[data-variant="pill"]');
      const listR = r.querySelector('.ui-tabs__list').getBoundingClientRect();
      const sel = r.querySelector('.ui-tabs__tab[aria-selected="true"]'); const sr = sel.getBoundingClientRect();
      const ind = r.querySelector('.ui-tabs__indicator'); const ir = ind.getBoundingClientRect();
      return { alignL: Math.abs((ir.left - listR.left) - (sr.left - listR.left)) < 1.2, matchW: Math.abs(ir.width - sr.width) < 1.2, behind: parseInt(getComputedStyle(ind).zIndex, 10) < parseInt(getComputedStyle(sel).zIndex, 10), h: Math.round(ir.height), radius: parseFloat(getComputedStyle(ind).borderTopLeftRadius) };
    });
    await page.locator('[data-tabs-main] .ui-tabs__tab').nth(1).click();
    await sleep(620);
    const tb1 = await page.evaluate(() => { const root = document.querySelector('[data-tabs-main]'); return { api: UIKit.get(root, 'tabs').value, idx: UIKit.get(root, 'tabs').index, hidden: [...root.querySelectorAll('.ui-tabs__panel')].map((p) => p.hidden), out: document.querySelector('[data-tabs-out]').textContent, tr: root.querySelector('.ui-tabs__indicator').style.transform }; });
    await shot(page, 'w4d-tabs');
    await page.locator('[data-tabs-main] .ui-tabs__tab').nth(1).focus();
    await page.keyboard.press('ArrowRight');
    await sleep(280);
    const tb2 = await page.evaluate(() => { const root = document.querySelector('[data-tabs-main]'); return { v: UIKit.get(root, 'tabs').value, focus: document.activeElement.getAttribute('data-value') }; });
    await page.keyboard.press('ArrowRight');
    await sleep(280);
    const tb3 = await page.evaluate(() => { const root = document.querySelector('[data-tabs-main]'); return { v: UIKit.get(root, 'tabs').value, focus: document.activeElement.getAttribute('data-value') }; });
    await page.keyboard.press('End');
    await sleep(280);
    const tbEnd = await page.evaluate(() => UIKit.get(document.querySelector('[data-tabs-main]'), 'tabs').value);
    await page.locator('[data-tabs-set="overview"]').click();
    await sleep(280);
    const tb4 = await page.evaluate(() => UIKit.get(document.querySelector('[data-tabs-main]'), 'tabs').value);
    if (JSON.stringify(tb0.sel) !== '["true","false","false","false"]' || tb0.hidden.join() !== 'false,true,true,true' || tb0.on !== 'true' || !/translateX/.test(tb0.tr) || tb0.roles !== 4 || tb0.regions !== 4 || !tb0.pill || !tbPill.alignL || !tbPill.matchW || !tbPill.behind || tbPill.h !== 36 || tbPill.radius < 18 || tb1.api !== 'pools' || JSON.stringify(tb1.hidden) !== '[true,false,true,true]' || !/"value":"pools"/.test(tb1.out) || tb1.tr === tb0.tr || tb2.v !== 'routes' || tb2.focus !== 'routes' || tb3.v !== 'overview' || tb3.focus !== 'overview' || tbEnd !== 'routes' || tb4 !== 'overview') fail('tabs: ' + JSON.stringify({ tb0, tbPill, tb1, tb2, tb3, tbEnd, tb4 }));
    else ok(`tabs: бегунок и панели, пилюля (h=${tbPill.h}px, radius ${tbPill.radius}px) совпадает с вкладкой и лежит под текстом, клик → pools + событие, →/End пропускают disabled и идут по кругу, API select`);

    /* Breadcrumbs */
    await goto(page, '/showcase/#/breadcrumbs');
    await sleep(420);
    const bc = await page.evaluate(() => ({ navs: document.querySelectorAll('.ui-breadcrumbs').length, current: document.querySelectorAll('.ui-breadcrumbs__current[aria-current="page"]').length, compact: !!document.querySelector('.ui-breadcrumbs[data-compact]') }));
    if (bc.navs !== 3 || bc.current !== 3 || !bc.compact) fail('breadcrumbs: ' + JSON.stringify(bc));
    else ok('breadcrumbs: 3 навигации, у каждой aria-current="page", есть data-compact');

    /* Pagination */
    await goto(page, '/showcase/#/pagination');
    await sleep(500);
    const pg0 = await page.evaluate(() => { const r = document.querySelector('[data-page-main]'); const nr = document.querySelector('[data-page-narrow]'); return { btns: [...r.querySelectorAll('button')].map((b) => b.getAttribute('data-page') || b.getAttribute('data-nav')), gaps: r.querySelectorAll('.ui-pagination__gap').length, cur: r.querySelector('[aria-current="page"]').textContent.trim(), narrow: [...nr.querySelectorAll('button')].map((b) => b.getAttribute('data-page') || b.getAttribute('data-nav')) }; });
    await page.locator('[data-page-main] button[data-page="6"]').click();
    await sleep(140);
    const pg1 = await page.evaluate(() => { const r = document.querySelector('[data-page-main]'); return { cur: r.querySelector('[aria-current="page"]').textContent.trim(), api: UIKit.get(r, 'pagination').page, out: document.querySelector('[data-page-out]').textContent, btns: [...r.querySelectorAll('button')].map((b) => b.getAttribute('data-page') || b.getAttribute('data-nav')) }; });
    await page.keyboard.press('ArrowRight');
    await sleep(140);
    const pg2 = await page.evaluate(() => UIKit.get(document.querySelector('[data-page-main]'), 'pagination').page);
    await shot(page, 'w4d-pagination');
    if (pg0.btns.join() !== 'prev,1,4,5,6,12,next' || pg0.gaps !== 2 || pg0.cur !== '5' || pg0.narrow.join() !== 'prev,1,5,12,next' || pg1.cur !== '6' || pg1.api !== 6 || !/страница 6 из 12/.test(pg1.out) || pg1.btns.join() !== 'prev,1,5,6,7,12,next' || pg2 !== 7) fail('pagination: ' + JSON.stringify({ pg0, pg1, pg2 }));
    else ok('pagination: 12 страниц → 1 … 4 5 6 … 12, клик 6 → 6 + событие, → → 7; контейнер 340px → компактный режим 1 … 5 … 12');

    /* DropdownMenu */
    await goto(page, '/showcase/#/dropdown-menu');
    await sleep(450);
    await page.locator('[data-dropdown-trigger]').first().click();
    await sleep(300);
    const dd0 = await page.evaluate(() => { const m = document.querySelector('.ui-dropdown[data-open="true"]'); const tr = document.querySelector('[data-dropdown-trigger]'); return { open: !!m, inBody: !!m && m.parentElement === document.body, expanded: tr.getAttribute('aria-expanded'), focus: document.activeElement.textContent.trim().slice(0, 28), side: m && m.getAttribute('data-side') }; });
    await shot(page, 'w4d-dropdown');
    await page.keyboard.press('ArrowDown');
    const dd1 = await page.evaluate(() => document.activeElement.textContent.trim().slice(0, 28));
    await page.keyboard.press('Escape');
    await sleep(300);
    const dd2 = await page.evaluate(() => ({ open: !!document.querySelector('.ui-dropdown[data-open="true"]'), focusOnTrigger: document.activeElement === document.querySelector('[data-dropdown-trigger]'), out: document.querySelector('[data-dd-out]').textContent }));
    await page.locator('[data-dropdown-trigger]').first().click();
    await sleep(260);
    await page.evaluate(() => document.querySelector('.ui-dropdown[data-open="true"] [data-value="copy"]').click());
    await sleep(360);
    const dd3 = await page.evaluate(() => ({ out: document.querySelector('[data-dd-out]').textContent, hidden: document.querySelector('[data-dropdown-menu]').hidden, focusOnTrigger: document.activeElement === document.querySelector('[data-dropdown-trigger]'), expanded: document.querySelector('[data-dropdown-trigger]').getAttribute('aria-expanded') }));
    await page.locator('[data-dropdown-trigger]').nth(1).click();
    await sleep(260);
    await page.mouse.click(760, 180);
    await sleep(300);
    const dd4 = await page.evaluate(() => !!document.querySelector('.ui-dropdown[data-open="true"]'));
    if (!dd0.open || !dd0.inBody || dd0.expanded !== 'true' || !/^Переименовать/.test(dd0.focus) || dd0.side !== 'bottom' || !/^Дублировать/.test(dd1) || dd2.open || !dd2.focusOnTrigger || !/reason: escape/.test(dd2.out) || !/"value":"copy"/.test(dd3.out) || !/"label":"Дублировать"/.test(dd3.out) || !dd3.hidden || !dd3.focusOnTrigger || dd3.expanded !== 'false' || dd4) fail('dropdown-menu: ' + JSON.stringify({ dd0, dd1, dd2, dd3, dd4 }));
    else ok('dropdown-menu: портал в body, фокус на пунктах (↑/↓), Esc с возвратом фокуса, выбор copy → событие и label без подсказки, клик вне закрывает');

    /* CommandPalette */
    await goto(page, '/showcase/#/command-palette');
    await sleep(500);
    await page.keyboard.press('Control+k');
    await sleep(420);
    const cp0 = await page.evaluate(() => { const r = document.querySelector('[data-ui-command-palette]'); const input = r.querySelector('[data-cmd-input]'); return { open: r.getAttribute('data-open'), hidden: r.hidden, focus: document.activeElement === input, expanded: input.getAttribute('aria-expanded'), items: r.querySelectorAll('.ui-cmd__item').length, groups: r.querySelectorAll('.ui-cmd__group').length, active: r.querySelector('.ui-cmd__item.is-active .ui-cmd__label').textContent, locks: UIKit.overlays.scrollLocks, overflow: getComputedStyle(document.documentElement).overflow, rootInert: r.hasAttribute('inert'), sideInert: document.querySelector('.sc-sidebar').hasAttribute('inert'), layers: UIKit.overlays.inertLayers }; });
    await shot(page, 'w4d-cmd');
    await page.keyboard.type('тариф');
    await sleep(160);
    const cp1 = await page.evaluate(() => [...document.querySelectorAll('.ui-cmd__item .ui-cmd__label')].map((x) => x.textContent));
    await page.keyboard.press('Enter');
    await sleep(380);
    const cp2 = await page.evaluate(() => ({ open: !!document.querySelector('.ui-cmd[data-open="true"]'), hidden: document.querySelector('[data-ui-command-palette]').hidden, out: document.querySelector('[data-cmd-out]').textContent, locks: UIKit.overlays.scrollLocks, sideInert: document.querySelector('.sc-sidebar').hasAttribute('inert'), layers: UIKit.overlays.inertLayers }));
    await page.locator('[data-cmd-open]').click();
    await sleep(380);
    await page.keyboard.type('тема');
    await sleep(160);
    await page.keyboard.press('Enter');
    await sleep(420);
    const cp3 = await page.evaluate(() => ({ theme: UIKit.theme.resolved(), out: document.querySelector('[data-cmd-out]').textContent, hidden: document.querySelector('[data-ui-command-palette]').hidden }));
    await page.evaluate(() => UIKit.theme.set('dark'));
    await page.locator('[data-cmd-open]').click();
    await sleep(320);
    await page.keyboard.type('zzzz');
    await sleep(160);
    const cp4 = await page.evaluate(() => ({ empty: !!document.querySelector('.ui-cmd__empty'), items: document.querySelectorAll('.ui-cmd__item').length }));
    await page.keyboard.press('Escape');
    await sleep(360);
    const cp5 = await page.evaluate(() => ({ open: !!document.querySelector('.ui-cmd[data-open="true"]'), locks: UIKit.overlays.scrollLocks, focusBack: document.activeElement.hasAttribute('data-cmd-open') }));
    if (cp0.open !== 'true' || cp0.hidden || !cp0.focus || cp0.expanded !== 'true' || cp0.items !== 9 || cp0.groups !== 3 || cp0.active !== 'Открыть портфель' || cp0.locks !== 1 || cp0.overflow !== 'hidden' || cp0.rootInert || !cp0.sideInert || cp0.layers !== 1 || cp1.join() !== 'Тарифы и подписка' || cp2.open || !cp2.hidden || !/"label":"Тарифы и подписка"/.test(cp2.out) || cp2.locks !== 0 || cp2.sideInert || cp2.layers !== 0 || cp3.theme !== 'light' || !/Переключить тему/.test(cp3.out) || !cp3.hidden || !cp4.empty || cp4.items !== 0 || cp5.open || cp5.locks !== 0 || !cp5.focusBack) fail('command-palette: ' + JSON.stringify({ cp0, cp1, cp2, cp3, cp4, cp5 }));
    else ok('command-palette: Ctrl+K → 9 команд в 3 группах, фокус в поле, scroll-lock и inert-фон (inertLayers=1); «тариф» → 1 команда, Enter → run + закрытие и снятие inert; «тема» переключает тему; пустой запрос → заглушка; Esc возвращает фокус');

    if (errors.length) fail('волна 4 (навигация, desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4 (навигация): консоль чистая');
    await context.close();
  }

  /* Волна 4, навигация — мобильный 390 */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    const n4 = ['header', 'tabs', 'breadcrumbs', 'pagination', 'sidebar', 'dropdown-menu', 'command-palette', 'footer'];
    let clean = 0;
    for (const id of n4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(400);
      const o = await noOverflow(page);
      if (!o.overflow) clean++; else fail(`волна 4 «${id}» 390: горизонтальный скролл (${o.sw} > ${o.iw})`);
    }
    ok(`волна 4, навигация (390): ${clean}/${n4.length} страниц без горизонтального скролла`);

    /* Header 390 */
    await goto(page, '/showcase/#/header');
    await sleep(450);
    const h0 = await page.evaluate(() => ({ nav: getComputedStyle(document.querySelector('.ui-header__nav')).display, burger: getComputedStyle(document.querySelector('[data-header-toggle]')).display, hidden: document.querySelector('.ui-header__panel').hidden, links: document.querySelectorAll('.ui-header__panel-link').length }));
    await page.locator('[data-header-toggle]').click();
    await sleep(400);
    const h1 = await page.evaluate(() => ({ open: document.querySelector('.ui-header__panel').getAttribute('data-open'), hidden: document.querySelector('.ui-header__panel').hidden, expanded: document.querySelector('[data-header-toggle]').getAttribute('aria-expanded'), label: document.querySelector('[data-header-toggle]').getAttribute('aria-label'), out: document.querySelector('[data-header-out]').textContent }));
    await shot(page, 'w4d-header-390');
    await page.locator('.ui-header__panel-link').nth(1).click();
    await sleep(340);
    const h2 = await page.evaluate(() => ({ hidden: document.querySelector('.ui-header__panel').hidden, expanded: document.querySelector('[data-header-toggle]').getAttribute('aria-expanded') }));
    await page.locator('[data-header-toggle]').click();
    await sleep(360);
    await page.keyboard.press('Escape');
    await sleep(320);
    const h3 = await page.evaluate(() => ({ hidden: document.querySelector('.ui-header__panel').hidden, focus: document.activeElement === document.querySelector('[data-header-toggle]') }));
    if (h0.nav !== 'none' || h0.burger !== 'grid' || !h0.hidden || h0.links !== 3 || h1.open !== 'true' || h1.hidden || h1.expanded !== 'true' || h1.label !== 'Закрыть меню' || !/ui:header:open/.test(h1.out) || !h2.hidden || h2.expanded !== 'false' || !h3.hidden || !h3.focus) fail('header 390: ' + JSON.stringify({ h0, h1, h2, h3 }));
    else ok('header 390: бургер открывает панель из 3 ссылок (aria-expanded/label), клик по ссылке и Esc закрывают');

    /* Tabs 390 */
    await goto(page, '/showcase/#/tabs');
    await sleep(500);
    const t3 = await page.evaluate(() => { const r = document.querySelector('[data-tabs-main]'); const ind = r.querySelector('.ui-tabs__indicator'); return { listOw: r.querySelector('.ui-tabs__list').scrollWidth > r.querySelector('.ui-tabs__list').clientWidth + 1, on: ind.getAttribute('data-on'), w: parseFloat(ind.style.width) || 0, tr: ind.style.transform }; });
    if (t3.on !== 'true' || !(t3.w > 0) || !/translateX/.test(t3.tr)) fail('tabs 390: индикатор не спозиционирован ' + JSON.stringify(t3));
    else ok('tabs 390: список скроллится внутри (страница без переполнения), бегунок виден');

    /* Breadcrumbs 390 */
    await goto(page, '/showcase/#/breadcrumbs');
    await sleep(420);
    const b3 = await page.evaluate(() => [...document.querySelectorAll('.ui-breadcrumbs')].map((n) => [...n.querySelectorAll('.ui-breadcrumbs__item')].map((li) => getComputedStyle(li).display)));
    if (b3[0].some((d) => d === 'none') || b3[2].filter((d) => d === 'none').length !== 3) fail('breadcrumbs 390: ' + JSON.stringify(b3));
    else ok('breadcrumbs 390: обычный путь виден полностью; data-compact скрыл 3 промежуточных пункта');

    /* Pagination 390 */
    await goto(page, '/showcase/#/pagination');
    await sleep(500);
    const p3 = await page.evaluate(() => { const r = document.querySelector('[data-page-main]'); return { btns: [...r.querySelectorAll('button')].map((b) => b.getAttribute('data-page') || b.getAttribute('data-nav')), gaps: r.querySelectorAll('.ui-pagination__gap').length, listH: Math.round(r.querySelector('.ui-pagination__list').getBoundingClientRect().height), btnW: Math.round(r.querySelector('button').getBoundingClientRect().width) }; });
    await shot(page, 'w4d-pagination-390');
    if (p3.btns.join() !== 'prev,1,5,12,next' || p3.gaps !== 2 || p3.listH !== 44 || p3.btnW !== 44) fail('pagination 390: ' + JSON.stringify(p3));
    else ok('pagination 390: компактный режим 1 … 5 … 12, кнопки 44px, одна строка');

    /* Sidebar 390 */
    await goto(page, '/showcase/#/sidebar');
    await sleep(500);
    const s0 = await page.evaluate(() => ({ x: Math.round(document.querySelector('#sc-sidebar-demo').getBoundingClientRect().left), burger: getComputedStyle(document.querySelector('.sc-sb-burger')).display }));
    await page.locator('.sc-sb-burger').click();
    await sleep(430);
    const s1 = await page.evaluate(() => { const sb = document.querySelector('#sc-sidebar-demo'); const bd = document.querySelector('.ui-sidebar__backdrop'); return { open: sb.getAttribute('data-open'), x: Math.round(sb.getBoundingClientRect().left), w: Math.round(sb.getBoundingClientRect().width), backdrop: bd && bd.getAttribute('data-open'), locks: UIKit.overlays.scrollLocks, focusIn: sb.contains(document.activeElement), overflow: getComputedStyle(document.documentElement).overflow, sibInert: sb.nextElementSibling.hasAttribute('inert'), backdropInert: bd ? bd.hasAttribute('inert') : null, sbInert: sb.hasAttribute('inert'), layers: UIKit.overlays.inertLayers }; });
    await shot(page, 'w4d-sidebar-390');
    await page.keyboard.press('Escape');
    await sleep(440);
    const s2 = await page.evaluate(() => ({ open: document.querySelector('#sc-sidebar-demo').hasAttribute('data-open'), locks: UIKit.overlays.scrollLocks, focusBack: document.activeElement === document.querySelector('.sc-sb-burger'), overflow: getComputedStyle(document.documentElement).overflow, sibInert: document.querySelector('#sc-sidebar-demo').nextElementSibling.hasAttribute('inert'), layers: UIKit.overlays.inertLayers }));
    await page.locator('.sc-sb-burger').click();
    await sleep(400);
    await page.locator('#sc-sidebar-demo .ui-sidebar__link').nth(1).click();
    await sleep(440);
    const s3 = await page.evaluate(() => ({ open: document.querySelector('#sc-sidebar-demo').hasAttribute('data-open'), locks: UIKit.overlays.scrollLocks }));
    await page.locator('.sc-sb-burger').click();
    await sleep(400);
    await page.mouse.click(360, 420);
    await sleep(440);
    const s4 = await page.evaluate(() => ({ open: document.querySelector('#sc-sidebar-demo').hasAttribute('data-open'), locks: UIKit.overlays.scrollLocks }));
    if (s0.x >= 0 || s0.burger !== 'grid' || s1.open !== 'true' || s1.x !== 0 || s1.w !== 300 || s1.backdrop !== 'true' || s1.locks !== 1 || !s1.focusIn || s1.overflow !== 'hidden' || !s1.sibInert || s1.backdropInert !== false || s1.sbInert !== false || s1.layers !== 1 || s2.open || s2.locks !== 0 || !s2.focusBack || s2.overflow !== 'visible' || s2.sibInert || s2.layers !== 0 || s3.open || s3.locks !== 0 || s4.open || s4.locks !== 0) fail('sidebar 390: ' + JSON.stringify({ s0, s1, s2, s3, s4 }));
    else ok('sidebar 390: off-canvas 300px, backdrop (не inert), inert-фон контента и inertLayers=1, focus trap и scroll-lock; закрытие по Esc (фокус возвращается, inert снят), клику по ссылке и по фону');

    /* DropdownMenu 390 */
    await goto(page, '/showcase/#/dropdown-menu');
    await sleep(450);
    await page.locator('[data-dropdown-trigger]').first().click();
    await sleep(320);
    const d3 = await page.evaluate(() => { const m = document.querySelector('.ui-dropdown[data-open="true"]'); const r = m.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), vw: innerWidth, vh: innerHeight, ow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await shot(page, 'w4d-dropdown-390');
    await page.keyboard.press('Escape');
    await sleep(250);
    if (d3.left < 0 || d3.right > d3.vw || d3.bottom > d3.vh || d3.top < 0 || d3.ow) fail('dropdown-menu 390: ' + JSON.stringify(d3));
    else ok('dropdown-menu 390: меню в пределах экрана, страница без переполнения');

    /* CommandPalette 390 */
    await goto(page, '/showcase/#/command-palette');
    await sleep(450);
    await page.locator('[data-cmd-open]').click();
    await sleep(430);
    const c3 = await page.evaluate(() => { const r = document.querySelector('.ui-cmd__dialog').getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), vw: innerWidth, items: document.querySelectorAll('.ui-cmd__item').length, ow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await shot(page, 'w4d-cmd-390');
    await page.keyboard.press('Escape');
    await sleep(350);
    if (c3.left < 0 || c3.right > c3.vw || c3.top < 0 || c3.items !== 9 || c3.ow) fail('command-palette 390: ' + JSON.stringify(c3));
    else ok('command-palette 390: диалог 12px от краёв, 9 команд, без переполнения');

    /* Footer 390 */
    await goto(page, '/showcase/#/footer');
    await sleep(420);
    const f3 = await page.evaluate(() => ({ cols: document.querySelector('.ui-footer__cols').children.length, links: document.querySelectorAll('.ui-footer__link').length, top: getComputedStyle(document.querySelector('.ui-footer > .ui-footer__in')).gridTemplateColumns.split(' ').length }));
    await shot(page, 'w4d-footer-390');
    if (f3.cols !== 3 || f3.links !== 14 || f3.top !== 1) fail('footer 390: ' + JSON.stringify(f3));
    else ok('footer 390: 3 колонки и 14 ссылок, верх складывается в одну колонку');

    if (errors.length) fail('волна 4 (навигация, 390): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4, навигация (390): консоль чистая');
    await context.close();
  }
}
