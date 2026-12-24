/* ui-kit · qa · Все страницы: 390 overflow и light 1440 */
export const name = 'pages';
export const weight = 60;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ Все страницы: 390 overflow + light-тема 1440 (смоук) ═══════════ */
  log('▸ Все страницы витрины: 390 (overflow) и light-тема 1440 (смоук) + демо в light');
  {
    /* 390: горизонтальный скролл на каждой странице */
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    await goto(page, '/showcase/#/intro');
    const ids = await page.evaluate(() => (window.UIKIT_MANIFEST.groups || []).reduce((acc, g) => acc.concat((g.items || []).map((it) => it.id)), []));
    const bad390 = [];
    for (const id of ids) {
      await goto(page, '/showcase/#/' + id);
      await sleep(120);
      const o = await noOverflow(page);
      if (o.overflow) bad390.push(`${id} (${o.sw}>${o.iw})`);
    }
    if (bad390.length) fail('390 overflow (все страницы): ' + bad390.join(', '));
    else ok(`390: все ${ids.length} страниц витрины — без горизонтального скролла`);
    if (errors.length) fail('390 (все страницы): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('390 (все страницы): консоль чистая');
    await context.close();
  }
  {
    /* light-тема 1440: colorScheme=light, тема auto → light на всех страницах */
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 }, { colorScheme: 'light' });
    await goto(page, '/showcase/#/intro');
    const ids = await page.evaluate(() => (window.UIKIT_MANIFEST.groups || []).reduce((acc, g) => acc.concat((g.items || []).map((it) => it.id)), []));
    const badLight = [];
    for (const id of ids) {
      await goto(page, '/showcase/#/' + id);
      await sleep(100);
      const r = await page.evaluate(() => ({
        resolved: UIKit.theme.resolved(),
        ow: document.documentElement.scrollWidth > window.innerWidth + 1,
        secs: document.querySelectorAll('.sc-sec').length,
        head: !!document.querySelector('#sc-page .sc-page-head'),
        leaked: /\bundefined\b|\bNaN\b/.test((document.querySelector('.sc-page-body') || {}).innerText || '')
      }));
      if (r.resolved !== 'light' || r.ow || !r.secs || !r.head || r.leaked) badLight.push(id + ' ' + JSON.stringify(r));
    }
    if (badLight.length) fail('light 1440 (все страницы): ' + badLight.slice(0, 10).join('; '));
    else ok(`light 1440: все ${ids.length} страниц витрины в светлой теме (auto → light): контент на месте, без переполнения и утечек undefined/NaN`);
    await goto(page, '/demo/');
    await sleep(900);
    const dm = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return {
        resolved: UIKit.theme.resolved(), theme: UIKit.theme.get(),
        ow: document.documentElement.scrollWidth > window.innerWidth + 1,
        h1: (q('#dm-title') || {}).textContent || '',
        prompt: !!UIKit.get(q('#dm-prompt'), 'prompt-bar'),
        header: !!UIKit.get(q('[data-ui-header]'), 'header'),
        palette: !!UIKit.get(q('[data-ui-command-palette]'), 'command-palette'),
        insights: document.querySelectorAll('.ui-stat.dm-insight').length
      };
    });
    if (dm.resolved !== 'light' || dm.theme !== 'auto' || dm.ow || !/Портфель/.test(dm.h1) || !dm.prompt || !dm.header || !dm.palette || dm.insights !== 3) fail('light demo: ' + JSON.stringify(dm));
    else ok('light 1440: демо «Halo» в auto-теме следует prefers-color-scheme: light; Header, PromptBar, CommandPalette, 3 инсайта, без переполнения');
    if (errors.length) fail('light 1440 (все страницы + демо): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('light 1440 (все страницы + демо): консоль чистая');
    await context.close();
  }
}
