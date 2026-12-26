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

  /* TagInput: чипы, Enter/запятая, дубли, Backspace, удаление, лимит, скрытый input, API */
  log('▸ Волна 4D — TagInput');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await goto(page, '/showcase/#/tag-input');
    await sleep(450);
    const tiInfo = () => page.evaluate(() => {
      const root = document.querySelector('[data-ti-main]');
      if (!root) return null;
      return {
        chips: [...root.querySelectorAll('.ui-tag-input__tag .ui-tag-input__text')].map((n) => n.textContent),
        hidden: root.querySelector('input[type="hidden"]') ? root.querySelector('input[type="hidden"]').value : null,
        out: (document.querySelector('[data-ti-out]') || {}).textContent || '',
        full: root.hasAttribute('data-full'),
        status: [...root.querySelectorAll('[role="status"]')].map((n) => n.textContent).join(' '),
        removeLabel: root.querySelector('.ui-tag-input__remove') ? root.querySelector('.ui-tag-input__remove').getAttribute('aria-label') : '',
        disabledField: !!document.querySelector('.ui-tag-input[data-disabled] .ui-tag-input__field') && document.querySelector('.ui-tag-input[data-disabled] .ui-tag-input__field').disabled
      };
    });
    const initial = await tiInfo();
    if (!initial || initial.chips.join(',') !== 'Figma,React' || initial.hidden !== 'Figma,React' || !/Удалить «Figma»/.test(initial.removeLabel) || !initial.disabledField) {
      fail('tag-input: начальное состояние ' + JSON.stringify(initial));
    } else ok('tag-input: 2 начальных чипа, скрытый input[name="skills"], aria-label удаления, disabled-поле');

    const mainField = page.locator('[data-ti-main] .ui-tag-input__field');
    await mainField.fill('Vue');
    await mainField.press('Enter');
    await sleep(120);
    let st = await tiInfo();
    if (st.chips.join(',') !== 'Figma,React,Vue' || st.hidden !== 'Figma,React,Vue' || !/Vue/.test(st.out)) fail('tag-input: Enter не добавил тег ' + JSON.stringify(st));
    else ok('tag-input: Enter добавляет тег (Vue), скрытый input и ui:tag-input:change обновлены');

    await mainField.fill('figma');
    await mainField.press('Enter');
    await sleep(100);
    st = await tiInfo();
    if (st.chips.length !== 3 || !/уже добавлен/.test(st.status)) fail('tag-input: дубликат не отловлен ' + JSON.stringify(st));
    else ok('tag-input: дубликат (figma) не добавлен, live-статус озвучен');

    await mainField.fill('Svelte');
    await mainField.press(',');
    await sleep(120);
    st = await tiInfo();
    if (st.chips.join(',') !== 'Figma,React,Vue,Svelte' || st.hidden !== 'Figma,React,Vue,Svelte') fail('tag-input: запятая не добавила тег ' + JSON.stringify(st));
    else ok('tag-input: запятая добавляет тег (Svelte)');

    await mainField.focus();
    await mainField.press('Backspace');
    await sleep(100);
    st = await tiInfo();
    if (st.chips.join(',') !== 'Figma,React,Vue') fail('tag-input: Backspace в пустом поле не удалил последний ' + JSON.stringify(st));
    else ok('tag-input: Backspace в пустом поле удаляет последний тег');

    await page.locator('[data-ti-main] .ui-tag-input__remove').nth(1).click();
    await sleep(100);
    st = await tiInfo();
    if (st.chips.join(',') !== 'Figma,Vue' || !/удалён/.test(st.status)) fail('tag-input: клик по × не удалил React ' + JSON.stringify(st));
    else ok('tag-input: кнопка × удаляет тег (React), фокус возвращается в поле');

    /* API + лимит data-max="6" */
    await page.locator('[data-ti-add]').click();
    await page.locator('[data-ti-add]').click(); // Vue уже есть — дубликат, не добавится
    await sleep(120);
    st = await tiInfo();
    if (st.chips.join(',') !== 'Figma,Vue') fail('tag-input: API add("Vue") ' + JSON.stringify(st));
    await mainField.fill('Angular'); await mainField.press('Enter');
    await mainField.fill('Go'); await mainField.press('Enter');
    await mainField.fill('Rust'); await mainField.press('Enter');
    await mainField.fill('Zig'); await mainField.press('Enter');
    await mainField.fill('Extra'); await mainField.press('Enter');
    await sleep(120);
    st = await tiInfo();
    if (st.chips.length !== 6 || !st.full || !/лимит тегов: 6/.test(st.status)) fail('tag-input: лимит data-max=6 ' + JSON.stringify(st));
    else ok('tag-input: лимит 6 — data-full, седьмой тег не добавлен, live-статус о лимите');

    await page.locator('[data-ti-clear]').click();
    await sleep(120);
    st = await tiInfo();
    if (st.chips.length !== 0 || st.hidden !== '' || st.full) fail('tag-input: API clear() ' + JSON.stringify(st));
    else ok('tag-input: API clear() очищает чипы, скрытый input и data-full');

    if (errors.length) fail('tag-input: ошибки консоли → ' + errors.join('; '));
    else ok('tag-input: консоль чистая');
    await context.close();
  }

  /* TreeView: роли, выбор, клавиатура, сворачивание, multiple, API */
  log('▸ Волна 4D — TreeView');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await goto(page, '/showcase/#/tree-view');
    await sleep(500);
    const tv = () => page.evaluate(() => {
      const root = document.querySelector('[data-tv-main]');
      const multi = document.querySelector('[data-tv-multi]');
      const info = (r) => r ? {
        role: r.getAttribute('role'),
        label: r.getAttribute('aria-label'),
        multi: r.getAttribute('aria-multiselectable'),
        items: r.querySelectorAll('.ui-tree__item').length,
        selected: [...r.querySelectorAll('.ui-tree__item[aria-selected="true"]')].map((x) => x.getAttribute('data-value')),
        expanded: [...r.querySelectorAll('.ui-tree__item[aria-expanded="true"]')].map((x) => x.getAttribute('data-value')),
        tabbable: [...r.querySelectorAll('.ui-tree__item[tabindex="0"]')].map((x) => x.getAttribute('data-value')),
        focus: document.activeElement && document.activeElement.getAttribute('data-value') ? document.activeElement.getAttribute('data-value') : ''
      } : null;
      return { main: info(root), multi: info(multi), out: (document.querySelector('[data-tv-out]') || {}).textContent || '' };
    });
    let st = await tv();
    if (!st.main || st.main.role !== 'tree' || st.main.label !== 'Файлы проекта' || st.main.items < 9 || st.main.selected.join(',') !== 'src/app' || !st.main.expanded.includes('src/app') || st.main.tabbable.join(',') !== 'src/app') {
      fail('tree-view: начальное состояние ' + JSON.stringify(st));
    } else ok(`tree-view: role="tree", ${st.main.items} пунктов, выбран src/app, roving tabindex, ветки раскрыты по data-open`);

    await page.locator('[data-tv-main] .ui-tree__label', { hasText: 'README.md' }).click();
    await sleep(150);
    st = await tv();
    if (st.main.selected.join(',') !== 'README.md' || st.main.focus !== 'README.md' || !/README\.md/.test(st.out)) fail('tree-view: клик не выбрал README.md ' + JSON.stringify(st));
    else ok('tree-view: клик по названию выбирает пункт (README.md), single-режим, событие select');

    const compChev = page.locator('[data-tv-main] .ui-tree__item[data-value="src/components"] > .ui-tree__row .ui-tree__chevron');
    await compChev.click();
    await sleep(150);
    st = await tv();
    if (!st.main.expanded.includes('src/components') || !/раскрыто/.test(st.out)) fail('tree-view: клик по шеврону не раскрыл ветку ' + JSON.stringify(st.main));
    else ok('tree-view: клик по шеврону раскрывает ветку (src/components), ui:tree-view:toggle');

    await page.locator('[data-tv-main] .ui-tree__item[data-value="src/app"] > .ui-tree__row .ui-tree__label').click();
    await sleep(120);
    await page.keyboard.press('ArrowLeft');
    await sleep(120);
    st = await tv();
    if (st.main.expanded.includes('src/app')) fail('tree-view: ArrowLeft не свернул ветку ' + JSON.stringify(st.main));
    await page.keyboard.press('ArrowLeft');
    await sleep(100);
    st = await tv();
    if (st.main.focus !== 'src') fail('tree-view: повторный ArrowLeft не перевёл фокус на родителя ' + JSON.stringify(st.main));
    else ok('tree-view: ArrowLeft сворачивает ветку и переводит фокус на родителя');

    await page.keyboard.press('Home');
    await sleep(80);
    const homeFocus = (await tv()).main.focus;
    await page.keyboard.press('ArrowDown');
    await sleep(80);
    const downFocus = (await tv()).main.focus;
    await page.keyboard.press('End');
    await sleep(80);
    const endFocus = (await tv()).main.focus;
    if (homeFocus !== 'src' || downFocus !== 'src/app' || endFocus !== 'README.md') fail('tree-view: Home/ArrowDown/End ' + JSON.stringify({ homeFocus, downFocus, endFocus }));
    else ok('tree-view: Home/End и стрелки перемещают фокус по видимым пунктам');

    if (st.multi.role !== 'tree' || st.multi.multi !== 'true' || st.multi.selected.sort().join(',') !== 'export,read' || st.multi.tabbable.length !== 1) fail('tree-view: multiple начальное состояние ' + JSON.stringify(st.multi));
    await page.locator('[data-tv-multi] .ui-tree__label', { hasText: 'Редактирование' }).click();
    await sleep(120);
    st = await tv();
    if (!st.multi.selected.includes('write') || !st.multi.selected.includes('read')) fail('tree-view: multiple не добавляет выбранный ' + JSON.stringify(st.multi.selected));
    await page.locator('[data-tv-multi] .ui-tree__label', { hasText: 'Чтение' }).click();
    await sleep(120);
    st = await tv();
    if (st.multi.selected.includes('read') || !st.multi.selected.includes('write')) fail('tree-view: multiple не снимает выбранный ' + JSON.stringify(st.multi.selected));
    else ok('tree-view: data-multiple — aria-multiselectable, клик переключает выбранные (write добавлен, read снят)');

    await page.locator('[data-tv-select]').click();
    await sleep(100);
    await page.locator('[data-tv-collapse]').click();
    await sleep(100);
    st = await tv();
    if (st.main.selected.join(',') !== 'README.md' || st.main.expanded.length !== 0) fail('tree-view: API select/collapseAll ' + JSON.stringify(st.main));
    await page.locator('[data-tv-open]').click();
    await sleep(100);
    st = await tv();
    if (!st.main.expanded.includes('src/components')) fail('tree-view: API expand не раскрыл ветку ' + JSON.stringify(st.main));
    else ok('tree-view: API select/expand/collapseAll работают, фокус и aria-expanded согласованы');

    if (errors.length) fail('tree-view: ошибки консоли → ' + errors.join('; '));
    else ok('tree-view: консоль чистая');
    await context.close();
  }

  /* Пользовательские акценты: styledefs, свитч sunset, accent.define/undefine */
  log('▸ Волна 4D — пользовательский акцент (UIKit.accent.define)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await goto(page, '/showcase/#/tokens');
    await sleep(350);
    const accentInfo = () => page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--ui-accent)';
      document.body.appendChild(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return {
        attr: document.documentElement.getAttribute('data-ui-accent'),
        api: UIKit.accent.get(),
        color,
        options: UIKit.accent.options,
        hasStyles: !!document.querySelector('style[data-ui-accent-defs]'),
        pressed: (document.querySelector('.sc-swatches [data-accent-value="sunset"]') || {}).getAttribute ? document.querySelector('.sc-swatches [data-accent-value="sunset"]').getAttribute('aria-pressed') : null
      };
    });
    const a0 = await accentInfo();
    if (!a0.hasStyles || !a0.options.includes('sunset') || !a0.options.includes('ocean') && a0.options.length !== 4) fail('accent: пользовательский sunset не зарегистрирован ' + JSON.stringify(a0));
    await page.locator('.sc-swatches [data-accent-value="sunset"]').click();
    await sleep(200);
    const a1 = await accentInfo();
    if (a1.attr !== 'sunset' || a1.api !== 'sunset' || a1.color === a0.color || a1.pressed !== 'true') fail('accent: переключение на sunset ' + JSON.stringify({ a0color: a0.color, a1 }));
    else ok(`accent: пользовательский акцент sunset применился (${a0.color} → ${a1.color}), свитч и aria-pressed синхронизированы`);

    const apiRes = await page.evaluate(() => {
      UIKit.accent.define('ocean', { light: '#0e7490', dark: '#22d3ee' });
      UIKit.accent.set('ocean', { persist: false });
      const probe = document.createElement('span');
      probe.style.color = 'var(--ui-accent)';
      document.body.appendChild(probe);
      const oceanColor = getComputedStyle(probe).color;
      probe.remove();
      const inOptions = UIKit.accent.options.includes('ocean');
      const hasRule = [...document.querySelectorAll('style[data-ui-accent-defs]')].some((s) => s.textContent.includes('data-ui-accent="ocean"'));
      UIKit.accent.undefine('ocean');
      const afterUndef = { attr: document.documentElement.getAttribute('data-ui-accent'), api: UIKit.accent.get(), inOptions: UIKit.accent.options.includes('ocean') };
      UIKit.accent.set('violet', { persist: false });
      return { oceanColor, inOptions, hasRule, afterUndef, finalApi: UIKit.accent.get() };
    });
    if (!apiRes.inOptions || !apiRes.hasRule || apiRes.afterUndef.attr !== null || apiRes.afterUndef.api !== 'violet' || apiRes.afterUndef.inOptions || apiRes.finalApi !== 'violet') fail('accent: accent.define/undefine ' + JSON.stringify(apiRes));
    else ok(`accent: accent.define('ocean', { light, dark }) → --ui-accent=${apiRes.oceanColor}, accent.undefine() вернул violet`);

    /* Демо «Halo»: тот же набор свитчей, что в витрине, включая пользовательский sunset */
    await page.evaluate(() => { try { localStorage.removeItem('ui-kit:accent'); } catch (e) {} });
    await goto(page, '/demo/');
    await sleep(800);
    const demoAccentInfo = () => page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--ui-accent)';
      document.body.appendChild(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      const swatches = [...document.querySelectorAll('.dm-swatches [data-accent-value]')].map((b) => ({
        value: b.getAttribute('data-accent-value'),
        pressed: b.getAttribute('aria-pressed'),
        color: getComputedStyle(b.querySelector('i')).backgroundColor
      }));
      return { attr: document.documentElement.getAttribute('data-ui-accent'), api: UIKit.accent.get(), color, swatches, stored: localStorage.getItem('ui-kit:accent'), options: UIKit.accent.options };
    });
    const d0 = await demoAccentInfo();
    const demoValues = d0.swatches.map((s) => s.value).join(',');
    const dSw = d0.swatches.find((s) => s.value === 'sunset') || {};
    const dViolet = d0.swatches.find((s) => s.value === 'violet') || {};
    if (demoValues !== 'violet,mint,mono,sunset' || !d0.options.includes('sunset') || !dSw.color || dSw.color === dViolet.color) {
      fail('accent: в демо нет свитча sunset ' + JSON.stringify({ demoValues, d0 }));
    } else ok(`accent: в демо 4 свитча, как в витрине; свотч sunset окрашен (${dSw.color}), options включает sunset`);
    await page.locator('.dm-swatches [data-accent-value="sunset"]').click();
    await sleep(240);
    const d1 = await demoAccentInfo();
    const d1Sun = d1.swatches.find((s) => s.value === 'sunset') || {};
    const d1Vio = d1.swatches.find((s) => s.value === 'violet') || {};
    if (d1.attr !== 'sunset' || d1.api !== 'sunset' || d1.color === d0.color || d1.stored !== 'sunset' || d1Sun.pressed !== 'true' || d1Vio.pressed !== 'false') {
      fail('accent: демо, переключение на sunset ' + JSON.stringify({ before: d0.color, after: d1 }));
    } else ok(`accent: демо — sunset применяется (${d0.color} → ${d1.color}), aria-pressed и localStorage синхронизированы`);
    await goto(page, '/demo/');
    await sleep(800);
    const d2 = await demoAccentInfo();
    const d2Sun = d2.swatches.find((s) => s.value === 'sunset') || {};
    if (d2.attr !== 'sunset' || d2.api !== 'sunset' || d2.color !== d1.color || d2Sun.pressed !== 'true') {
      fail('accent: демо, сохранённый sunset не восстановился после перезагрузки ' + JSON.stringify(d2));
    } else ok('accent: демо — сохранённый sunset восстанавливается после перезагрузки (define применяет его из localStorage)');
    await page.locator('.dm-swatches [data-accent-value="violet"]').click();
    await sleep(150);
    await page.evaluate(() => { try { localStorage.removeItem('ui-kit:accent'); } catch (e) {} });

    if (errors.length) fail('accent: ошибки консоли → ' + errors.join('; '));
    else ok('accent: консоль чистая');
    await context.close();
  }

  /* Системные инварианты: SVG без класса ui-icon в кнопках и кнопки-действия внутри полей */
  log('▸ Системные инварианты: размер SVG в кнопках и field-action кнопки');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    const svgSizes = [];
    for (const [id, sel] of [['dropdown-menu', '.ui-btn.ui-icon-btn > svg'], ['header', '.ui-btn.ui-icon-btn > svg']]) {
      await goto(page, '/showcase/#' + id);
      await sleep(450);
      const sizes = await page.evaluate((s) => [...document.querySelectorAll(s)].map((svg) => {
        const r = svg.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height), cls: svg.getAttribute('class') || '' };
      }).filter((x) => x.w > 0 && x.h > 0).slice(0, 3), sel);
      svgSizes.push({ id, sizes });
    }
    await goto(page, '/showcase/#/dropdown-menu');
    await sleep(450);
    const sortSvg = await page.evaluate(() => {
      const btn = [...document.querySelectorAll('.ui-btn')].find((b) => /Сортировка/.test(b.textContent || ''));
      const svg = btn ? btn.querySelector('svg:not(.ui-icon)') : null;
      if (!svg) return null;
      const r = svg.getBoundingClientRect();
      return { w: +r.width.toFixed(1), h: +r.height.toFixed(1), cls: svg.getAttribute('class') || '' };
    });
    const badSvg = svgSizes.filter((x) => x.sizes.length && x.sizes.some((s) => s.w > 23 || s.h > 23 || s.w < 14 || s.h < 14));
    const badSort = sortSvg && (sortSvg.w > 22 || sortSvg.h > 22 || sortSvg.w < 12);
    const visibleIconBtn = svgSizes.find((x) => x.sizes.length);
    if (badSvg.length || badSort || !visibleIconBtn) fail('svg без ui-icon в кнопках раздут: ' + JSON.stringify({ svgSizes, sortSvg }));
    else ok(`системно: сырой <svg> без ui-icon масштабируется как иконка (icon-btn ${visibleIconBtn.sizes[0].w}px, в кнопке ${sortSvg ? sortSvg.w + 'px' : '—'})`);

    const fieldActions = [];
    for (const [id, rootSel] of [['combobox', '.ui-combobox'], ['date-picker', '.ui-date-picker']]) {
      await goto(page, '/showcase/#' + id);
      await sleep(450);
      const res = await page.evaluate((sel) => {
        const roots = [...document.querySelectorAll(sel)].slice(0, 4);
        return roots.map((root) => {
          const input = root.querySelector('input.ui-combobox__input, input.ui-date-picker__input');
          if (!input) return null;
          const ir = input.getBoundingClientRect();
          const btns = [...root.querySelectorAll('.ui-combobox__clear, .ui-combobox__toggle, .ui-date-picker__clear, .ui-date-picker__toggle')].filter((b) => !b.hidden);
          return btns.map((b) => {
            const r = b.getBoundingClientRect();
            return {
              top: +(r.top - ir.top).toFixed(1), bottom: +(ir.bottom - r.bottom).toFixed(1), right: +(ir.right - r.right).toFixed(1),
              h: Math.round(r.height), inputH: Math.round(ir.height)
            };
          });
        }).filter(Boolean);
      }, rootSel);
      const flat = res.flat();
      if (!flat.length || flat.some((b) => b.top < 2 || b.bottom < 2 || b.right < 2 || b.h >= b.inputH)) fieldActions.push({ id, bad: flat.filter((b) => b.top < 2 || b.bottom < 2 || b.right < 2 || b.h >= b.inputH) });
    }
    if (fieldActions.length) fail('field-action кнопки выходят за поле: ' + JSON.stringify(fieldActions));
    else ok('системно: кнопки ×/▾/календаря внутри обводки полей Combobox и DatePicker (отступы ≥2px, высота меньше поля)');

    if (errors.length) fail('системные инварианты: ошибки консоли → ' + errors.join('; '));
    else ok('системные инварианты: консоль чистая');
    await context.close();
  }

  /* Odometer: выделение мышью и копирование дают отформатированное значение, а не цифры катушек */
  log('▸ Odometer: копирование значения мышью');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await goto(page, '/showcase/#/stat');
    await sleep(900);
    const odo = page.locator('.ui-stat__value .ui-odometer').first();
    const sr = await odo.evaluate((o) => o.querySelector('.ui-odometer__sr').textContent.trim());
    const box = await odo.boundingBox();
    await page.mouse.move(box.x + 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2, { steps: 10 });
    await page.mouse.up();
    await sleep(100);
    const sel = await page.evaluate(() => window.getSelection().toString().replace(/\u00a0|\u202f/g, ' ').trim());
    const expected = sr.replace(/\u00a0|\u202f/g, ' ').trim();
    if (sel !== expected || /0123456789/.test(sel)) fail('odometer: выделение мышью ' + JSON.stringify({ sel, expected }));
    else ok(`odometer: выделение мышью даёт отформатированное значение «${sel}» (без цифр катушек 0–9)`);
    const rangeSel = await page.evaluate(() => {
      const o = document.querySelector('.ui-stat__value .ui-odometer');
      const r = document.createRange();
      r.selectNodeContents(o);
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
      return s.toString().replace(/\u00a0|\u202f/g, ' ').trim();
    });
    if (rangeSel !== expected) fail('odometer: программное выделение ' + JSON.stringify({ rangeSel, expected }));
    else ok('odometer: копирование диапазона (Range) также возвращает только отформатированное значение');
    const align = await page.evaluate(() => {
      const o = document.querySelector('.ui-stat__value .ui-odometer[data-value="4820316"]') || document.querySelector('.ui-stat__value .ui-odometer');
      const vis = [...o.querySelectorAll('.ui-odometer__col')].map((c) => c.getBoundingClientRect()).filter((r) => r.width > 0.5).sort((a, b) => a.left - b.left);
      const cols = [...o.querySelectorAll('.ui-odometer__sr-col')].map((c) => c.getBoundingClientRect()).sort((a, b) => a.left - b.left);
      let maxDx = 0, maxDw = 0;
      const n = Math.min(vis.length, cols.length);
      for (let i = 0; i < n; i++) {
        maxDx = Math.max(maxDx, Math.abs(vis[i].left - cols[i].left));
        maxDw = Math.max(maxDw, Math.abs(vis[i].width - cols[i].width));
      }
      const rootR = o.getBoundingClientRect();
      const srR = o.querySelector('.ui-odometer__sr').getBoundingClientRect();
      return { cols: cols.length, vis: vis.length, maxDx, maxDw, rootW: rootR.width, srW: srR.width };
    });
    if (align.cols !== align.vis || align.cols < 5 || align.maxDx > 1.2 || align.maxDw > 1.2 || Math.abs(align.rootW - align.srW) > 1.5) {
      fail('odometer: подсветка выделения не совпадает с цифрами ' + JSON.stringify(align));
    } else ok(`odometer: подсветка выделения совпадает с катушками (${align.cols} цифр, Δx ≤ ${align.maxDx.toFixed(2)}px, Δw ≤ ${align.maxDw.toFixed(2)}px)`);
    if (errors.length) fail('odometer: ошибки консоли → ' + errors.join('; '));
    else ok('odometer: консоль чистая');
    await context.close();
  }

  /* Песочница: составные блоки (Dashboard, Pricing, PromptBar) — исполняемая разметка, а не сокращённые сниппеты */
  log('▸ Песочница: составные блоки (Dashboard, Pricing, PromptBar)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });

    /* Dashboard */
    await goto(page, '/showcase/#/dashboard');
    await sleep(600);
    await page.locator('#sc-sandbox-open').click();
    await page.waitForFunction(() => {
      const f = document.querySelector('#sc-sandbox-frame').contentDocument;
      return !!(f && f.querySelector('.ui-dashboard') && f.querySelectorAll('.ui-dashboard button').length >= 8);
    }, { timeout: 10000 }).catch(() => {});
    await sleep(300);
    const dash = await page.evaluate(() => {
      const f = document.querySelector('#sc-sandbox-frame').contentDocument;
      const d = f.querySelector('.ui-dashboard');
      return { exists: !!d, buttons: d ? d.querySelectorAll('button').length : 0, textLen: d ? d.textContent.replace(/\s+/g, ' ').trim().length : 0, code: document.querySelector('#sc-sandbox-code').value.length, hasTpl: !!document.querySelector('template[data-sandbox-src]') };
    });
    if (!dash.exists || dash.buttons < 8 || dash.textLen < 150 || !dash.hasTpl) fail('песочница dashboard: разметка не из исполняемого шаблона ' + JSON.stringify(dash));
    else ok(`песочница dashboard: полный дашборд из шаблона песочницы (${dash.buttons} кнопок, ${dash.textLen} символов, разметка ${dash.code})`);
    await page.locator('#sc-sandbox-close').click();
    await sleep(250);

    /* Pricing */
    await goto(page, '/showcase/#/pricing');
    await sleep(600);
    await page.locator('#sc-sandbox-open').click();
    const frame = page.frameLocator('#sc-sandbox-frame');
    await frame.locator('.ui-pricing__card').first().waitFor({ timeout: 10000 }).catch(() => {});
    const cards = await frame.locator('.ui-pricing__card').count();
    await frame.locator('.ui-segmented__item[data-value="yearly"]').click().catch(() => {});
    await sleep(400);
    const pricing = await page.evaluate(() => {
      const f = document.querySelector('#sc-sandbox-frame').contentDocument;
      const root = f.querySelector('.ui-pricing');
      const seg = root ? root.querySelector('.ui-segmented__item[aria-checked="true"]') : null;
      const price = root ? root.querySelector('.ui-pricing__card .ui-odometer__sr') : null;
      return { period: root ? root.getAttribute('data-period') : '', checked: seg ? seg.getAttribute('data-value') : '', price: price ? price.textContent.trim() : '', cards: root ? root.querySelectorAll('.ui-pricing__card').length : 0 };
    });
    if (cards !== 3 || pricing.cards !== 3 || pricing.checked !== 'yearly' || !pricing.price) fail('песочница pricing: ' + JSON.stringify({ cards, pricing }));
    else ok(`песочница pricing: 3 карточки, переключатель периода работает (checked=${pricing.checked}, цена ${pricing.price})`);
    await page.locator('#sc-sandbox-close').click();
    await sleep(250);

    /* PromptBar */
    await goto(page, '/showcase/#/prompt-bar');
    await sleep(600);
    await page.locator('#sc-sandbox-open').click();
    await frame.locator('.ui-prompt__input').waitFor({ timeout: 10000 }).catch(() => {});
    const prompt0 = await page.evaluate(() => {
      const f = document.querySelector('#sc-sandbox-frame').contentDocument;
      const form = f.querySelector('.ui-prompt');
      return {
        exists: !!form,
        input: !!f.querySelector('.ui-prompt__input'),
        micSvg: !!(f.querySelector('[data-prompt-action="mic"] svg')),
        sendSvg: !!(f.querySelector('[data-prompt-send] svg')),
        placeholderJunk: /точка, таймер, волна/.test(f.body.textContent || ''),
        state: form ? form.getAttribute('data-state') : ''
      };
    });
    if (!prompt0.exists || !prompt0.input || !prompt0.micSvg || !prompt0.sendSvg || prompt0.placeholderJunk) fail('песочница prompt-bar: разметка с заглушками ' + JSON.stringify(prompt0));
    else ok('песочница prompt-bar: полноценная разметка (textarea, иконки mic/send, без «…точка, таймер, волна…»)');
    await frame.locator('.ui-prompt__input').fill('Покажи портфель');
    await frame.locator('.ui-prompt__input').press('Enter');
    await sleep(250);
    const sending = await frame.locator('.ui-prompt').getAttribute('data-state');
    await page.waitForFunction(() => {
      const f = document.querySelector('#sc-sandbox-frame').contentDocument;
      const form = f ? f.querySelector('.ui-prompt') : null;
      return !!(form && form.getAttribute('data-state') === 'idle');
    }, { timeout: 4000 }).catch(() => {});
    const prompt1 = await frame.locator('.ui-prompt').getAttribute('data-state');
    if (sending !== 'sending' || prompt1 !== 'idle') fail('песочница prompt-bar: отправка/сброс sending ' + JSON.stringify({ sending, prompt1 }));
    else ok('песочница prompt-bar: Enter отправляет (sending) и мини-сценарий возвращает idle');

    if (errors.length) fail('песочница блоков: ошибки консоли → ' + errors.join('; '));
    else ok('песочница блоков: консоль чистая');
    await context.close();
  }

  /* Регрессии: Odometer (быстрые клики), GlowChart (точка на кривой), Gauge (покой без шлейфа), PromptBar (иконки) */
  log('▸ Регрессии: Odometer, GlowChart, Gauge, PromptBar');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });

    /* Odometer: серия быстрых +250000 во время анимации */
    await goto(page, '/showcase/#/odometer');
    await sleep(400);
    await page.locator('[data-odo-counter]').scrollIntoViewIfNeeded();
    await sleep(1200);
    const blurSeen = [];
    for (let k = 0; k < 4; k++) {
      await page.locator('[data-odo-delta="250000"]').click();
      await sleep(45);
      const f = await page.evaluate(() => [...document.querySelectorAll('[data-odo-counter] .ui-odometer__reel')].map((r) => getComputedStyle(r).filter).filter((v) => v && v !== 'none'));
      blurSeen.push(...f);
    }
    await sleep(1200);
    const odo = await page.evaluate(() => {
      const el = document.querySelector('[data-odo-counter]');
      const api = UIKit.get(el, 'odometer');
      return { value: api && api.value, sr: el.querySelector('.ui-odometer__sr').textContent.replace(/\u00a0|\u202f/g, ' ').trim(), decimals: api && String(api.value).includes('.'), filters: [...el.querySelectorAll('.ui-odometer__reel')].map((r) => getComputedStyle(r).filter).filter((v) => v && v !== 'none') };
    });
    if (!odo.value || Math.abs(odo.value - 5820316) > 1e-6 || odo.sr !== '$5 820 316') fail('odometer: быстрые клики +250000 ×4 → ' + JSON.stringify(odo));
    else ok(`odometer: 4 быстрых клика +250000 во время анимации → ровно ${odo.sr} (value=${odo.value})`);
    if (blurSeen.length || odo.filters.length) fail('odometer: blur на катушках ' + JSON.stringify({ blurSeen, after: odo.filters }));
    else ok('odometer: катушки всегда чёткие — filter: blur не применяется ни во время анимации, ни в покое');
    await page.locator('[data-odo-dec-toggle]').scrollIntoViewIfNeeded();
    await page.locator('[data-odo-dec-toggle]').click();
    await sleep(90);
    await page.locator('[data-odo-dec-toggle]').click();
    await sleep(1100);
    const odoDec = await page.evaluate(() => {
      const el = document.querySelector('[data-odo-dec]');
      const api = UIKit.get(el, 'odometer');
      return { value: api && api.value, sr: el.querySelector('.ui-odometer__sr').textContent.replace(/\u00a0|\u202f/g, ' ').trim() };
    });
    if (!odoDec.value || Math.abs(odoDec.value - 98.2) > 1e-6 || odoDec.sr !== '98,2%') fail('odometer: быстрый toggle 98.2↔99.6 → ' + JSON.stringify(odoDec));
    else ok(`odometer: быстрый toggle во время анимации → ${odoDec.sr} (value=${odoDec.value})`);

    /* GlowChart: маркер лежит на сглаженной кривой и по X совпадает с курсором */
    await goto(page, '/showcase/#/glow-chart');
    await sleep(1200);
    await page.locator('[data-chart-main]').scrollIntoViewIfNeeded();
    await sleep(300);
    const chartBox = await page.locator('[data-chart-main]').boundingBox();
    const chartCheck = await page.evaluate(() => {
      const root = document.querySelector('[data-chart-main]');
      const line = root.querySelector('.ui-chart__line');
      const dot = root.querySelector('.ui-chart__dot');
      const r = root.getBoundingClientRect();
      return { rootLeft: r.left, rootTop: r.top, cx: parseFloat(dot.getAttribute('cx')), cy: parseFloat(dot.getAttribute('cy')), on: root.querySelector('.ui-chart__hover').classList.contains('is-on'), total: line.getTotalLength() };
    });
    let maxDist = 0, maxXErr = 0;
    for (const fx of [0.25, 0.5, 0.74]) {
      const mx = chartBox.x + chartBox.width * fx;
      await page.mouse.move(mx, chartBox.y + chartBox.height * 0.45);
      await sleep(80);
      const res = await page.evaluate(({ mx }) => {
        const root = document.querySelector('[data-chart-main]');
        const line = root.querySelector('.ui-chart__line');
        const dot = root.querySelector('.ui-chart__dot');
        const r = root.getBoundingClientRect();
        const cx = parseFloat(dot.getAttribute('cx')), cy = parseFloat(dot.getAttribute('cy'));
        const len = line.getTotalLength();
        let best = 1e9;
        for (let k = 0; k <= 700; k++) {
          const pt = line.getPointAtLength((k / 700) * len);
          const d = Math.hypot(pt.x - cx, pt.y - cy);
          if (d < best) best = d;
        }
        return { dist: best, xErr: Math.abs(cx - (mx - r.left)), on: root.querySelector('.ui-chart__hover').classList.contains('is-on'), cy };
      }, { mx });
      if (res.on) { maxDist = Math.max(maxDist, res.dist); maxXErr = Math.max(maxXErr, res.xErr); }
    }
    if (maxDist > 0.9 || maxXErr > 2.5) fail('glow-chart: маркер не на кривой/не под курсором ' + JSON.stringify({ maxDist, maxXErr }));
    else ok(`glow-chart: маркер на сглаженной кривой и под курсором (отклонение от линии ≤ ${maxDist.toFixed(2)}px, по X ≤ ${maxXErr.toFixed(1)}px)`);

    /* Gauge: непрерывный градиент по всей активной дуге и в покое (без обрывов/скачков) */
    await goto(page, '/showcase/#/gauge');
    await sleep(1300);
    const gaugeRest = await page.evaluate(() => {
      const root = document.querySelector('[data-gauge-main]') || document.querySelector('.ui-gauge');
      const ons = [...root.querySelectorAll('.ui-gauge__tick.is-on')];
      const ops = ons.map((t) => parseFloat(t.getAttribute('opacity') || '1'));
      let maxJump = 0, mono = true;
      for (let i = 1; i < ops.length; i++) {
        if (ops[i] < ops[i - 1] - 0.001) mono = false;
        maxJump = Math.max(maxJump, Math.abs(ops[i] - ops[i - 1]));
      }
      return {
        on: ons.length,
        heads: root.querySelectorAll('.ui-gauge__tick.is-head').length,
        first: ops[0], last: ops[ops.length - 1], mono, maxJump,
        missingOpacity: ons.filter((t) => !t.hasAttribute('opacity')).length
      };
    });
    if (!gaugeRest.on || gaugeRest.missingOpacity || !gaugeRest.mono || gaugeRest.first > 0.55 || gaugeRest.last < 0.95 || gaugeRest.maxJump > 0.08) {
      fail('gauge: градиент активной дуги с обрывом/скачком ' + JSON.stringify(gaugeRest));
    } else ok(`gauge: активная дуга — непрерывный градиент opacity ${gaugeRest.first} → ${gaugeRest.last} на ${gaugeRest.on} делениях (шаг ≤ ${gaugeRest.maxJump.toFixed(3)}, без обрывов)`);

    /* PromptBar: иконки mic/stop не накладываются */
    await goto(page, '/showcase/#/prompt-bar');
    await sleep(700);
    const iconState = () => page.evaluate(() => {
      const form = document.querySelector('[data-prompt-demo]');
      const mic = form.querySelector('.ui-prompt__icon-btn [data-prompt-action="mic"]') || form.querySelector('[data-prompt-action="mic"]');
      const micIc = mic.querySelector('.ui-prompt__ic--mic');
      const stopIc = mic.querySelector('.ui-prompt__ic--stop');
      const up = form.querySelector('.ui-prompt__send .ui-prompt__ic--up');
      const chk = form.querySelector('.ui-prompt__send .ui-prompt__ic--check');
      return {
        state: form.getAttribute('data-state'),
        mic: +getComputedStyle(micIc).opacity, stop: +getComputedStyle(stopIc).opacity,
        up: +getComputedStyle(up).opacity, chk: +getComputedStyle(chk).opacity
      };
    });
    const i0 = await iconState();
    await page.locator('[data-prompt-demo] [data-prompt-action="mic"]').click();
    await sleep(250);
    const i1 = await iconState();
    await page.locator('[data-prompt-demo] [data-prompt-action="mic"]').click();
    await sleep(250);
    const i2 = await iconState();
    if (!(i0.mic === 1 && i0.stop === 0) || !(i1.state === 'recording' && i1.mic === 0 && i1.stop === 1 && i1.up === 0 && i1.chk === 1) || !(i2.mic === 1 && i2.stop === 0)) {
      fail('prompt-bar: иконки mic/stop накладываются ' + JSON.stringify({ i0, i1, i2 }));
    } else ok('prompt-bar: иконки mic/stop переключаются (покой: mic=1/stop=0; запись: mic=0/stop=1, send: check вместо up)');

    if (errors.length) fail('регрессии 4D: ошибки консоли → ' + errors.join('; '));
    else ok('регрессии 4D: консоль чистая');
    await context.close();
  }
}
