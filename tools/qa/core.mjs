/* ui-kit · qa · Базовые сценарии: desktop 1440 и mobile 390 */
export const name = 'core';
export const weight = 142;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ Desktop 1440 ═══════════════════════════════════════════════════ */
  log('▸ Desktop 1440×1000');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });

    /* intro */
    await goto(page, '/showcase/#/intro');
    const introTitle = await page.locator('.sc-hero h2').textContent();
    if (!/UI-кит/.test(introTitle || '')) fail('intro: нет заголовка hero');
    const artLabel = await page.locator('[data-art-label]').textContent();
    if (artLabel !== 'violet · dark') fail(`intro: art label «${artLabel}», ожидалось «violet · dark»`);
    await shot(page, 'intro-1440-dark');
    ok('intro 1440 dark');

    /* переход с витрины на демо «Halo» (шапка, меню, hero) */
    const demoLinks = await page.evaluate(() => ({
      top: !!document.querySelector('.sc-topbar .sc-demo-cta[href="../demo/index.html"]'),
      side: !!document.querySelector('.sc-sidebar__foot .sc-demo-link[href="../demo/index.html"]'),
      hero: !!document.querySelector('.sc-hero a[href="../demo/index.html"]')
    }));
    if (!(demoLinks.top && demoLinks.side && demoLinks.hero)) fail('showcase: ссылки на демо «Halo» → ' + JSON.stringify(demoLinks));
    else {
      await page.click('.sc-sidebar__foot .sc-demo-link');
      await sleep(900);
      const onDemo = await page.evaluate(() => ({ path: location.pathname, h1: (document.querySelector('#dm-title') || {}).textContent || '', header: !!(window.UIKit && UIKit.get(document.querySelector('[data-ui-header]'), 'header')) }));
      if (!/\/demo\/index\.html$/.test(onDemo.path) || !/Портфель/.test(onDemo.h1) || !onDemo.header) fail('showcase → демо: переход не сработал ' + JSON.stringify(onDemo));
      else ok('showcase → демо: ссылки на демо «Halo» в шапке, внизу меню и в hero; клик из меню открывает демо');
      await goto(page, '/showcase/#/intro');
    }

    /* tokens: dark → light × accents */
    await goto(page, '/showcase/#/tokens');
    await sleep(300);
    const contrastFails = async () => page.evaluate(() => {
      const rows = [...document.querySelectorAll('.sc-contrast [data-pair]')];
      const pending = rows.filter((r) => r.querySelector('[data-ratio]').textContent === '—').length;
      const fails = rows.filter((r) => { const a = r.querySelector('[data-aa]'); return a && a.classList.contains('is-fail'); })
        .map((r) => r.querySelector('.sc-contrast__label').textContent + ' ' + r.querySelector('[data-ratio]').textContent);
      return { fails, pending, total: rows.length };
    });

    const checkContrast = async (label) => {
      const c = await contrastFails();
      if (c.pending) fail(`tokens ${label}: ${c.pending} строк контраста не посчитаны`);
      if (c.fails.length) fail(`tokens ${label}: контраст ниже AA → ${c.fails.join('; ')}`);
      else ok(`tokens ${label}: контраст ${c.total} пар — все ≥ AA`);
    };

    await checkContrast('dark · violet');
    await shot(page, 'tokens-1440-dark', true);

    for (const accent of ['mint', 'mono', 'violet']) {
      await page.locator(`.sc-swatches [data-accent-value="${accent}"]`).click();
      await sleep(120);
      const attr = await page.evaluate(() => document.documentElement.getAttribute('data-ui-accent'));
      if (accent !== 'violet' && attr !== accent) fail(`tokens: акцент не применился (${accent})`);
      await checkContrast(`dark · ${accent}`);
    }

    await page.locator('.sc-themes [data-theme-value="light"]').click();
    await sleep(200);
    const resolved = await page.evaluate(() => UIKit.theme.resolved());
    if (resolved !== 'light') fail('tokens: тема не переключилась на light');
    await shot(page, 'tokens-1440-light', true);
    for (const accent of ['violet', 'mint', 'mono']) {
      await page.locator(`.sc-swatches [data-accent-value="${accent}"]`).click();
      await sleep(120);
      await checkContrast(`light · ${accent}`);
    }
    await page.locator('.sc-swatches [data-accent-value="mint"]').click();
    await sleep(150);
    await shot(page, 'tokens-1440-light-mint', false);

    /* intro reacts to accent/theme */
    await page.locator('.sc-themes [data-theme-value="dark"]').click();
    await page.locator('.sc-swatches [data-accent-value="mono"]').click();
    await goto(page, '/showcase/#/intro');
    const artLabel2 = await page.locator('[data-art-label]').textContent();
    if (artLabel2 !== 'mono · dark') fail(`intro: art label после смены «${artLabel2}», ожидалось «mono · dark»`);
    else ok('intro: живой предпросмотр следует за темой и акцентом');

    /* все компоненты готовы: запланированных страниц-заглушек больше нет */
    const readyAll = await page.evaluate(() => {
      const items = (window.UIKIT_MANIFEST.groups || []).reduce((acc, g) => acc.concat(g.items || []), []);
      return { total: items.length, planned: items.filter((it) => it.status !== 'ready').length, badges: document.querySelectorAll('.sc-nav__w').length };
    });
    if (readyAll.planned !== 0 || readyAll.badges !== 0) fail('showcase: остались запланированные компоненты ' + JSON.stringify(readyAll));
    else ok(`showcase: все ${readyAll.total} страниц готовы (запланированных заглушек не осталось)`);
    await goto(page, '/showcase/#/intro');
    await page.locator('.sc-swatches [data-accent-value="violet"]').click();
    await page.locator('.sc-themes [data-theme-value="dark"]').click();

    /* demo */
    await goto(page, '/demo/');
    await shot(page, 'demo-1440-dark');
    await page.locator('#dm-theme').click();
    await sleep(250);
    if ((await page.evaluate(() => UIKit.theme.resolved())) !== 'light') fail('demo: тема не переключилась');
    await page.locator('[data-accent-value="mint"]').click();
    await sleep(200);
    await shot(page, 'demo-1440-light-mint');
    ok('demo 1440 dark/light');

    if (errors.length) fail('desktop 1440: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('desktop 1440: консоль чистая');
    await context.close();
  }

  /* ══ Mobile 390 ════════════════════════════════════════════════════ */
  log('▸ Mobile 390×844');
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    await goto(page, '/showcase/#/intro');
    await shot(page, 'intro-390-dark');
    let o = await noOverflow(page);
    if (o.overflow) fail(`intro 390: горизонтальный скролл (${o.sw} > ${o.iw})`); else ok('intro 390: без горизонтального скролла');
    await page.locator('#sc-burger').click();
    await sleep(300);
    if (!(await page.locator('#sc-sidebar.is-open').count())) fail('showcase 390: меню не открылось');
    await shot(page, 'intro-390-menu');
    await page.keyboard.press('Escape');
    await sleep(250);
    if (await page.locator('#sc-sidebar.is-open').count()) fail('showcase 390: меню не закрылось по Escape');
    else ok('showcase 390: мобильное меню открывается и закрывается');

    await goto(page, '/showcase/#/tokens');
    await sleep(300);
    await shot(page, 'tokens-390-dark');
    o = await noOverflow(page);
    if (o.overflow) fail(`tokens 390: горизонтальный скролл (${o.sw} > ${o.iw})`); else ok('tokens 390: без горизонтального скролла');

    await goto(page, '/demo/');
    await page.locator('#dm-theme').click();
    await sleep(250);
    await shot(page, 'demo-390-light');
    o = await noOverflow(page);
    if (o.overflow) fail(`demo 390: горизонтальный скролл (${o.sw} > ${o.iw})`); else ok('demo 390: без горизонтального скролла');

    if (errors.length) fail('mobile 390: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('mobile 390: консоль чистая');
    await context.close();
  }
}
