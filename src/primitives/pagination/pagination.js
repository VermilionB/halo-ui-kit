/* ui-kit · Pagination (JS) — постраничная навигация: рендер кнопок, многоточия, компактный режим, клавиатура.
   Разметка: <nav class="ui-pagination" data-ui-pagination data-pages="12" data-page="3" aria-label="Страницы"></nav>
   Атрибуты: data-pages (всего страниц), data-page (текущая, с 1). Клик по странице/стрелкам меняет состояние;
   на ширине контейнера < 420px включается компактный режим (1 … 5 … 12).
   Клавиатура: ←/→ — предыдущая/следующая страница (фокус остаётся на кнопке текущей страницы).
   Событие: ui:pagination:change { page, pages, previous }. API: UIKit.get(el, 'pagination') → { page, pages, set(n), next(), prev(), setPages(n) }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'pagination.label': 'Страницы',
    'pagination.prev': 'Предыдущая страница',
    'pagination.next': 'Следующая страница',
    'pagination.page': 'Страница {n}',
    'pagination.current': 'Страница {n}, текущая'
  });

  var CHEV_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  var CHEV_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

  function escAttr(s) {
    return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function range(a, b) {
    var out = [];
    for (var i = a; i <= b; i++) out.push(i);
    return out;
  }

  /* Список элементов: числа и 'gap' */
  function pageItems(cur, total, sib) {
    if (total <= sib * 2 + 5) return range(1, total);
    var size = sib * 2 + 1;
    var start = Math.max(2, Math.min(cur - sib, total - 1 - (size - 1)));
    var end = start + size - 1;
    var leadGap = start > 3;
    var tailGap = end < total - 2;
    if (!leadGap) start = 2;
    if (!tailGap) end = total - 1;
    var out = [1];
    if (leadGap) out.push('gap');
    for (var i = start; i <= end; i++) {
      if (i > 1 && i < total) out.push(i);
    }
    if (tailGap) out.push('gap');
    out.push(total);
    return out;
  }

  UIKit.define('pagination', {
    selector: '[data-ui-pagination]',
    create: function (root, ctx) {
      var total = Math.max(1, parseInt(root.getAttribute('data-pages') || '1', 10) || 1);
      var page = parseInt(root.getAttribute('data-page') || '1', 10) || 1;
      page = Math.max(1, Math.min(total, page));
      if (!root.hasAttribute('aria-label')) root.setAttribute('aria-label', UIKit.locale.t('pagination.label'));

      var compact = false;
      function isCompact() {
        var w = root.clientWidth;
        return w > 0 && w < 420;
      }

      function render() {
        var sib = compact ? 0 : 1;
        var items = pageItems(page, total, sib);
        var html = '<div class="ui-pagination__list">';
        html += '<button type="button" class="ui-pagination__btn" data-nav="prev" aria-label="' + escAttr(UIKit.locale.t('pagination.prev')) + '"' + (page <= 1 ? ' disabled' : '') + '>' + CHEV_L + '</button>';
        items.forEach(function (it) {
          if (it === 'gap') {
            html += '<span class="ui-pagination__gap" aria-hidden="true">…</span>';
            return;
          }
          var cur = it === page;
          var label = UIKit.locale.t(cur ? 'pagination.current' : 'pagination.page', { n: it });
          html += '<button type="button" class="ui-pagination__btn" data-page="' + it + '" aria-label="' + escAttr(label) + '"' + (cur ? ' aria-current="page"' : '') + '>' + it + '</button>';
        });
        html += '<button type="button" class="ui-pagination__btn" data-nav="next" aria-label="' + escAttr(UIKit.locale.t('pagination.next')) + '"' + (page >= total ? ' disabled' : '') + '>' + CHEV_R + '</button>';
        html += '</div>';
        root.innerHTML = html;
      }

      function focusSel(sel) {
        if (!sel) return;
        var el = root.querySelector(sel);
        if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
      }

      function setPage(n, opts) {
        opts = opts || {};
        n = parseInt(n, 10);
        if (isNaN(n)) return;
        n = Math.max(1, Math.min(total, n));
        if (n === page) { if (opts.focusSel) focusSel(opts.focusSel); return; }
        var previous = page;
        page = n;
        render();
        if (opts.focusSel) focusSel(opts.focusSel);
        ctx.emit('change', { page: page, pages: total, previous: previous });
      }

      ctx.on(root, 'click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn || !root.contains(btn) || btn.disabled) return;
        if (btn.hasAttribute('data-nav')) {
          var dir = btn.getAttribute('data-nav') === 'next' ? 1 : -1;
          setPage(page + dir, { focusSel: '[data-nav="' + btn.getAttribute('data-nav') + '"]' });
        } else if (btn.hasAttribute('data-page')) {
          var n = parseInt(btn.getAttribute('data-page'), 10);
          setPage(n, { focusSel: '[data-page="' + n + '"]' });
        }
      });

      ctx.on(root, 'keydown', function (e) {
        if (e.key === 'ArrowLeft' && page > 1) { e.preventDefault(); setPage(page - 1, { focusSel: '[aria-current="page"]' }); }
        else if (e.key === 'ArrowRight' && page < total) { e.preventDefault(); setPage(page + 1, { focusSel: '[aria-current="page"]' }); }
      });

      compact = isCompact();
      render();

      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () {
          var next = isCompact();
          if (next === compact) return;
          compact = next;
          render();
        });
        ro.observe(root);
        ctx.own(function () { ro.disconnect(); });
      }

      /* root может быть <nav> — роль навигации уже семантическая; для <div> добавим role="navigation" */
      if (root.tagName !== 'NAV' && !root.hasAttribute('role')) root.setAttribute('role', 'navigation');

      return {
        get page() { return page; },
        get pages() { return total; },
        set: function (n) { setPage(n, {}); },
        next: function () { setPage(page + 1, {}); },
        prev: function () { setPage(page - 1, {}); },
        setPages: function (n) {
          n = Math.max(1, parseInt(n, 10) || 1);
          total = n;
          if (page > total) page = total;
          render();
        }
      };
    }
  });
})();
