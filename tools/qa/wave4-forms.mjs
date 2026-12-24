/* ui-kit · qa · Волна 4: тяжёлые формы */
export const name = 'wave4-forms';
export const weight = 168;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ Волна 4 — тяжёлые формы (Slider, Stepper, FileUpload) ══════════ */
  log('▸ Волна 4 — тяжёлые формы (Slider, Stepper, FileUpload)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    const f4 = ['slider', 'stepper', 'file-upload'];
    let clean = 0;
    for (const id of f4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(480);
      const has = await page.evaluate(() => !!document.querySelector('.sc-sec'));
      const o = await noOverflow(page);
      if (has && !o.overflow) clean++; else fail(`волна 4 «${id}»: демо не отрисовано или переполнение`);
    }
    ok(`волна 4 (формы): ${clean}/${f4.length} страниц открылись без переполнения`);

    /* Slider */
    await goto(page, '/showcase/#/slider');
    await sleep(520);
    const sl0 = await page.evaluate(() => {
      const s = document.querySelector('[data-slider-single]'); const r = document.querySelector('[data-slider-range]');
      const th = s.querySelector('.ui-slider__thumb'); const rths = [...r.querySelectorAll('.ui-slider__thumb')];
      return { role: th.getAttribute('role'), now: th.getAttribute('aria-valuenow'), vtext: th.getAttribute('aria-valuetext'), min: th.getAttribute('aria-valuemin'), max: th.getAttribute('aria-valuemax'), range: rths.map((t) => [t.getAttribute('aria-valuenow'), t.getAttribute('aria-valuetext')]), single: UIKit.get(s, 'slider').value, rv: UIKit.get(r, 'slider').value, fill: s.querySelector('.ui-slider__fill').style.transform, disabled: document.querySelectorAll('[data-ui-slider][data-disabled] .ui-slider__thumb[tabindex="-1"]').length };
    });
    await page.locator('[data-slider-single] .ui-slider__thumb').focus();
    await page.keyboard.press('ArrowRight');
    await sleep(90);
    const sl1 = await page.evaluate(() => ({ v: UIKit.get(document.querySelector('[data-slider-single]'), 'slider').value, out: document.querySelector('[data-slider-com-out]').textContent }));
    await page.keyboard.press('End');
    await sleep(80);
    const sl2 = await page.evaluate(() => UIKit.get(document.querySelector('[data-slider-single]'), 'slider').value);
    await page.keyboard.press('Home');
    await page.keyboard.press('PageUp');
    await sleep(90);
    const sl3 = await page.evaluate(() => UIKit.get(document.querySelector('[data-slider-single]'), 'slider').value);
    await page.locator('[data-slider-range] .ui-slider__thumb').first().focus();
    await page.keyboard.press('End');
    await sleep(90);
    const sl4 = await page.evaluate(() => UIKit.get(document.querySelector('[data-slider-range]'), 'slider').value);
    await page.keyboard.press('PageDown');
    await sleep(90);
    const sl5 = await page.evaluate(() => UIKit.get(document.querySelector('[data-slider-range]'), 'slider').value);
    await page.locator('[data-slider-set="72"]').click();
    await sleep(120);
    const sl6 = await page.evaluate(() => ({ v: UIKit.get(document.querySelector('[data-slider-single]'), 'slider').value, out: document.querySelector('[data-slider-com-out]').textContent, log: document.querySelector('[data-slider-out]').textContent }));
    await page.locator('[data-slider-set="3,12"]').click();
    await sleep(120);
    const sl7 = await page.evaluate(() => ({ v: UIKit.get(document.querySelector('[data-slider-range]'), 'slider').value, out: document.querySelector('[data-slider-range-out]').textContent }));
    const sbox = await page.locator('[data-slider-single] .ui-slider__track').boundingBox();
    const sth = await page.locator('[data-slider-single] .ui-slider__thumb').boundingBox();
    await page.mouse.move(sth.x + sth.width / 2, sth.y + sth.height / 2);
    await page.mouse.down();
    await page.mouse.move(sbox.x + sbox.width * 0.2, sth.y + sth.height / 2, { steps: 8 });
    await page.mouse.up();
    await sleep(160);
    const sl8 = await page.evaluate(() => { const s = document.querySelector('[data-slider-single]'); return { v: UIKit.get(s, 'slider').value, drag: s.classList.contains('is-drag'), out: document.querySelector('[data-slider-com-out]').textContent }; });
    await shot(page, 'w4e-slider');
    if (sl0.role !== 'slider' || sl0.now !== '40' || sl0.vtext !== '40%' || sl0.min !== '0' || sl0.max !== '100' || JSON.stringify(sl0.range) !== '[["4.5","4,5%"],["9","9%"]]' || sl0.single !== 40 || JSON.stringify(sl0.rv) !== '[4.5,9]' || !/translateX\(0%\) scaleX\(0\.4/.test(sl0.fill) || sl0.disabled !== 1 || sl1.v !== 41 || sl1.out !== '41%' || sl2 !== 100 || sl3 !== 10 || JSON.stringify(sl4) !== '[9,9]' || JSON.stringify(sl5) !== '[4,9]' || sl6.v !== 72 || sl6.out !== '72%' || !/"value":72/.test(sl6.log) || JSON.stringify(sl7.v) !== '[3,12]' || sl7.out !== '3% — 12%' || sl8.v !== 20 || sl8.drag || sl8.out !== '20%') fail('slider: ' + JSON.stringify({ sl0, sl1, sl2, sl3, sl4, sl5, sl6, sl7, sl8 }));
    else ok('slider: ARIA и заполнение (40%, диапазон [4.5, 9]), клавиатура (41 → 100 → 10), диапазон не пересекается ([9,9] → [4,9]), API set, перетаскивание → 20%');

    /* Stepper */
    await goto(page, '/showcase/#/stepper');
    await sleep(500);
    const st0 = await page.evaluate(() => { const s = document.querySelector('[data-stepper-a]'); const inp = s.querySelector('.ui-stepper__input'); return { val: UIKit.get(s, 'stepper').value, input: inp.value, now: inp.getAttribute('aria-valuenow'), role: inp.getAttribute('role'), vmin: inp.getAttribute('aria-valuemin'), vmax: inp.getAttribute('aria-valuemax'), downDis: s.querySelector('[data-step-dir="-1"]').disabled, upDis: s.querySelector('[data-step-dir="1"]').disabled, smVal: document.querySelector('[data-ui-stepper][data-size="sm"] .ui-stepper__input').value, smNow: document.querySelector('[data-ui-stepper][data-size="sm"] .ui-stepper__input').getAttribute('aria-valuenow'), bUnit: document.querySelector('[data-stepper-b] .ui-stepper__unit').textContent }; });
    await page.locator('[data-stepper-a] [data-step-dir="1"]').click();
    await sleep(90);
    const st1 = await page.evaluate(() => ({ v: UIKit.get(document.querySelector('[data-stepper-a]'), 'stepper').value, out: document.querySelector('[data-stepper-out]').textContent }));
    await page.locator('[data-stepper-a] .ui-stepper__input').focus();
    await page.keyboard.press('ArrowDown');
    await sleep(60);
    await page.keyboard.press('PageUp');
    await sleep(80);
    const st2 = await page.evaluate(() => UIKit.get(document.querySelector('[data-stepper-a]'), 'stepper').value);
    await page.locator('[data-stepper-a] .ui-stepper__input').fill('99');
    await page.keyboard.press('Enter');
    await sleep(90);
    const st3 = await page.evaluate(() => { const s = document.querySelector('[data-stepper-a]'); return { v: UIKit.get(s, 'stepper').value, upDis: s.querySelector('[data-step-dir="1"]').disabled, input: s.querySelector('.ui-stepper__input').value }; });
    await page.locator('[data-stepper-a] .ui-stepper__input').fill('abc');
    await page.keyboard.press('Tab');
    await sleep(90);
    const st4 = await page.evaluate(() => document.querySelector('[data-stepper-a] .ui-stepper__input').value);
    await page.locator('[data-stepper-set="9"]').click();
    await sleep(80);
    await page.locator('[data-stepper-up]').click();
    await sleep(80);
    const st5 = await page.evaluate(() => UIKit.get(document.querySelector('[data-stepper-a]'), 'stepper').value);
    await shot(page, 'w4e-stepper');
    if (st0.val !== 3 || st0.input !== '3' || st0.now !== '3' || st0.role !== 'spinbutton' || st0.vmin !== '1' || st0.vmax !== '12' || st0.downDis || st0.upDis || st0.smVal !== '2,5' || st0.smNow !== '2.5' || st0.bUnit !== '%' || st1.v !== 4 || !/Количество маршрутов/.test(st1.out) || st2 !== 12 || st3.v !== 12 || !st3.upDis || st3.input !== '12' || st4 !== '12' || st5 !== 10) fail('stepper: ' + JSON.stringify({ st0, st1, st2, st3, st4, st5 }));
    else ok('stepper: spinbutton + ARIA, «+» → 4 + событие, клавиатура → 12, ввод 99 → кламп 12 и блок «+», «abc» → возврат, API set(9)+stepUp → 10, sm «2,5»');

    /* FileUpload */
    await goto(page, '/showcase/#/file-upload');
    await sleep(500);
    const fu0 = await page.evaluate(() => { const r = document.querySelector('[data-upload-main]'); const inp = r.querySelector('input[type=file]'); const z = r.querySelector('.ui-upload__zone'); return { zoneTag: z.tagName, title: r.querySelector('.ui-upload__title').textContent, multiple: inp.multiple, accept: inp.accept, listHidden: r.querySelector('.ui-upload__list').hidden }; });
    await page.locator('[data-upload-demo]').click();
    await sleep(200);
    const fu1 = await page.evaluate(() => { const r = document.querySelector('[data-upload-main]'); return { items: [...r.querySelectorAll('.ui-upload__name')].map((x) => x.textContent), sizes: [...r.querySelectorAll('.ui-upload__size')].map((x) => x.textContent), out: document.querySelector('[data-upload-out]').textContent, hidden: r.querySelector('.ui-upload__list').hidden, status: r.querySelector('[role="status"]').textContent }; });
    await shot(page, 'w4e-upload');
    await page.locator('[data-upload-demo]').click();
    await sleep(200);
    const fu2 = await page.evaluate(() => document.querySelectorAll('[data-upload-main] .ui-upload__item').length);
    await page.locator('[data-upload-main] input[type=file]').setInputFiles({ name: 'data.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\n1,2\n') });
    await sleep(220);
    const fu3 = await page.evaluate(() => [...document.querySelectorAll('[data-upload-main] .ui-upload__name')].map((x) => x.textContent));
    await page.evaluate(() => document.querySelector('[data-upload-main]').setAttribute('data-max-size', '0.0001'));
    await page.locator('[data-upload-main] input[type=file]').setInputFiles({ name: 'small.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(2048) });
    await sleep(220);
    const fu4 = await page.evaluate(() => { const r = document.querySelector('[data-upload-main]'); return { n: r.querySelectorAll('.ui-upload__item').length, out: document.querySelector('[data-upload-out]').textContent }; });
    await page.evaluate(() => document.querySelector('[data-upload-main]').setAttribute('data-max-size', '10'));
    const fu5 = await page.evaluate(() => {
      const r = document.querySelector('[data-upload-main]');
      const dt = new DataTransfer();
      dt.items.add(new File([new Uint8Array(3000)], 'drop.pdf', { type: 'application/pdf' }));
      r.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }));
      const dragOn = r.getAttribute('data-drag');
      r.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
      r.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      return { dragOn, dragAfter: r.getAttribute('data-drag'), n: r.querySelectorAll('.ui-upload__item').length, names: [...r.querySelectorAll('.ui-upload__name')].map((x) => x.textContent) };
    });
    await page.locator('[data-upload-main] .ui-upload__remove').last().click();
    await sleep(120);
    const fu6 = await page.evaluate(() => ({ n: document.querySelectorAll('[data-upload-main] .ui-upload__item').length, out: document.querySelector('[data-upload-out]').textContent }));
    await page.locator('[data-upload-clear]').click();
    await sleep(120);
    const fu7 = await page.evaluate(() => { const r = document.querySelector('[data-upload-main]'); return { n: r.querySelectorAll('.ui-upload__item').length, hidden: r.querySelector('.ui-upload__list').hidden }; });
    await page.locator('[data-upload-single] input[type=file]').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.alloc(100) });
    await sleep(160);
    await page.locator('[data-upload-single] input[type=file]').setInputFiles({ name: 'b.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(200) });
    await sleep(160);
    const fu8 = await page.evaluate(() => [...document.querySelectorAll('[data-upload-single] .ui-upload__name')].map((x) => x.textContent));
    if (fu0.zoneTag !== 'BUTTON' || !/Перетащите файлы/.test(fu0.title) || !fu0.multiple || fu0.accept !== '.pdf,.csv,.png,.jpg,.jpeg' || !fu0.listHidden || fu1.items.join() !== 'portfolio-q4.pdf,transactions.csv,allocation-chart.png' || fu1.sizes.join() !== '24 КБ,860 Б,117 КБ' || fu1.hidden || !/reject/.test(fu1.out) || !/notes\.txt/.test(fu1.out) || !/Добавлено файлов: 3/.test(fu1.status) || fu2 !== 3 || fu3.join() !== 'portfolio-q4.pdf,transactions.csv,allocation-chart.png,data.csv' || fu4.n !== 4 || !/reason":"size"/.test(fu4.out) || fu5.dragOn !== 'true' || fu5.dragAfter !== null || fu5.n !== 5 || !fu5.names.includes('drop.pdf') || fu6.n !== 4 || !/remove/.test(fu6.out) || fu7.n !== 0 || !fu7.hidden || fu8.join() !== 'b.jpg') fail('file-upload: ' + JSON.stringify({ fu0, fu1, fu2, fu3, fu4, fu5, fu6, fu7, fu8 }));
    else ok('file-upload: кнопка-зона + input[multiple,accept], демо-файлы (3 принято, notes.txt отклонён по типу), дубликаты игнорируются, setInputFiles, лимит размера, drag-over/drop, удаление, clear, одиночный режим заменяет файл');

    if (errors.length) fail('волна 4 (формы, desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4 (формы): консоль чистая');
    await context.close();
  }

  /* Волна 4, тяжёлые формы — мобильный 390 */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    const f4 = ['slider', 'stepper', 'file-upload'];
    let clean = 0;
    for (const id of f4) {
      await goto(page, '/showcase/#/' + id);
      await sleep(420);
      const o = await noOverflow(page);
      if (!o.overflow) clean++; else fail(`волна 4 «${id}» 390: горизонтальный скролл (${o.sw} > ${o.iw})`);
    }
    ok(`волна 4, формы (390): ${clean}/${f4.length} страниц без горизонтального скролла`);
    await goto(page, '/showcase/#/stepper');
    await sleep(450);
    const sm = await page.evaluate(() => { const b = document.querySelector('[data-stepper-a] [data-step-dir="1"]').getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; });
    if (sm.w !== 40 || sm.h !== 40) fail('stepper 390: кнопки должны быть 40px (' + JSON.stringify(sm) + ')'); else ok('stepper 390: кнопки 40×40');
    await goto(page, '/showcase/#/slider');
    await sleep(450);
    const slb = await page.evaluate(() => { const s = document.querySelector('[data-slider-single]'); return { thumb: Math.round(s.querySelector('.ui-slider__thumb').getBoundingClientRect().width), trackW: Math.round(s.querySelector('.ui-slider__track').getBoundingClientRect().width) }; });
    if (slb.thumb !== 22 || slb.trackW < 200) fail('slider 390: ' + JSON.stringify(slb)); else ok('slider 390: трек ' + slb.trackW + 'px, бегунок 22px');
    await goto(page, '/showcase/#/file-upload');
    await sleep(450);
    await page.locator('[data-upload-demo]').click();
    await sleep(250);
    const fu = await page.evaluate(() => { const r = document.querySelector('[data-upload-main]'); return { n: r.querySelectorAll('.ui-upload__item').length, ow: document.documentElement.scrollWidth > innerWidth + 1, rm: Math.round(r.querySelector('.ui-upload__remove').getBoundingClientRect().width) }; });
    await shot(page, 'w4e-upload-390');
    if (fu.n !== 3 || fu.ow || fu.rm !== 44) fail('file-upload 390: ' + JSON.stringify(fu)); else ok('file-upload 390: 3 файла в списке, кнопка удаления 44px, без переполнения');
    if (errors.length) fail('волна 4 (формы, 390): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4, формы (390): консоль чистая');
    await context.close();
  }
}
