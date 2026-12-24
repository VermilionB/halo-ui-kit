/* ui-kit · qa · Волна 2: эффекты и блоки + reduced-motion */
export const name = 'wave2';
export const weight = 353;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ Волна 2: эффекты и блоки ═══════════════════════════════════════ */
  log('▸ Волна 2 — эффекты и блоки');
  const wave2 = ['reveal', 'odometer', 'dot-field', 'glow-chart', 'gauge', 'globe', 'liquid-glass', 'prompt-bar', 'dashboard', 'pricing'];
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    let rendered2 = 0;
    for (const id of wave2) {
      await goto(page, '/showcase/#/' + id);
      await sleep(800);
      const count = await page.locator('.sc-page-body .sc-example').count();
      if (!count) fail(`showcase «${id}»: нет примеров`); else rendered2++;
      const leaked = await page.evaluate(() => /\bundefined\b|\bNaN\b/.test(document.querySelector('.sc-page-body').innerText));
      if (leaked) fail(`showcase «${id}»: в тексте страницы undefined/NaN`);
      const o = await noOverflow(page);
      if (o.overflow) fail(`showcase «${id}» 1440: горизонтальный скролл (${o.sw} > ${o.iw})`);
    }
    ok(`showcase волны 2: ${rendered2}/${wave2.length} страниц отрисованы, переполнения и утечек нет`);

    /* Reveal */
    await goto(page, '/showcase/#/reveal');
    await sleep(1700);
    const rv = await page.evaluate(() => ({
      total: document.querySelectorAll('.ui-reveal').length,
      done: document.querySelectorAll('.ui-reveal[data-reveal-state="done"]').length,
      hidden: [...document.querySelectorAll('.ui-reveal')].filter((el) => parseFloat(getComputedStyle(el).opacity) < 0.9).length
    }));
    if (!rv.total || rv.hidden > 0 || rv.done < 1) fail('reveal: элементы не проявились ' + JSON.stringify(rv));
    else ok(`reveal: ${rv.done}/${rv.total} элементов проявились (done), скрытых нет`);
    await page.locator('[data-reveal-replay]').click();
    await sleep(60);
    const reOut = await page.evaluate(() => document.querySelectorAll('.ui-reveal[data-reveal-state="out"], .ui-reveal[data-reveal-state="in"]').length);
    await sleep(1700);
    const reDone = await page.evaluate(() => document.querySelectorAll('.ui-reveal[data-reveal-state="done"]').length);
    if (!reOut || !reDone) fail(`reveal: повторный запуск (out/in=${reOut}, done=${reDone})`);
    else ok('reveal: повторный запуск через пересоздание узлов');

    /* Odometer */
    await goto(page, '/showcase/#/odometer');
    await sleep(500);
    await page.locator('[data-odo-period="yearly"]').click();
    await sleep(1250);
    const odoP1 = await page.evaluate(() => document.querySelector('[data-odo-plan="0"] .ui-odometer__sr').textContent.trim());
    const odoP3 = await page.evaluate(() => document.querySelector('[data-odo-plan="2"] .ui-odometer__sr').textContent.replace(/\u00a0|\u202f/g, ' ').trim());
    if (!/182/.test(odoP1) || !/1 430/.test(odoP3)) fail(`odometer: цены за год (${odoP1}; ${odoP3})`);
    else ok(`odometer: цены → ${odoP1}, ${odoP3}`);
    await page.locator('[data-odo-counter]').scrollIntoViewIfNeeded();
    await sleep(1300);
    const odoV = await page.evaluate(() => Math.round(UIKit.get(document.querySelector('[data-odo-counter]'), 'odometer').value));
    if (odoV !== 4820316) fail('odometer: count-up (data-animate) не дошёл до 4820316 (' + odoV + ')');
    else ok('odometer: count-up при появлении (data-animate) → 4 820 316');
    await page.locator('[data-odo-delta="250000"]').click();
    await sleep(900);
    const odoV2 = await page.evaluate(() => Math.round(UIKit.get(document.querySelector('[data-odo-counter]'), 'odometer').value));
    if (odoV2 !== 5070316) fail('odometer: API set(+250000) → ' + odoV2); else ok('odometer: API set() и форматирование');
    await page.locator('[data-odo-dec-toggle]').click();
    await sleep(950);
    const odoDec = await page.evaluate(() => document.querySelector('[data-odo-dec] .ui-odometer__sr').textContent.replace(/\u00a0|\u202f/g, ' ').trim());
    if (!/99[.,]6%/.test(odoDec)) fail('odometer: дробная часть → ' + odoDec); else ok('odometer: дробная часть и суффикс → ' + odoDec);

    /* GlowChart */
    await goto(page, '/showcase/#/glow-chart');
    await sleep(1500);
    const cBox = await page.locator('[data-chart-main]').boundingBox();
    await page.mouse.move(cBox.x + cBox.width * 0.55, cBox.y + cBox.height * 0.5);
    await sleep(180);
    const tip1 = await page.evaluate(() => { const t = document.querySelector('[data-chart-main] .ui-chart__tip'); return { on: t.classList.contains('is-on'), text: t.textContent }; });
    if (!tip1.on || !/%/.test(tip1.text)) fail('glow-chart: тултип не появился (' + JSON.stringify(tip1) + ')');
    else ok('glow-chart: тултип при наведении → ' + tip1.text);
    const cd0 = await page.locator('[data-chart-main] .ui-chart__line').getAttribute('d');
    await page.locator('[data-chart-shuffle]').click();
    await sleep(950);
    const cd1 = await page.locator('[data-chart-main] .ui-chart__line').getAttribute('d');
    if (cd0 === cd1) fail('glow-chart: setValues не изменил линию'); else ok('glow-chart: setValues анимирует линию');
    await page.locator('[data-chart-money]').scrollIntoViewIfNeeded();
    await sleep(1400);
    const mBox = await page.locator('[data-chart-money]').boundingBox();
    await page.mouse.move(mBox.x + mBox.width * 0.5, mBox.y + mBox.height * 0.5);
    await sleep(180);
    const tip2 = await page.evaluate(() => document.querySelector('[data-chart-money] .ui-chart__tip').textContent);
    if (!/^\$/.test(tip2)) fail('glow-chart: свой formatter не применился («' + tip2 + '»)'); else ok('glow-chart: свой formatter → ' + tip2);

    /* Gauge */
    await goto(page, '/showcase/#/gauge');
    await sleep(1400);
    const gaugeCenter = () => page.evaluate(() => parseInt((document.querySelector('[data-gauge-main] .ui-gauge__value').textContent || '').replace(/[^\d-]/g, ''), 10));
    const gBefore = await gaugeCenter();
    await page.locator('[data-gauge-set="73"]').click();
    await sleep(90);
    const gMid = await gaugeCenter();
    if (!(gMid > gBefore && gMid < 73)) fail(`gauge: set(73) должен анимироваться (до=${gBefore}, через 90ms=${gMid})`);
    else ok(`gauge: set(73) анимируется (${gBefore}% → ${gMid}% → …)`);
    await sleep(800);
    let gout = await page.locator('[data-gauge-out]').textContent();
    const gFinal = await gaugeCenter();
    if (!/"percent":73/.test(gout) || gFinal !== 73) fail('gauge: API set(73) → ' + gout + ' / ' + gFinal); else ok('gauge: API set(73) дошёл до 73%, событие ui:gauge:change');
    await page.locator('[data-gauge-set="25"]').click();
    await sleep(800);
    const g25 = await gaugeCenter();
    await page.locator('[data-gauge-set="73"]').click();
    await sleep(90);
    const gMid2 = await gaugeCenter();
    const gAnim = await page.evaluate(() => {
      const r = document.querySelector('[data-gauge-main]');
      const head = [...r.querySelectorAll('.ui-gauge__tick.is-head')];
      return {
        halo: parseFloat(r.querySelector('.ui-gauge__knob-halo').getAttribute('r')),
        head: head.map((t) => parseFloat(t.getAttribute('opacity') || '1')),
        on: r.querySelectorAll('.ui-gauge__tick.is-on').length
      };
    });
    await sleep(850);
    const g73 = await gaugeCenter();
    if (g25 !== 25) fail('gauge: API 25% → ' + g25);
    else if (!(gMid2 > 25 && gMid2 < 73) || g73 !== 73) fail(`gauge: переход API 25% → 73% должен анимироваться (через 90ms=${gMid2}, итог=${g73})`);
    else if (!(gAnim.halo > 11.5) || gAnim.head.length < 3 || gAnim.head[0] >= gAnim.head[gAnim.head.length - 1]) fail('gauge: шлейф/растяжение ореола при движении ' + JSON.stringify(gAnim));
    else ok(`gauge: API 25% → 73% анимируется (25% → ${gMid2}% → 73%), шлейф из ${gAnim.head.length} делений, ореол r=${gAnim.halo.toFixed(1)}`);
    const gSvg = page.locator('[data-gauge-main] .ui-gauge__svg');
    await gSvg.focus();
    await page.keyboard.press('End');
    await sleep(120);
    const gMidEnd = await gaugeCenter();
    await sleep(380);
    const gEndVal = await gaugeCenter();
    gout = await page.locator('[data-gauge-out]').textContent();
    if (!(gMidEnd < 100) || gEndVal !== 100 || !/"percent":100/.test(gout)) fail(`gauge: End должен плавно идти к 100 (через 120ms=${gMidEnd}, итог=${gEndVal})`);
    else ok('gauge: клавиатура End анимируется (… → 100%), role=slider');
    await page.keyboard.press('Home');
    await sleep(450);
    const gHome = await gaugeCenter();
    if (gHome !== 0) fail('gauge: Home не обнулил значение (' + gHome + ')'); else ok('gauge: Home → 0%');
    const gBox = await gSvg.boundingBox();
    await page.mouse.move(gBox.x + gBox.width / 2, gBox.y + 6);
    await page.mouse.down();
    await page.mouse.move(gBox.x + gBox.width - 8, gBox.y + gBox.height / 2, { steps: 6 });
    await page.mouse.up();
    await sleep(150);
    gout = await page.locator('[data-gauge-out]').textContent();
    const gPct = parseInt((gout.match(/"percent":(\d+)/) || [])[1] || '-1', 10);
    if (gPct < 15 || gPct > 38) fail('gauge: перетаскивание (ожидалось ~25%) → ' + gout); else ok('gauge: перетаскивание маркера → ' + gPct + '%');

    /* Globe */
    await goto(page, '/showcase/#/globe');
    await sleep(1400);
    const hashOf = () => page.evaluate(() => {
      const c = document.querySelector('[data-globe-main] canvas');
      const d = c.toDataURL();
      let h = 0; for (let i = 0; i < d.length; i += 7) h = (h * 31 + d.charCodeAt(i)) | 0;
      return h;
    });
    const gh0 = await hashOf();
    const glBox = await page.locator('[data-globe-main] canvas').boundingBox();
    await page.mouse.move(glBox.x + glBox.width / 2, glBox.y + glBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(glBox.x + glBox.width / 2 + 90, glBox.y + glBox.height / 2, { steps: 8 });
    await sleep(250);
    await page.mouse.up();
    await sleep(120);
    const gh1 = await hashOf();
    if (gh0 === gh1) fail('globe: вращение не изменило canvas'); else ok('globe: перетаскивание вращает глобус (canvas меняется)');

    /* LiquidGlass */
    await goto(page, '/showcase/#/liquid-glass');
    await sleep(1300);
    const lg = await page.evaluate(() => {
      const el = document.querySelector('[data-lg-webgl]');
      const api = UIKit.get(el, 'liquid-glass');
      const css = document.querySelector('[data-webgl="false"]');
      return { mode: api && api.mode, glass: el.getAttribute('data-glass'), canvases: el.querySelectorAll('canvas').length, cssGlass: css.getAttribute('data-glass'), label: document.querySelector('[data-lg-mode]').textContent };
    });
    if (lg.glass !== 'webgl' || lg.canvases !== 1 || lg.cssGlass !== 'css') fail('liquid-glass: режимы/фолбэк ' + JSON.stringify(lg));
    else ok('liquid-glass: WebGL2-шейдер активен, CSS-фолбэк рядом (' + lg.label + ')');

    /* PromptBar + PlanCard */
    await goto(page, '/showcase/#/prompt-bar');
    await sleep(900);
    const pForm = page.locator('[data-prompt-demo]');
    await pForm.locator('[data-prompt-input]').fill('Покажи портфель за месяц');
    const pGeom = await page.evaluate(() => {
      const form = document.querySelector('[data-prompt-demo]');
      const bar = form.querySelector('.ui-prompt__bar');
      const br = bar.getBoundingClientRect();
      const btns = [...bar.querySelectorAll('.ui-prompt__icon-btn, .ui-prompt__send')].map((b) => { const r = b.getBoundingClientRect(); return { w: +r.width.toFixed(1), h: +r.height.toFixed(1), cy: +(r.top + r.height / 2).toFixed(1) }; });
      const ta = form.querySelector('[data-prompt-input]');
      return { barH: +br.height.toFixed(1), barCy: +(br.top + br.height / 2).toFixed(1), btns, outline: getComputedStyle(ta).outlineStyle, focused: document.activeElement === ta };
    });
    const badGeom = pGeom.btns.some((b) => Math.abs(b.w - 44) > 0.6 || Math.abs(b.h - 44) > 0.6 || Math.abs(b.cy - pGeom.barCy) > 1.2);
    if (pGeom.outline !== 'none' || !pGeom.focused || badGeom) fail('prompt-bar: геометрия/фокус поля ' + JSON.stringify(pGeom));
    else ok(`prompt-bar: фокус без прямоугольной обводки, кнопки 44×44 по центру бара (h=${pGeom.barH})`);
    await page.keyboard.press('Enter');
    await sleep(350);
    let pst = await pForm.getAttribute('data-state');
    const planOpen = await pForm.locator('.ui-plan-card[data-open="true"]').count();
    const planRows = await pForm.locator('.ui-plan-card__row').count();
    if (pst !== 'sending' || !planOpen || planRows !== 3) fail(`prompt-bar: отправка (state=${pst}, planOpen=${planOpen}, rows=${planRows})`);
    else ok('prompt-bar: Enter отправляет, PlanCard появляется с 3 шагами');
    await sleep(1550);
    pst = await pForm.getAttribute('data-state');
    let pout = await page.locator('[data-prompt-out]').textContent();
    if (pst !== 'idle' || !/Готово/.test(pout)) fail(`prompt-bar: завершение (state=${pst})`); else ok('prompt-bar: setBusy(false) → idle, ответ в логе');
    await pForm.locator('[data-prompt-action="mic"]').click();
    await sleep(1250);
    const recState = await pForm.getAttribute('data-state');
    const recTime = await pForm.locator('[data-prompt-rec-time]').textContent();
    await pForm.locator('[data-prompt-action="mic"]').click();
    await sleep(220);
    const taVal = await pForm.locator('[data-prompt-input]').inputValue();
    const recState2 = await pForm.getAttribute('data-state');
    if (recState !== 'recording' || recTime === '0:00' || recState2 !== 'idle' || taVal !== 'Покажи портфель за месяц') fail(`prompt-bar: запись (state=${recState}/${recState2}, time=${recTime}, value=«${taVal}»)`);
    else ok(`prompt-bar: симуляция записи (таймер ${recTime}), data-transcript подставлен`);
    await pForm.locator('[data-prompt-action="attach"]').click();
    await sleep(100);
    pout = await page.locator('[data-prompt-out]').textContent();
    if (!/attach/.test(pout)) fail('prompt-bar: событие attach не дошло'); else ok('prompt-bar: ui:prompt-bar:attach');

    /* Dashboard */
    await goto(page, '/showcase/#/dashboard');
    await sleep(500);
    const dashEl = page.locator('[data-dash-demo]');
    const layoutD = await dashEl.getAttribute('data-layout');
    if (layoutD !== 'fit') fail('dashboard: ожидался режим fit при контейнере ~1000px, получено ' + layoutD);
    await sleep(3200);
    const dashVals = await page.evaluate(() => {
      const r = document.querySelector('[data-dash-demo]');
      const q = (s) => r.querySelector(s);
      return { tvl: q('[data-d="tvlN"]').textContent, hp: q('[data-d="hp"]').textContent, apy: q('[data-d="apy"]').textContent, rw: q('[data-d="rw"]').textContent, cards: [...r.querySelectorAll('.ui-dashboard__card')].map((c) => parseFloat(getComputedStyle(c).opacity)), chartPath: !!q('[data-d="chart"] path') };
    });
    const normSp = (s) => String(s).replace(/[\u00a0\u202f]/g, ' ');
    if (normSp(dashVals.tvl) !== '$4 820 316' || dashVals.hp !== '98,2%' || dashVals.apy !== '8,3%' || dashVals.cards.some((o) => o < 0.95) || !dashVals.chartPath) fail('dashboard: финальные значения ' + JSON.stringify(dashVals));
    else ok(`dashboard: финальные значения (${dashVals.tvl}, ${dashVals.hp}, APY ${dashVals.apy}), карточки видимы`);
    await dashEl.locator('[data-d="per"] button').nth(2).click();
    await sleep(950);
    let dout = await page.locator('[data-dash-out]').textContent();
    if (!/"index":2/.test(dout)) fail('dashboard: период 30Д → ' + dout); else ok('dashboard: период 30Д, событие ui:dashboard:period');
    await dashEl.locator('[data-d="navs"] button').nth(1).click();
    await sleep(200);
    dout = await page.locator('[data-dash-out]').textContent();
    if (!/Ликвидность/.test(dout)) fail('dashboard: nav → ' + dout); else ok('dashboard: вкладка навигации, событие ui:dashboard:nav');
    await page.locator('[data-dash-highlight="stake"]').scrollIntoViewIfNeeded();
    await page.locator('[data-dash-highlight="stake"]').click();
    await sleep(150);
    const hl = await page.evaluate(() => document.querySelector('[data-dash-demo] [data-d="cE"]').classList.contains('is-hl'));
    if (!hl) fail('dashboard: highlight("stake") не подсветил карточку'); else ok('dashboard: API highlight("stake")');
    await dashEl.locator('[data-d="gauge"] .ui-gauge__svg').focus();
    await page.keyboard.press('End');
    await sleep(700);
    const apyEnd = await dashEl.locator('[data-d="apy"]').textContent();
    dout = await page.locator('[data-dash-out]').textContent();
    if (!/9,8%/.test(apyEnd) || !/"percent":100/.test(dout)) fail(`dashboard: Gauge→APY (apy=${apyEnd}, out=${dout})`);
    else ok('dashboard: Gauge (End=100%) пересчитывает APY → 9,8%');
    await dashEl.scrollIntoViewIfNeeded();
    await sleep(150);
    const chBox = await dashEl.locator('[data-d="chart"]').boundingBox();
    await page.mouse.move(chBox.x + chBox.width * 0.5, chBox.y + chBox.height * 0.5);
    await sleep(280);
    const chartHasTip = await dashEl.locator('[data-d="chart"] g text').count();
    if (!chartHasTip) fail('dashboard: тултип графика не появился'); else ok('dashboard: тултип графика при наведении');

    /* Pricing */
    await goto(page, '/showcase/#/pricing');
    await sleep(1900);
    const pricingEl = page.locator('[data-pricing-demo]');
    const pInfo = await page.evaluate(() => {
      const r = document.querySelector('[data-pricing-demo]');
      const bg = r.querySelector('[data-ui-dot-field]');
      const api = UIKit.get(bg, 'dot-field');
      return { cards: r.querySelectorAll('.ui-pricing__card').length, revealed: r.querySelectorAll('.ui-pricing__card[data-reveal-state="done"]').length, price0: r.querySelector('.ui-odometer__sr').textContent.trim(), zones: api && api.getZones ? api.getZones().length : -1 };
    });
    if (pInfo.cards !== 3 || pInfo.price0 !== '$19' || pInfo.zones < 3) fail('pricing: начальное состояние ' + JSON.stringify(pInfo));
    else ok(`pricing: 3 карточки, ${pInfo.price0}, зон подсветки ${pInfo.zones}, проявилось ${pInfo.revealed}/3`);
    await pricingEl.locator('.ui-segmented__item').nth(1).click();
    await sleep(1200);
    const afterP = await page.evaluate(() => {
      const r = document.querySelector('[data-pricing-demo]');
      return { period: r.getAttribute('data-period'), p0: r.querySelector('.ui-odometer__sr').textContent.trim(), p2: r.querySelectorAll('.ui-odometer__sr')[2].textContent.replace(/\u00a0|\u202f/g, ' ').trim(), sub: parseFloat(getComputedStyle(r.querySelector('.ui-pricing__sub--y')).opacity) };
    });
    const pd = await page.locator('[data-pricing-out]').textContent();
    if (afterP.period !== 'yearly' || !/182/.test(afterP.p0) || !/1 430/.test(afterP.p2) || afterP.sub < 0.9 || !/"period":"yearly"/.test(pd)) fail('pricing: период ' + JSON.stringify(afterP) + ' / ' + pd);
    else ok(`pricing: за год → ${afterP.p0}, ${afterP.p2}; подписи и событие`);
    await pricingEl.locator('.ui-pricing__cta').nth(1).click();
    await sleep(150);
    const sel = await page.evaluate(() => {
      const r = document.querySelector('[data-pricing-demo]');
      const c = r.querySelectorAll('.ui-pricing__card')[1];
      const b = c.querySelector('.ui-pricing__cta');
      return { card: c.getAttribute('data-selected'), pressed: b.getAttribute('aria-pressed'), text: b.textContent.trim() };
    });
    const psel = await page.locator('[data-pricing-out]').textContent();
    if (sel.card !== 'true' || sel.pressed !== 'true' || sel.text !== 'Выбран' || !/"plan":"Про"/.test(psel)) fail('pricing: выбор тарифа ' + JSON.stringify(sel) + ' / ' + psel);
    else ok('pricing: выбор тарифа → data-selected, aria-pressed, ui:pricing:select');
    await shot(page, 'w2-pricing-1440', false);

    if (errors.length) fail('волна 2 (desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 2: консоль чистая');
    await context.close();
  }

  /* Волна 2 на мобильном 390 */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    let clean2 = 0;
    for (const id of wave2) {
      await goto(page, '/showcase/#/' + id);
      await sleep(600);
      const o = await noOverflow(page);
      if (o.overflow) fail(`showcase «${id}» 390: горизонтальный скролл (${o.sw} > ${o.iw})`); else clean2++;
    }
    ok(`волна 2 (390): ${clean2}/${wave2.length} страниц без горизонтального скролла`);
    await goto(page, '/showcase/#/dashboard');
    await sleep(800);
    const dl = await page.evaluate(() => {
      const r = document.querySelector('[data-dash-demo]');
      return { layout: r.getAttribute('data-layout'), cw: r.querySelector('.ui-dashboard__canvas').clientWidth, hint: getComputedStyle(r.querySelector('.ui-dashboard__hint')).display };
    });
    if (dl.layout !== 'scroll' || dl.cw !== 1440 || dl.hint === 'none') fail('dashboard 390: ожидался внутренний скролл ' + JSON.stringify(dl));
    else ok('dashboard 390: режим scroll, канвас 1440px, подсказка видна');
    await page.locator('[data-dash-highlight="route"]').scrollIntoViewIfNeeded();
    await page.locator('[data-dash-highlight="route"]').click();
    await sleep(800);
    const sl = await page.evaluate(() => Math.round(document.querySelector('[data-dash-demo] .ui-dashboard__viewport').scrollLeft));
    if (!(sl > 50)) fail('dashboard 390: highlight("route") не прокрутил (scrollLeft=' + sl + ')'); else ok('dashboard 390: highlight прокручивает к зоне (scrollLeft=' + sl + ')');
    await goto(page, '/showcase/#/pricing');
    await sleep(800);
    const cols = await page.evaluate(() => getComputedStyle(document.querySelector('[data-pricing-demo] .ui-pricing__grid')).gridTemplateColumns.split(' ').length);
    if (cols !== 1) fail('pricing 390: ожидалась 1 колонка, получено ' + cols); else ok('pricing 390: одна колонка (container query)');
    await shot(page, 'w2-dashboard-390');
    if (errors.length) fail('волна 2 (390): ошибки консоли →\n    ' + errors.join('\n    '));
    await context.close();
  }

  /* Волна 2: prefers-reduced-motion */
  log('▸ Волна 2 — prefers-reduced-motion');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 }, { reducedMotion: 'reduce' });
    await goto(page, '/showcase/#/pricing');
    await sleep(600);
    const r1 = await page.evaluate(() => ({ revealed: document.querySelectorAll('[data-ui-reveal][data-reveal-state]').length, price: document.querySelector('.ui-odometer__sr').textContent.trim() }));
    await page.locator('[data-pricing-demo] .ui-segmented__item').nth(1).click();
    await sleep(150);
    const r2 = await page.evaluate(() => ({ price: document.querySelector('.ui-odometer__sr').textContent.trim(), running: document.getAnimations().filter((a) => a.playState === 'running').length }));
    if (r1.revealed !== 0 || r2.price !== '$182' || r2.running > 0) fail('reduced pricing: ' + JSON.stringify({ r1, r2 }));
    else ok('reduced: Reveal не скрывает, цена мгновенно $182, анимаций нет');
    await goto(page, '/showcase/#/dashboard');
    await sleep(1300);
    const rd = await page.evaluate(() => {
      const r = document.querySelector('[data-dash-demo]');
      return { tvl: r.querySelector('[data-d="tvlN"]').textContent, op: parseFloat(getComputedStyle(r.querySelector('[data-d="cA"]')).opacity), path: !!r.querySelector('[data-d="chart"] path'), apy: r.querySelector('[data-d="apy"]').textContent };
    });
    if (String(rd.tvl).replace(/[\u00a0\u202f]/g, ' ') !== '$4 820 316' || rd.op < 0.95 || !rd.path || rd.apy !== '8,3%') fail('reduced dashboard: ' + JSON.stringify(rd));
    else ok('reduced: dashboard сразу в финальном состоянии');
    if (errors.length) fail('reduced волна 2: ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('reduced волна 2: консоль чистая');
    await context.close();
  }
}
