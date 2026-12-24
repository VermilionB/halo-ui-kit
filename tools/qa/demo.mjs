/* ui-kit · qa · Волна 3: сквозное демо «Halo» */
export const name = 'demo';
export const weight = 328;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ Волна 3: сквозное демо «Halo» ══════════════════════════════════ */
  log('▸ Волна 3 — демо «Halo» (сквозной сценарий)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    const norm = (s) => String(s).replace(/[\u00a0\u202f]/g, ' ').trim();
    await goto(page, '/demo/');
    await sleep(900);
    const boot = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return {
        prompt: !!UIKit.get(q('#dm-prompt'), 'prompt-bar'),
        dash: !!UIKit.get(q('[data-dm-dashboard]'), 'dashboard'),
        pricing: !!UIKit.get(q('[data-dm-pricing]'), 'pricing'),
        layout: q('[data-dm-dashboard]').getAttribute('data-layout'),
        odometers: [...q('[data-dm-pricing]').querySelectorAll('.ui-odometer')].filter((o) => !!UIKit.get(o, 'odometer')).length,
        cards: q('[data-dm-pricing]').querySelectorAll('.ui-pricing__card').length,
        h1: q('#dm-title').textContent
      };
    });
    if (!boot.prompt || !boot.dash || !boot.pricing) fail('demo: блоки не смонтированы ' + JSON.stringify(boot));
    else if (boot.layout !== 'fit' || boot.odometers !== 3 || boot.cards !== 3) fail('demo: стартовое состояние ' + JSON.stringify(boot));
    else ok(`demo: PromptBar + Dashboard (fit) + Pricing (3 карточки, 3 одометра), H1 «${boot.h1}»`);
    const o0 = await noOverflow(page);
    if (o0.overflow) fail(`demo 1440: горизонтальный скролл (${o0.sw})`);

    /* 1) чип «Где сейчас лучший APY?» → план → ответ → подсветка пулов */
    await page.locator('.dm-chip').nth(1).click();
    await sleep(450);
    const d1 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return { state: q('#dm-prompt').getAttribute('data-state'), planOpen: !!q('.ui-plan-card[data-open="true"]'), planRows: document.querySelectorAll('.ui-plan-card__row').length, chipsDisabled: [...document.querySelectorAll('.dm-chip')].every((c) => c.disabled), title: (q('.ui-plan-card__title') || {}).textContent || '' };
    });
    if (d1.state !== 'sending' || !d1.planOpen || d1.planRows !== 3 || !d1.chipsDisabled || !/APY/.test(d1.title)) fail('demo: шаг «план» ' + JSON.stringify(d1));
    else ok('demo: чип → PlanCard (3 шага), состояние sending, чипы заблокированы');
    await sleep(2200);
    await sleep(3200);
    const d2 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return { state: q('#dm-prompt').getAttribute('data-state'), planHidden: q('.ui-plan-card').hidden, chipsEnabled: [...document.querySelectorAll('.dm-chip')].every((c) => !c.disabled), answer: q('[data-dm-answer-text]').textContent, live: q('[data-dm-answer]').classList.contains('is-live'), hlPools: q('[data-dm-dashboard] [data-d="cD"]').classList.contains('is-hl'), apy: q('[data-insight="apy"]').textContent, hp: q('[data-dm-dashboard] [data-d="hp"]').textContent, tvl: q('[data-dm-dashboard] [data-d="tvlN"]').textContent };
    });
    if (d2.state !== 'idle' || !d2.planHidden || !d2.chipsEnabled || !/APY/.test(d2.answer) || !d2.live || !d2.hlPools || d2.apy !== '7,4%' || norm(d2.tvl) !== '$4 820 316' || d2.hp !== '98,2%') fail('demo: шаг «ответ APY» ' + JSON.stringify(d2));
    else ok('demo: ответ про APY, подсветка пулов, инсайт 7,4%, дашборд в финале ($4 820 316, 98,2%)');

    /* 2) свободный ввод → период 30Д + инсайты */
    const inp = page.locator('#dm-prompt [data-prompt-input]');
    await inp.fill('Покажи портфель за месяц');
    await page.keyboard.press('Enter');
    await sleep(450);
    const d3 = await page.evaluate(() => ({ state: document.querySelector('#dm-prompt').getAttribute('data-state'), title: (document.querySelector('.ui-plan-card__title') || {}).textContent || '' }));
    if (d3.state !== 'sending' || !/Покажи портфель за месяц/.test(d3.title)) fail('demo: ввод с клавиатуры ' + JSON.stringify(d3));
    else ok('demo: Enter в поле → план с текстом запроса');
    await sleep(2300);
    await sleep(3300);
    const d4 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return { answer: q('[data-dm-answer-text]').textContent, ret: q('[data-insight="return"]').textContent, pool: q('[data-insight="pool"]').textContent, apy: q('[data-insight="apy"]').textContent, hlChart: q('[data-dm-dashboard] [data-d="cA"]').classList.contains('is-hl'), tvl: q('[data-dm-dashboard] [data-d="tvlN"]').textContent, per: [...q('[data-dm-dashboard] [data-d="per"]').querySelectorAll('button')].map((b) => b.getAttribute('aria-selected')), state: q('#dm-prompt').getAttribute('data-state'), inputVal: q('#dm-prompt [data-prompt-input]').value };
    });
    if (!/21,4%/.test(d4.answer) || d4.ret !== '+21,4%' || d4.pool !== 'Nova · $2,9 млн' || d4.apy !== '8,1%' || !d4.hlChart || norm(d4.tvl) !== '$5 412 880' || d4.per.join() !== 'false,false,true,false' || d4.state !== 'idle' || d4.inputVal !== '') fail('demo: шаг «30 дней» ' + JSON.stringify(d4));
    else ok('demo: «за месяц» → период 30Д, подсветка графика, инсайты +21,4% / Nova $2,9 млн / 8,1%, поле очищено');

    /* 3) voice-симуляция: микрофон → таймер → текст из data-transcript */
    await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(350);
    const micBtn = page.locator('#dm-prompt [data-prompt-action="mic"]');
    await micBtn.click();
    await sleep(1200);
    const d5 = await page.evaluate(() => ({ state: document.querySelector('#dm-prompt').getAttribute('data-state'), time: document.querySelector('#dm-prompt [data-prompt-rec-time]').textContent }));
    await micBtn.click();
    await sleep(250);
    const d6 = await page.evaluate(() => ({ state: document.querySelector('#dm-prompt').getAttribute('data-state'), val: document.querySelector('#dm-prompt [data-prompt-input]').value }));
    if (d5.state !== 'recording' || d5.time === '0:00' || d6.state !== 'idle' || d6.val !== 'Покажи портфель за месяц') fail('demo: запись голоса ' + JSON.stringify({ d5, d6 }));
    else ok(`demo: симуляция записи (таймер ${d5.time}) → подставлен текст из data-transcript`);
    await inp.fill('');
    await sleep(50);

    /* 3b) fallback-интент */
    await inp.fill('Расскажи что-нибудь интересное');
    await page.keyboard.press('Enter');
    await sleep(1900);
    const d7 = await page.evaluate(() => ({ answer: document.querySelector('[data-dm-answer-text]').textContent, ret: document.querySelector('[data-insight="return"]').textContent }));
    if (!/сводка по портфелю за неделю/.test(d7.answer) || d7.ret !== '+12,6%') fail('demo: fallback-интент ' + JSON.stringify(d7));
    else ok('demo: неизвестный запрос → понятная сводка за неделю (fallback)');
    await sleep(3300);

    /* 4) ручной клик периода в дашборде → инсайты и ответ следуют */
    await page.locator('[data-dm-dashboard] [data-d="per"] button').nth(0).click();
    await sleep(950);
    const d8 = await page.evaluate(() => ({ answer: document.querySelector('[data-dm-answer-text]').textContent, ret: document.querySelector('[data-insight="return"]').textContent, apy: document.querySelector('[data-insight="apy"]').textContent }));
    if (!/Период: 24 часа/.test(d8.answer) || d8.ret !== '+1,8%' || d8.apy !== '7,1%') fail('demo: ручной период ' + JSON.stringify(d8));
    else ok('demo: ручной клик 24Ч → инсайты +1,8% / 7,1% и ответ обновились');

    /* 5) Gauge в дашборде: End → APY 9,8% */
    await page.locator('[data-dm-dashboard] [data-d="gauge"] .ui-gauge__svg').focus();
    await page.keyboard.press('End');
    await sleep(700);
    const d9 = await page.evaluate(() => ({ apy: document.querySelector('[data-dm-dashboard] [data-d="apy"]').textContent, rw: document.querySelector('[data-dm-dashboard] [data-d="rw"]').textContent }));
    if (d9.apy !== '9,8%' || norm(d9.rw) !== '$31 760') fail('demo: Gauge→APY ' + JSON.stringify(d9));
    else ok(`demo: шкала стейкинга (End=100%) → APY ${d9.apy}, награды ${norm(d9.rw)}`);

    /* 6) тарифы: год → цены, выбор → тост */
    await page.locator('#pricing').scrollIntoViewIfNeeded();
    await sleep(1500);
    await page.locator('[data-dm-pricing] .ui-segmented__item').nth(1).click();
    await sleep(1200);
    const prices = await page.evaluate(() => [...document.querySelectorAll('[data-dm-pricing] .ui-odometer__sr')].map((o) => o.textContent));
    if (!/182/.test(norm(prices[0])) || !/374/.test(norm(prices[1])) || !/1 430/.test(norm(prices[2]))) fail('demo: цены за год ' + JSON.stringify(prices));
    else ok('demo: переключатель «За год» → одометры $182 / $374 / $1 430');
    await page.locator('[data-dm-pricing] .ui-pricing__cta').nth(1).click();
    await sleep(350);
    const d10 = await page.evaluate(() => { const t = document.querySelector('.ui-toast'); return { toast: t ? t.textContent.replace(/\s+/g, ' ').trim() : '', on: !!(t && t.getAttribute('data-open') === 'true'), tone: t ? t.getAttribute('data-tone') : '', role: t ? t.getAttribute('role') : '', selected: document.querySelectorAll('[data-dm-pricing] .ui-pricing__card')[1].getAttribute('data-selected'), text: document.querySelectorAll('[data-dm-pricing] .ui-pricing__cta')[1].textContent.trim() }; });
    if (!d10.on || d10.tone !== 'success' || d10.role !== 'status' || !/Про/.test(d10.toast) || !/374/.test(d10.toast) || !/за год/i.test(d10.toast) || d10.selected !== 'true' || d10.text !== 'Выбран') fail('demo: выбор тарифа ' + JSON.stringify(d10));
    else ok(`demo: выбор «Про» → ui-toast «${d10.toast}»`);
    await page.evaluate(() => UIKit.toast.closeAll());
    await sleep(320);

    /* 6b) догфудинг: Modal (детали маршрута), вложенная CommandPalette и inert-фон */
    await page.locator('[data-modal-open="dm-route-modal"]').first().click();
    await sleep(420);
    const d11 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const m = q('#dm-route-modal'); const p = m.querySelector('.ui-modal__panel');
      return {
        open: m.getAttribute('data-open'), hidden: m.hidden, focusIn: p.contains(document.activeElement),
        modalInert: m.hasAttribute('inert'), mainInert: q('main').hasAttribute('inert'), headerInert: q('.ui-header').hasAttribute('inert'), footerInert: q('footer').hasAttribute('inert'),
        locks: UIKit.overlays.scrollLocks, layers: UIKit.overlays.inertLayers, steps: m.querySelectorAll('.ui-steps__item').length
      };
    });
    await page.keyboard.press('Control+k');
    await sleep(420);
    const d12 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const pal = q('[data-ui-command-palette]'); const modal = q('#dm-route-modal');
      return {
        paletteOpen: pal.getAttribute('data-open'), paletteHidden: pal.hidden, paletteInert: pal.hasAttribute('inert'),
        modalInert: modal.hasAttribute('inert'), mainInert: q('main').hasAttribute('inert'),
        focusInput: document.activeElement === q('[data-cmd-input]'), locks: UIKit.overlays.scrollLocks, layers: UIKit.overlays.inertLayers
      };
    });
    await page.keyboard.press('Escape');
    await sleep(420);
    const d13 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const pal = q('[data-ui-command-palette]'); const modal = q('#dm-route-modal');
      return {
        paletteHidden: pal.hidden, modalInert: modal.hasAttribute('inert'), mainInert: q('main').hasAttribute('inert'),
        focusInModal: modal.querySelector('.ui-modal__panel').contains(document.activeElement),
        locks: UIKit.overlays.scrollLocks, layers: UIKit.overlays.inertLayers
      };
    });
    await page.keyboard.press('Escape');
    await sleep(440);
    const d14 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return {
        hidden: q('#dm-route-modal').hidden, mainInert: q('main').hasAttribute('inert'), headerInert: q('.ui-header').hasAttribute('inert'), footerInert: q('footer').hasAttribute('inert'),
        locks: UIKit.overlays.scrollLocks, layers: UIKit.overlays.inertLayers,
        focusBack: document.activeElement === q('[data-modal-open="dm-route-modal"]')
      };
    });
    if (!d11.open || d11.hidden || !d11.focusIn || d11.modalInert || !d11.mainInert || !d11.headerInert || !d11.footerInert || d11.locks !== 1 || d11.layers !== 1 || d11.steps !== 3 ||
        d12.paletteOpen !== 'true' || d12.paletteHidden || d12.paletteInert || !d12.modalInert || !d12.mainInert || !d12.focusInput || d12.locks !== 2 || d12.layers !== 2 ||
        !d13.paletteHidden || d13.modalInert || !d13.mainInert || !d13.focusInModal || d13.locks !== 1 || d13.layers !== 1 ||
        !d14.hidden || d14.mainInert || d14.headerInert || d14.footerInert || d14.locks !== 0 || d14.layers !== 0 || !d14.focusBack) fail('demo: modal/вложенная палитра/inert ' + JSON.stringify({ d11, d12, d13, d14 }));
    else ok('demo: Modal «Маршрут NOVA → USDX» (3 шага, inert-фон main/header/footer, inertLayers=1); Ctrl+K поверх модалки — палитра активна, модалка inert, locks=2; Esc снимает верхний слой и возвращает фокус');

    /* 6c) CommandPalette из шапки → команда «Открыть уведомления» → Drawer → тост */
    await page.locator('.ui-header [data-cmd-open]').click();
    await sleep(420);
    const d15 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const pal = q('[data-ui-command-palette]');
      return {
        open: pal.getAttribute('data-open'), hidden: pal.hidden, focusInput: document.activeElement === q('[data-cmd-input]'),
        items: pal.querySelectorAll('.ui-cmd__item').length, groups: pal.querySelectorAll('.ui-cmd__group').length,
        active: (pal.querySelector('.ui-cmd__item.is-active .ui-cmd__label') || {}).textContent || '',
        paletteInert: pal.hasAttribute('inert'), mainInert: q('main').hasAttribute('inert'),
        locks: UIKit.overlays.scrollLocks, layers: UIKit.overlays.inertLayers
      };
    });
    await page.keyboard.type('уведом');
    await sleep(180);
    const d15f = await page.evaluate(() => [...document.querySelectorAll('.ui-cmd__item .ui-cmd__label')].map((x) => x.textContent));
    await page.keyboard.press('Enter');
    await sleep(480);
    const d16 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const dr = q('#dm-notifications'); const pal = q('[data-ui-command-palette]');
      return {
        paletteHidden: pal.hidden, drawerOpen: dr.getAttribute('data-open'), drawerHidden: dr.hidden, drawerInert: dr.hasAttribute('inert'),
        mainInert: q('main').hasAttribute('inert'), headerInert: q('.ui-header').hasAttribute('inert'), footerInert: q('footer').hasAttribute('inert'),
        focusIn: dr.querySelector('.ui-drawer__panel').contains(document.activeElement),
        alerts: dr.querySelectorAll('.ui-alert').length, locks: UIKit.overlays.scrollLocks, layers: UIKit.overlays.inertLayers
      };
    });
    await page.locator('[data-dm-notify-read]').click();
    await sleep(460);
    const d17 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const t = q('.ui-toast'); const dr = q('#dm-notifications');
      return {
        drawerHidden: dr.hidden, drawerInert: dr.hasAttribute('inert'), mainInert: q('main').hasAttribute('inert'),
        toast: t ? t.textContent.replace(/\s+/g, ' ').trim() : '', tone: t ? t.getAttribute('data-tone') : '', role: t ? t.getAttribute('role') : '',
        toastInert: q('.ui-toast-region') ? q('.ui-toast-region').hasAttribute('inert') : null,
        locks: UIKit.overlays.scrollLocks, layers: UIKit.overlays.inertLayers,
        focusBack: document.activeElement === q('.ui-header [data-cmd-open]')
      };
    });
    if (d15.open !== 'true' || d15.hidden || !d15.focusInput || d15.items !== 9 || d15.groups !== 3 || d15.active !== 'К ассистенту' || d15.paletteInert || !d15.mainInert || d15.locks !== 1 || d15.layers !== 1 ||
        d15f.join() !== 'Открыть уведомления' ||
        d16.paletteHidden !== true || d16.drawerOpen !== 'true' || d16.drawerHidden || d16.drawerInert || !d16.mainInert || !d16.headerInert || !d16.footerInert || !d16.focusIn || d16.alerts !== 3 || d16.locks !== 1 || d16.layers !== 1 ||
        !d17.drawerHidden || d17.drawerInert || d17.mainInert || !/Уведомления прочитаны/.test(d17.toast) || d17.tone !== 'success' || d17.role !== 'status' || d17.toastInert !== false || d17.locks !== 0 || d17.layers !== 0 || !d17.focusBack) fail('demo: палитра→уведомления→тост ' + JSON.stringify({ d15, d15f, d16, d17 }));
    else ok('demo: палитра из шапки (9 команд, 3 группы), команда «уведом» → Drawer «Уведомления» (3 алерта, inert-фон, inertLayers=1); «Прочитать все» → тост success «Уведомления прочитаны», inert и lock сняты, фокус вернулся на кнопку в шапке');
    await page.evaluate(() => UIKit.toast.closeAll());
    await sleep(320);

    /* 7) переключатель темы в шапке */
    await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(250);
    await page.locator('#dm-theme').click();
    await sleep(350);
    const lightNow = await page.evaluate(() => UIKit.theme.resolved());
    await page.locator('#dm-theme').click();
    await sleep(350);
    const darkNow = await page.evaluate(() => UIKit.theme.resolved());
    if (lightNow !== 'light' || darkNow !== 'dark') fail(`demo: переключатель темы (${lightNow} → ${darkNow})`);
    else ok('demo: переключатель темы в шапке (light ↔ dark)');

    if (errors.length) fail('demo (desktop): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('demo: консоль чистая');
    await shot(page, 'demo-1440-final', false);
    await context.close();
  }

  /* Демо на мобильном 390 */
  {
    const { context, page, errors } = await newPage({ width: 390, height: 844 });
    await goto(page, '/demo/');
    await sleep(1000);
    const o = await noOverflow(page);
    if (o.overflow) fail(`demo 390: горизонтальный скролл (${o.sw} > ${o.iw})`);
    const m0 = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return {
        layout: q('[data-dm-dashboard]').getAttribute('data-layout'),
        barH: Math.round(q('#dm-prompt .ui-prompt__bar').getBoundingClientRect().height),
        taH: Math.round(q('#dm-prompt [data-prompt-input]').getBoundingClientRect().height),
        ph: q('#dm-prompt [data-prompt-input]').placeholder,
        titleH: Math.round(q('#dm-title').getBoundingClientRect().height)
      };
    });
    if (m0.layout !== 'scroll') fail('demo 390: дашборд должен быть в scroll-режиме, получено ' + m0.layout);
    else if (m0.barH !== 56 || m0.taH !== 44 || m0.ph !== 'Спросите Halo…') fail('demo 390: адаптив промпт-бара ' + JSON.stringify(m0));
    else if (m0.titleH > 120) fail('demo 390: заголовок не в 2 строки (' + m0.titleH + ')');
    else ok('demo 390: без горизонтального скролла, дашборд — внутренний скролл, промпт-бар 56px с коротким placeholder, заголовок в 2 строки');
    await page.locator('.dm-chip').first().click();
    await sleep(4200);
    const o2 = await noOverflow(page);
    const m1 = await page.evaluate(() => ({ answer: document.querySelector('[data-dm-answer-text]').textContent, ret: document.querySelector('[data-insight="return"]').textContent, state: document.querySelector('#dm-prompt').getAttribute('data-state'), layout: document.querySelector('[data-dm-dashboard]').getAttribute('data-layout') }));
    if (o2.overflow) fail(`demo 390 после промпта: горизонтальный скролл (${o2.sw})`);
    if (!/21,4%/.test(m1.answer) || m1.ret !== '+21,4%' || m1.state !== 'idle' || m1.layout !== 'scroll') fail('demo 390: сценарий ' + JSON.stringify(m1)); else ok('demo 390: чип «за месяц» → ответ, инсайты +21,4%, скролл-режим дашборда сохранён');
    await page.locator('#pricing').scrollIntoViewIfNeeded();
    await sleep(1300);
    const cols = await page.evaluate(() => getComputedStyle(document.querySelector('[data-dm-pricing] .ui-pricing__grid')).gridTemplateColumns.split(' ').length);
    if (cols !== 1) fail('demo 390: тарифы должны быть в 1 колонку (' + cols + ')'); else ok('demo 390: тарифы в одну колонку');
    await shot(page, 'demo-390-final');
    await goto(page, '/showcase/#/prompt-bar');
    await sleep(900);
    const spb = await page.evaluate(() => {
      const bar = document.querySelector('.ui-prompt .ui-prompt__bar');
      const ta = document.querySelector('.ui-prompt .ui-prompt__input');
      return { barH: Math.round(bar.getBoundingClientRect().height), ph: ta.placeholder };
    });
    if (spb.barH !== 56) fail('showcase prompt-bar 390: высота бара ' + JSON.stringify(spb)); else ok('showcase prompt-bar 390: бар 56px — placeholder не раздувает поле');
    if (errors.length) fail('demo (390): ошибки консоли →\n    ' + errors.join('\n    '));
    await context.close();
  }

  /* Демо на узком экране 320 + пересчёт высоты поля при ресайзе */
  {
    const { context, page, errors } = await newPage({ width: 320, height: 740 });
    await goto(page, '/demo/');
    await sleep(1000);
    const o = await noOverflow(page);
    const n = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return {
        ph: q('#dm-prompt [data-prompt-input]').placeholder,
        barH: Math.round(q('#dm-prompt .ui-prompt__bar').getBoundingClientRect().height),
        titleH: Math.round(q('#dm-title').getBoundingClientRect().height),
        chipMax: Math.max(...[...document.querySelectorAll('.dm-chip')].map((c) => Math.round(c.getBoundingClientRect().width))),
        innerW: innerWidth
      };
    });
    if (o.overflow) fail(`demo 320: горизонтальный скролл (${o.sw} > ${o.iw})`);
    else if (n.ph !== 'Спросите…' || n.barH !== 56 || n.titleH > 100 || n.chipMax > n.innerW) fail('demo 320: ' + JSON.stringify(n));
    else ok('demo 320: без переполнения, заголовок в 2 строки, промпт-бар 56px, placeholder «Спросите…»');
    await page.evaluate(() => { UIKit.get(document.querySelector('#dm-prompt'), 'prompt-bar').setValue('Покажи портфель за месяц и сравни с прошлой неделей по всем пулам'); });
    await sleep(180);
    const g1 = await page.evaluate(() => Math.round(document.querySelector('#dm-prompt .ui-prompt__bar').getBoundingClientRect().height));
    await page.setViewportSize({ width: 1200, height: 900 });
    await sleep(320);
    const g2 = await page.evaluate(() => {
      const ta = document.querySelector('#dm-prompt [data-prompt-input]');
      return { barH: Math.round(document.querySelector('#dm-prompt .ui-prompt__bar').getBoundingClientRect().height), ph: ta.placeholder };
    });
    if (!(g1 > 56) || g2.barH !== 56 || g2.ph !== 'Спросите Halo о портфеле…') fail(`demo: авто-рост/ресайз (${g1} → ${JSON.stringify(g2)})`);
    else ok(`demo: перенос текста растит бар (${g1}px на 320), после расширения окна высота пересчитывается (56px), placeholder возвращается`);
    await shot(page, 'demo-320-final');
    if (errors.length) fail('demo (320): ошибки консоли →\n    ' + errors.join('\n    '));
    await context.close();
  }

  /* Демо при prefers-reduced-motion */
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 }, { reducedMotion: 'reduce' });
    await goto(page, '/demo/');
    await sleep(900);
    await page.locator('.dm-chip').first().click();
    await sleep(1200);
    const r = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      return { answer: q('[data-dm-answer-text]').textContent, ret: q('[data-insight="return"]').textContent, state: q('#dm-prompt').getAttribute('data-state'), tvl: q('[data-dm-dashboard] [data-d="tvlN"]').textContent, op: parseFloat(getComputedStyle(q('[data-dm-dashboard] [data-d="cA"]')).opacity), running: document.getAnimations().filter((a) => a.playState === 'running').length };
    });
    if (!/21,4%/.test(r.answer) || r.ret !== '+21,4%' || r.state !== 'idle' || String(r.tvl).replace(/[\u00a0\u202f]/g, ' ') !== '$5 412 880' || r.op < 0.95 || r.running > 0) fail('demo reduced: ' + JSON.stringify(r));
    else ok('reduced: демо проходит сценарий мгновенно (ответ, инсайты, дашборд в финале, 0 анимаций)');
    if (errors.length) fail('demo reduced: ошибки консоли →\n    ' + errors.join('\n    '));
    await context.close();
  }
}
