/* demo «Halo» · логика демо-приложения:
   тема/акцент, ассистент (промпт → план → ответ → дашборд → инсайты), тарифы → тост,
   CommandPalette (⌘K), Modal «Детали маршрута», Drawer «Уведомления».
   Хром и интерактив — компоненты ui-kit (Header, Footer, Stat, PromptBar, LiquidGlass, Dashboard,
   Gauge, Globe, Pricing, Segmented, Odometer, Reveal, DotField, Modal, Drawer, CommandPalette,
   Steps, Alert, Card, Select); здесь только связка, команды и тексты демо. */
(function () {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  var reduce = UIKit.motion.reduced;
  var NF1 = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  var NF0 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  function fmt1(v) { return NF1.format(v); }
  function fmtMoney(v) { return '$' + NF0.format(v); }

  var ICONS = {
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19V5M4 19h16"/><path d="M8 15l4-5 3 3 4-6"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/></svg>',
    route: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17h6l3-10h7"/><path d="M17 4l3 3-3 3"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16V10a6 6 0 0 1 12 0v6l2 2H4l2-2z"/><path d="M10 21h4"/></svg>',
    gauge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 14l4-5"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
  };

  /* ── Тема и акцент ─────────────────────────────────────────────────── */
  /* Пользовательский акцент (тот же sunset, что в витрине): регистрируем до syncTheme,
     чтобы сохранённый в localStorage sunset восстановился и свитч сразу получил aria-pressed */
  if (UIKit.accent && UIKit.accent.define) UIKit.accent.define('sunset', { light: '#c2410c', dark: '#fb923c' });

  function syncTheme() {
    var accent = UIKit.accent.get();
    $$('[data-accent-value]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-accent-value') === accent));
    });
    var btn = $('#dm-theme');
    if (btn) {
      var dark = UIKit.theme.resolved() === 'dark';
      btn.setAttribute('aria-label', dark ? 'Переключить на светлую тему' : 'Переключить на тёмную тему');
      btn.setAttribute('title', dark ? 'Светлая тема' : 'Тёмная тема');
    }
  }
  document.addEventListener('ui:themechange', syncTheme);

  $$('[data-accent-value]').forEach(function (b) {
    b.addEventListener('click', function () { UIKit.accent.set(b.getAttribute('data-accent-value')); });
  });
  var themeBtn = $('#dm-theme');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      UIKit.theme.set(UIKit.theme.resolved() === 'dark' ? 'light' : 'dark');
    });
  }
  syncTheme();

  /* ── Данные периодов для инсайтов (те же значения, что в DEFAULT_PERIODS дашборда) ── */
  var PERIOD_NAMES = ['24 часа', '7 дней', '30 дней', '1 год'];
  var POOL_NAMES = ['Aqua', 'Delta', 'Lyra', 'Nova', 'Orbit', 'Vela'];
  var PERIODS = [
    { pct: 1.8, apy: 7.1, pil: [0.48, 0.58, 0.34, 0.8, 0.52, 0.66], pv: ['$1,1 млн', '$1,4 млн', '$0,7 млн', '$2,2 млн', '$1,3 млн', '$1,7 млн'] },
    { pct: 12.6, apy: 7.4, pil: [0.52, 0.64, 0.38, 0.86, 0.58, 0.72], pv: ['$1,2 млн', '$1,6 млн', '$0,8 млн', '$2,4 млн', '$1,4 млн', '$1,9 млн'] },
    { pct: 21.4, apy: 8.1, pil: [0.66, 0.48, 0.58, 0.92, 0.74, 0.84], pv: ['$1,7 млн', '$1,1 млн', '$1,4 млн', '$2,9 млн', '$2,0 млн', '$2,5 млн'] },
    { pct: 148, apy: 8.4, pil: [0.7, 0.56, 0.62, 0.96, 0.8, 0.88], pv: ['$1,9 млн', '$1,3 млн', '$1,6 млн', '$3,1 млн', '$2,2 млн', '$2,7 млн'] }
  ];
  function bestPool(p) {
    var b = 0;
    for (var i = 1; i < p.pil.length; i++) if (p.pil[i] > p.pil[b]) b = i;
    return b;
  }
  function periodSummary(i) {
    var p = PERIODS[i] || PERIODS[1];
    var b = bestPool(p);
    return 'Период: ' + PERIOD_NAMES[i] + '. ' + (p.pct >= 0 ? '+' : '') + fmt1(p.pct) + '%, средний APY ' + fmt1(p.apy) + '%, лучший пул — ' + POOL_NAMES[b] + ' (' + p.pv[b] + '). Дашборд и инсайты обновлены.';
  }

  /* ── Интенты ассистента ────────────────────────────────────────────── */
  function resolveIntent(raw) {
    var t = String(raw || '').toLowerCase().replace(/ё/g, 'е');
    if (/(стейкинг|стейк|stake|заблок)/.test(t)) {
      return { period: null, zone: 'stake', answer: 'Сейчас застейкано 58% портфеля: APY 8,3%, награды $18 421, разблокировка через 14 дней. Потяните шкалу в блоке «Стейкинг» — APY и награды пересчитаются сразу.' };
    }
    if (/(маршрут|поток|обмен|своп|route)/.test(t)) {
      return { period: null, zone: 'route', answer: 'Лучший маршрут NOVA → USDX: 3 пула — Aqua 42%, Delta 35%, Lyra 23%. Наведите на карточку маршрута, чтобы ускорить поток частиц.' };
    }
    if (/(apy|ставк|доходност|лучший пул|лучше)/.test(t)) {
      return { period: 1, zone: 'pools', answer: 'За неделю средний APY портфеля — 7,4%. Лидер по ликвидности — пул Nova ($2,4 млн). Подсветил пулы и переключил дашборд на 7Д.' };
    }
    if (/(ликвидност|пул|где деньги|деньги)/.test(t)) {
      return { period: 1, zone: 'pools', answer: 'Ликвидность по пулам за неделю: Nova — $2,4 млн, Vela — $1,9 млн, Delta — $1,6 млн, Orbit — $1,4 млн, Aqua — $1,2 млн, Lyra — $0,8 млн. Подсветил пулы в дашборде.' };
    }
    if (/(заработал|за год|годов|1г|12 мес)/.test(t)) {
      return { period: 3, zone: 'tvl', answer: 'За год портфель вырос на 148%: TVL $5 412 880, средний APY 8,4%, 164 активных маршрута. Дашборд переключён на 1Г.' };
    }
    if (/(месяц|30)/.test(t)) {
      return { period: 2, zone: 'chart', answer: 'За 30 дней портфель прибавил 21,4%: TVL $5 412 880, средний APY 8,1%, лучший пул — Nova ($2,9 млн). Дашборд переключён на 30Д.' };
    }
    if (/(недел|7)/.test(t)) {
      return { period: 1, zone: 'chart', answer: 'За неделю портфель вырос на 12,6%: TVL $4 820 316, средний APY 7,4%, 128 активных маршрутов.' };
    }
    if (/(сутки|24|день)/.test(t)) {
      return { period: 0, zone: 'chart', answer: 'За сутки портфель прибавил 1,8%: TVL $4 702 114, средний APY 7,1%, 112 активных маршрутов. Дашборд переключён на 24Ч.' };
    }
    return { period: 1, zone: 'chart', answer: 'Вот сводка по портфелю за неделю: TVL $4 820 316 (+12,6%), средний APY 7,4%, 128 активных маршрутов. Уточните период — неделя, месяц, год — или спросите про пулы, стейкинг или маршрут.' };
  }

  function init(attempt) {
    var promptForm = $('#dm-prompt');
    var dashEl = $('[data-dm-dashboard]');
    var pricingEl = $('[data-dm-pricing]');
    var paletteEl = $('[data-ui-command-palette]');
    var modalEl = $('#dm-route-modal');
    var drawerEl = $('#dm-notifications');
    var promptApi = promptForm ? UIKit.get(promptForm, 'prompt-bar') : null;
    var dashApi = dashEl ? UIKit.get(dashEl, 'dashboard') : null;
    var pricingApi = pricingEl ? UIKit.get(pricingEl, 'pricing') : null;
    var paletteApi = paletteEl ? UIKit.get(paletteEl, 'command-palette') : null;
    var modalApi = modalEl ? UIKit.get(modalEl, 'modal') : null;
    var drawerApi = drawerEl ? UIKit.get(drawerEl, 'drawer') : null;
    /* На случай, если ядро ещё не смонтировало блоки (например, скрипт подключён в <head>) — подождать */
    if ((promptForm && !promptApi) || (dashEl && !dashApi) || (pricingEl && !pricingApi) ||
        (paletteEl && !paletteApi) || (modalEl && !modalApi) || (drawerEl && !drawerApi)) {
      if ((attempt || 0) < 20) setTimeout(function () { init((attempt || 0) + 1); }, 50);
      return;
    }

    /* ── Адаптивный placeholder: на узких экранах — короткая фраза в одну строку ── */
    var promptInput = promptForm ? promptForm.querySelector('[data-prompt-input]') : null;
    var sendBtn = promptForm ? promptForm.querySelector('[data-prompt-send]') : null;
    if (promptInput) {
      var mqShort = window.matchMedia('(max-width: 640px)');
      var mqTiny = window.matchMedia('(max-width: 350px)');
      var syncPlaceholder = function () {
        promptInput.placeholder = mqTiny.matches ? 'Спросите…' : (mqShort.matches ? 'Спросите Halo…' : 'Спросите Halo о портфеле…');
      };
      [mqShort, mqTiny].forEach(function (mq) {
        if (mq.addEventListener) mq.addEventListener('change', syncPlaceholder);
        else if (mq.addListener) mq.addListener(syncPlaceholder);
      });
      syncPlaceholder();
    }

    var answerBox = $('[data-dm-answer]');
    var answerText = $('[data-dm-answer-text]');
    var timers = [];
    function showToast(opts) {
      UIKit.toast.show(Object.assign({ duration: 4200 }, opts || {}));
    }

    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function setAnswer(text, live) {
      if (!answerBox || !answerText) return;
      answerText.textContent = text;
      answerBox.classList.toggle('is-live', !!live);
    }
    function setChips(disabled) { $$('.dm-chip').forEach(function (c) { c.disabled = !!disabled; }); }
    function submitPrompt(text) {
      if (!promptApi || !promptForm) return;
      promptApi.setValue(text);
      promptApi.focus();
      if (promptForm.requestSubmit) promptForm.requestSubmit();
      else if (sendBtn) sendBtn.click();
    }
    function scrollToSection(sel) {
      var el = $(sel);
      if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }

    /* ── Инсайты ─────────────────────────────────────────────────────── */
    function setInsight(key, value, note) {
      var vEl = $('[data-insight="' + key + '"]');
      var nEl = $('[data-insight-note="' + key + '"]');
      if (vEl) vEl.textContent = value;
      if (nEl && note !== undefined) nEl.textContent = note;
    }
    function updateInsights(i, fresh) {
      var p = PERIODS[i] || PERIODS[1];
      var b = bestPool(p);
      setInsight('return', (p.pct >= 0 ? '+' : '') + fmt1(p.pct) + '%', PERIOD_NAMES[i]);
      setInsight('pool', POOL_NAMES[b] + ' · ' + p.pv[b], 'Лидер по ликвидности');
      setInsight('apy', fmt1(p.apy) + '%', 'Средний APY · ' + PERIOD_NAMES[i]);
      if (fresh) {
        $$('.dm-insight').forEach(function (card) {
          card.classList.remove('is-fresh');
          void card.offsetWidth;
          card.classList.add('is-fresh');
        });
      }
    }
    updateInsights(dashApi ? dashApi.period : 1, false);

    /* ── Ассистент: промпт → план → ответ ────────────────────────────── */
    if (promptForm && promptApi) {
      promptForm.addEventListener('ui:prompt-bar:statechange', function (e) {
        if (e.target !== promptForm) return;
        setChips(e.detail && e.detail.state === 'sending');
      });
      promptForm.addEventListener('ui:prompt-bar:attach', function (e) {
        if (e.target !== promptForm) return;
        showToast({ tone: 'info', title: 'Вложение', text: 'В демо обработчик ui:prompt-bar:attach просто показывает это уведомление.' });
      });
      promptForm.addEventListener('ui:prompt-bar:submit', function (e) {
        if (e.target !== promptForm) return;
        var detail = e.detail || {};
        var text = String(detail.text || '').trim();
        if (!text) return;
        clearTimers();
        var intent = resolveIntent(text);
        var short = text.length > 46 ? text.slice(0, 44).trim() + '…' : text;
        promptApi.showPlan({
          eyebrow: 'План · 3 шага' + (detail.source === 'voice' ? ' · голос' : ''),
          title: 'Собираю ответ: «' + short + '»',
          items: [
            { meta: 'Шаг 1', text: 'Смотрю позиции и пулы ликвидности', note: '0.4 с' },
            { meta: 'Шаг 2', text: 'Считаю доходность за выбранный период', note: '0.5 с' },
            { meta: 'Шаг 3', text: 'Обновляю дашборд и инсайты', note: '0.5 с' }
          ]
        });
        var wait = reduce ? 220 : 1500;
        timers.push(setTimeout(function () {
          promptApi.setBusy(false);
          promptApi.hidePlan();
          if (dashApi) {
            if (intent.period !== null && intent.period !== undefined) dashApi.setPeriod(intent.period);
            dashApi.highlight(intent.zone || null);
          }
          setAnswer(intent.answer, true);
          var idx = intent.period !== null && intent.period !== undefined ? intent.period : (dashApi ? dashApi.period : 1);
          updateInsights(idx, true);
          var portfolio = $('#portfolio');
          if (portfolio) portfolio.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        }, wait));
      });
      setChips(false);
    }

    /* Ручная смена периода в дашборде → инсайты и ответ тоже обновляются */
    if (dashEl) {
      dashEl.addEventListener('ui:dashboard:period', function (e) {
        if (e.target !== dashEl) return;
        var idx = e.detail && typeof e.detail.index === 'number' ? e.detail.index : (dashApi ? dashApi.period : 1);
        updateInsights(idx, true);
        setAnswer(periodSummary(idx), true);
      });
    }

    /* ── Чипы-подсказки ──────────────────────────────────────────────── */
    $$('.dm-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        if (chip.disabled) return;
        submitPrompt(chip.getAttribute('data-dm-prompt') || chip.textContent.trim());
      });
    });

    /* ── CommandPalette: команды демо ────────────────────────────────── */
    var cmdBtn = $('.ui-header [data-cmd-open]') || $('[data-cmd-open]');
    if (paletteApi) {
      paletteApi.setCommands([
        { id: 'assistant', label: 'К ассистенту', group: 'Навигация', hint: 'G A', keywords: 'ассистент промпт чат halo', icon: ICONS.spark,
          run: function () { scrollToSection('#assistant'); if (promptApi) setTimeout(function () { promptApi.focus(); }, reduce ? 0 : 300); } },
        { id: 'portfolio', label: 'Открыть портфель', group: 'Навигация', hint: 'G P', keywords: 'портфель дашборд tvl инсайты', icon: ICONS.chart,
          run: function () { scrollToSection('#portfolio'); } },
        { id: 'pricing', label: 'Тарифы и подписка', group: 'Навигация', hint: 'G B', keywords: 'тарифы цены подписка старт про масштаб', icon: ICONS.card,
          run: function () { scrollToSection('#pricing'); } },
        { id: 'month', label: 'Показать портфель за месяц', group: 'Действия', keywords: 'портфель месяц 30 дней доходность', icon: ICONS.spark,
          run: function () { submitPrompt('Покажи портфель за месяц'); } },
        { id: 'apy', label: 'Где сейчас лучший APY?', group: 'Действия', keywords: 'apy доходность лучший пул ликвидность', icon: ICONS.chart,
          run: function () { submitPrompt('Где сейчас лучший APY?'); } },
        { id: 'stake', label: 'Что со стейкингом?', group: 'Действия', keywords: 'стейкинг stake apy награды', icon: ICONS.gauge,
          run: function () { submitPrompt('Пересчитай стейкинг'); } },
        { id: 'route', label: 'Детали маршрута NOVA → USDX', group: 'Действия', keywords: 'маршрут route nova usdx детали', icon: ICONS.route,
          run: function () { if (modalApi) modalApi.open(cmdBtn); } },
        { id: 'notifications', label: 'Открыть уведомления', group: 'Действия', keywords: 'уведомления события колокольчик', icon: ICONS.bell,
          run: function () { if (drawerApi) drawerApi.open(cmdBtn); } },
        { id: 'theme', label: 'Переключить тему', group: 'Интерфейс', hint: 'T', keywords: 'тема светлая тёмная theme', icon: ICONS.sun,
          run: function () { UIKit.theme.toggle(); } }
      ]);
    }

    /* ── Действия в оверлеях демо ────────────────────────────────────── */
    var routeApplyBtn = $('[data-dm-route-apply]');
    if (routeApplyBtn) {
      routeApplyBtn.addEventListener('click', function () {
        showToast({ tone: 'success', title: 'Маршрут добавлен в очередь', text: 'NOVA → USDX · комиссия 0,05% · 3 пула.' });
      });
    }
    var notifyReadBtn = $('[data-dm-notify-read]');
    if (notifyReadBtn) {
      notifyReadBtn.addEventListener('click', function () {
        showToast({ tone: 'success', title: 'Уведомления прочитаны', text: 'Новые события отмечены как прочитанные.' });
      });
    }

    /* ── CTA в шапке ─────────────────────────────────────────────────── */
    var cta = $('[data-dm-cta]');
    if (cta) {
      cta.addEventListener('click', function () {
        scrollToSection('#assistant');
        if (promptApi) setTimeout(function () { promptApi.focus(); }, reduce ? 0 : 420);
      });
    }

    /* ── Тарифы → тост ───────────────────────────────────────────────── */
    if (pricingEl) {
      pricingEl.addEventListener('ui:pricing:select', function (e) {
        if (e.target !== pricingEl) return;
        var d = e.detail || {};
        showToast({ tone: 'success', title: 'Тариф «' + d.plan + '» выбран', text: (d.period === 'yearly' ? 'За год' : 'Помесячно') + ' · ' + fmtMoney(d.price) });
      });
    }

    /* ── Фон hero: купол света для DotField ──────────────────────────── */
    var dotsEl = $('.dm-hero__dots');
    var dotsApi = dotsEl ? UIKit.get(dotsEl, 'dot-field') : null;
    if (dotsEl && dotsApi) {
      var zones = function () {
        var w = dotsEl.clientWidth, h = dotsEl.clientHeight;
        if (!w || !h) return;
        dotsApi.setZones([
          { type: 'dome', x: w * 0.5, y: h * 0.6, r: Math.min(w, h) * 0.42, strength: 0.5 },
          { type: 'spot', x: w * 0.1, y: h * 0.42, r: 170, strength: 0.28 },
          { type: 'spot', x: w * 0.9, y: h * 0.46, r: 170, strength: 0.26 }
        ]);
      };
      UIKit.raf(function () { UIKit.raf(zones); });
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { zones(); });
        ro.observe(dotsEl);
      }
    }
  }

  UIKit.ready(function () { init(0); });
})();
