/* ui-kit · qa · RTL: зеркалирование и порталы */
export const name = 'rtl';
export const weight = 165;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ RTL (1440 + 390): фикстура dir="rtl" на #/tokens ═══════════════ */
  log('▸ RTL — зеркалирование, порталы, клавиатура и значения');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await goto(page, '/showcase/#/tokens');
    await sleep(500);
    await page.evaluate(() => document.querySelector('[data-rtl-fixture]').scrollIntoView({ block: 'start' }));
    await sleep(200);
    const rtl0 = await page.evaluate(() => {
      const f = document.querySelector('[data-rtl-fixture]');
      const r = (el) => el.getBoundingClientRect();
      const asst = f.querySelector('.ui-message[data-role="assistant"] .ui-message__bubble');
      const user = f.querySelector('.ui-message[data-role="user"] .ui-message__bubble');
      const avA = f.querySelector('.ui-message[data-role="assistant"] .ui-message__avatar');
      const avU = f.querySelector('.ui-message[data-role="user"] .ui-message__avatar');
      const ths = [...f.querySelectorAll('.ui-data-table thead th')];
      const numTd = f.querySelector('.ui-data-table td.ui-table__num');
      const dpRoot = f.querySelector('[data-rtl-date]');
      const input = dpRoot.querySelector('.ui-date-picker__input');
      const toggle = dpRoot.querySelector('.ui-date-picker__toggle');
      const clear = dpRoot.querySelector('.ui-date-picker__clear');
      const sw = f.querySelector('.ui-switch input');
      return {
        dir: getComputedStyle(f).direction, sw: document.documentElement.scrollWidth, iw: innerWidth,
        fOverflow: f.scrollWidth > f.clientWidth + 1,
        asstRight: r(asst).right, userLeft: r(user).left, avAx: r(avA).left, avUx: r(avU).left,
        th0x: r(ths[0]).left, thLastx: r(ths[ths.length - 1]).left,
        numDir: getComputedStyle(numTd).direction, numAlign: getComputedStyle(numTd).textAlign,
        dpInL: r(input).left, dpToggleL: r(toggle).left, dpClearL: r(clear).left,
        swTransform: getComputedStyle(sw, '::before').transform,
        tableApi: !!UIKit.get(f.querySelector('[data-rtl-table]'), 'data-table'),
        tableSort: f.querySelector('[data-rtl-table] th[data-key="apy"]').getAttribute('aria-sort')
      };
    });
    const rtlOk0 = rtl0.dir === 'rtl' && rtl0.sw <= rtl0.iw + 1 && rtl0.fOverflow === false
      && rtl0.asstRight > rtl0.userLeft && rtl0.avAx > rtl0.avUx
      && rtl0.th0x > rtl0.thLastx && rtl0.numDir === 'ltr' && /left|start/.test(rtl0.numAlign)
      && rtl0.dpToggleL <= rtl0.dpInL + 1 && rtl0.dpClearL > rtl0.dpToggleL
      && /-18(\.\d+)?[,\s)]/.test(rtl0.swTransform) && rtl0.tableApi && rtl0.tableSort === 'descending';
    if (!rtlOk0) fail('RTL: фикстура/сообщения/таблица/switch → ' + JSON.stringify(rtl0).slice(0, 1000));
    else ok('RTL: фикстура dir="rtl" без переполнения; Message зеркалирован (assistant справа, user слева); DataTable — колонки зеркалированы, числа LTR; кнопки DatePicker слева; Switch-бегунок влево');

    /* Select: портал по inline-start (правый край триггера) */
    await page.evaluate(() => { const s = document.querySelector('[data-rtl-select]'); s.closest('.ui-select-wrap').querySelector('.ui-select__trigger').click(); });
    await sleep(260);
    const rtlSel = await page.evaluate(() => {
      const trg = document.querySelector('[data-rtl-select]').closest('.ui-select-wrap').querySelector('.ui-select__trigger');
      const p = document.querySelector('.ui-select__popup:not([hidden])');
      if (!p) return { open: false };
      const tr = trg.getBoundingClientRect(), pr = p.getBoundingClientRect();
      return { open: true, dir: p.getAttribute('dir'), pdir: getComputedStyle(p).direction, aligned: Math.abs(pr.right - tr.right) <= 2, inView: pr.left >= 0 && pr.right <= innerWidth, w: Math.round(pr.width), tw: Math.round(tr.width), align: getComputedStyle(p.querySelector('.ui-select__option')).textAlign };
    });
    await page.evaluate(() => { const p = document.querySelector('.ui-select__popup:not([hidden])'); if (p) p.querySelectorAll('.ui-select__option')[2].click(); });
    await sleep(200);
    const rtlSelOut = await page.evaluate(() => ({ val: document.querySelector('[data-rtl-select]').value, out: document.querySelector('[data-rtl-out]').textContent }));
    if (!(rtlSel.open && rtlSel.dir === 'rtl' && rtlSel.pdir === 'rtl' && rtlSel.aligned && rtlSel.inView && rtlSel.align === 'start' && rtlSelOut.val === 'delta' && rtlSelOut.out.includes('ui:select:change'))) {
      fail('RTL: Select-портал → ' + JSON.stringify({ rtlSel, rtlSelOut }));
    } else ok('RTL: Select — портал получает dir="rtl", выровнен по правому краю триггера (inline-start), option text-align:start, выбор работает');

    /* DatePicker: портал, календарь, выбор */
    await page.evaluate(() => document.querySelector('[data-rtl-date] .ui-date-picker__input').click());
    await sleep(420);
    const rtlDp = await page.evaluate(() => {
      const ctrl = document.querySelector('[data-rtl-date] .ui-date-picker__control');
      const p = document.querySelector('.ui-date-picker__popup:not([hidden])');
      if (!p) return { open: false };
      const cr = ctrl.getBoundingClientRect(), pr = p.getBoundingClientRect();
      const wd = [...p.querySelectorAll('.ui-calendar__weekday')];
      return {
        open: true, dir: p.getAttribute('dir'), calDir: getComputedStyle(p.querySelector('.ui-calendar')).direction,
        aligned: Math.abs(pr.right - cr.right) <= 2, inView: pr.left >= 0 && pr.right <= innerWidth,
        wdMirrored: wd.length ? wd[0].getBoundingClientRect().left > wd[wd.length - 1].getBoundingClientRect().left : false,
        days: p.querySelectorAll('.ui-calendar__day').length
      };
    });
    /* клавиатура календаря в RTL: фокус на выбранном дне (23 дек), ArrowLeft → следующий день (24 дек) */
    await page.keyboard.press('ArrowLeft');
    await sleep(140);
    const rtlCalKb = await page.evaluate(() => { const a = document.activeElement; return { date: a ? a.getAttribute('data-date') : null }; });
    await page.evaluate(() => { const p = document.querySelector('.ui-date-picker__popup:not([hidden])'); const d = p ? p.querySelector('.ui-calendar__day[data-date="2026-12-10"]') : null; if (d) d.click(); });
    await sleep(260);
    const rtlDpOut = await page.evaluate(() => ({ val: document.querySelector('[data-rtl-date]').getAttribute('data-value'), input: document.querySelector('[data-rtl-date] .ui-date-picker__input').value, out: document.querySelector('[data-rtl-out]').textContent, closed: !document.querySelector('.ui-date-picker__popup:not([hidden])') }));
    if (!(rtlDp.open && rtlDp.dir === 'rtl' && rtlDp.calDir === 'rtl' && rtlDp.aligned && rtlDp.inView && rtlDp.wdMirrored && rtlDp.days >= 28
      && rtlCalKb.date === '2026-12-24' && rtlDpOut.val === '2026-12-10' && /10\.12\.2026/.test(rtlDpOut.input) && rtlDpOut.out.includes('ui:date-picker:change') && rtlDpOut.closed)) {
      fail('RTL: DatePicker/Calendar → ' + JSON.stringify({ rtlDp, rtlCalKb, rtlDpOut }));
    } else ok('RTL: DatePicker — попап dir="rtl" по правому краю контрола, календарь зеркалирован (пн справа), ArrowLeft → следующий день, выбор даты работает');

    /* DropdownMenu: портал по inline-start */
    await page.evaluate(() => document.querySelector('[data-rtl-dropdown] [data-dropdown-trigger]').click());
    await sleep(300);
    const rtlDd = await page.evaluate(() => {
      const trg = document.querySelector('[data-rtl-dropdown] [data-dropdown-trigger]');
      const m = document.querySelector('.ui-dropdown[data-open="true"]');
      if (!m) return { open: false };
      const tr = trg.getBoundingClientRect(), mr = m.getBoundingClientRect();
      const item = m.querySelector('.ui-dropdown__item');
      const kbd = m.querySelector('.ui-kbd');
      return { open: true, dir: m.getAttribute('dir'), aligned: Math.abs(mr.right - tr.right) <= 2, inView: mr.left >= 0 && mr.right <= innerWidth, align: getComputedStyle(item).textAlign, kbdLeftOfText: !kbd || kbd.getBoundingClientRect().left < item.querySelector('span').getBoundingClientRect().left };
    });
    await page.evaluate(() => { const m = document.querySelector('.ui-dropdown[data-open="true"]'); if (m) m.querySelector('.ui-dropdown__item').click(); });
    await sleep(200);
    const rtlDdOut = await page.evaluate(() => document.querySelector('[data-rtl-out]').textContent);
    if (!(rtlDd.open && rtlDd.dir === 'rtl' && rtlDd.aligned && rtlDd.inView && rtlDd.align === 'start' && rtlDd.kbdLeftOfText && rtlDdOut.includes('ui:dropdown-menu:select'))) {
      fail('RTL: DropdownMenu → ' + JSON.stringify({ rtlDd, rtlDdOut }));
    } else ok('RTL: DropdownMenu — портал dir="rtl" по правому краю триггера, kbd слева от текста, выбор и событие работают');

    /* Slider в RTL: значение 20 → бегунок у правого края, ArrowLeft увеличивает */
    const rtlSl = await page.evaluate(() => {
      const f = document.querySelector('[data-rtl-fixture]');
      const el = document.createElement('div');
      el.className = 'ui-slider';
      el.setAttribute('data-ui-slider', '');
      el.setAttribute('data-min', '0');
      el.setAttribute('data-max', '100');
      el.setAttribute('data-value', '20');
      el.setAttribute('data-rtl-slider', '');
      el.style.width = '300px';
      f.appendChild(el);
      UIKit.mount(el);
      const api = UIKit.get(el, 'slider');
      const track = el.querySelector('.ui-slider__track');
      const thumb = el.querySelector('.ui-slider__thumb');
      const tr = track.getBoundingClientRect(), hr = thumb.getBoundingClientRect();
      const pos = (hr.left + hr.width / 2 - tr.left) / tr.width;
      thumb.focus();
      return { api: !!api, value: api && api.value, pos: Math.round(pos * 100) / 100, fillW: Math.round(el.querySelector('.ui-slider__fill').getBoundingClientRect().width / tr.width * 100) };
    });
    await page.keyboard.press('ArrowLeft');
    await sleep(100);
    const rtlSl2 = await page.evaluate(() => UIKit.get(document.querySelector('[data-rtl-slider]'), 'slider').value);
    await page.keyboard.press('ArrowRight');
    await sleep(100);
    const rtlSl3 = await page.evaluate(() => UIKit.get(document.querySelector('[data-rtl-slider]'), 'slider').value);
    await page.evaluate(() => { const el = document.querySelector('[data-rtl-slider]'); UIKit.destroy(el); el.remove(); });
    if (!(rtlSl.api && rtlSl.value === 20 && rtlSl.pos >= 0.72 && rtlSl.pos <= 0.86 && rtlSl.fillW >= 15 && rtlSl.fillW <= 25 && rtlSl2 === 21 && rtlSl3 === 20)) {
      fail('RTL: Slider → ' + JSON.stringify({ rtlSl, rtlSl2, rtlSl3 }));
    } else ok('RTL: Slider зеркалит значение (20% → бегунок справа, заливка справа), ArrowLeft увеличивает, ArrowRight уменьшает');

    await shot(page, 'rtl-tokens-1440');
    if (errors.length) fail('RTL (1440): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('RTL (1440): консоль чистая');
    await context.close();
  }
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    await goto(page, '/showcase/#/tokens');
    await sleep(500);
    const r390 = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, dir: getComputedStyle(document.querySelector('[data-rtl-fixture]')).direction }));
    await page.evaluate(() => { const s = document.querySelector('[data-rtl-select]'); s.closest('.ui-select-wrap').querySelector('.ui-select__trigger').click(); });
    await sleep(300);
    const r390s = await page.evaluate(() => { const p = document.querySelector('.ui-select__popup:not([hidden])'); if (!p) return null; const r = p.getBoundingClientRect(); return { l: r.left, r: r.right, iw: innerWidth, dir: p.getAttribute('dir'), ow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await page.keyboard.press('Escape');
    await sleep(200);
    await page.evaluate(() => document.querySelector('[data-rtl-date] .ui-date-picker__input').click());
    await sleep(420);
    const r390d = await page.evaluate(() => { const p = document.querySelector('.ui-date-picker__popup:not([hidden])'); if (!p) return null; const r = p.getBoundingClientRect(); return { inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, dir: p.getAttribute('dir'), ow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    await page.keyboard.press('Escape');
    await sleep(200);
    if (!(r390.dir === 'rtl' && r390.sw <= r390.iw + 1 && r390s && r390s.dir === 'rtl' && r390s.l >= 0 && r390s.r <= r390s.iw + 1 && !r390s.ow && r390d && r390d.dir === 'rtl' && r390d.inView && !r390d.ow)) {
      fail('RTL (390): ' + JSON.stringify({ r390, r390s, r390d }));
    } else ok('RTL (390): #/tokens без переполнения, попапы Select и DatePicker в экране, dir="rtl"');
    if (errors.length) fail('RTL (390): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('RTL (390): консоль чистая');
    await context.close();
  }
}
