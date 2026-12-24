/* ui-kit · qa · Волна 4D: ButtonGroup и SplitButton */
export const name = 'wave8';
export const weight = 60;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, log } = t;
  log('▸ Волна 4D — ButtonGroup и SplitButton');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });

    /* ButtonGroup: одиночный и мультивыбор, вертикальная группа */
    await goto(page, '/showcase/#/button-group');
    await sleep(450);
    const bgInit = await page.evaluate(() => {
      const groups = [...document.querySelectorAll('.ui-btn-group')];
      const first = groups[0];
      return {
        groups: groups.length,
        pressed: first ? [...first.querySelectorAll('.ui-btn')].map((b) => b.getAttribute('aria-pressed')) : [],
        vertical: groups.some((g) => g.getAttribute('data-orientation') === 'vertical'),
        sizes: groups.map((g) => g.getAttribute('data-size') || 'md'),
        icons: groups.some((g) => g.querySelector('.ui-icon-btn'))
      };
    });
    if (bgInit.groups < 4 || bgInit.pressed.filter((p) => p === 'true').length !== 1 || !bgInit.vertical || !bgInit.sizes.includes('sm') || !bgInit.sizes.includes('lg') || !bgInit.icons) {
      fail('button-group: начальное состояние/разметка ' + JSON.stringify(bgInit));
    } else ok(`button-group: ${bgInit.groups} групп (sm/md/lg, вертикальная, иконки), активен один пункт`);

    const firstGroup = page.locator('.ui-btn-group').first();
    await firstGroup.locator('.ui-btn', { hasText: 'Месяц' }).click();
    await sleep(120);
    const bgSingle = await firstGroup.evaluate((g) => [...g.querySelectorAll('.ui-btn')].map((b) => b.textContent.trim() + ':' + b.getAttribute('aria-pressed')));
    if (!bgSingle.includes('Месяц:true') || bgSingle.filter((x) => x.endsWith(':true')).length !== 1) fail('button-group: одиночный выбор не переключился ' + JSON.stringify(bgSingle));
    else ok('button-group: одиночный выбор переключает aria-pressed (Месяц активен)');

    const multiGroup = page.locator('.ui-btn-group[data-bg-mode="multi"]').first();
    await multiGroup.locator('.ui-btn').nth(1).click();
    await sleep(120);
    const bgMulti = await multiGroup.evaluate((g) => [...g.querySelectorAll('.ui-btn')].map((b) => b.getAttribute('aria-pressed')));
    if (bgMulti.filter((p) => p === 'true').length !== 2) fail('button-group: мультивыбор не работает ' + JSON.stringify(bgMulti));
    else ok('button-group: мультивыбор — две кнопки aria-pressed="true"');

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

  /* Мобильный 390: группы не переполняют экран */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    for (const id of ['button-group', 'split-button']) {
      await goto(page, '/showcase/#' + id);
      await sleep(450);
      const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      if (o.sw > o.iw + 1) fail(`волна 4D 390: #/${id} горизонтальный скролл (${o.sw} > ${o.iw})`);
      else ok(`волна 4D 390: #/${id} без горизонтального скролла`);
    }
    if (errors.length) fail('волна 4D 390: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 4D 390: консоль чистая');
    await context.close();
  }
}
