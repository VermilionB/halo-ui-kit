/* ui-kit · qa · Волна 6: итерация 2 (14 компонентов) */
export const name = 'wave6';
export const weight = 286;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ Волна 6 — итерация 2: 14 новых компонентов ══════════════════════ */
  log('▸ Волна 6 — итерация 2 (Toggle, ToggleGroup, Combobox, Calendar, DatePicker, InputOTP, Collapsible, AspectRatio, ScrollArea, Resizable, ContextMenu, HoverCard, NavigationMenu, Menubar)');
  {
    const w6 = ['aspect-ratio', 'toggle', 'toggle-group', 'collapsible', 'scroll-area', 'resizable', 'input-otp', 'combobox', 'calendar', 'date-picker', 'context-menu', 'hover-card', 'navigation-menu', 'menubar'];
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    let rendered = 0;
    for (const id of w6) {
      await goto(page, '/showcase/#/' + id);
      await sleep(160);
      const info = await page.evaluate(() => ({
        secs: document.querySelectorAll('.sc-sec').length,
        leaked: /\bundefined\b|\bNaN\b/.test((document.querySelector('.sc-page-body') || {}).innerText || '')
      }));
      const o = await noOverflow(page);
      if (info.secs && !o.overflow && !info.leaked) rendered++;
      else fail(`волна 6 «${id}»: демо не отрисовано/переполнение/утечка ` + JSON.stringify({ info, o }));
    }
    ok(`волна 6: ${rendered}/${w6.length} новых страниц открылись без переполнения и утечек`);

    /* Toggle */
    await goto(page, '/showcase/#/toggle'); await sleep(160);
    await page.locator('[data-toggle-main]').click();
    let t6 = await page.evaluate(() => ({ p: document.querySelector('[data-toggle-main]').getAttribute('aria-pressed'), out: document.querySelector('[data-toggle-out]').textContent }));
    await page.evaluate(() => UIKit.get(document.querySelector('[data-toggle-main]'), 'toggle').set(false));
    const t6b = await page.evaluate(() => ({ p: document.querySelector('[data-toggle-main]').getAttribute('aria-pressed'), out: document.querySelector('[data-toggle-out]').textContent }));
    if (t6.p !== 'true' || !/pressed: true/.test(t6.out) || t6b.p !== 'false' || !/previous: true/.test(t6b.out)) fail('toggle: ' + JSON.stringify({ t6, t6b }));
    else ok('toggle: клик меняет aria-pressed и шлёт ui:toggle:change; API set() синхронизирует состояние');

    /* ToggleGroup */
    await goto(page, '/showcase/#/toggle-group'); await sleep(160);
    await page.locator('[data-tg-main] [data-value="list"]').click();
    await page.locator('[data-tg-main] [data-value="list"]').focus();
    await page.keyboard.press('ArrowRight'); await sleep(90);
    const tg0 = await page.evaluate(() => ({
      items: [...document.querySelectorAll('[data-tg-main] .ui-toggle-group__item')].map((b) => b.getAttribute('data-value') + ':' + b.getAttribute('aria-pressed') + ':' + b.getAttribute('tabindex')),
      focus: document.activeElement.getAttribute('data-value'),
      val: UIKit.get(document.querySelector('[data-tg-main]'), 'toggle-group').value,
      out: document.querySelector('[data-tg-out]').textContent
    }));
    await page.locator('[data-tg-multi] [data-value="routes"]').click();
    await page.locator('[data-tg-multi] [data-value="tvl"]').click();
    const tg1 = await page.evaluate(() => {
      const api = UIKit.get(document.querySelector('[data-tg-multi]'), 'toggle-group');
      const before = api.values.slice();
      api.set(['routes']);
      return { before, after: api.values.slice() };
    });
    if (tg0.focus !== 'table' || tg0.val !== 'table' || tg0.items.join('|') !== 'grid:false:-1|list:false:-1|table:true:0' || !/table/.test(tg0.out) || tg1.before.join() !== 'apy,routes' || tg1.after.join() !== 'routes') fail('toggle-group: ' + JSON.stringify({ tg0, tg1 }));
    else ok('toggle-group: single — клик + стрелка/roving tabindex, multiple — мультивыбор, API set(); события и aria-pressed синхронны');

    /* Collapsible */
    await goto(page, '/showcase/#/collapsible'); await sleep(160);
    const cl0 = await page.evaluate(() => { const r = document.querySelector('[data-coll-main]'); const t = r.querySelector('.ui-collapsible__trigger'); const p = r.querySelector('.ui-collapsible__panel'); return { open: r.classList.contains('is-open'), exp: t.getAttribute('aria-expanded'), inert: p.hasAttribute('inert') }; });
    await page.locator('[data-coll-main] .ui-collapsible__trigger').click(); await sleep(300);
    const cl1 = await page.evaluate(() => { const r = document.querySelector('[data-coll-main]'); const t = r.querySelector('.ui-collapsible__trigger'); const p = r.querySelector('.ui-collapsible__panel'); return { open: r.classList.contains('is-open'), exp: t.getAttribute('aria-expanded'), inert: p.hasAttribute('inert'), h: Math.round(p.getBoundingClientRect().height), out: document.querySelector('[data-coll-out]').textContent }; });
    await page.locator('[data-coll-main] .ui-collapsible__trigger').click(); await sleep(300);
    const cl2 = await page.evaluate(() => { const r = document.querySelector('[data-coll-main]'); const p = r.querySelector('.ui-collapsible__panel'); return { open: r.classList.contains('is-open'), inert: p.hasAttribute('inert'), h: Math.round(p.getBoundingClientRect().height), api: UIKit.get(r, 'collapsible').isOpen }; });
    if (!cl0.open || cl0.inert || cl0.exp !== 'true' || cl1.open || !cl1.inert || cl1.exp !== 'false' || cl1.h >= 4 || !/open: false/.test(cl1.out) || !cl2.open || cl2.inert || cl2.h <= 20 || !cl2.api) fail('collapsible: ' + JSON.stringify({ cl0, cl1, cl2 }));
    else ok('collapsible: клик/повторный клик, aria-expanded, закрытая панель получает inert и нулевую высоту, событие ui:collapsible:change, API isOpen');

    /* ScrollArea */
    await goto(page, '/showcase/#/scroll-area'); await sleep(160);
    const sa0 = await page.evaluate(() => {
      const v = document.querySelector('.ui-scroll-area[aria-label="Журнал операций"]');
      const h = document.querySelector('.ui-scroll-area[aria-label="Пулы ликвидности"]');
      const cs = getComputedStyle(v);
      return { vScroll: v.scrollHeight > v.clientHeight + 5, vTab: v.getAttribute('tabindex'), sw: cs.scrollbarWidth, hScroll: h.scrollWidth > h.clientWidth + 5, hTab: h.getAttribute('tabindex') };
    });
    await page.locator('.ui-scroll-area[aria-label="Журнал операций"]').focus();
    await page.keyboard.press('PageDown'); await sleep(420);
    const sa1 = await page.evaluate(() => document.querySelector('.ui-scroll-area[aria-label="Журнал операций"]').scrollTop);
    if (!sa0.vScroll || sa0.vTab !== '0' || sa0.sw !== 'thin' || !sa0.hScroll || sa1 <= 0) fail('scroll-area: ' + JSON.stringify({ sa0, sa1 }));
    else ok(`scroll-area: вертикальная и горизонтальная прокрутка, кастомный тонкий скроллбар, tabindex=0; PageDown прокручивает (scrollTop=${Math.round(sa1)})`);

    /* Resizable */
    await goto(page, '/showcase/#/resizable'); await sleep(160);
    const rs0 = await page.evaluate(() => { const r = document.querySelector('[data-res-main]'); const h = r.querySelector('.ui-resizable__handle'); return { val: UIKit.get(r, 'resizable').value, now: h.getAttribute('aria-valuenow'), text: h.getAttribute('aria-valuetext'), orient: h.getAttribute('aria-orientation'), role: h.getAttribute('role'), tab: h.getAttribute('tabindex'), label: h.getAttribute('aria-label') }; });
    const rhb = await page.locator('[data-res-main] .ui-resizable__handle').boundingBox();
    await page.mouse.move(rhb.x + rhb.width / 2, rhb.y + rhb.height / 2);
    await page.mouse.down();
    await page.mouse.move(rhb.x + rhb.width / 2 + 90, rhb.y + rhb.height / 2, { steps: 6 });
    await page.mouse.up(); await sleep(140);
    const rs1 = await page.evaluate(() => { const r = document.querySelector('[data-res-main]'); const h = r.querySelector('.ui-resizable__handle'); return { val: UIKit.get(r, 'resizable').value, now: h.getAttribute('aria-valuenow'), style: r.style.getPropertyValue('--ui-resize'), out: document.querySelector('[data-res-out]').textContent }; });
    await page.locator('[data-res-main] .ui-resizable__handle').focus();
    await page.keyboard.press('Home');
    const rsHome = await page.evaluate(() => UIKit.get(document.querySelector('[data-res-main]'), 'resizable').value);
    await page.keyboard.press('Shift+ArrowRight');
    const rsShift = await page.evaluate(() => UIKit.get(document.querySelector('[data-res-main]'), 'resizable').value);
    await page.locator('[data-res-main] .ui-resizable__handle').dblclick();
    const rsReset = await page.evaluate(() => UIKit.get(document.querySelector('[data-res-main]'), 'resizable').value);
    if (rs0.val !== 42 || rs0.now !== '42' || rs0.role !== 'separator' || rs0.orient !== 'vertical' || rs0.tab !== '0' || !/42%/.test(rs0.text) || !rs0.label || rs1.val <= 42 || rs1.now !== String(rs1.val) || rs1.style !== rs1.val + '%' || !/change/.test(rs1.out) || rsHome !== 25 || rsShift !== 35 || rsReset !== 42) fail('resizable: ' + JSON.stringify({ rs0, rs1, rsHome, rsShift, rsReset }));
    else ok('resizable: drag мышью меняет % и --ui-resize, aria-valuenow/valuetext синхронны; Home/Shift+ArrowRight (25→35) и двойной клик (42) работают, событие change');

    /* InputOTP */
    await goto(page, '/showcase/#/input-otp'); await sleep(160);
    await page.locator('[data-otp-main] input').fill('48a2916'); await sleep(100);
    const io1 = await page.evaluate(() => { const r = document.querySelector('[data-otp-main]'); return { val: r.querySelector('input').value, complete: r.getAttribute('data-complete'), slots: [...r.querySelectorAll('.ui-otp__slot')].map((x) => x.textContent).join(''), submit: document.querySelector('[data-otp-submit]').disabled, out: document.querySelector('[data-otp-out]').textContent }; });
    await page.locator('[data-otp-clear]').click(); await sleep(80);
    const io2 = await page.evaluate(() => { const r = document.querySelector('[data-otp-main]'); return { val: r.querySelector('input').value, complete: r.getAttribute('data-complete'), submit: document.querySelector('[data-otp-submit]').disabled }; });
    await page.locator('[data-otp-fill]').click(); await sleep(80);
    const io3 = await page.evaluate(() => { const r = document.querySelector('[data-otp-main]'); const others = [...document.querySelectorAll('.ui-otp')].slice(1).map((x) => ({ v: x.querySelector('input').value, comp: x.getAttribute('data-complete') })); return { val: r.querySelector('input').value, complete: r.getAttribute('data-complete'), out: document.querySelector('[data-otp-out]').textContent, others, inv: !!document.querySelector('input[aria-invalid="true"]').closest('.ui-otp') }; });
    await page.locator('[data-otp-main] input').focus(); await page.keyboard.press('Backspace'); await sleep(80);
    const io4 = await page.evaluate(() => { const r = document.querySelector('[data-otp-main]'); return { val: r.querySelector('input').value, complete: r.getAttribute('data-complete'), submit: document.querySelector('[data-otp-submit]').disabled }; });
    if (io1.val !== '482916' || io1.complete !== 'true' || io1.slots !== '482916' || io1.submit !== false || !/complete/.test(io1.out) || io2.val !== '' || io2.complete !== 'false' || io2.submit !== true || io3.val !== '482916' || io3.complete !== 'true' || io3.others[0].v !== 'H7K2' || io3.others[0].comp !== 'true' || !io3.inv || io4.val !== '48291' || io4.complete !== 'false' || io4.submit !== true) fail('input-otp: ' + JSON.stringify({ io1, io2, io3, io4 }));
    else ok('input-otp: вставка «48a2916» → очистка до 482916 (ячейки, data-complete, кнопка отправки), clear/fill, text-режим H7K2, ошибка aria-invalid, Backspace; события change/complete');

    /* Combobox */
    await goto(page, '/showcase/#/combobox'); await sleep(160);
    const cb0 = await page.evaluate(() => { const r = document.querySelector('[data-cb-main]'); return { input: r.querySelector('[data-combobox-input]').value, hidden: r.querySelector('[data-combobox-value]').value, name: r.querySelector('[data-combobox-value]').name, toggle: r.querySelector('.ui-combobox__toggle').getAttribute('aria-label'), clearHidden: r.querySelector('.ui-combobox__clear').hidden }; });
    await page.locator('[data-cb-main] [data-combobox-input]').click(); await sleep(240);
    await page.locator('[data-cb-main] [data-combobox-input]').fill('выс'); await sleep(170);
    const cb1 = await page.evaluate(() => { const r = document.querySelector('[data-cb-main]'); const opts = [...r.querySelectorAll('.ui-combobox__option')]; return { open: r.getAttribute('data-open'), exp: r.querySelector('[data-combobox-input]').getAttribute('aria-expanded'), visible: opts.filter((o) => !o.hidden).map((o) => o.getAttribute('data-value')), active: r.querySelector('.ui-combobox__option.is-active').getAttribute('data-value'), ad: r.querySelector('[data-combobox-input]').getAttribute('aria-activedescendant') }; });
    await page.keyboard.press('Enter'); await sleep(190);
    const cb2 = await page.evaluate(() => { const r = document.querySelector('[data-cb-main]'); const sel = r.querySelector('.ui-combobox__option[aria-selected="true"]'); return { input: r.querySelector('[data-combobox-input]').value, hidden: r.querySelector('[data-combobox-value]').value, open: r.getAttribute('data-open'), listHidden: r.querySelector('[data-combobox-list]').hidden, sel: sel ? sel.getAttribute('data-value') : null, out: document.querySelector('[data-cb-out]').textContent }; });
    await page.locator('[data-cb-main] [data-combobox-input]').click(); await sleep(140);
    await page.locator('[data-cb-main] [data-combobox-input]').fill('zzz'); await sleep(170);
    const cb3 = await page.evaluate(() => { const r = document.querySelector('[data-cb-main]'); const em = r.querySelector('.ui-combobox__empty'); return { empty: !!em && !em.hidden, text: em ? em.textContent : '', vis: [...r.querySelectorAll('.ui-combobox__option')].filter((o) => !o.hidden).length }; });
    await page.keyboard.press('Escape'); await sleep(190);
    const cb4 = await page.evaluate(() => { const r = document.querySelector('[data-cb-main]'); return { input: r.querySelector('[data-combobox-input]').value, hidden: r.querySelector('[data-combobox-value]').value, open: r.getAttribute('data-open'), focus: document.activeElement === r.querySelector('[data-combobox-input]') }; });
    await page.locator('[data-cb-main] .ui-combobox__clear').click(); await sleep(140);
    const cb5 = await page.evaluate(() => { const r = document.querySelector('[data-cb-main]'); return { input: r.querySelector('[data-combobox-input]').value, hidden: r.querySelector('[data-combobox-value]').value, clearHidden: r.querySelector('.ui-combobox__clear').hidden, out: document.querySelector('[data-cb-out]').textContent }; });
    await page.keyboard.press('Escape');
    await page.locator('[data-cb-main] [data-combobox-input]').fill('Nova');
    await page.locator('#cb-note').click(); await sleep(180);
    const cb6 = await page.evaluate(() => { const r = document.querySelector('[data-cb-main]'); return { input: r.querySelector('[data-combobox-input]').value, hidden: r.querySelector('[data-combobox-value]').value }; });
    await page.locator('[data-cb-free] [data-combobox-input]').fill('Мой тег'); await sleep(140);
    const cb7 = await page.evaluate(() => { const r = document.querySelector('[data-cb-free]'); return { input: r.querySelector('[data-combobox-input]').value, hidden: r.querySelector('[data-combobox-value]').value }; });
    const cbOk = cb0.input === 'Nova' && cb0.hidden === 'nova' && cb0.name === 'pool' && !cb0.clearHidden &&
      cb1.open === 'true' && cb1.exp === 'true' && cb1.visible.join() === 'delta' && cb1.active === 'delta' && !!cb1.ad &&
      cb2.input === 'Delta' && cb2.hidden === 'delta' && !cb2.open && cb2.listHidden && cb2.sel === 'delta' && /value: delta/.test(cb2.out) &&
      cb3.empty && /Ничего не найдено/.test(cb3.text) && cb3.vis === 0 &&
      cb4.input === 'Delta' && cb4.hidden === 'delta' && !cb4.open && cb4.focus &&
      cb5.input === '' && cb5.hidden === '' && cb5.clearHidden && /source: clear/.test(cb5.out) &&
      cb6.input === 'Nova' && cb6.hidden === 'nova' && cb7.input === 'Мой тег' && cb7.hidden === 'Мой тег';
    if (!cbOk) fail('combobox: ' + JSON.stringify({ cb0, cb1, cb2, cb3, cb4, cb5, cb6, cb7 }));
    else ok('combobox: фильтр «выс» → Delta, Enter выбирает и синхронизирует скрытый input (name=pool), пустой результат и Esc-возврат, strict-сброс при blur, очистка, free-режим; события change/close');
    await page.keyboard.press('Escape');

    /* Calendar */
    await goto(page, '/showcase/#/calendar'); await sleep(160);
    const ca0 = await page.evaluate(() => { const r = document.querySelector('[data-cal-main]'); return { title: r.querySelector('.ui-calendar__title').textContent, sel: r.querySelector('.ui-calendar__cell[aria-selected="true"] .ui-calendar__day').getAttribute('data-date'), disabled: r.querySelector('.ui-calendar__day[data-date="2026-12-04"]').disabled, today: r.querySelector('.ui-calendar__day[aria-current="date"]').getAttribute('data-date'), prev: r.querySelector('[data-calendar-prev]').getAttribute('aria-label') }; });
    await page.locator('[data-cal-main] .ui-calendar__day[data-date="2026-12-28"]').click(); await sleep(180);
    const ca1 = await page.evaluate(() => { const r = document.querySelector('[data-cal-main]'); return { val: UIKit.get(r, 'calendar').value, sel: r.querySelector('.ui-calendar__cell[aria-selected="true"] .ui-calendar__day').getAttribute('data-date'), out: document.querySelector('[data-cal-out]').textContent, tab: r.querySelector('.ui-calendar__day[tabindex="0"]').getAttribute('data-date') }; });
    await page.keyboard.press('ArrowRight'); await sleep(100);
    const ca2 = await page.evaluate(() => { const r = document.querySelector('[data-cal-main]'); return { focus: document.activeElement.getAttribute('data-date'), tab: r.querySelector('.ui-calendar__day[tabindex="0"]').getAttribute('data-date') }; });
    const caPrev = await page.locator('[data-cal-main] [data-calendar-prev]').isDisabled();
    await page.locator('[data-cal-main] [data-calendar-next]').click(); await sleep(110);
    const ca3 = await page.evaluate(() => { const r = document.querySelector('[data-cal-main]'); return { title: r.querySelector('.ui-calendar__title').textContent, month: UIKit.get(r, 'calendar').month, out: document.querySelector('[data-cal-out]').textContent }; });
    await page.locator('[data-cal-main] [data-calendar-prev]').click(); await sleep(110);
    const ca3b = await page.evaluate(() => { const r = document.querySelector('[data-cal-main]'); return { title: r.querySelector('.ui-calendar__title').textContent, month: UIKit.get(r, 'calendar').month }; });
    await page.locator('[data-cal-clear]').click(); await sleep(110);
    const ca4 = await page.evaluate(() => { const r = document.querySelector('[data-cal-main]'); return { val: UIKit.get(r, 'calendar').value, selCount: r.querySelectorAll('.ui-calendar__cell[aria-selected="true"]').length }; });
    const cr0 = await page.evaluate(() => { const r = document.querySelector('[data-cal-range]'); const cell = r.querySelector('.ui-calendar__cell.is-in-range'); return { val: UIKit.get(r, 'calendar').value, inRange: r.querySelectorAll('.ui-calendar__cell.is-in-range').length, start: r.querySelector('.is-range-start .ui-calendar__day').getAttribute('data-date'), end: r.querySelector('.is-range-end .ui-calendar__day').getAttribute('data-date'), inBg: cell ? getComputedStyle(cell.querySelector('.ui-calendar__day')).backgroundColor : '', startBg: getComputedStyle(r.querySelector('.is-range-start .ui-calendar__day')).backgroundColor }; });
    await page.locator('[data-cal-range] .ui-calendar__day[data-date="2026-12-21"]').click();
    await page.locator('[data-cal-range] .ui-calendar__day[data-date="2026-12-24"]').click(); await sleep(140);
    const cr1 = await page.evaluate(() => { const r = document.querySelector('[data-cal-range]'); return { val: UIKit.get(r, 'calendar').value, vals: UIKit.get(r, 'calendar').values }; });
    const caEn = await page.evaluate(() => { const r = document.querySelector('[data-cal-en]'); return { weekdays: [...r.querySelectorAll('.ui-calendar__weekday')].map((x) => x.textContent.trim()), title: r.querySelector('.ui-calendar__title').textContent }; });
    if (ca0.title !== 'Декабрь 2026 г.' || ca0.sel !== '2026-12-23' || !ca0.disabled || ca0.today !== '2026-12-23' || ca0.prev !== 'Предыдущий месяц' || ca1.val !== '2026-12-28' || ca1.sel !== '2026-12-28' || !/2026-12-28/.test(ca1.out) || ca1.tab !== '2026-12-28' || ca2.focus !== '2026-12-29' || ca2.tab !== '2026-12-29' || !caPrev || ca3.title !== 'Январь 2027 г.' || ca3.month.month !== 1 || !/month/.test(ca3.out) || ca3b.title !== 'Декабрь 2026 г.' || ca3b.month.month !== 12 || ca4.val !== '' || ca4.selCount !== 0 || cr0.val !== '2026-12-10,2026-12-18' || cr0.start !== '2026-12-10' || cr0.end !== '2026-12-18' || cr0.inRange <= 3 || cr0.inBg === cr0.startBg || cr1.val !== '2026-12-21,2026-12-24' || !caEn.weekdays[0].toLowerCase().startsWith('sun') || !caEn.weekdays[6].toLowerCase().startsWith('sat') || !/December 2026/.test(caEn.title)) fail('calendar: ' + JSON.stringify({ ca0, ca1, ca2, caPrev, ca3, ca3b, ca4, cr0, cr1, caEn }));
    else ok('calendar: декабрь 2026, выбран 23-е, min-даты disabled и aria-current; клик 28-го + стрелка → 29-е, границы месяцев (prev disabled на декабре, next → янв 2027), clear, диапазон 21–24 с мягкой заливкой середины, en-US + week-start=0; события change/month');

    /* DatePicker */
    await goto(page, '/showcase/#/date-picker'); await sleep(160);
    const dp0 = await page.evaluate(() => { const r = document.querySelector('[data-dp-single]'); return { input: r.querySelector('[data-date-picker-input]').value, hidden: r.querySelector('[data-date-picker-value]').value, ph: r.querySelector('[data-date-picker-input]').placeholder, toggle: r.querySelector('.ui-date-picker__toggle').getAttribute('aria-label'), clearLabel: r.querySelector('.ui-date-picker__clear').getAttribute('aria-label') }; });
    await page.locator('[data-dp-single] [data-date-picker-input]').click(); await sleep(420);
    const dp1 = await page.evaluate(() => { const r = document.querySelector('[data-dp-single]'); const p = document.querySelector('.ui-date-picker__popup:not([hidden])'); const rect = p.getBoundingClientRect(); return { open: r.getAttribute('data-open'), parentBody: p.parentElement === document.body, popOpen: p.getAttribute('data-open'), cal: !!UIKit.get(p.querySelector('[data-ui-calendar]'), 'calendar'), focusDay: document.activeElement.classList.contains('ui-calendar__day'), inView: rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight, day: document.activeElement.getAttribute('data-date') }; });
    await page.locator('.ui-date-picker__popup:not([hidden]) [data-date="2026-12-28"]').click(); await sleep(420);
    const dp2 = await page.evaluate(() => { const r = document.querySelector('[data-dp-single]'); return { input: r.querySelector('[data-date-picker-input]').value, hidden: r.querySelector('[data-date-picker-value]').value, open: r.getAttribute('data-open'), popHidden: !document.querySelector('.ui-date-picker__popup:not([hidden])'), focusInput: document.activeElement === r.querySelector('[data-date-picker-input]'), out: document.querySelector('[data-dp-out]').textContent }; });
    await page.keyboard.press('ArrowDown'); await sleep(380);
    await page.keyboard.press('Escape'); await sleep(380);
    const dp3 = await page.evaluate(() => { const r = document.querySelector('[data-dp-single]'); return { open: r.getAttribute('data-open'), popHidden: !document.querySelector('.ui-date-picker__popup:not([hidden])'), focusInput: document.activeElement === r.querySelector('[data-date-picker-input]') }; });
    await page.locator('[data-dp-single] .ui-date-picker__clear').click(); await sleep(180);
    const dp4 = await page.evaluate(() => { const r = document.querySelector('[data-dp-single]'); return { input: r.querySelector('[data-date-picker-input]').value, hidden: r.querySelector('[data-date-picker-value]').value, clearHidden: r.querySelector('.ui-date-picker__clear').hidden }; });
    const dr0 = await page.evaluate(() => { const r = document.querySelector('[data-dp-range]'); return { input: r.querySelector('[data-date-picker-input]').value, hidden: r.querySelector('[data-date-picker-value]').value }; });
    await page.locator('[data-dp-range] [data-date-picker-input]').click(); await sleep(400);
    await page.locator('.ui-date-picker__popup:not([hidden]) [data-date="2026-12-21"]').click(); await sleep(160);
    const dr1 = await page.evaluate(() => { const r = document.querySelector('[data-dp-range]'); return { input: r.querySelector('[data-date-picker-input]').value, open: r.getAttribute('data-open'), popHidden: !document.querySelector('.ui-date-picker__popup:not([hidden])'), hidden: r.querySelector('[data-date-picker-value]').value }; });
    await page.locator('.ui-date-picker__popup:not([hidden]) [data-date="2026-12-24"]').click(); await sleep(420);
    const dr2 = await page.evaluate(() => { const r = document.querySelector('[data-dp-range]'); return { input: r.querySelector('[data-date-picker-input]').value, hidden: r.querySelector('[data-date-picker-value]').value, open: r.getAttribute('data-open'), popHidden: !document.querySelector('.ui-date-picker__popup:not([hidden])') }; });
    if (dp0.input !== '23.12.2026' || dp0.hidden !== '2026-12-23' || dp0.ph !== 'Выберите дату' || dp0.toggle !== 'Открыть календарь' || dp0.clearLabel !== 'Очистить' ||
        dp1.open !== 'true' || !dp1.parentBody || dp1.popOpen !== 'true' || !dp1.cal || !dp1.focusDay || !dp1.inView || dp1.day !== '2026-12-23' ||
        dp2.input !== '28.12.2026' || dp2.hidden !== '2026-12-28' || dp2.open || !dp2.popHidden || !dp2.focusInput || !/2026-12-28/.test(dp2.out) ||
        dp3.open || !dp3.popHidden || !dp3.focusInput || dp4.input !== '' || dp4.hidden !== '' || !dp4.clearHidden ||
        dr0.input !== '10.12.2026 — 18.12.2026' || dr0.hidden !== '2026-12-10,2026-12-18' || dr1.input !== '21.12.2026 — …' || dr1.open !== 'true' || dr1.popHidden || dr2.input !== '21.12.2026 — 24.12.2026' || dr2.hidden !== '2026-12-21,2026-12-24' || dr2.open || !dr2.popHidden) fail('date-picker: ' + JSON.stringify({ dp0, dp1, dp2, dp3, dp4, dr0, dr1, dr2 }));
    else ok('date-picker: поле 23.12.2026 + скрытый ISO, попап в body с Calendar (фокус на дне, в экране), выбор дня закрывает и возвращает фокус, Esc/клик очистки; range: 10–18 → первый клик 21 «— …», второй 24 закрывает; события change/close');

    /* ContextMenu */
    await goto(page, '/showcase/#/context-menu'); await sleep(160);
    await page.locator('[data-ctx-main] .ui-context-menu__area').click({ button: 'right' }); await sleep(320);
    const cm0 = await page.evaluate(() => { const r = document.querySelector('[data-ctx-main]'); const m = document.querySelector('.ui-context-menu__menu'); const rect = m.getBoundingClientRect(); return { open: r.getAttribute('data-open'), menuOpen: m.getAttribute('data-open'), hidden: m.hidden, parentBody: m.parentElement === document.body, focus: document.activeElement.getAttribute('data-value'), role: m.getAttribute('role'), inView: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight, out: document.querySelector('[data-ctx-out]').textContent }; });
    await page.keyboard.press('ArrowDown');
    const cm1 = await page.evaluate(() => document.activeElement.getAttribute('data-value'));
    await page.keyboard.press('Escape'); await sleep(250);
    const cm2 = await page.evaluate(() => { const r = document.querySelector('[data-ctx-main]'); return { open: r.getAttribute('data-open'), hidden: document.querySelector('.ui-context-menu__menu').hidden, focusArea: document.activeElement === r.querySelector('.ui-context-menu__area'), out: document.querySelector('[data-ctx-out]').textContent }; });
    await page.keyboard.press('Shift+F10'); await sleep(310);
    const cm3 = await page.evaluate(() => { const r = document.querySelector('[data-ctx-main]'); return { open: r.getAttribute('data-open'), focus: document.activeElement.getAttribute('data-value') }; });
    await page.keyboard.press('End'); await page.keyboard.press('Enter'); await sleep(250);
    const cm4 = await page.evaluate(() => { const r = document.querySelector('[data-ctx-main]'); return { open: r.getAttribute('data-open'), hidden: document.querySelector('.ui-context-menu__menu').hidden, out: document.querySelector('[data-ctx-out]').textContent, focusArea: document.activeElement === r.querySelector('.ui-context-menu__area') }; });
    if (cm0.open !== 'true' || cm0.menuOpen !== 'true' || cm0.hidden || !cm0.parentBody || cm0.focus !== 'open' || cm0.role !== 'menu' || !cm0.inView || !/open/.test(cm0.out) || cm1 !== 'pin' || cm2.open || !cm2.hidden || !cm2.focusArea || !/escape/.test(cm2.out) || cm3.open !== 'true' || cm3.focus !== 'open' || cm4.open || !cm4.hidden || !/"value":"delete"/.test(cm4.out) || !cm4.focusArea) fail('context-menu: ' + JSON.stringify({ cm0, cm1, cm2, cm3, cm4 }));
    else ok('context-menu: ПКМ открывает меню в body у курсора (в экране), фокус на первом пункте, ↓ двигает, Esc закрывает и возвращает фокус области; Shift+F10 открывает, End+Enter выбирает delete и возвращает фокус');

    /* HoverCard */
    await goto(page, '/showcase/#/hover-card'); await sleep(160);
    await page.locator('[data-hover-main] [data-hover-card-trigger]').hover(); await sleep(380);
    const hc0 = await page.evaluate(() => { const r = document.querySelector('[data-hover-main]'); const p = document.querySelector('[data-hover-card-panel]'); const t = r.querySelector('[data-hover-card-trigger]'); const rect = p.getBoundingClientRect(); return { open: r.getAttribute('data-open'), hidden: p.hidden, pOpen: p.getAttribute('data-open'), parentBody: p.parentElement === document.body, exp: t.getAttribute('aria-expanded'), role: p.getAttribute('role'), label: p.getAttribute('aria-label'), inView: rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight, out: document.querySelector('[data-hover-out]').textContent }; });
    const hcb = await page.locator('[data-hover-card-panel]').boundingBox();
    await page.mouse.move(hcb.x + hcb.width / 2, hcb.y + hcb.height / 2); await sleep(320);
    const hc1 = await page.evaluate(() => { const p = document.querySelector('[data-hover-card-panel]'); return { hidden: p.hidden, open: p.getAttribute('data-open') }; });
    await page.mouse.move(5, 5); await sleep(420);
    const hc2 = await page.evaluate(() => { const p = document.querySelector('[data-hover-card-panel]'); return { hidden: p.hidden }; });
    await page.evaluate(() => document.querySelector('[data-hover-main] [data-hover-card-trigger]').focus()); await sleep(120);
    const hc3 = await page.evaluate(() => { const p = document.querySelector('[data-hover-card-panel]'); return { hidden: p.hidden, out: document.querySelector('[data-hover-out]').textContent }; });
    await page.keyboard.press('Tab'); await sleep(80);
    const hc4 = await page.evaluate(() => { const p = document.querySelector('[data-hover-card-panel]'); return { inPanel: p.contains(document.activeElement), text: document.activeElement.textContent.trim() }; });
    await page.keyboard.press('Escape'); await sleep(300);
    const hc5 = await page.evaluate(() => { const r = document.querySelector('[data-hover-main]'); const p = document.querySelector('[data-hover-card-panel]'); return { hidden: p.hidden, open: r.getAttribute('data-open'), focusTrigger: document.activeElement === r.querySelector('[data-hover-card-trigger]'), out: document.querySelector('[data-hover-out]').textContent }; });
    if (hc0.open !== 'true' || hc0.hidden || hc0.pOpen !== 'true' || !hc0.parentBody || hc0.exp !== 'true' || hc0.role !== 'dialog' || !hc0.inView || !/hover/.test(hc0.out) || hc1.hidden || hc1.open !== 'true' || !hc2.hidden || hc3.hidden || !/focus/.test(hc3.out) || !hc4.inPanel || !hc5.hidden || hc5.open || !hc5.focusTrigger || !/escape/.test(hc5.out)) fail('hover-card: ' + JSON.stringify({ hc0, hc1, hc2, hc3, hc4, hc5 }));
    else ok('hover-card: hover открывает панель в body (в экране, role=dialog, aria-expanded), курсор на панели удерживает её, уход закрывает; focus открывает сразу, Tab ведёт в ссылку панели, Esc закрывает без повторного открытия и возвращает фокус');

    /* NavigationMenu */
    await goto(page, '/showcase/#/navigation-menu'); await sleep(160);
    const nTrig = page.locator('[data-nav-main] .ui-navigation-menu__trigger');
    await nTrig.nth(0).hover(); await sleep(280);
    const nv0 = await page.evaluate(() => { const r = document.querySelector('[data-nav-main]'); const p = r.querySelectorAll('[data-nav-panel]')[0]; const t = r.querySelectorAll('.ui-navigation-menu__trigger')[0]; const rect = p.getBoundingClientRect(); return { open: r.getAttribute('data-open'), hidden: p.hidden, pOpen: p.getAttribute('data-open'), exp: t.getAttribute('aria-expanded'), idx: UIKit.get(r, 'navigation-menu').index, out: document.querySelector('[data-nav-out]').textContent, fits: rect.right <= innerWidth && rect.width > 300 }; });
    const npb = await page.locator('[data-nav-main] [data-nav-panel]').nth(0).boundingBox();
    await page.mouse.move(npb.x + npb.width / 2, npb.y + npb.height / 2); await sleep(340);
    const nv1 = await page.evaluate(() => { const p = document.querySelectorAll('[data-nav-main] [data-nav-panel]')[0]; return { hidden: p.hidden, open: p.getAttribute('data-open') }; });
    await page.mouse.move(5, 5); await sleep(490);
    const nv2 = await page.evaluate(() => { const r = document.querySelector('[data-nav-main]'); return { open: r.getAttribute('data-open'), hidden: r.querySelectorAll('[data-nav-panel]')[0].hidden, out: document.querySelector('[data-nav-out]').textContent }; });
    await nTrig.nth(0).click(); await sleep(210);
    await nTrig.nth(1).click(); await sleep(230);
    const nv3 = await page.evaluate(() => { const r = document.querySelector('[data-nav-main]'); return { idx: UIKit.get(r, 'navigation-menu').index, p0: r.querySelectorAll('[data-nav-panel]')[0].hidden, p1: r.querySelectorAll('[data-nav-panel]')[1].hidden, exp1: r.querySelectorAll('.ui-navigation-menu__trigger')[1].getAttribute('aria-expanded') }; });
    await page.keyboard.press('Escape'); await sleep(340);
    const nv4 = await page.evaluate(() => { const r = document.querySelector('[data-nav-main]'); return { open: r.getAttribute('data-open'), p1Hidden: r.querySelectorAll('[data-nav-panel]')[1].hidden, focusTrig: document.activeElement === r.querySelectorAll('.ui-navigation-menu__trigger')[1], out: document.querySelector('[data-nav-out]').textContent }; });
    await nTrig.nth(0).focus(); await page.keyboard.press('ArrowDown'); await sleep(180);
    const nv5 = await page.evaluate(() => { const r = document.querySelector('[data-nav-main]'); const p = r.querySelectorAll('[data-nav-panel]')[0]; return { openIdx: UIKit.get(r, 'navigation-menu').index, focusInPanel: p.contains(document.activeElement) }; });
    await page.keyboard.press('Escape'); await sleep(290); await page.keyboard.press('ArrowRight'); await sleep(80);
    const nv6 = await page.evaluate(() => ({ text: document.activeElement.textContent.trim().slice(0, 12), isTrigger: document.activeElement.classList.contains('ui-navigation-menu__trigger') }));
    if (nv0.open !== 'true' || nv0.hidden || nv0.pOpen !== 'true' || nv0.exp !== 'true' || nv0.idx !== 0 || !nv0.fits || !/open/.test(nv0.out) || nv1.hidden || nv2.open !== null || !nv2.hidden || !/hover/.test(nv2.out) || nv3.idx !== 1 || !nv3.p0 || nv3.p1 || nv3.exp1 !== 'true' || nv4.open !== null || !nv4.p1Hidden || !nv4.focusTrig || !/escape/.test(nv4.out) || nv5.openIdx !== 0 || !nv5.focusInPanel || !nv6.isTrigger || !/Решения/.test(nv6.text)) fail('navigation-menu: ' + JSON.stringify({ nv0, nv1, nv2, nv3, nv4, nv5, nv6 }));
    else ok('navigation-menu: hover открывает панель в пределах экрана, курсор в панели удерживает, уход закрывает; клик по триггерам переключает меню (hover+клик не закрывает повторно), Esc возвращает фокус; ArrowDown открывает и фокусирует ссылку, ArrowRight двигает триггеры');

    /* Menubar */
    await goto(page, '/showcase/#/menubar'); await sleep(160);
    const mb0 = await page.evaluate(() => { const r = document.querySelector('[data-mb-main]'); return { triggers: [...r.querySelectorAll('.ui-menubar__trigger')].map((b) => b.textContent.trim() + ':' + b.getAttribute('tabindex') + ':' + b.getAttribute('aria-expanded')), role: r.getAttribute('role') }; });
    await page.locator('[data-mb-main] .ui-menubar__trigger').nth(0).click(); await sleep(250);
    const mb1 = await page.evaluate(() => { const r = document.querySelector('[data-mb-main]'); const dd = r.querySelectorAll('.ui-menubar__dropdown')[0]; return { hidden: dd.hidden, open: dd.getAttribute('data-open'), exp: r.querySelectorAll('.ui-menubar__trigger')[0].getAttribute('aria-expanded'), focus: document.activeElement.getAttribute('data-value'), out: document.querySelector('[data-mb-out]').textContent }; });
    await page.keyboard.press('ArrowDown');
    const mb2 = await page.evaluate(() => document.activeElement.getAttribute('data-value'));
    await page.keyboard.press('ArrowRight'); await sleep(170);
    const mb3 = await page.evaluate(() => { const r = document.querySelector('[data-mb-main]'); return { idx: UIKit.get(r, 'menubar').index, focus: document.activeElement.getAttribute('data-value'), d0: r.querySelectorAll('.ui-menubar__dropdown')[0].hidden, d1: r.querySelectorAll('.ui-menubar__dropdown')[1].hidden }; });
    await page.keyboard.press('Escape'); await sleep(250);
    const mb4 = await page.evaluate(() => { const r = document.querySelector('[data-mb-main]'); return { idx: UIKit.get(r, 'menubar').index, focusTrig: document.activeElement === r.querySelectorAll('.ui-menubar__trigger')[1], d1: r.querySelectorAll('.ui-menubar__dropdown')[1].hidden, out: document.querySelector('[data-mb-out]').textContent }; });
    await page.keyboard.press('ArrowLeft');
    const mb5 = await page.evaluate(() => ({ text: document.activeElement.textContent.trim(), tab: document.activeElement.getAttribute('tabindex') }));
    await page.keyboard.press('ArrowDown'); await sleep(170);
    await page.keyboard.press('End');
    const mb6 = await page.evaluate(() => document.activeElement.getAttribute('data-value'));
    await page.keyboard.press('Enter'); await sleep(210);
    const mb7 = await page.evaluate(() => { const r = document.querySelector('[data-mb-main]'); return { idx: UIKit.get(r, 'menubar').index, hidden: r.querySelectorAll('.ui-menubar__dropdown')[0].hidden, out: document.querySelector('[data-mb-out]').textContent, focusTrig: document.activeElement === r.querySelectorAll('.ui-menubar__trigger')[0] }; });
    await page.locator('[data-mb-main] .ui-menubar__trigger').nth(2).click(); await sleep(250);
    const mb8 = await page.evaluate(() => { const r = document.querySelector('[data-mb-main]'); const dd = r.querySelectorAll('.ui-menubar__dropdown')[2]; const rect = dd.getBoundingClientRect(); return { open: !dd.hidden && dd.getAttribute('data-open') === 'true', inView: rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight, idx: UIKit.get(r, 'menubar').index }; });
    if (mb0.role !== 'menubar' || mb0.triggers.join('|') !== 'Файл:0:false|Правка:-1:false|Вид:-1:false' || mb1.open !== 'true' || mb1.hidden || mb1.exp !== 'true' || mb1.focus !== 'new' || !/open/.test(mb1.out) || mb2 !== 'open' || mb3.idx !== 1 || mb3.focus !== 'undo' || !mb3.d0 || mb3.d1 || mb4.idx !== -1 || !mb4.focusTrig || !mb4.d1 || !/escape/.test(mb4.out) || mb5.text !== 'Файл' || mb5.tab !== '0' || mb6 !== 'delete' || mb7.idx !== -1 || !mb7.hidden || !/"value":"delete"/.test(mb7.out) || !mb7.focusTrig || !mb8.open || !mb8.inView || mb8.idx !== 2) fail('menubar: ' + JSON.stringify({ mb0, mb1, mb2, mb3, mb4, mb5, mb6, mb7, mb8 }));
    else ok('menubar: roving tabindex (Файл=0), клик открывает и фокусирует «Новый портфель» (aria-expanded), ↓/→ переключают меню (Правка → «Отменить»), Esc закрывает с возвратом фокуса, ← ведёт на «Файл», ↓+End выбирает delete и возвращает фокус; меню «Вид» в пределах экрана');

    if (errors.length) fail('волна 6 (desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 6 (desktop): консоль чистая');
    await context.close();
  }

  /* Волна 6 — мобильный 390: навигация-аккордеон, menubar, date-picker */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    await goto(page, '/showcase/#/navigation-menu'); await sleep(180);
    await page.locator('[data-nav-main] .ui-navigation-menu__trigger').nth(0).click(); await sleep(280);
    const mn0 = await page.evaluate(() => { const r = document.querySelector('[data-nav-main]'); const p = r.querySelectorAll('[data-nav-panel]')[0]; const rect = p.getBoundingClientRect(); return { hidden: p.hidden, pos: getComputedStyle(p).position, ow: document.documentElement.scrollWidth > innerWidth + 1, right: Math.round(rect.right), iw: innerWidth, triggerH: Math.round(r.querySelectorAll('.ui-navigation-menu__trigger')[0].getBoundingClientRect().height) }; });
    await goto(page, '/showcase/#/menubar'); await sleep(160);
    await page.locator('[data-mb-main] .ui-menubar__trigger').nth(2).click(); await sleep(260);
    const mn1 = await page.evaluate(() => { const r = document.querySelector('[data-mb-main]'); const dd = r.querySelectorAll('.ui-menubar__dropdown')[2]; const rect = dd.getBoundingClientRect(); return { open: dd.getAttribute('data-open') === 'true', inView: rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight, ow: document.documentElement.scrollWidth > innerWidth + 1, h: Math.round(r.querySelector('.ui-menubar__trigger').getBoundingClientRect().height) }; });
    await goto(page, '/showcase/#/date-picker'); await sleep(160);
    await page.locator('[data-dp-single] [data-date-picker-input]').click(); await sleep(420);
    const mn2 = await page.evaluate(() => { const p = document.querySelector('.ui-date-picker__popup:not([hidden])'); const rect = p.getBoundingClientRect(); return { inView: rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight, ow: document.documentElement.scrollWidth > innerWidth + 1, cell: Math.round(p.querySelector('.ui-calendar__day').getBoundingClientRect().height), nav: Math.round(p.querySelector('.ui-calendar__nav').getBoundingClientRect().height) }; });
    if (!(!mn0.hidden && mn0.pos === 'static' && !mn0.ow && mn0.right <= mn0.iw && mn0.triggerH === 44) || !(mn1.open && mn1.inView && !mn1.ow && mn1.h === 44) || !(mn2.inView && !mn2.ow && mn2.cell === 44 && mn2.nav === 44)) fail('волна 6 (390): ' + JSON.stringify({ mn0, mn1, mn2 }));
    else ok('волна 6 (390): navigation-menu — статичная панель-аккордеон (триггер 44px), menubar — последнее меню в экране (триггер 44px), date-picker — попап в экране, ячейки и навигация 44px, без переполнения');
    if (errors.length) fail('волна 6 (390): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 6 (390): консоль чистая');
    await context.close();
  }
}
