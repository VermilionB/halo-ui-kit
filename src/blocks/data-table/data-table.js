/* ui-kit · DataTable (JS) — сортировка, выбор строк, пагинация (встроенный Pagination), EmptyState и Skeleton-загрузка.
   Разметка: <div class="ui-data-table" data-ui-data-table data-page-size="5" data-selectable data-sort="apy:desc">
                <table class="ui-table" data-table-el>
                  <thead><tr><th data-sortable data-key="pool">Пул</th><th data-sortable data-key="apy" data-sort-type="number">APY</th>…</tr></thead>
                  <tbody><tr data-row-key="nova"><td data-label="Пул">Nova</td><td data-label="APY" data-sort-value="7.4">7,4%</td>…</tr></tbody>
                </table>
              </div>
   Сортировка: клик по кнопке в th[data-sortable] — цикл asc → desc → none; aria-sort на th; данные для числа — из data-sort-value или текста.
   Выбор: data-selectable; чекбоксы в шапке (select-all с indeterminate) и строках; data-selected="id1,id2" — начальный выбор.
   События: ui:data-table:sort { key, dir }, ui:data-table:select { selected }, ui:data-table:page { page, pages }, ui:data-table:export { filename, rows, csv }.
   API: { selected, page, pages, sort, setPage(n), setPageSize(n), setLoading(bool), clearSelection(), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'data-table.selected': 'Выбрано: {count}',
    'data-table.clear': 'Сбросить выбор',
    'data-table.empty': 'Нет данных',
    'data-table.loading': 'Загрузка данных…',
    'data-table.selectAll': 'Выбрать все строки',
    'data-table.selectRow': 'Выбрать строку {name}',
    'data-table.sort': 'Сортировать: {label}',
    'data-table.pages': 'Страницы таблицы',
    'data-table.range': 'Показано {from}–{to} из {total}'
  });

  var SORT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="ui-data-table__sort-up" d="M8 10l4-4 4 4"/><path class="ui-data-table__sort-down" d="M8 14l4 4 4-4"/></svg>';
  var CHECKBOX_HTML = '<span aria-hidden="true"></span>';

  UIKit.define('data-table', {
    selector: '[data-ui-data-table]',
    create: function (root, ctx) {
      var table = ctx.$('table') || ctx.$('[data-table-el]');
      if (!table || !table.tHead || !table.tBodies.length) return {};
      var theadRow = table.tHead.rows[0];
      var tbody = table.tBodies[0];
      var pageSize = Math.max(1, parseInt(root.getAttribute('data-page-size') || '5', 10) || 5);
      var selectable = root.hasAttribute('data-selectable') && root.getAttribute('data-selectable') !== 'false';
      var selected = new Set();
      (root.getAttribute('data-selected') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (id) { selected.add(id); });
      var page = 1;
      var sort = { key: null, dir: null };
      var rows = [];
      var headers = [];
      var emptyRow = null;
      var loadingEl = null;
      var syncingPager = false;

      function num(v) {
        var n = parseFloat(String(v === null || v === undefined ? '' : v).replace(/\s+/g, '').replace(',', '.'));
        return isFinite(n) ? n : 0;
      }
      function truncate(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

      /* ── DOM-каркас: панель выбора, поверхность со скроллом, подвал ──── */
      var origParent = table.parentNode;
      var bar = ctx.$('.ui-data-table__bar');
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'ui-data-table__bar';
        bar.hidden = !selectable;
        var sum = document.createElement('span');
        sum.className = 'ui-data-table__summary';
        sum.setAttribute('data-table-summary', '');
        sum.setAttribute('role', 'status');
        sum.setAttribute('aria-live', 'polite');
        bar.appendChild(sum);
        if (selectable) {
          var clearBtn = document.createElement('button');
          clearBtn.type = 'button';
          clearBtn.className = 'ui-btn ui-data-table__clear';
          clearBtn.setAttribute('data-variant', 'ghost');
          clearBtn.setAttribute('data-size', 'sm');
          clearBtn.setAttribute('data-table-clear', '');
          clearBtn.textContent = UIKit.locale.t('data-table.clear');
          bar.appendChild(clearBtn);
        }
        root.insertBefore(bar, root.firstChild);
      }
      var summaryEl = bar.querySelector('[data-table-summary]');
      var clearBtn = bar.querySelector('[data-table-clear]');

      var surface = ctx.$('.ui-data-table__surface');
      if (!surface) {
        surface = document.createElement('div');
        surface.className = 'ui-data-table__surface';
        if (origParent) origParent.insertBefore(surface, table);
        var scroll = document.createElement('div');
        scroll.className = 'ui-data-table__scroll';
        scroll.appendChild(table);
        surface.appendChild(scroll);
      }
      var scrollEl = surface.querySelector('.ui-data-table__scroll');

      var foot = ctx.$('.ui-data-table__foot');
      var nav = null, pager = null;
      if (!foot) {
        foot = document.createElement('div');
        foot.className = 'ui-data-table__foot';
        var rangeEl = document.createElement('span');
        rangeEl.className = 'ui-data-table__range';
        rangeEl.setAttribute('data-table-range', '');
        var pagesEl = document.createElement('div');
        pagesEl.className = 'ui-data-table__pages';
        nav = document.createElement('nav');
        nav.className = 'ui-pagination';
        nav.setAttribute('data-ui-pagination', '');
        nav.setAttribute('data-pages', '1');
        nav.setAttribute('data-page', '1');
        nav.setAttribute('aria-label', UIKit.locale.t('data-table.pages'));
        pagesEl.appendChild(nav);
        foot.appendChild(rangeEl);
        foot.appendChild(pagesEl);
        root.appendChild(foot);
        UIKit.mount(nav);
        pager = UIKit.get(nav, 'pagination');
      } else {
        nav = foot.querySelector('[data-ui-pagination]');
        pager = nav ? UIKit.get(nav, 'pagination') : null;
      }
      var rangeEl = foot.querySelector('[data-table-range]');
      var pagesWrap = nav ? nav.parentElement : null;

      /* ── Заголовки: сортировка ─────────────────────────────────────── */
      function readHeaders() {
        var list = Array.prototype.slice.call(theadRow.cells);
        headers = list.map(function (th) {
          var existingBtn = th.querySelector('.ui-data-table__sort');
          var label;
          if (existingBtn) label = (existingBtn.querySelector('.ui-data-table__sort-label') || existingBtn).textContent.trim();
          else label = (th.textContent || '').replace(/\s+/g, ' ').trim();
          return {
            el: th,
            index: list.indexOf(th),
            key: th.getAttribute('data-key') || ('col-' + list.indexOf(th)),
            sortable: th.hasAttribute('data-sortable'),
            type: th.getAttribute('data-sort-type') === 'number' ? 'number' : 'text',
            label: label || th.getAttribute('data-key') || ''
          };
        });
      }
      function ensureSortButtons() {
        headers.forEach(function (h) {
          if (!h.sortable || h.el.hasAttribute('data-sort-ready')) return;
          h.el.classList.add('ui-data-table__th--sortable');
          var labelSpan = document.createElement('span');
          labelSpan.className = 'ui-data-table__sort-label';
          while (h.el.firstChild) labelSpan.appendChild(h.el.firstChild);
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ui-data-table__sort';
          btn.setAttribute('data-sort-key', h.key);
          btn.setAttribute('aria-label', UIKit.locale.t('data-table.sort', { label: h.label }));
          var icon = document.createElement('span');
          icon.className = 'ui-data-table__sort-icon';
          icon.setAttribute('aria-hidden', 'true');
          icon.innerHTML = SORT_ICON;
          btn.appendChild(labelSpan);
          btn.appendChild(icon);
          h.el.appendChild(btn);
          h.el.setAttribute('data-sort-ready', '');
          h.el.setAttribute('aria-sort', 'none');
        });
      }
      function headerByKey(key) {
        for (var i = 0; i < headers.length; i++) if (headers[i].key === key) return headers[i];
        return null;
      }
      function parseInitialSort() {
        var raw = root.getAttribute('data-sort');
        if (!raw) return;
        var parts = raw.split(':');
        var h = headerByKey(parts[0]);
        if (h && h.sortable) {
          sort = { key: h.key, dir: parts[1] === 'desc' ? 'desc' : 'asc' };
        }
      }
      function syncSortAria() {
        headers.forEach(function (h) {
          if (!h.sortable) return;
          var val = 'none';
          if (sort.key === h.key && sort.dir) val = sort.dir === 'asc' ? 'ascending' : 'descending';
          h.el.setAttribute('aria-sort', val);
        });
      }

      /* ── Строки и выбор ────────────────────────────────────────────── */
      function headerCheck() { return theadRow.querySelector('[data-table-select-all]'); }
      function ensureSelectionCells() {
        if (!selectable) return;
        if (!headerCheck()) {
          var th = document.createElement('th');
          th.className = 'ui-data-table__check';
          th.setAttribute('scope', 'col');
          th.setAttribute('data-generated', 'select');
          var lab = document.createElement('label');
          lab.className = 'ui-checkbox ui-data-table__check-label';
          var inp = document.createElement('input');
          inp.type = 'checkbox';
          inp.setAttribute('data-table-select-all', '');
          inp.setAttribute('aria-label', UIKit.locale.t('data-table.selectAll'));
          lab.appendChild(inp);
          lab.insertAdjacentHTML('beforeend', CHECKBOX_HTML);
          th.appendChild(lab);
          theadRow.insertBefore(th, theadRow.firstChild);
          headers = []; /* перечитаем индексы */
        }
      }
      function readRows() {
        var list = Array.prototype.slice.call(tbody.querySelectorAll('tr')).filter(function (tr) {
          return tr.getAttribute('data-generated') !== 'empty';
        });
        rows = list.map(function (tr, i) {
          var id = tr.getAttribute('data-row-key') || String(i);
          tr.setAttribute('data-row-key', id);
          if (selectable && !tr.querySelector('td.ui-data-table__check')) {
            var td = document.createElement('td');
            td.className = 'ui-data-table__check';
            td.setAttribute('data-generated', 'select');
            var lab = document.createElement('label');
            lab.className = 'ui-checkbox ui-data-table__check-label';
            var inp = document.createElement('input');
            inp.type = 'checkbox';
            inp.setAttribute('data-table-select', '');
            var firstDataCell = null;
            for (var c = 0; c < tr.cells.length; c++) {
              if (!tr.cells[c].classList.contains('ui-data-table__check')) { firstDataCell = tr.cells[c]; break; }
            }
            var name = firstDataCell ? (firstDataCell.textContent || '').trim() : id;
            inp.setAttribute('aria-label', UIKit.locale.t('data-table.selectRow', { name: truncate(name, 40) }));
            lab.appendChild(inp);
            lab.insertAdjacentHTML('beforeend', CHECKBOX_HTML);
            td.appendChild(lab);
            tr.insertBefore(td, tr.firstChild);
          }
          if (selectable) {
            var cb = tr.querySelector('[data-table-select]');
            if (cb) cb.checked = selected.has(id);
            tr.classList.toggle('is-selected', selected.has(id));
          }
          return { el: tr, id: id, orig: i };
        });
        /* если выбранных id больше нет в таблице — убираем */
        Array.from(selected).forEach(function (id) {
          if (!rows.some(function (r) { return r.id === id; })) selected.delete(id);
        });
      }
      function rowById(id) {
        for (var i = 0; i < rows.length; i++) if (rows[i].id === id) return rows[i];
        return null;
      }
      function syncSelectionUI() {
        if (!selectable) return;
        var all = headerCheck();
        var total = rows.length;
        var count = 0;
        rows.forEach(function (r) {
          var cb = r.el.querySelector('[data-table-select]');
          var on = selected.has(r.id);
          if (on) count++;
          if (cb) cb.checked = on;
          r.el.classList.toggle('is-selected', on);
        });
        if (all) {
          all.checked = total > 0 && count === total;
          all.indeterminate = count > 0 && count < total;
        }
        if (summaryEl) summaryEl.innerHTML = UIKit.locale.t('data-table.selected', { count: '<b>' + count + '</b>' });
        if (summaryEl && !summaryEl.querySelector('b')) summaryEl.textContent = UIKit.locale.t('data-table.selected', { count: count });
        if (clearBtn) clearBtn.hidden = count === 0;
      }
      function emitSelect() {
        ctx.emit('select', { selected: Array.from(selected) });
      }

      /* ── Сортировка ─────────────────────────────────────────────────── */
      function sortValue(row, h) {
        var direct = h.el.cellIndex;
        var cell = row.el.cells[direct >= 0 ? direct : h.index];
        if (!cell) return h.type === 'number' ? 0 : '';
        if (h.type === 'number') {
          var raw = cell.getAttribute('data-sort-value');
          return num(raw !== null ? raw : cell.textContent);
        }
        var txt = cell.getAttribute('data-sort-value');
        return String(txt !== null ? txt : cell.textContent).trim().toLowerCase();
      }
      function currentOrder() {
        var arr = rows.slice();
        arr.sort(function (a, b) {
          if (!sort.key || !sort.dir) return a.orig - b.orig;
          var h = headerByKey(sort.key);
          if (!h) return a.orig - b.orig;
          var va = sortValue(a, h), vb = sortValue(b, h);
          var c = h.type === 'number' ? (va - vb) : String(va).localeCompare(String(vb), 'ru');
          if (c === 0) return a.orig - b.orig;
          return sort.dir === 'desc' ? -c : c;
        });
        return arr;
      }
      function applySort() {
        syncSortAria();
        var ordered = currentOrder();
        rows.forEach(function (r) { if (r.el.parentNode === tbody) tbody.removeChild(r.el); });
        ordered.forEach(function (r) { tbody.appendChild(r.el); });
        if (emptyRow) tbody.appendChild(emptyRow);
      }
      function cycleSort(key) {
        var h = headerByKey(key);
        if (!h || !h.sortable) return;
        if (sort.key !== key) sort = { key: key, dir: 'asc' };
        else if (sort.dir === 'asc') sort = { key: key, dir: 'desc' };
        else sort = { key: null, dir: null };
        page = 1;
        applySort();
        renderRows();
        ctx.emit('sort', { key: sort.key, dir: sort.dir });
      }

      /* ── Пагинация и рендер строк ──────────────────────────────────── */
      function pagesCount() { return Math.max(1, Math.ceil(rows.length / pageSize)); }
      function ensureEmptyRow() {
        if (!emptyRow) {
          emptyRow = document.createElement('tr');
          emptyRow.className = 'ui-data-table__empty-row';
          emptyRow.setAttribute('data-generated', 'empty');
          var td = document.createElement('td');
          var cols = Math.max(1, theadRow.cells.length);
          td.colSpan = cols;
          var wrap = document.createElement('div');
          wrap.className = 'ui-data-table__empty';
          var empty = document.createElement('div');
          empty.className = 'ui-empty';
          empty.setAttribute('data-size', 'sm');
          var title = document.createElement('div');
          title.className = 'ui-empty__title';
          title.textContent = root.getAttribute('data-empty-title') || UIKit.locale.t('data-table.empty');
          empty.appendChild(title);
          var text = root.getAttribute('data-empty-text');
          if (text) {
            var p = document.createElement('p');
            p.className = 'ui-empty__text';
            p.textContent = text;
            empty.appendChild(p);
          }
          wrap.appendChild(empty);
          td.appendChild(wrap);
          emptyRow.appendChild(td);
        }
        emptyRow.firstChild.colSpan = Math.max(1, theadRow.cells.length);
        tbody.appendChild(emptyRow);
      }
      function syncPager() {
        var pages = pagesCount();
        if (!nav || !pager) return;
        syncingPager = true;
        pager.setPages(pages);
        if (pager.page !== page) pager.set(page);
        syncingPager = false;
        nav.hidden = pages <= 1 && rows.length <= pageSize;
      }
      function renderRows() {
        var total = rows.length;
        var pages = pagesCount();
        page = Math.max(1, Math.min(pages, page));
        var start = (page - 1) * pageSize;
        var end = Math.min(total, start + pageSize);
        var ordered = currentOrder();
        ordered.forEach(function (r, i) {
          r.el.hidden = !(i >= start && i < end);
        });
        if (!total) {
          ensureEmptyRow();
          emptyRow.hidden = false;
        } else if (emptyRow) {
          emptyRow.hidden = true;
        }
        if (foot) foot.hidden = total === 0;
        if (rangeEl) {
          rangeEl.textContent = total
            ? UIKit.locale.t('data-table.range', { from: start + 1, to: end, total: total })
            : UIKit.locale.t('data-table.empty');
        }
        syncPager();
        syncSelectionUI();
      }

      /* ── Загрузка ──────────────────────────────────────────────────── */
      function ensureLoading() {
        if (loadingEl) return loadingEl;
        loadingEl = document.createElement('div');
        loadingEl.className = 'ui-data-table__loading';
        loadingEl.setAttribute('data-generated', 'loading');
        loadingEl.setAttribute('role', 'status');
        loadingEl.setAttribute('aria-live', 'polite');
        loadingEl.hidden = true;
        var sr = document.createElement('span');
        sr.className = 'ui-sr-only';
        sr.textContent = UIKit.locale.t('data-table.loading');
        loadingEl.appendChild(sr);
        surface.appendChild(loadingEl);
        return loadingEl;
      }
      /* Скелетон повторяет структуру таблицы: шапка + строки, колонки — по пропорциям шапки */
      function buildLoadingSkeleton() {
        if (!loadingEl) return;
        Array.prototype.slice.call(loadingEl.querySelectorAll('[data-generated="sk"]')).forEach(function (n) { n.remove(); });
        var cells = Array.prototype.slice.call(theadRow.cells);
        var widths = cells.map(function (c) { return c.getBoundingClientRect().width || 100; });
        var total = widths.reduce(function (a, b) { return a + b; }, 0) || 1;
        var tracks = widths.map(function (w) {
          var fr = Math.max(0.4, Math.round((w / total) * 100) / 10);
          return 'minmax(0, ' + fr + 'fr)';
        }).join(' ');
        loadingEl.style.setProperty('--ui-data-table-cols', tracks);
        var visibleRowsEls = rows.filter(function (r) { return r.el && !r.el.hidden; });
        var headH = Math.round(theadRow.getBoundingClientRect().height) || 40;
        var rowH = visibleRowsEls.length ? Math.round(visibleRowsEls[0].el.getBoundingClientRect().height) : 44;
        rowH = Math.max(40, Math.min(96, rowH));
        loadingEl.style.setProperty('--ui-data-table-head-h', headH + 'px');
        loadingEl.style.setProperty('--ui-data-table-row-h', rowH + 'px');
        function makeCell(th) {
          var cell = document.createElement('span');
          cell.className = 'ui-data-table__loading-cell' + (th && th.classList.contains('ui-data-table__check') ? ' ui-data-table__loading-check' : '');
          var sk = document.createElement('span');
          sk.className = 'ui-skeleton';
          cell.appendChild(sk);
          return cell;
        }
        var head = document.createElement('div');
        head.className = 'ui-data-table__loading-head';
        head.setAttribute('data-generated', 'sk');
        head.setAttribute('aria-hidden', 'true');
        cells.forEach(function (th) { head.appendChild(makeCell(th)); });
        loadingEl.appendChild(head);
        var rowsN = Math.max(3, Math.min(6, visibleRowsEls.length || pageSize || 4));
        for (var r = 0; r < rowsN; r++) {
          var row = document.createElement('div');
          row.className = 'ui-data-table__loading-row';
          row.setAttribute('data-generated', 'sk');
          row.setAttribute('aria-hidden', 'true');
          cells.forEach(function (th) { row.appendChild(makeCell(th)); });
          loadingEl.appendChild(row);
        }
      }
      function setLoading(on) {
        var loading = !!on;
        root.setAttribute('aria-busy', String(loading));
        root.classList.toggle('is-loading', loading);
        var el = ensureLoading();
        if (loading) buildLoadingSkeleton();
        el.hidden = !loading;
        if (scrollEl) {
          if (loading) scrollEl.setAttribute('inert', '');
          else scrollEl.removeAttribute('inert');
        }
      }

      /* ── События ───────────────────────────────────────────────────── */
      ctx.on(root, 'click', function (e) {
        var sortBtn = e.target && e.target.closest ? e.target.closest('.ui-data-table__sort') : null;
        if (sortBtn && root.contains(sortBtn)) {
          e.preventDefault();
          cycleSort(sortBtn.getAttribute('data-sort-key'));
          return;
        }
        if (clearBtn && (e.target === clearBtn || clearBtn.contains(e.target))) {
          e.preventDefault();
          clearSelection(true);
        }
      });
      ctx.on(tbody, 'change', function (e) {
        var cb = e.target;
        if (!selectable || !cb || !cb.hasAttribute('data-table-select')) return;
        var tr = cb.closest('tr');
        var row = null;
        for (var i = 0; i < rows.length; i++) if (rows[i].el === tr) row = rows[i];
        if (!row) return;
        if (cb.checked) selected.add(row.id); else selected.delete(row.id);
        syncSelectionUI();
        emitSelect();
      });
      ctx.on(theadRow, 'change', function (e) {
        var cb = e.target;
        if (!selectable || !cb || !cb.hasAttribute('data-table-select-all')) return;
        if (cb.checked) rows.forEach(function (r) { selected.add(r.id); });
        else selected.clear();
        syncSelectionUI();
        emitSelect();
      });
      if (nav) {
        ctx.on(nav, 'ui:pagination:change', function (e) {
          if (e.target !== nav || syncingPager) return;
          page = e.detail && e.detail.page ? e.detail.page : 1;
          renderRows();
          ctx.emit('page', { page: page, pages: pagesCount() });
        });
      }

      function clearSelection(emit) {
        if (!selected.size) return;
        selected.clear();
        syncSelectionUI();
        if (emit !== false) emitSelect();
      }

      /* ── Инициализация ─────────────────────────────────────────────── */
      if (selectable) ensureSelectionCells();
      readHeaders();
      ensureSortButtons();
      parseInitialSort();
      readRows();
      applySort();
      syncSelectionUI();
      renderRows();
      if (root.getAttribute('data-loading') === 'true') setLoading(true);

      ctx.own(function () {
        if (loadingEl && loadingEl.parentNode) loadingEl.remove();
        if (nav && nav.__ui) UIKit.destroy(nav);
        if (foot && foot.parentNode) foot.remove();
        if (bar && bar.parentNode) bar.remove();
        /* вернуть таблицу на место и убрать сгенерированное */
        if (surface && surface.parentNode) {
          if (origParent) origParent.insertBefore(table, surface);
          surface.remove();
        }
        if (selectable) {
          Array.prototype.forEach.call(table.querySelectorAll('[data-generated="select"]'), function (n) { n.remove(); });
        }
        headers.forEach(function (h) {
          if (!h.sortable) return;
          var btn = h.el.querySelector('.ui-data-table__sort');
          if (btn) {
            var lab = btn.querySelector('.ui-data-table__sort-label');
            if (lab) { while (lab.firstChild) h.el.appendChild(lab.firstChild); }
            btn.remove();
          }
          h.el.classList.remove('ui-data-table__th--sortable');
          h.el.removeAttribute('aria-sort');
          h.el.removeAttribute('data-sort-ready');
        });
        if (emptyRow && emptyRow.parentNode) emptyRow.remove();
        rows.forEach(function (r) { r.el.hidden = false; r.el.classList.remove('is-selected'); });
        root.removeAttribute('aria-busy');
        root.classList.remove('is-loading');
      });

      return {
        get selected() { return Array.from(selected); },
        get page() { return page; },
        get pages() { return pagesCount(); },
        get sort() { return { key: sort.key, dir: sort.dir }; },
        setPage: function (n) {
          n = parseInt(n, 10);
          if (isNaN(n)) return;
          page = Math.max(1, Math.min(pagesCount(), n));
          renderRows();
          ctx.emit('page', { page: page, pages: pagesCount() });
        },
        setPageSize: function (n) {
          n = parseInt(n, 10);
          if (isNaN(n) || n < 1) return;
          pageSize = n;
          page = 1;
          renderRows();
          ctx.emit('page', { page: page, pages: pagesCount() });
        },
        setLoading: setLoading,
        clearSelection: function () { clearSelection(true); },
        /* Экспорт всех строк (в текущем порядке сортировки) в CSV: RFC 4180-экранирование, BOM для Excel,
           скачивание через Blob + <a download>; возвращает CSV-строку и эмитит ui:data-table:export. */
        exportCSV: function (filename) {
          var cols = Array.prototype.slice.call(theadRow.cells).filter(function (th) { return !th.classList.contains('ui-data-table__check'); });
          function cellText(el) { return String(el && el.textContent || '').replace(/\s+/g, ' ').trim(); }
          function escCsv(v) {
            v = String(v === null || v === undefined ? '' : v);
            return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
          }
          var lines = [cols.map(function (th) { return escCsv(cellText(th)); }).join(',')];
          rows.forEach(function (r) {
            var cells = Array.prototype.slice.call(r.el.cells).filter(function (td) { return !td.classList.contains('ui-data-table__check'); });
            lines.push(cells.map(function (td) { return escCsv(cellText(td)); }).join(','));
          });
          var csv = lines.join('\r\n') + '\r\n';
          var base = filename || root.getAttribute('data-export-name') || 'table';
          var name = /\.csv$/i.test(base) ? base : base + '.csv';
          var blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = name;
          a.style.display = 'none';
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 0);
          ctx.emit('export', { filename: name, rows: lines.length - 1, csv: csv });
          return csv;
        },
        refresh: function () {
          if (selectable) ensureSelectionCells();
          readHeaders();
          ensureSortButtons();
          readRows();
          applySort();
          renderRows();
        }
      };
    }
  });
})();
