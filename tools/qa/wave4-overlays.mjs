/* ui-kit · qa · Волна 4: оверлеи и фидбек */
export const name = 'wave4-overlays';
export const weight = 253;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ Волна 4 — оверлеи и фидбек ═════════════════════════════════════ */
  log('▸ Волна 4 — оверлеи и фидбек (Alert, Progress, Tooltip, Popover, Modal, Drawer, Toast, Confirm)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    const w4 = ['alert', 'progress', 'tooltip', 'popover', 'modal', 'drawer', 'toast', 'confirm'];
    let clean = 0;
    for (const id of w4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(450);
      const has = await page.evaluate(() => !!document.querySelector('.sc-sec'));
      const o = await noOverflow(page);
      if (has && !o.overflow) clean++; else fail(`волна 4 «${id}»: демо не отрисовано или переполнение`);
    }
    ok(`волна 4: ${clean}/${w4.length} страниц оверлеев открылись без переполнения`);

    /* Alert */
    await goto(page, '/showcase/#/alert');
    await sleep(500);
    const al0 = await page.evaluate(() => document.querySelectorAll('.ui-alert').length);
    await page.locator('[data-alert-close]').first().click();
    const al1 = await page.evaluate(() => document.querySelectorAll('.ui-alert').length);
    if (al0 < 5 || al1 !== al0 - 1) fail(`alert: закрытие (${al0} → ${al1})`);
    else ok(`alert: 4 тона + закрываемые (${al0} шт.), закрытие убирает уведомление (${al0} → ${al1})`);

    /* Progress */
    await goto(page, '/showcase/#/progress');
    await sleep(500);
    const pr0 = await page.evaluate(() => {
      const m = document.querySelector('[data-progress-main]');
      const ind = document.querySelector('.ui-progress[data-indeterminate]');
      return { role: m.getAttribute('role'), val: UIKit.get(m, 'progress').value, rings: document.querySelectorAll('.ui-progress--ring[role="progressbar"]').length, ind: document.querySelectorAll('.ui-progress[data-indeterminate]').length, indNow: ind.hasAttribute('aria-valuenow') };
    });
    await page.locator('[data-progress-set="86"]').click();
    await sleep(650);
    const pr1 = await page.evaluate(() => {
      const m = document.querySelector('[data-progress-main]');
      return { now: m.getAttribute('aria-valuenow'), text: m.querySelector('.ui-progress__value').textContent, out: document.querySelector('[data-progress-out]').textContent };
    });
    if (pr0.role !== 'progressbar' || pr0.val !== 64 || pr0.rings !== 3 || pr0.ind !== 1 || pr0.indNow || pr1.now !== '86' || pr1.text !== '86%' || !/"value":86/.test(pr1.out)) fail('progress: ' + JSON.stringify({ pr0, pr1 }));
    else ok('progress: полоса 64% → API set(86) → 86% + ui:progress:change; 3 кольца; indeterminate без aria-valuenow');

    /* Tooltip */
    await goto(page, '/showcase/#/tooltip');
    await sleep(500);
    await page.locator('[data-ui-tooltip]').first().hover();
    await sleep(450);
    const tt1 = await page.evaluate(() => {
      const t = document.querySelector('.ui-tooltip'); const b = document.querySelector('[data-ui-tooltip]');
      return { open: t.getAttribute('data-open'), hidden: t.hidden, side: t.getAttribute('data-side'), role: t.getAttribute('role'), linked: b.getAttribute('aria-describedby') === t.id, text: t.textContent };
    });
    await shot(page, 'w4-tooltip');
    await page.keyboard.press('Escape');
    await sleep(260);
    const tt2 = await page.evaluate(() => { const t = document.querySelector('.ui-tooltip'); return { hidden: t.hidden }; });
    await page.locator('a[data-ui-tooltip]').focus();
    await sleep(120);
    const tt3 = await page.evaluate(() => { const t = [...document.querySelectorAll('.ui-tooltip')].find((x) => x.getAttribute('data-open') === 'true'); return t ? t.textContent.slice(0, 24) : ''; });
    if (tt1.open !== 'true' || tt1.hidden || tt1.side !== 'top' || tt1.role !== 'tooltip' || !tt1.linked || !/Подсказка сверху/.test(tt1.text) || !tt2.hidden || !/При фокусе/.test(tt3)) fail('tooltip: ' + JSON.stringify({ tt1, tt2, tt3 }));
    else ok('tooltip: hover (задержка) → слой сверху + aria-describedby; Escape скрывает; фокус показывает сразу');

    /* Popover */
    await goto(page, '/showcase/#/popover');
    await sleep(500);
    await page.locator('[data-popover-trigger]').first().click();
    await sleep(300);
    const po1 = await page.evaluate(() => {
      const p = document.querySelector('.ui-popover[data-open="true"]'); const tr = document.querySelector('[data-popover-trigger]');
      return { open: !!p, inBody: !!p && p.parentElement === document.body, expanded: tr.getAttribute('aria-expanded'), focusIn: !!p && p.contains(document.activeElement) };
    });
    await shot(page, 'w4-popover');
    await page.mouse.click(760, 160);
    await sleep(300);
    const po2 = await page.evaluate(() => ({ open: !!document.querySelector('.ui-popover[data-open="true"]'), expanded: document.querySelector('[data-popover-trigger]').getAttribute('aria-expanded'), hidden: document.querySelector('[data-popover-panel]').hidden }));
    await page.locator('[data-popover-trigger]').first().click();
    await sleep(250);
    await page.keyboard.press('Escape');
    await sleep(320);
    const po3 = await page.evaluate(() => ({ open: !!document.querySelector('.ui-popover[data-open="true"]'), focusOnTrigger: document.activeElement === document.querySelector('[data-popover-trigger]'), out: document.querySelector('[data-popover-out]').textContent }));
    if (!po1.open || !po1.inBody || po1.expanded !== 'true' || !po1.focusIn || po2.open || po2.expanded !== 'false' || !po2.hidden || po3.open || !po3.focusOnTrigger || !/reason: escape/.test(po3.out)) fail('popover: ' + JSON.stringify({ po1, po2, po3 }));
    else ok('popover: клик → панель в body, фокус внутри; клик вне закрывает; Escape закрывает и возвращает фокус');

    /* Modal */
    await goto(page, '/showcase/#/modal');
    await sleep(500);
    await page.locator('[data-modal-open="sc-modal-basic"]').click();
    await sleep(400);
    const md1 = await page.evaluate(() => {
      const m = document.querySelector('#sc-modal-basic'); const p = m.querySelector('.ui-modal__panel');
      return {
        open: m.getAttribute('data-open'), hidden: m.hidden, overflow: getComputedStyle(document.documentElement).overflow,
        focusIn: p.contains(document.activeElement), labelled: p.getAttribute('aria-labelledby'), locks: UIKit.overlays.scrollLocks,
        sideInert: document.querySelector('.sc-sidebar').hasAttribute('inert'), topInert: document.querySelector('.sc-topbar').hasAttribute('inert'),
        modalInert: m.hasAttribute('inert'), layers: UIKit.overlays.inertLayers
      };
    });
    await shot(page, 'w4-modal');
    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
    const mdTab = await page.evaluate(() => document.querySelector('#sc-modal-basic .ui-modal__panel').contains(document.activeElement));
    const mdCancel = await page.evaluate(() => new Promise((res) => {
      const m = document.querySelector('#sc-modal-basic');
      m.addEventListener('ui:modal:beforeclose', (e) => e.preventDefault(), { once: true });
      UIKit.get(m, 'modal').close('test');
      setTimeout(() => res(!m.hidden && m.getAttribute('data-open') === 'true'), 320);
    }));
    await page.keyboard.press('Escape');
    await sleep(400);
    const md2 = await page.evaluate(() => { const m = document.querySelector('#sc-modal-basic'); return { hidden: m.hidden, locks: UIKit.overlays.scrollLocks, overflow: getComputedStyle(document.documentElement).overflow, focusBack: document.activeElement && document.activeElement.getAttribute('data-modal-open'), sideInert: document.querySelector('.sc-sidebar').hasAttribute('inert'), topInert: document.querySelector('.sc-topbar').hasAttribute('inert'), modalInert: m.hasAttribute('inert'), layers: UIKit.overlays.inertLayers }; });
    await page.locator('[data-modal-open="sc-modal-static"]').click();
    await sleep(380);
    await page.keyboard.press('Escape');
    await sleep(340);
    const md3 = await page.evaluate(() => { const m = document.querySelector('#sc-modal-static'); return !m.hidden && m.getAttribute('data-open') === 'true'; });
    await page.locator('#sc-modal-static [data-modal-close]').first().click();
    await sleep(360);
    await page.locator('[data-modal-open="sc-modal-form"]').click();
    await sleep(420);
    await shot(page, 'w4-modal-form');
    const md4 = await page.evaluate(() => { const m = document.querySelector('#sc-modal-form'); return { w: Math.round(m.querySelector('.ui-modal__panel').getBoundingClientRect().width), selects: m.querySelectorAll('.ui-select-wrap').length, locked: UIKit.overlays.scrollLocks }; });
    /* Select внутри модалки: портал в body не попадает под inert */
    await page.locator('#sc-modal-form .ui-select__trigger').click();
    await sleep(320);
    const mdSel = await page.evaluate(() => {
      const pop = document.querySelector('.ui-select__popup:not([hidden])');
      const trig = document.querySelector('#sc-modal-form .ui-select__trigger');
      return {
        open: !!pop, inert: pop ? pop.hasAttribute('inert') : null,
        triggerInert: trig ? trig.hasAttribute('inert') : null,
        modalInert: document.querySelector('#sc-modal-form').hasAttribute('inert'),
        sideInert: document.querySelector('.sc-sidebar').hasAttribute('inert')
      };
    });
    await page.keyboard.press('Escape');
    await sleep(220);
    await page.locator('#sc-modal-form [data-modal-close]').first().click();
    await sleep(380);
    if (md1.open !== 'true' || md1.hidden || md1.overflow !== 'hidden' || !md1.focusIn || !md1.labelled || md1.locks !== 1 || !md1.sideInert || !md1.topInert || md1.modalInert || md1.layers !== 1 || !mdTab || !mdCancel || !md2.hidden || md2.locks !== 0 || md2.overflow !== 'visible' || md2.focusBack !== 'sc-modal-basic' || md2.sideInert || md2.topInert || md2.modalInert || md2.layers !== 0 || !md3 || md4.w !== 720 || md4.selects !== 1 || md4.locked !== 1 || !mdSel.open || mdSel.inert !== false || mdSel.triggerInert !== false || mdSel.modalInert !== false || mdSel.sideInert !== true) fail('modal: ' + JSON.stringify({ md1, mdTab, mdCancel, md2, md3, md4, mdSel }));
    else ok('modal: открытие (фокус внутри, scroll-lock, aria-labelledby, inert-фон и inertLayers=1), Tab-цикл, beforeclose отменяет закрытие, Esc и кнопка закрывают с возвратом фокуса и снятием inert, data-static, форма 720px, Select внутри модалки (портал) не inert');

    /* Drawer */
    await goto(page, '/showcase/#/drawer');
    await sleep(500);
    await page.locator('[data-drawer-open="sc-drawer-right"]').click();
    await sleep(420);
    const dr1 = await page.evaluate(() => { const d = document.querySelector('#sc-drawer-right'); const p = d.querySelector('.ui-drawer__panel'); const r = p.getBoundingClientRect(); return { open: d.getAttribute('data-open'), hidden: d.hidden, focusIn: p.contains(document.activeElement), locks: UIKit.overlays.scrollLocks, w: Math.round(r.width), top: Math.round(r.top), right: Math.round(r.right), h: Math.round(r.height), sideInert: document.querySelector('.sc-sidebar').hasAttribute('inert'), drawerInert: d.hasAttribute('inert'), layers: UIKit.overlays.inertLayers }; });
    await shot(page, 'w4-drawer');
    await page.keyboard.press('Escape');
    await sleep(400);
    await page.locator('[data-drawer-open="sc-drawer-bottom"]').click();
    await sleep(420);
    const dr2 = await page.evaluate(() => { const d = document.querySelector('#sc-drawer-bottom'); const p = d.querySelector('.ui-drawer__panel'); const r = p.getBoundingClientRect(); return { w: Math.round(r.width), bottom: Math.round(r.bottom), vh: innerHeight, radius: getComputedStyle(p).borderTopLeftRadius }; });
    await shot(page, 'w4-drawer-bottom');
    await page.mouse.click(200, 60);
    await sleep(400);
    const dr3 = await page.evaluate(() => ({ rightHidden: document.querySelector('#sc-drawer-right').hidden, bottomHidden: document.querySelector('#sc-drawer-bottom').hidden, locks: UIKit.overlays.scrollLocks, out: document.querySelector('[data-drawer-out]').textContent, sideInert: document.querySelector('.sc-sidebar').hasAttribute('inert'), layers: UIKit.overlays.inertLayers }));
    if (dr1.open !== 'true' || dr1.hidden || !dr1.focusIn || dr1.locks !== 1 || dr1.w !== 420 || dr1.top !== 0 || dr1.right !== 1440 || dr1.h !== 1000 || !dr1.sideInert || dr1.drawerInert || dr1.layers !== 1 || dr2.w !== 1440 || dr2.bottom !== dr2.vh || dr2.radius === '0px' || !dr3.rightHidden || !dr3.bottomHidden || dr3.locks !== 0 || dr3.sideInert || dr3.layers !== 0 || !/reason: backdrop/.test(dr3.out)) fail('drawer: ' + JSON.stringify({ dr1, dr2, dr3 }));
    else ok('drawer: справа 420×1000, inert-фон и inertLayers=1, Esc закрывает; нижний лист 1440px со скруглением, клик по фону закрывает и снимает inert');

    /* Toast */
    await goto(page, '/showcase/#/toast');
    await sleep(500);
    await page.locator('[data-ui-toast][data-tone="success"]').click();
    await sleep(150);
    const ts1 = await page.evaluate(() => { const t = document.querySelector('.ui-toast'); return t ? { tone: t.getAttribute('data-tone'), role: t.getAttribute('role'), region: t.parentElement.className, title: t.querySelector('.ui-toast__title').textContent, bar: !!t.querySelector('.ui-toast__bar') } : null; });
    await sleep(350);
    const tsOpen = await page.evaluate(() => { const t = document.querySelector('.ui-toast'); return !!t && t.getAttribute('data-open') === 'true'; });
    await page.locator('[data-toast-api="action"]').click();
    await sleep(420);
    await shot(page, 'w4-toast');
    const ts2 = await page.evaluate(() => ({ count: document.querySelectorAll('.ui-toast').length, titles: [...document.querySelectorAll('.ui-toast__title')].map((x) => x.textContent) }));
    await page.locator('.ui-toast__action').click();
    await sleep(420);
    const ts3 = await page.evaluate(() => ({ out: document.querySelector('[data-toast-out]').textContent, count: document.querySelectorAll('.ui-toast').length }));
    await page.evaluate(() => UIKit.toast.closeAll());
    await sleep(360);
    await page.mouse.move(700, 200);
    await sleep(150);
    const auto = await page.evaluate(() => new Promise((res) => {
      UIKit.toast.show({ tone: 'info', title: 'Авто', duration: 350 });
      setTimeout(() => { const n1 = document.querySelectorAll('.ui-toast').length; setTimeout(() => res({ n1, n2: document.querySelectorAll('.ui-toast').length, region: !!document.querySelector('.ui-toast-region') }), 500); }, 120);
    }));
    if (!ts1 || ts1.tone !== 'success' || ts1.role !== 'status' || !/ui-toast-region/.test(ts1.region) || ts1.title !== 'Изменения сохранены' || !ts1.bar || !tsOpen || ts2.count !== 2 || !ts2.titles.includes('Отчёт отправлен на почту') || ts3.count !== 1 || !/"reason":"action"/.test(ts3.out) || auto.n1 !== 1 || auto.n2 !== 0 || auto.region) fail('toast: ' + JSON.stringify({ ts1, tsOpen, ts2, ts3, auto }));
    else ok('toast: декларативный success (role=status, полоса), API-тост с action → onClick и закрытие, авто-скрытие по duration, регион очищается');

    /* Confirm */
    await goto(page, '/showcase/#/confirm');
    await sleep(500);
    await page.locator('[data-confirm-main]').first().click();
    await sleep(400);
    const cf1 = await page.evaluate(() => { const m = document.querySelector('.ui-confirm'); const p = m && m.querySelector('.ui-modal__panel'); const ok = m && m.querySelector('[data-confirm-ok]'); return { exists: !!m, role: p && p.getAttribute('role'), focus: document.activeElement && document.activeElement.textContent.trim(), okVariant: ok && ok.getAttribute('data-variant'), labelled: !!(p && p.getAttribute('aria-labelledby')), desc: !!(p && p.getAttribute('aria-describedby')) }; });
    await shot(page, 'w4-confirm');
    await page.locator('.ui-confirm [data-confirm-cancel]').click();
    await sleep(420);
    const cf2 = await page.evaluate(() => ({ out: document.querySelector('[data-confirm-out]').textContent, clean: !document.querySelector('.ui-confirm'), locks: UIKit.overlays.scrollLocks }));
    await page.locator('[data-confirm-api]').click();
    await sleep(380);
    await page.keyboard.press('Escape');
    await sleep(420);
    const cf3 = await page.evaluate(() => document.querySelector('[data-confirm-out]').textContent);
    await page.locator('[data-confirm-api]').click();
    await sleep(380);
    await page.locator('.ui-confirm [data-confirm-ok]').click();
    await sleep(460);
    const cf4 = await page.evaluate(() => ({ out: document.querySelector('[data-confirm-out]').textContent, clean: !document.querySelector('.ui-confirm'), locks: UIKit.overlays.scrollLocks, focusBack: !!document.activeElement && document.activeElement.hasAttribute('data-confirm-api') }));
    if (!cf1.exists || cf1.role !== 'alertdialog' || cf1.focus !== 'Оставить' || cf1.okVariant !== 'danger' || !cf1.labelled || !cf1.desc || !/отменено/.test(cf2.out) || !cf2.clean || cf2.locks !== 0 || cf3 !== 'UIKit.confirm() → false' || cf4.out !== 'UIKit.confirm() → true' || !cf4.clean || cf4.locks !== 0 || !cf4.focusBack) fail('confirm: ' + JSON.stringify({ cf1, cf2, cf3, cf4 }));
    else ok('confirm: alertdialog, фокус на «Оставить», danger-кнопка; отмена (кнопка/Esc) → false, подтверждение → true, чистое закрытие');

    if (errors.length) fail('волна 4 (desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4: консоль чистая');
    await context.close();
  }

  /* Волна 4 на мобильном 390 */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    const w4 = ['alert', 'progress', 'tooltip', 'popover', 'modal', 'drawer', 'toast', 'confirm'];
    let clean = 0;
    for (const id of w4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(350);
      const o = await noOverflow(page);
      if (!o.overflow) clean++; else fail(`волна 4 «${id}» 390: горизонтальный скролл (${o.sw} > ${o.iw})`);
    }
    ok(`волна 4 (390): ${clean}/${w4.length} страниц без горизонтального скролла`);
    await goto(page, '/showcase/#/modal');
    await sleep(450);
    await page.locator('[data-modal-open="sc-modal-basic"]').click();
    await sleep(420);
    const mm = await page.evaluate(() => { const m = document.querySelector('#sc-modal-basic'); const p = m.querySelector('.ui-modal__panel'); const r = p.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), vw: innerWidth, ow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await shot(page, 'w4-modal-390');
    await page.keyboard.press('Escape');
    await sleep(380);
    await goto(page, '/showcase/#/drawer');
    await sleep(450);
    await page.locator('[data-drawer-open="sc-drawer-right"]').click();
    await sleep(420);
    const dm = await page.evaluate(() => { const p = document.querySelector('#sc-drawer-right .ui-drawer__panel'); const r = p.getBoundingClientRect(); return { w: Math.round(r.width), vw: innerWidth, ow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await shot(page, 'w4-drawer-390');
    await page.keyboard.press('Escape');
    await sleep(380);
    await goto(page, '/showcase/#/toast');
    await sleep(450);
    await page.locator('[data-ui-toast][data-tone="success"]').click();
    await sleep(480);
    const tm = await page.evaluate(() => { const r = document.querySelector('.ui-toast-region').getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), vw: innerWidth }; });
    await shot(page, 'w4-toast-390');
    await page.evaluate(() => UIKit.toast.closeAll());
    await sleep(380);
    if (mm.left < 0 || mm.right > mm.vw || mm.ow || dm.w !== dm.vw || dm.ow || tm.left < 0 || tm.right > tm.vw) fail('волна 4 (390): ' + JSON.stringify({ mm, dm, tm }));
    else ok('волна 4 (390): модалка и нижний лист помещаются в экран, тост на всю ширину, без переполнения');
    if (errors.length) fail('волна 4 (390): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4 (390): консоль чистая');
    await context.close();
  }
}
