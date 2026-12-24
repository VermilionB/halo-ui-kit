/* ui-kit · Pricing (JS) — тарифы: рендер карточек из данных, период (Segmented), одометр цен,
   выбор тарифа, фон DotField с зонами подсветки карточек.
   Разметка: <section class="ui-pricing" data-ui-pricing>…шапка + [data-pricing-grid]… (см. showcase/demos/pricing.js).
   События: ui:pricing:period { period:'monthly'|'yearly', index }, ui:pricing:select { index, plan, period, price }.
   API: UIKit.get(el, 'pricing') → { period, selected, plans, setPeriod('monthly'|'yearly'), setPlans(list), select(i), refreshZones() }. */
(function () {
  'use strict';

  var DEFAULT_PLANS = [
    {
      name: 'Старт', desc: 'Для первых идей и личных проектов', monthly: 19, yearly: 182,
      features: ['2 000 кредитов ассистента', '3 активных проекта', 'Экспорт в HD', 'Шаблоны сообщества', 'Поддержка по email', 'Коммерческая лицензия']
    },
    {
      name: 'Про', desc: 'Для тех, кто запускает каждую неделю', monthly: 39, yearly: 374, featured: true, badge: 'Популярный',
      features: ['6 000 кредитов ассистента', 'Неограниченно проектов', 'Экспорт 4K без водяного знака', 'Бренд-киты и шрифты', 'Приоритетная очередь', 'Коммерческая лицензия']
    },
    {
      name: 'Масштаб', desc: 'Для команд с большими объёмами', monthly: 149, yearly: 1430,
      features: ['30 000 кредитов ассистента', '10 командных мест', 'Экспорт 8K и ProRes', 'Общие библиотеки', 'Персональный менеджер', 'SSO и журнал аудита']
    }
  ];

  var NF = null;
  try { NF = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }); } catch (e) { /* noop */ }
  function fmtInt(n) { return NF ? NF.format(n) : String(Math.round(n)); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  function normalizePlans(list) {
    if (!Array.isArray(list) || !list.length) return DEFAULT_PLANS.map(clone);
    return list.map(function (o, i) {
      var d = DEFAULT_PLANS[Math.min(i, DEFAULT_PLANS.length - 1)];
      o = o || {};
      var monthly = +o.monthly; if (!isFinite(monthly) || monthly < 0) monthly = d.monthly;
      var yearly = +o.yearly; if (!isFinite(yearly) || yearly < 0) yearly = d.yearly;
      return {
        name: o.name !== undefined ? String(o.name) : d.name,
        desc: o.desc !== undefined ? String(o.desc) : d.desc,
        monthly: monthly,
        yearly: yearly,
        featured: !!o.featured,
        badge: o.badge ? String(o.badge) : '',
        features: Array.isArray(o.features) ? o.features.map(String) : d.features.slice()
      };
    });
  }

  UIKit.define('pricing', {
    selector: '[data-ui-pricing]',
    create: function (root, ctx) {
      var grid = ctx.$('[data-pricing-grid]');
      if (!grid) return {};
      var segEl = ctx.$('[data-ui-segmented]');
      var bgEl = ctx.$('[data-ui-dot-field]');

      var plans = normalizePlans(DEFAULT_PLANS);
      var period = root.getAttribute('data-period') === 'yearly' ? 'yearly' : 'monthly';
      var selected = -1;
      var initSel = parseInt(root.getAttribute('data-selected') || '-1', 10);
      if (isFinite(initSel) && initSel >= 0 && initSel < plans.length) selected = initSel;
      root.setAttribute('data-period', period);

      function priceOf(p) { return period === 'yearly' ? p.yearly : p.monthly; }

      function cardHTML(p, i) {
        var value = priceOf(p);
        var isSel = i === selected;
        var features = (p.features || []).map(function (f, j) {
          return '<li' + (j < 2 ? ' class="is-hl"' : '') + '><i class="ui-pricing__check" aria-hidden="true"></i><span>' + esc(f) + '</span></li>';
        }).join('');
        var perMonth = (p.yearly / 12).toFixed(2).replace('.', ',');
        return '<article class="ui-pricing__card ui-reveal' + (p.featured ? ' is-featured' : '') + '" data-index="' + i + '"' +
            (isSel ? ' data-selected="true"' : '') +
            ' data-ui-reveal data-reveal-y="28" data-reveal-blur="6" data-reveal-delay="' + (i * 80) + '">' +
          '<div class="ui-pricing__frame" aria-hidden="true"></div>' +
          '<div class="ui-pricing__top">' +
            '<h3 class="ui-pricing__name">' + esc(p.name) + '</h3>' +
            (p.badge ? '<span class="ui-pricing__badge">' + esc(p.badge) + '</span>' : '') +
          '</div>' +
          '<p class="ui-pricing__desc">' + esc(p.desc) + '</p>' +
          '<div class="ui-pricing__price">' +
            '<span class="ui-odometer ui-pricing__num" data-ui-odometer data-prefix="$" data-value="' + value + '" data-duration="900">$' + fmtInt(value) + '</span>' +
            '<span class="ui-pricing__per" aria-hidden="true">' +
              '<span class="ui-pricing__per-item ui-pricing__per--m">/ мес</span>' +
              '<span class="ui-pricing__per-item ui-pricing__per--y">/ год</span>' +
            '</span>' +
          '</div>' +
          '<p class="ui-pricing__sub">' +
            '<span class="ui-pricing__sub-item ui-pricing__sub--m">Оплата ежемесячно · отмена в любой момент</span>' +
            '<span class="ui-pricing__sub-item ui-pricing__sub--y">≈ $' + perMonth + ' в месяц при оплате за год</span>' +
          '</p>' +
          '<button type="button" class="ui-btn ui-pricing__cta" data-variant="' + (p.featured ? 'primary' : 'secondary') + '" data-block data-plan="' + i + '" aria-pressed="' + (isSel ? 'true' : 'false') + '">' +
            (isSel ? 'Выбран' : 'Выбрать тариф') +
          '</button>' +
          '<ul class="ui-pricing__features">' + features + '</ul>' +
        '</article>';
      }

      function render() {
        grid.innerHTML = plans.map(cardHTML).join('');
        ctx.raf(function () { updateZones(); });
      }

      /* ── Период (Segmented) ─────────────────────────────────────────── */
      function applyPeriod(next, opts) {
        next = next === 'yearly' ? 'yearly' : 'monthly';
        if (next === period) return;
        period = next;
        root.setAttribute('data-period', period);
        var cards = grid.querySelectorAll('.ui-pricing__card');
        cards.forEach(function (card, i) {
          var p = plans[i];
          if (!p) return;
          var odEl = card.querySelector('[data-ui-odometer]');
          var api = odEl && UIKit.get(odEl, 'odometer');
          var target = period === 'yearly' ? p.yearly : p.monthly;
          if (api) api.set(target, { duration: 900, easing: UIKit.util.easeInOutQuint });
        });
        if (!opts || opts.emit !== false) {
          ctx.emit('period', { period: period, index: period === 'yearly' ? 1 : 0 });
        }
      }

      ctx.on(root, 'ui:segmented:change', function (e) {
        if (segEl && e.target !== segEl) return;
        applyPeriod(e.detail && e.detail.value === 'yearly' ? 'yearly' : 'monthly');
      });

      /* ── Выбор тарифа ───────────────────────────────────────────────── */
      function select(i) {
        i = i | 0;
        if (i < 0 || i >= plans.length || i === selected) return;
        selected = i;
        var cards = grid.querySelectorAll('.ui-pricing__card');
        cards.forEach(function (card, k) {
          var on = k === i;
          if (on) card.setAttribute('data-selected', 'true');
          else card.removeAttribute('data-selected');
          var btn = card.querySelector('.ui-pricing__cta');
          if (btn) {
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            btn.textContent = on ? 'Выбран' : 'Выбрать тариф';
          }
        });
        var p = plans[i];
        ctx.emit('select', { index: i, plan: p.name, period: period, price: priceOf(p) });
      }

      ctx.on(grid, 'click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-plan]') : null;
        if (!btn || !grid.contains(btn)) return;
        var i = parseInt(btn.getAttribute('data-plan'), 10);
        if (isFinite(i)) select(i);
      });

      /* ── Фон DotField: подсветка карточек ───────────────────────────── */
      var bgApi = null;
      function updateZones() {
        if (!bgEl) return;
        if (!bgApi) bgApi = UIKit.get(bgEl, 'dot-field');
        if (!bgApi) return;
        var cards = grid.querySelectorAll('.ui-pricing__card');
        var zones = [];
        /* Купол света вокруг шапки: точки видны даже там, где нет карточек */
        var rw = root.clientWidth, rh = root.clientHeight;
        var head = ctx.$('.ui-pricing__head');
        if (rw && rh) {
          var hy = head ? head.offsetTop + head.offsetHeight * 0.5 : rh * 0.14;
          zones.push({ type: 'dome', x: rw * 0.5, y: hy, r: Math.min(rw * 0.36, 240), strength: 0.85 });
        }
        cards.forEach(function (card, i) {
          if (!card.offsetWidth) return;
          var featured = card.classList.contains('is-featured');
          var box = {
            type: 'box',
            x: card.offsetLeft,
            y: card.offsetTop,
            w: card.offsetWidth,
            h: card.offsetHeight,
            strength: 1,
            mode: featured ? 'fill' : 'corners',
            side: i === 0 ? 'right' : 'left'
          };
          zones.push(box);
        });
        bgApi.setZones(zones);
      }

      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { updateZones(); });
        ro.observe(root);
        ro.observe(grid);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', updateZones);
      }
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { if (document.contains(root)) updateZones(); });
      }

      /* ── API ────────────────────────────────────────────────────────── */
      function setPlans(list) {
        plans = normalizePlans(list);
        if (selected >= plans.length) selected = -1;
        render();
      }

      render();

      return {
        get period() { return period; },
        get selected() { return selected; },
        get plans() { return plans; },
        setPeriod: function (p) {
          var segApi = segEl && UIKit.get(segEl, 'segmented');
          if (segApi) segApi.set(p === 'yearly' ? 'yearly' : 'monthly');
          else applyPeriod(p);
        },
        setPlans: setPlans,
        select: select,
        refreshZones: updateZones
      };
    }
  });
})();
