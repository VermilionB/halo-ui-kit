/* ui-kit · qa · Песочница на витрине: редактор разметки + живое превью */
export const name = 'sandbox';
export const weight = 70;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, log } = t;
  log('▸ Песочница: редактор разметки выбранного компонента и живое превью');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await goto(page, '/showcase/#/button');
    await sleep(500);

    /* 1. Открытие: кнопка в топбаре, нативный dialog, предзаполнение примером текущей страницы */
    const trigger = await page.evaluate(() => {
      const b = document.querySelector('#sc-sandbox-open');
      return b ? { text: b.textContent.trim(), haspopup: b.getAttribute('aria-haspopup'), controls: b.getAttribute('aria-controls'), visible: b.getClientRects().length > 0 } : null;
    });
    if (!trigger || !trigger.visible || trigger.haspopup !== 'dialog' || trigger.controls !== 'sc-sandbox' || !/Песочница/.test(trigger.text)) fail('песочница: кнопка в топбаре не найдена/неверна ' + JSON.stringify(trigger));
    else ok('песочница: кнопка «Песочница» в топбаре (aria-haspopup="dialog", aria-controls)');

    await page.locator('#sc-sandbox-open').click();
    await page.waitForFunction(() => {
      const d = document.querySelector('#sc-sandbox[open]');
      const f = document.querySelector('#sc-sandbox-frame');
      const st = document.querySelector('#sc-sandbox-status');
      const doc = f && f.contentDocument;
      return !!(d && st && /Готово/.test(st.textContent || '') && doc && doc.querySelector('.ui-btn'));
    }, { timeout: 10000 }).catch(() => {});
    const opened = await page.evaluate(() => {
      const d = document.querySelector('#sc-sandbox');
      return {
        exists: !!d,
        open: !!(d && d.open),
        modal: !!(d && d.matches(':modal')),
        comp: d ? d.querySelector('#sc-sandbox-component').value : '',
        compOptions: d ? d.querySelectorAll('#sc-sandbox-component option').length : 0,
        exampleOptions: d ? d.querySelectorAll('#sc-sandbox-example option').length : 0,
        enhanced: !!(d && d.querySelector('#sc-sandbox-component') && d.querySelector('#sc-sandbox-component').closest('.ui-select-wrap[data-enhanced]') && d.querySelector('#sc-sandbox-example').closest('.ui-select-wrap[data-enhanced]')),
        compTrigger: d && d.querySelector('#sc-sandbox-component').closest('.ui-select-wrap') ? (d.querySelector('#sc-sandbox-component').closest('.ui-select-wrap').querySelector('.ui-select__trigger') || {}).textContent || '' : '',
        exampleTrigger: d && d.querySelector('#sc-sandbox-example').closest('.ui-select-wrap') ? (d.querySelector('#sc-sandbox-example').closest('.ui-select-wrap').querySelector('.ui-select__trigger') || {}).textContent || '' : '',
        code: d ? d.querySelector('#sc-sandbox-code').value : '',
        locked: document.documentElement.classList.contains('sc-modal-open'),
        active: document.activeElement ? document.activeElement.closest('#sc-sandbox') !== null : false
      };
    });
    if (!opened.exists || !opened.open || !opened.modal) fail('песочница: dialog не открылся как модальный ' + JSON.stringify(opened));
    else if (!opened.enhanced || !/Button/.test(opened.compTrigger) || !/Пример/.test(opened.exampleTrigger)) fail('песочница: селекты компонента/примера не улучшены кастомным Select ' + JSON.stringify({ enhanced: opened.enhanced, compTrigger: opened.compTrigger, exampleTrigger: opened.exampleTrigger }));
    else if (opened.comp !== 'button' || !/ui-btn/.test(opened.code) || opened.compOptions < 75 || opened.exampleOptions < 1) fail('песочница: нет предзаполнения примера Button ' + JSON.stringify({ comp: opened.comp, options: opened.compOptions, examples: opened.exampleOptions, code: opened.code.slice(0, 80) }));
    else ok(`песочница: модальный dialog открыт, селекты — кастомный Select (триггеры «${opened.compTrigger.trim()}» / «${opened.exampleTrigger.trim()}»), ${opened.compOptions} опций, пример из ${opened.code.split('\n').length} строк`);

    const frame = page.frameLocator('#sc-sandbox-frame');
    await frame.locator('.ui-btn').first().waitFor({ timeout: 6000 }).catch(() => {});
    const initial = await page.evaluate(() => {
      const f = document.querySelector('#sc-sandbox-frame');
      const doc = f && f.contentDocument;
      return {
        btns: doc ? doc.querySelectorAll('.ui-btn').length : 0,
        theme: doc && doc.documentElement ? doc.documentElement.getAttribute('data-ui-theme') : '',
        status: (document.querySelector('#sc-sandbox-status') || {}).textContent || ''
      };
    });
    if (initial.btns < 1 || !/Готово/.test(initial.status)) fail('песочница: превью не отрисовало пример ' + JSON.stringify(initial));
    else ok(`песочница: живое превью в iframe отрисовано (${initial.btns} кнопок, тема ${initial.theme}, статус «${initial.status}»)`);

    /* 2. Редактирование разметки и атрибутов: превью обновляется, JS-компоненты монтируются */
    const custom = '<button type="button" class="ui-btn" data-variant="danger" id="sb-test">Песочница ОК</button>\n<div class="ui-slider" data-ui-slider data-min="0" data-max="10" data-value="4" aria-label="Тестовый ползунок"></div>';
    await page.locator('#sc-sandbox-code').fill(custom);
    await page.waitForFunction(() => {
      const doc = document.querySelector('#sc-sandbox-frame').contentDocument;
      const b = doc && doc.querySelector('#sb-test');
      const slider = doc && doc.querySelector('.ui-slider');
      return !!(b && b.getAttribute('data-variant') === 'danger' && b.textContent === 'Песочница ОК' && slider && slider.querySelector('[role="slider"]'));
    }, { timeout: 10000 }).catch(() => {});
    const edited = await page.evaluate(() => {
      const doc = document.querySelector('#sc-sandbox-frame').contentDocument;
      const b = doc.querySelector('#sb-test');
      const slider = doc.querySelector('.ui-slider');
      return {
        btn: b ? { variant: b.getAttribute('data-variant'), text: b.textContent } : null,
        sliderRole: slider ? slider.querySelector('[role="slider"]') ? 'slider' : 'no-role' : 'missing',
        status: document.querySelector('#sc-sandbox-status').textContent
      };
    });
    if (!edited.btn || edited.btn.variant !== 'danger' || edited.btn.text !== 'Песочница ОК' || edited.sliderRole !== 'slider') fail('песочница: правка разметки/атрибутов не отразилась в превью ' + JSON.stringify(edited));
    else ok('песочница: правка разметки и атрибутов (data-variant="danger") обновила превью; JS Slider смонтирован ядром в iframe');

    /* 3. Сброс возвращает исходный пример */
    await page.locator('#sc-sandbox-reset').click();
    await page.waitForFunction(() => {
      const v = document.querySelector('#sc-sandbox-code').value;
      const doc = document.querySelector('#sc-sandbox-frame').contentDocument;
      return /ui-btn/.test(v) && !/sb-test/.test(v) && doc && doc.querySelector('.ui-btn') && !doc.querySelector('#sb-test');
    }, { timeout: 8000 }).catch(() => {});
    const resetVal = await page.evaluate(() => document.querySelector('#sc-sandbox-code').value);
    if (!/ui-btn/.test(resetVal) || /sb-test/.test(resetVal)) fail('песочница: «Сбросить» не вернул пример');
    else ok('песочница: «Сбросить» возвращает исходный пример разметки');

    /* 4. Ширина превью 390 */
    await page.locator('#sc-sandbox [data-sb-width="390"]').click();
    await page.waitForFunction(() => {
      const f = document.querySelector('#sc-sandbox-frame');
      const r = f ? f.getBoundingClientRect().width : 0;
      return r >= 380 && r <= 394;
    }, { timeout: 3000 }).catch(() => {});
    const widthState = await page.evaluate(() => ({
      w: document.querySelector('#sc-sandbox-stage').getAttribute('data-width'),
      pressed: document.querySelector('#sc-sandbox [data-sb-width="390"]').getAttribute('aria-pressed'),
      frameW: Math.round(document.querySelector('#sc-sandbox-frame').getBoundingClientRect().width)
    }));
    if (widthState.w !== '390' || widthState.pressed !== 'true' || widthState.frameW > 396 || widthState.frameW < 360) fail('песочница: переключатель ширины 390 не сработал ' + JSON.stringify(widthState));
    else ok(`песочница: ширина превью переключается (390 → ${widthState.frameW}px)`);

    /* 5. Смена компонента: навигация витрины + подстановка его примера, диалог остаётся открытым */
    const compWrap = page.locator('#sc-sandbox-component').locator('xpath=ancestor::div[contains(@class,"ui-select-wrap")]');
    await compWrap.locator('.ui-select__trigger').click();
    await sleep(200);
    const sbPop = await page.evaluate(() => {
      const p = document.querySelector('.ui-select__popup:not([hidden])');
      const d = document.querySelector('#sc-sandbox');
      return { exists: !!p, inDialog: !!(p && d && d.contains(p)), role: p ? p.getAttribute('role') : '', options: p ? p.querySelectorAll('.ui-select__option').length : 0 };
    });
    if (!sbPop.exists || !sbPop.inDialog || sbPop.role !== 'listbox' || sbPop.options < 70) fail('песочница: кастомный Select в dialog не открыл список (top layer) ' + JSON.stringify(sbPop));
    else ok(`песочница: Select компонента открыл кастомный listbox внутри dialog (${sbPop.options} опций)`);
    await page.locator('.ui-select__popup:not([hidden]) .ui-select__option', { hasText: 'Calendar' }).first().click();
    await page.waitForFunction(() => location.hash === '#/calendar' && /ui-calendar/.test(document.querySelector('#sc-sandbox-code').value), { timeout: 12000 }).catch(() => {});
    const switched = await page.evaluate(() => ({
      hash: location.hash,
      open: !!document.querySelector('#sc-sandbox[open]'),
      code: document.querySelector('#sc-sandbox-code').value.slice(0, 120),
      comp: document.querySelector('#sc-sandbox-component').value,
      options: document.querySelectorAll('#sc-sandbox-example option').length
    }));
    if (switched.hash !== '#/calendar' || !switched.open || switched.comp !== 'calendar' || !/ui-calendar/.test(switched.code)) fail('песочница: смена компонента на calendar не подставила пример ' + JSON.stringify(switched));
    else ok(`песочница: смена компонента (calendar) подгрузила его пример; диалог остался открыт`);

    /* 6. Тема меняется на лету (ui:themechange → превью перерисовывается) */
    await page.evaluate(() => UIKit.theme.set('light', { persist: false }));
    await page.waitForFunction(() => {
      const doc = document.querySelector('#sc-sandbox-frame').contentDocument;
      return !!(doc && doc.documentElement && doc.documentElement.getAttribute('data-ui-theme') === 'light');
    }, { timeout: 8000 }).catch(() => {});
    const lightTheme = await page.evaluate(() => {
      const doc = document.querySelector('#sc-sandbox-frame').contentDocument;
      return doc && doc.documentElement ? doc.documentElement.getAttribute('data-ui-theme') : '';
    });
    if (lightTheme !== 'light') fail('песочница: превью не следует за темой (' + lightTheme + ')');
    else ok('песочница: превью следует за темой витрины (light)');
    await page.evaluate(() => UIKit.theme.set('dark', { persist: false }));
    await page.waitForFunction(() => {
      const doc = document.querySelector('#sc-sandbox-frame').contentDocument;
      return !!(doc && doc.documentElement && doc.documentElement.getAttribute('data-ui-theme') === 'dark');
    }, { timeout: 8000 }).catch(() => {});

    /* 7. Закрытие по Escape: диалог закрыт, фокус вернулся на кнопку */
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => {
      return !document.querySelector('#sc-sandbox[open]') && !document.documentElement.classList.contains('sc-modal-open') && document.activeElement && document.activeElement.id === 'sc-sandbox-open';
    }, { timeout: 4000 }).catch(() => {});
    const closed = await page.evaluate(() => ({
      open: !!document.querySelector('#sc-sandbox[open]'),
      locked: document.documentElement.classList.contains('sc-modal-open'),
      focus: document.activeElement ? document.activeElement.id : ''
    }));
    if (closed.open || closed.locked || closed.focus !== 'sc-sandbox-open') fail('песочница: закрытие по Escape/возврат фокуса ' + JSON.stringify(closed));
    else ok('песочница: Escape закрывает диалог, снимает блокировку скролла и возвращает фокус на кнопку');

    if (errors.length) fail('песочница: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('песочница: консоль чистая');
    await context.close();
  }

  /* Мобильный: кнопка-иконка доступна, диалог открывается на 390 */
  log('▸ Песочница на мобильном 390');
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    await goto(page, '/showcase/#/badge');
    await sleep(450);
    const btn = page.locator('#sc-sandbox-open');
    const box = await btn.boundingBox();
    if (!box || box.width < 44 || box.height < 44) fail('песочница 390: кнопка в топбаре меньше тач-таргета 44px ' + JSON.stringify(box));
    else {
      await btn.click();
      await page.waitForFunction(() => {
        const d = document.querySelector('#sc-sandbox[open]');
        return !!(d && d.querySelector('#sc-sandbox-code').value);
      }, { timeout: 6000 }).catch(() => {});
      const st = await page.evaluate(() => {
        const d = document.querySelector('#sc-sandbox');
        const r = d ? d.getBoundingClientRect() : null;
        return { open: !!(d && d.open), within: r ? r.width <= window.innerWidth + 1 && r.height <= window.innerHeight + 1 : false, w: r ? Math.round(r.width) : 0, h: r ? Math.round(r.height) : 0, comp: d ? d.querySelector('#sc-sandbox-component').value : '' };
      });
      if (!st.open || !st.within || st.comp !== 'badge') fail('песочница 390: диалог не открылся/не вписан в экран ' + JSON.stringify(st));
      else ok(`песочница 390: кнопка ${Math.round(box.width)}×${Math.round(box.height)}, диалог ${st.w}×${st.h} в экране, компонент «badge»`);
    }
    if (errors.length) fail('песочница 390: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('песочница 390: консоль чистая');
    await context.close();
  }
}
