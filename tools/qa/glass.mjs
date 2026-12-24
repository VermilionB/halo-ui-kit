/* ui-kit · qa · Стекло: data-variant="glass" и токены --ui-glass-* */
export const name = 'glass';
export const weight = 86;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ Стекло: data-variant="glass" и проброс токенов ══════════════════ */
  log('▸ Стекло: data-variant="glass" (Input, Textarea, Select, Stepper) и токены --ui-glass-*');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await goto(page, '/showcase/#/select');
    await sleep(850);
    const g0 = await page.evaluate(() => {
      const sel = document.querySelector('[data-glass-select]');
      const wrap = sel.closest('.ui-select-wrap'); const trig = wrap.querySelector('.ui-select__trigger');
      UIKit.get(sel, 'select').open();
      return { wrapVariant: wrap.getAttribute('data-variant'), trigVariant: trig.getAttribute('data-variant'), trigBf: getComputedStyle(trig).backdropFilter, trigBg: getComputedStyle(trig).backgroundImage };
    });
    await sleep(380);
    const g1 = await page.evaluate(() => {
      const pop = document.querySelector('.ui-select__popup:not([hidden])');
      const st = (el) => { const s = getComputedStyle(el); return { bf: s.backdropFilter, bg: s.backgroundImage, sh: s.boxShadow }; };
      return {
        popVariant: pop.getAttribute('data-variant'), pop: st(pop),
        input: st(document.querySelector('#sc-glass-amount')),
        textarea: st(document.querySelector('#sc-glass-note')),
        stepper: st(document.querySelector('.ui-stepper[data-variant="glass"]'))
      };
    });
    await page.evaluate(() => UIKit.get(document.querySelector('[data-glass-select]'), 'select').close());
    await sleep(220);
    /* акцентное стекло: токены --ui-glass-* с контейнера доходят до триггера и портального списка */
    const g2 = await page.evaluate(() => new Promise((res) => {
      const sel = document.querySelector('select.ui-select[aria-label="Актив (акцентное стекло)"]');
      UIKit.get(sel, 'select').open();
      setTimeout(() => {
        const pop = document.querySelector('.ui-select__popup:not([hidden])');
        const trig = sel.closest('.ui-select-wrap').querySelector('.ui-select__trigger');
        const out = { popVariant: pop.getAttribute('data-variant'), popBg: getComputedStyle(pop).backgroundImage, trigBg: getComputedStyle(trig).backgroundImage, inline: pop.style.getPropertyValue('--ui-glass-bg') };
        UIKit.get(sel, 'select').close();
        res(out);
      }, 260);
    }));
    /* точечный проброс компонентных переменных --ui-input-* на инстанс */
    const g3 = await page.evaluate(() => {
      const host = document.querySelector('.sc-example__preview');
      const el = document.createElement('input');
      el.className = 'ui-input'; el.setAttribute('aria-label', 'Проверка токенов');
      el.style.setProperty('--ui-input-bg', 'rgb(1, 2, 3)');
      el.style.setProperty('--ui-input-line', 'rgb(4, 5, 6)');
      host.appendChild(el);
      const s = getComputedStyle(el);
      const out = { bg: s.backgroundColor, sh: s.boxShadow };
      el.remove();
      return out;
    });
    /* фокус на glass-поле сохраняет блик и тень (слои gloss не теряются; ждём transition box-shadow) */
    await page.evaluate(() => document.querySelector('#sc-glass-amount').focus());
    await sleep(260);
    const g4 = await page.evaluate(() => {
      const el = document.querySelector('#sc-glass-amount');
      const out = { sh: getComputedStyle(el).boxShadow };
      el.blur();
      return out;
    });
    const f = (o) => typeof o === 'string';
    const okGlass = g0.wrapVariant === 'glass' && g0.trigVariant === 'glass' && /blur\(16px\)/.test(g0.trigBf) && /linear-gradient/.test(g0.trigBg)
      && g1.popVariant === 'glass' && /blur\(16px\)/.test(g1.pop.bf) && /linear-gradient/.test(g1.pop.bg) && /inset/.test(g1.pop.sh)
      && /blur\(16px\)/.test(g1.input.bf) && /linear-gradient/.test(g1.input.bg) && /linear-gradient/.test(g1.textarea.bg) && /linear-gradient/.test(g1.stepper.bg)
      && /rgb\(1, 2, 3\)/.test(g3.bg) && /rgb\(4, 5, 6\)/.test(g3.sh)
      && g2.popVariant === 'glass' && g2.popBg === g2.trigBg && /linear-gradient/.test(g2.popBg) && /0\.3\)/.test(g2.popBg)
      && /143, 116, 255/.test(g4.sh) && /inset/.test(g4.sh) && f(g4.sh);
    if (!okGlass) fail('glass: ' + JSON.stringify({ g0, g1, g2, g3, g4 }).slice(0, 1600));
    else ok('glass: Select (триггер + портальный список), Input, Textarea, Stepper — градиент + blur(16px) saturate(1.5); токены --ui-glass-* с контейнера доходят до портала; --ui-input-bg/line пробрасываются на инстанс; фокус сохраняет блик и тень');

    /* нативный фолбэк select без JS-улучшения (data-native) тоже умеет стекло */
    const g5 = await page.evaluate(() => {
      const el = document.createElement('select');
      el.className = 'ui-select'; el.setAttribute('data-variant', 'glass'); el.setAttribute('aria-label', 'Нативный glass');
      el.innerHTML = '<option>Nova</option>';
      document.querySelector('.sc-example__preview').appendChild(el);
      const s = getComputedStyle(el);
      const out = { bf: s.backdropFilter, bg: s.backgroundImage };
      el.remove();
      return out;
    });
    if (!/blur\(16px\)/.test(g5.bf) || !/linear-gradient/.test(g5.bg)) fail('glass (нативный select): ' + JSON.stringify(g5));
    else ok('glass: нативный select[data-variant="glass"] (фолбэк без JS) получает тот же материал');
    if (errors.length) fail('glass: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('glass: консоль чистая');
    await context.close();
  }
}
