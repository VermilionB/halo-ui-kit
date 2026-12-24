/* ui-kit · qa · Поиск по компонентам в меню витрины */
export const name = 'search';
export const weight = 94;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ Поиск по компонентам в меню витрины ═════════════════════════════ */
  log('▸ Поиск по компонентам в меню витрины');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await goto(page, '/showcase/#/intro');
    await sleep(350);
    const s0 = await page.evaluate(() => {
      const inp = document.querySelector('#sc-search');
      const r = inp.getBoundingClientRect();
      return { exists: !!inp, label: inp && inp.getAttribute('aria-label'), top: Math.round(r.top), firstNavTop: Math.round(document.querySelector('.sc-nav__link').getBoundingClientRect().top), totalLinks: document.querySelectorAll('.sc-nav__link').length, clearHidden: document.querySelector('#sc-search-clear').hidden, kbdHidden: document.querySelector('#sc-search-kbd').hidden, statusRole: document.querySelector('#sc-search-status').getAttribute('role') };
    });
    if (!(s0.exists && s0.label && s0.top < s0.firstNavTop && s0.totalLinks === 75 && s0.clearHidden && !s0.kbdHidden && s0.statusRole === 'status')) fail('поиск: начальное состояние → ' + JSON.stringify(s0));
    else ok('поиск в меню: поле над «Обзор» (aria-label, подсказка «/»), 75 ссылок, кнопка очистки скрыта');

    const visibleState = () => page.evaluate(() => {
      const links = [...document.querySelectorAll('.sc-nav__link')].filter((a) => !a.closest('[hidden]') && a.getClientRects().length);
      const groups = [...document.querySelectorAll('.sc-nav__group')].filter((g) => !g.hidden).map((g) => g.getAttribute('data-group'));
      const empty = document.querySelector('[data-sc-empty]');
      return { ids: links.map((a) => a.getAttribute('data-id')), groups, emptyHidden: empty.hidden, status: document.querySelector('#sc-search-status').textContent, clearHidden: document.querySelector('#sc-search-clear').hidden, kbdHidden: document.querySelector('#sc-search-kbd').hidden, val: document.querySelector('#sc-search').value };
    });

    await page.fill('#sc-search', 'кален');
    await sleep(120);
    const s1 = await visibleState();
    await page.fill('#sc-search', 'чат');
    await sleep(120);
    const s2 = await visibleState();
    await page.fill('#sc-search', 'zzzz');
    await sleep(120);
    const s3 = await visibleState();
    await page.click('#sc-search-clear');
    await sleep(120);
    const s4 = await visibleState();
    const s1ok = s1.ids.length === 1 && s1.ids[0] === 'calendar' && s1.groups.join(',') === 'forms' && s1.emptyHidden && s1.status === 'Найдено: 1' && !s1.clearHidden && s1.kbdHidden;
    const s2ok = s2.ids.length === 5 && s2.groups.join(',') === 'ai' && s2.status === 'Найдено: 5' && ['message', 'message-scroller', 'attachment', 'code-block', 'trace'].every((x) => s2.ids.includes(x));
    const s3ok = s3.ids.length === 0 && s3.groups.length === 0 && !s3.emptyHidden && s3.status === 'Ничего не найдено';
    const s4ok = s4.ids.length === 75 && s4.groups.length === 9 && s4.emptyHidden && s4.clearHidden && !s4.kbdHidden && s4.status === '' && s4.val === '';
    if (!(s1ok && s2ok && s3ok && s4ok)) fail('поиск: фильтр/очистка → ' + JSON.stringify({ s1, s2, s3, s4 }).slice(0, 1200));
    else ok('поиск: «кален» → Calendar, «чат» → 5 компонентов группы «AI и чат», «zzzz» → пустое состояние, очистка возвращает все 75 ссылок');

    await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await page.keyboard.press('/');
    await sleep(100);
    const k1 = await page.evaluate(() => document.activeElement && document.activeElement.id);
    await page.keyboard.type('таблиц');
    await sleep(140);
    const k2 = await visibleState();
    await page.keyboard.press('Enter');
    await sleep(100);
    const k3 = await page.evaluate(() => ({ cls: document.activeElement && document.activeElement.className, id: document.activeElement && document.activeElement.getAttribute('data-id') }));
    await page.evaluate(() => document.querySelector('#sc-search').focus());
    await page.keyboard.press('Escape');
    await sleep(120);
    const k4 = await visibleState();
    const k5 = await page.evaluate(() => document.activeElement && document.activeElement.id);
    if (!(k1 === 'sc-search' && k2.ids.length === 3 && k2.ids.includes('table') && k2.ids.includes('data-table') && k2.ids.includes('chart') && k3.cls && /sc-nav__link/.test(k3.cls) && k3.id === 'table' && k4.ids.length === 75 && k5 === 'sc-search')) {
      fail('поиск: клавиатура → ' + JSON.stringify({ k1, k2, k3, k4, k5 }).slice(0, 900));
    } else ok('поиск: «/» фокусирует поле, «таблиц» → Table, DataTable и Chart, Enter переводит фокус на первый результат (Table), Esc очищает запрос');

    await page.fill('#sc-search', 'кален');
    await sleep(100);
    await page.click('.sc-nav__link[data-id="calendar"]');
    await sleep(400);
    const nav = await page.evaluate(() => ({ hash: location.hash, h1: (document.querySelector('#sc-page h1') || {}).textContent, cur: (document.querySelector('.sc-nav__link[aria-current="page"]') || {}).getAttribute('data-id') }));
    if (!(nav.hash === '#/calendar' && nav.h1 === 'Calendar' && nav.cur === 'calendar')) fail('поиск: переход по результату → ' + JSON.stringify(nav));
    else ok('поиск: клик по найденному пункту открывает страницу (#/calendar), фильтр сохраняется до очистки');
    if (errors.length) fail('поиск: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('поиск (desktop 1440): консоль чистая');
    await context.close();
  }
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    await goto(page, '/showcase/#/intro');
    await sleep(350);
    await page.click('#sc-burger');
    await sleep(300);
    const m0 = await page.evaluate(() => { const inp = document.querySelector('#sc-search'); const r = inp.getBoundingClientRect(); return { h: Math.round(r.height), sw: document.documentElement.scrollWidth, iw: innerWidth }; });
    await page.fill('#sc-search', 'таблиц');
    await sleep(140);
    const m1 = await page.evaluate(() => {
      const links = [...document.querySelectorAll('.sc-nav__link')].filter((a) => !a.closest('[hidden]') && a.getClientRects().length).map((a) => a.getAttribute('data-id'));
      const sb = document.querySelector('#sc-sidebar').getBoundingClientRect();
      return { links, sw: document.documentElement.scrollWidth, iw: innerWidth, sbRight: Math.round(sb.right), sbW: Math.round(sb.width) };
    });
    await page.click('#sc-search-clear');
    await sleep(120);
    const m2 = await page.evaluate(() => [...document.querySelectorAll('.sc-nav__link')].filter((a) => !a.closest('[hidden]') && a.getClientRects().length).length);
    if (!(m0.h === 44 && m0.sw <= m0.iw + 1 && m1.links.length === 3 && m1.links.includes('table') && m1.links.includes('data-table') && m1.links.includes('chart') && m1.sw <= m1.iw + 1 && m1.sbRight <= m1.iw + 1 && m1.sbW <= 320 && m2 === 75)) {
      fail('поиск (390): ' + JSON.stringify({ m0, m1, m2 }));
    } else ok('поиск (390): в мобильном меню поле 44px, фильтр «таблиц» → 3 пункта, без переполнения, очистка возвращает все 75 ссылок');
    if (errors.length) fail('поиск (390): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('поиск (390): консоль чистая');
    await context.close();
  }
}
