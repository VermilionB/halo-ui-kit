/* ui-kit · qa · Волна 4D: SplitButton + DataTable CSV */
import fs from 'node:fs';
export const name = 'wave8';
export const weight = 50;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, log } = t;
  log('▸ Волна 4D — SplitButton');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });

    /* SplitButton: меню DropdownMenu, выбор пункта, основное действие */
    await goto(page, '/showcase/#/split-button');
    await sleep(500);
    const sbInit = await page.evaluate(() => {
      const wraps = [...document.querySelectorAll('.ui-split-btn')];
      const first = wraps[0];
      const trigger = first ? first.querySelector('[data-dropdown-trigger]') : null;
      return {
        count: wraps.length,
        expanded: trigger ? trigger.getAttribute('aria-expanded') : null,
        haspopup: trigger ? trigger.getAttribute('aria-haspopup') : null,
        disabled: wraps.some((w) => w.querySelector('[data-sb-main][disabled]') && w.querySelector('[data-dropdown-trigger][disabled]')),
        sizes: wraps.map((w) => w.getAttribute('data-size') || 'md')
      };
    });
    if (sbInit.count < 5 || sbInit.expanded !== 'false' || sbInit.haspopup !== 'menu' || !sbInit.disabled || !sbInit.sizes.includes('sm') || !sbInit.sizes.includes('lg')) {
      fail('split-button: начальное состояние/разметка ' + JSON.stringify(sbInit));
    } else ok(`split-button: ${sbInit.count} связок (sm/md/lg, disabled), триггер aria-haspopup="menu" aria-expanded="false"`);

    const firstSplit = page.locator('.ui-split-btn').first();
    await firstSplit.locator('[data-dropdown-trigger]').click();
    await sleep(250);
    const sbOpen = await page.evaluate(() => {
      const menu = document.querySelector('.ui-dropdown[data-dropdown-menu]:not([hidden])');
      const trigger = document.querySelector('.ui-split-btn [data-dropdown-trigger]');
      return {
        open: !!menu,
        inBody: menu ? menu.parentNode === document.body : false,
        role: menu ? menu.getAttribute('role') : '',
        expanded: trigger ? trigger.getAttribute('aria-expanded') : '',
        items: menu ? menu.querySelectorAll('.ui-dropdown__item').length : 0
      };
    });
    if (!sbOpen.open || !sbOpen.inBody || sbOpen.role !== 'menu' || sbOpen.expanded !== 'true' || sbOpen.items < 4) fail('split-button: меню не открылось порталом ' + JSON.stringify(sbOpen));
    else ok(`split-button: меню открылось в body (role="menu", ${sbOpen.items} пунктов, aria-expanded="true")`);

    await page.locator('.ui-dropdown[data-dropdown-menu]:not([hidden]) .ui-dropdown__item', { hasText: 'Запланировать' }).click();
    await sleep(250);
    const sbSelected = await page.evaluate(() => ({
      out: (document.querySelector('[data-sb-out]') || {}).textContent || '',
      openMenu: !!document.querySelector('.ui-dropdown[data-dropdown-menu]:not([hidden])'),
      expanded: document.querySelector('.ui-split-btn [data-dropdown-trigger]').getAttribute('aria-expanded')
    }));
    if (!/Запланировать/.test(sbSelected.out) || !/schedule/.test(sbSelected.out) || sbSelected.openMenu || sbSelected.expanded !== 'false') fail('split-button: выбор пункта меню ' + JSON.stringify(sbSelected));
    else ok('split-button: выбор пункта → ui:dropdown-menu:select (Запланировать / schedule), меню закрылось');

    await firstSplit.locator('[data-sb-main]').click();
    await sleep(150);
    const sbMain = await page.evaluate(() => (document.querySelector('[data-sb-out]') || {}).textContent || '');
    if (!/Опубликовать/.test(sbMain)) fail('split-button: основное действие не сработало: ' + sbMain);
    else ok('split-button: основное действие «Опубликовать» срабатывает отдельно от меню');

    /* Клавиатура: открыть с клавиатуры, Esc закрывает и возвращает фокус */
    await firstSplit.locator('[data-dropdown-trigger]').focus();
    await page.keyboard.press('ArrowDown');
    await sleep(250);
    const kbOpen = await page.evaluate(() => !!document.querySelector('.ui-dropdown[data-dropdown-menu]:not([hidden])'));
    await page.keyboard.press('Escape');
    await sleep(200);
    const kbClosed = await page.evaluate(() => ({
      open: !!document.querySelector('.ui-dropdown[data-dropdown-menu]:not([hidden])'),
      focus: document.activeElement ? document.activeElement.getAttribute('data-dropdown-trigger') !== null : false
    }));
    if (!kbOpen || kbClosed.open || !kbClosed.focus) fail('split-button: клавиатура ArrowDown/Escape ' + JSON.stringify({ kbOpen, kbClosed }));
    else ok('split-button: ArrowDown открывает меню, Escape закрывает и возвращает фокус на шеврон');

    if (errors.length) fail('волна 4D: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4D: консоль чистая');
    await context.close();
  }

  /* Мобильный 390: связка не переполняет экран */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    await goto(page, '/showcase/#/split-button');
    await sleep(450);
    const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    if (o.sw > o.iw + 1) fail(`волна 4D 390: #/split-button горизонтальный скролл (${o.sw} > ${o.iw})`);
    else ok('волна 4D 390: #/split-button без горизонтального скролла');
    if (errors.length) fail('волна 4D 390: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4D 390: консоль чистая');
    await context.close();
  }

  /* DataTable: экспорт CSV (скачивание + RFC 4180 + событие) */
  log('▸ Волна 4D — DataTable: экспорт CSV');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await goto(page, '/showcase/#/data-table');
    await sleep(500);
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 8000 }),
      page.locator('[data-dt-export]').first().click()
    ]);
    const file = await download.path();
    const csv = fs.readFileSync(file, 'utf8');
    const lines = csv.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
    const out = (await page.locator('[data-dt-out]').textContent()) || '';
    const st = { name: download.suggestedFilename(), lines: lines.length, header: lines[0], out };
    if (st.name !== 'pools.csv' || lines.length !== 13 || !/^Пул,APY,TVL,/.test(st.header) || !/ui:data-table:export/.test(out) || !/pools\.csv/.test(out)) fail('data-table CSV: ' + JSON.stringify(st));
    else ok(`data-table: exportCSV → ${st.name}, ${lines.length - 1} строк + заголовок, событие ui:data-table:export`);
    if (errors.length) fail('data-table CSV: ошибки консоли → ' + errors.join('; '));
    else ok('data-table CSV: консоль чистая');
    await context.close();
  }
}
