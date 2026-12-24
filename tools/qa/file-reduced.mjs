/* ui-kit · qa · file:// и prefers-reduced-motion */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
export const name = 'file-reduced';
export const weight = 57;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, rootDir, log } = t;
  /* ══ file:// (без сервера) ══════════════════════════════════════════ */
  log('▸ file:// (dist работает без сервера)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await page.goto(pathToFileURL(path.join(rootDir, 'showcase', 'index.html')).href + '#/intro', { waitUntil: 'load' });
    await sleep(600);
    const state = await page.evaluate(() => ({
      hasUiKit: !!(window.UIKit && window.UIKit.version),
      version: window.UIKit && window.UIKit.version,
      title: document.title,
      cssLoaded: getComputedStyle(document.querySelector('.sc-sidebar')).borderRightWidth !== '0px'
    }));
    if (!state.hasUiKit || !state.cssLoaded) fail('file://: кит не загрузился со стилями/скриптом: ' + JSON.stringify(state));
    await page.locator('.sc-themes [data-theme-value="light"]').click();
    await sleep(150);
    const l = await page.evaluate(() => UIKit.theme.resolved());
    if (l !== 'light') fail('file://: переключение темы не работает');
    await page.goto(pathToFileURL(path.join(rootDir, 'demo', 'index.html')).href, { waitUntil: 'load' });
    await sleep(700);
    if (!(await page.locator('#dm-title').count())) fail('file://: демо не отрисовалось');
    const df = await page.evaluate(() => ({
      header: !!UIKit.get(document.querySelector('[data-ui-header]'), 'header'),
      palette: !!UIKit.get(document.querySelector('[data-ui-command-palette]'), 'command-palette'),
      modal: !!UIKit.get(document.querySelector('#dm-route-modal'), 'modal'),
      drawer: !!UIKit.get(document.querySelector('#dm-notifications'), 'drawer'),
      footer: !!document.querySelector('.ui-footer'),
      insights: document.querySelectorAll('.ui-stat.dm-insight').length,
      prompt: !!UIKit.get(document.querySelector('#dm-prompt'), 'prompt-bar')
    }));
    if (!df.header || !df.palette || !df.modal || !df.drawer || !df.footer || df.insights !== 3 || !df.prompt) fail('file://: компоненты демо не смонтированы ' + JSON.stringify(df));
    if (errors.length) fail('file://: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('file://: витрина и демо работают без сервера');
    await context.close();
  }

  /* ══ Reduced motion ═════════════════════════════════════════════════ */
  log('▸ prefers-reduced-motion: reduce');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 }, { reducedMotion: 'reduce' });
    await goto(page, '/showcase/#/tokens');
    const reduced = await page.evaluate(() => UIKit.motion.reduced);
    if (!reduced) fail('reduced-motion: UIKit.motion.reduced = false');
    const play = page.locator('.sc-motion__play').first();
    await play.scrollIntoViewIfNeeded();
    await play.click();
    await sleep(120);
    const anims = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => ({
      type: a.constructor.name,
      name: a.animationName || a.transitionProperty || '',
      target: a.effect && a.effect.target ? String(a.effect.target.className || a.effect.target.tagName) : '',
      duration: a.effect && a.effect.getTiming ? a.effect.getTiming().duration : ''
    })));
    if (anims.length > 0) fail(`reduced-motion: запущено анимаций: ${JSON.stringify(anims)}`);
    else ok('reduced-motion: движение отключено, ошибок нет');
    if (errors.length) fail('reduced-motion: ошибки консоли →\n    ' + errors.join('\n    '));
    await context.close();
  }
}
