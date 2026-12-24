/* ui-kit · qa · Волна 1: компоненты и формы */
export const name = 'wave1';
export const weight = 197;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ Волна 1: компоненты и формы ════════════════════════════════════ */
  log('▸ Волна 1 — компоненты и формы');
  const wave1 = ['button', 'icon-button', 'link', 'badge', 'avatar', 'spinner', 'skeleton', 'divider', 'kbd', 'field', 'input', 'textarea', 'select', 'checkbox', 'radio', 'switch', 'segmented'];
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    let rendered = 0;
    for (const id of wave1) {
      await goto(page, '/showcase/#/' + id);
      const count = await page.locator('.sc-page-body .sc-example').count();
      if (!count) fail(`showcase «${id}»: нет примеров`);
      else rendered++;
      const leaked = await page.evaluate(() => /\bundefined\b|\bNaN\b/.test(document.querySelector('.sc-page-body').innerText));
      if (leaked) fail(`showcase «${id}»: в тексте страницы просочился undefined/NaN (проверь аргументы SC.section/SC.example)`);
      const o = await noOverflow(page);
      if (o.overflow) fail(`showcase «${id}» 1440: горизонтальный скролл (${o.sw} > ${o.iw})`);
    }
    ok(`showcase волны 1: ${rendered}/${wave1.length} страниц отрисованы, переполнения нет`);

    await goto(page, '/showcase/#/button'); await shot(page, 'button-1440', true);
    await goto(page, '/showcase/#/field'); await shot(page, 'field-1440', true);
    await goto(page, '/showcase/#/segmented'); await shot(page, 'segmented-1440', true);
    await goto(page, '/showcase/#/icon-button'); await shot(page, 'icon-button-1440', true);

    /* focus-visible с клавиатуры на Button */
    await goto(page, '/showcase/#/button');
    let focusedBtn = false;
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate(() => !!(document.activeElement && document.activeElement.closest('.sc-page-body .ui-btn')))) { focusedBtn = true; break; }
    }
    const ring = await page.evaluate(() => { const ae = document.activeElement; const cs = getComputedStyle(ae); return { style: cs.outlineStyle, width: cs.outlineWidth, text: (ae.textContent || '').trim().slice(0, 24) }; });
    if (!focusedBtn || ring.style === 'none' || parseFloat(ring.width) < 2) fail(`button: focus-visible с клавиатуры не виден (${JSON.stringify(ring)})`);
    else ok(`button: focus-visible с клавиатуры — ${ring.width} ${ring.style} («${ring.text}»)`);

    /* Segmented: клик, стрелки, API */
    await goto(page, '/showcase/#/segmented');
    const segItems = page.locator('#seg-main .ui-segmented__item');
    const knobLeft = () => page.evaluate(() => document.querySelector('#seg-main .ui-segmented__knob').getBoundingClientRect().left);
    const k0 = await knobLeft();
    await segItems.nth(1).click();
    await sleep(700);
    const k1 = await knobLeft();
    const segOut = await page.locator('[data-seg-out]').textContent();
    if ((await segItems.nth(1).getAttribute('aria-checked')) !== 'true' || !/yearly/.test(segOut) || Math.abs(k1 - k0) < 20) {
      fail(`segmented: клик (checked=${await segItems.nth(1).getAttribute('aria-checked')}, out=«${segOut}», knob ${k0.toFixed(1)}→${k1.toFixed(1)})`);
    } else ok('segmented: клик двигает бегунок и шлёт ui:segmented:change');
    await segItems.nth(1).focus();
    await page.keyboard.press('ArrowLeft');
    await sleep(650);
    if ((await segItems.nth(0).getAttribute('aria-checked')) !== 'true') fail('segmented: ArrowLeft не выбирает предыдущий пункт');
    else ok('segmented: клавиатура (стрелки, roving tabindex)');
    await page.locator('[data-seg-api="yearly"]').click();
    await sleep(650);
    if (!/yearly/.test(await page.locator('[data-seg-out]').textContent())) fail('segmented: API set() не сработал');
    else ok('segmented: API set()');
    const segSeated = await page.evaluate(() => [...document.querySelectorAll('[data-ui-segmented]')].length >= 4 && [...document.querySelectorAll('[data-ui-segmented]')].every((s) => UIKit.has(s, 'segmented')));
    if (!segSeated) fail('segmented: не все экземпляры смонтированы'); else ok('segmented: все экземпляры смонтированы автоматически');

    /* Field: реальная форма */
    await goto(page, '/showcase/#/field');
    await page.locator('#sc-demo-form button[type="submit"]').click();
    await sleep(120);
    const invalidCount = await page.locator('#sc-demo-form .ui-field[data-state="invalid"]').count();
    if (invalidCount < 2) fail(`field: пустая форма не подсветила поля (invalid=${invalidCount})`);
    else ok('field: валидация пустой формы подсвечивает поля');
    await page.fill('#sf-name', 'Марк');
    await page.fill('#sf-email', 'mark@example.com');
    await page.locator('#sf-terms').check();
    await page.fill('#sf-note', 'Первая строка заметки.\nВторая строка.\nТретья строка.\nЧетвёртая строка.');
    await page.locator('#sc-demo-form button[type="submit"]').click();
    await sleep(150);
    const formOut = await page.locator('#sf-out').textContent();
    if (!/"name":"Марк"/.test(formOut) || !/mark@example\.com/.test(formOut)) fail('field: FormData не собрана → ' + formOut);
    else ok('field: FormData собирается нативно, ошибки снимаются');
    const taH = await page.evaluate(() => document.querySelector('#sf-note').offsetHeight);
    if (taH < 100) fail(`field: textarea в форме не выросла по содержимому (${taH}px)`);
    else ok(`field: авто-рост textarea в форме (${taH}px)`);

    /* Textarea: авто-рост и счётчик */
    await goto(page, '/showcase/#/textarea');
    const h0 = await page.evaluate(() => document.querySelector('#ta-note').offsetHeight);
    await page.fill('#ta-note', 'Первая строка заметки.\nВторая строка.\nТретья строка.\nЧетвёртая строка.\nПятая строка.');
    await sleep(100);
    const h1 = await page.evaluate(() => document.querySelector('#ta-note').offsetHeight);
    const taCount = (await page.locator('[data-ta-count]').textContent()).trim();
    if (!(h1 > h0) || !/^\d+ \/ 180$/.test(taCount)) fail(`textarea: авто-рост/счётчик (${h0}→${h1}, «${taCount}»)`);
    else ok(`textarea: авто-рост ${h0}→${h1}px и счётчик «${taCount}»`);

    /* Switch: переключение и статус */
    await goto(page, '/showcase/#/switch');
    const sw0 = await page.locator('[data-switch-out]').textContent();
    await page.locator('[data-switch="paper"]').check();
    await sleep(120);
    const sw1 = await page.locator('[data-switch-out]').textContent();
    if (sw0 === sw1 || !/Тестовый режим: вкл/.test(sw1)) fail('switch: статус не обновился');
    else ok('switch: переключение меняет статус');

    /* Input: валидация email в форме подписки */
    await goto(page, '/showcase/#/input');
    const subInput = page.locator('[data-demo-sub] input[type="email"]');
    await subInput.fill('bad-email');
    await page.locator('[data-demo-sub] button[type="submit"]').click();
    await sleep(100);
    if ((await subInput.getAttribute('aria-invalid')) !== 'true') fail('input: невалидный email не помечен aria-invalid');
    else {
      await subInput.fill('mark@example.com');
      await page.locator('[data-demo-sub] button[type="submit"]').click();
      await sleep(100);
      const subOut = await page.locator('[data-sub-out]').textContent();
      if (!/mark@example\.com/.test(subOut)) fail('input: успешная подписка не отображается');
      else ok('input: валидация email и успешная отправка');
    }

    /* Checkbox: indeterminate */
    await goto(page, '/showcase/#/checkbox');
    const ind = await page.evaluate(() => document.querySelector('input[data-indeterminate]').indeterminate);
    if (!ind) fail('checkbox: indeterminate не выставлен'); else ok('checkbox: indeterminate');

    /* Radio: нативная группа */
    await goto(page, '/showcase/#/radio');
    await page.locator('input[name="rr-withdraw"][value="card"]').check();
    await sleep(80);
    if (!/Банковская карта/.test(await page.locator('[data-radio-out]').textContent())) fail('radio: статус не обновился');
    else ok('radio: группа переключается, статус обновляется');

    /* Select: кастомный список поверх нативного select */
    await goto(page, '/showcase/#/select');
    await sleep(300);
    const payWrap = page.locator('.ui-select-wrap').filter({ has: page.locator('#sel-payout') });
    const payTrigger = payWrap.locator('.ui-select__trigger');
    if ((await payWrap.getAttribute('data-enhanced')) === null) fail('select: обёртка не улучшена (нет data-enhanced)');
    await payTrigger.click();
    await sleep(200);
    const pop = page.locator('.ui-select__popup:not([hidden])');
    const optCount = await pop.locator('.ui-select__option').count();
    const expanded = await payTrigger.getAttribute('aria-expanded');
    if (!(await pop.count()) || optCount !== 4 || expanded !== 'true') fail(`select: список не открылся (popup=${await pop.count()}, options=${optCount}, expanded=${expanded})`);
    else ok(`select: кастомный список открыт (${optCount} опции, aria-expanded=true)`);
    const popBox = await pop.boundingBox();
    if (!popBox || popBox.x + popBox.width > 1440 || popBox.y + popBox.height > 1000) fail('select: список выходит за пределы вьюпорта ' + JSON.stringify(popBox));
    await pop.locator('.ui-select__option', { hasText: 'Раз в месяц' }).click();
    await sleep(180);
    const selState = await page.evaluate(() => {
      const s = document.querySelector('#sel-payout');
      const w = s.closest('.ui-select-wrap');
      return { value: s.value, label: w.querySelector('.ui-select__trigger .ui-select__value').textContent.trim(), open: !!document.querySelector('.ui-select__popup:not([hidden])'), out: document.querySelector('[data-select-out]').textContent };
    });
    if (selState.value !== 'monthly' || selState.label !== 'Раз в месяц' || selState.open || !/monthly/.test(selState.out)) fail('select: выбор опции ' + JSON.stringify(selState));
    else ok('select: выбор из списка → value "monthly", подпись триггера, событие change');
    await payTrigger.focus();
    await page.keyboard.press('ArrowDown');
    await sleep(160);
    const kbOpen = await page.evaluate(() => {
      const t = document.querySelector('#sel-payout').closest('.ui-select-wrap').querySelector('.ui-select__trigger');
      const id = t.getAttribute('aria-activedescendant');
      const el = id ? document.getElementById(id) : null;
      return { expanded: t.getAttribute('aria-expanded'), active: el ? el.textContent.trim() : null };
    });
    await page.keyboard.press('Escape');
    await sleep(140);
    const kbClosed = await page.evaluate(() => {
      const t = document.querySelector('#sel-payout').closest('.ui-select-wrap').querySelector('.ui-select__trigger');
      return { expanded: t.getAttribute('aria-expanded'), hidden: document.querySelectorAll('.ui-select__popup:not([hidden])').length === 0 };
    });
    if (kbOpen.expanded !== 'true' || !kbOpen.active || kbClosed.expanded !== 'false' || !kbClosed.hidden) fail('select: клавиатура ' + JSON.stringify({ kbOpen, kbClosed }));
    else ok(`select: клавиатура (ArrowDown открывает, активный «${kbOpen.active}», Escape закрывает)`);
    await page.locator('[data-select-set]').click();
    await sleep(140);
    const selApi = await page.evaluate(() => {
      const s = document.querySelector('#sel-payout');
      return { value: s.value, label: s.closest('.ui-select-wrap').querySelector('.ui-select__trigger .ui-select__value').textContent.trim() };
    });
    if (selApi.value !== 'threshold' || !/100/.test(selApi.label)) fail('select: внешнее изменение значения/refresh() ' + JSON.stringify(selApi));
    else ok('select: внешнее изменение значения + refresh() синхронизируют триггер');

    if (errors.length) fail('волна 1 (desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 1: консоль чистая');
    await context.close();
  }

  /* Волна 1 на мобильном: все страницы без горизонтального скролла */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    let clean = 0;
    for (const id of wave1) {
      await goto(page, '/showcase/#/' + id);
      const o = await noOverflow(page);
      if (o.overflow) fail(`showcase «${id}» 390: горизонтальный скролл (${o.sw} > ${o.iw})`);
      else clean++;
    }
    ok(`волна 1 (390): ${clean}/${wave1.length} страниц без горизонтального скролла`);
    await goto(page, '/showcase/#/button'); await shot(page, 'button-390', false);
    await goto(page, '/showcase/#/field'); await page.locator('#sc-demo-form').scrollIntoViewIfNeeded(); await shot(page, 'field-390', false);
    await goto(page, '/showcase/#/segmented'); await shot(page, 'segmented-390', false);
    if (errors.length) fail('волна 1 (390): ошибки консоли →\n    ' + errors.join('\n    '));
    await context.close();
  }
}
