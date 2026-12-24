/* ui-kit · Calendar (JS) — выбор даты или диапазона: сетка role="grid", roving tabindex, клавиатура.
   Разметка: <div class="ui-calendar" data-ui-calendar data-value="2026-12-23"
                  data-min="2026-12-01" data-max="2027-01-31" data-locale="ru-RU" data-week-start="1"
                  [data-range] [data-month="2026-12"] [data-today="2026-12-23"]></div>
   Клавиатура: ←/→/↑/↓ — день/неделя, Home/End — края недели, PageUp/PageDown — месяц, Shift+PageUp/Down — год,
               Enter/Space — выбрать (нативная кнопка).
   События: ui:calendar:change { value, values }, ui:calendar:month { year, month }.
   API: UIKit.get(el, 'calendar') → { value, values, month, set(v, { silent }), clear(opts), goMonth(delta, opts), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'calendar.label': 'Календарь',
    'calendar.prev': 'Предыдущий месяц',
    'calendar.next': 'Следующий месяц'
  });

  var PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  var NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function toISO(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseISO(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    var date = new Date(y, mo - 1, d);
    if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
    return date;
  }
  function dayStart(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
  function compareDates(a, b) { return dayStart(a).getTime() - dayStart(b).getTime(); }
  function sameDay(a, b) { return !!a && !!b && compareDates(a, b) === 0; }
  function monthIndex(y, m) { return y * 12 + m; }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  function safeFormat(locale, opts, date) {
    try { return new Intl.DateTimeFormat(locale, opts).format(date); }
    catch (e) {
      try { return new Intl.DateTimeFormat('ru-RU', opts).format(date); } catch (e2) { return ''; }
    }
  }

  UIKit.define('calendar', {
    selector: '[data-ui-calendar]',
    create: function (root, ctx) {
      var range = root.hasAttribute('data-range');
      var locale = root.getAttribute('data-locale') || 'ru-RU';
      var weekStart = parseInt(root.getAttribute('data-week-start') || '1', 10);
      if (weekStart !== 0 && weekStart !== 6) weekStart = 1;
      var minDate = parseISO(root.getAttribute('data-min'));
      var maxDate = parseISO(root.getAttribute('data-max'));
      if (minDate && maxDate && compareDates(minDate, maxDate) > 0) { var tmp = minDate; minDate = maxDate; maxDate = tmp; }
      var today = parseISO(root.getAttribute('data-today')) || dayStart(new Date());
      var base = ctx.uid('calendar');

      var selected = [];
      var focusDate = null;
      var viewYear = today.getFullYear();
      var viewMonth = today.getMonth();

      function isEnabled(date) {
        if (!date) return false;
        if (minDate && compareDates(date, minDate) < 0) return false;
        if (maxDate && compareDates(date, maxDate) > 0) return false;
        return true;
      }
      function inView(date) { return date.getFullYear() === viewYear && date.getMonth() === viewMonth; }
      function selectedIndex(date) {
        for (var i = 0; i < selected.length; i++) if (sameDay(selected[i], date)) return i;
        return -1;
      }
      function isCellSelected(date) {
        if (!selected.length) return false;
        if (!range) return sameDay(selected[0], date);
        if (selected.length === 1) return sameDay(selected[0], date);
        return compareDates(date, selected[0]) >= 0 && compareDates(date, selected[1]) <= 0;
      }
      function monthBounds() {
        var minIdx = minDate ? monthIndex(minDate.getFullYear(), minDate.getMonth()) : -Infinity;
        var maxIdx = maxDate ? monthIndex(maxDate.getFullYear(), maxDate.getMonth()) : Infinity;
        return { min: minIdx, max: maxIdx };
      }
      function clampViewMonth() {
        var b = monthBounds();
        var idx = monthIndex(viewYear, viewMonth);
        if (idx < b.min) { idx = b.min; }
        if (idx > b.max) { idx = b.max; }
        if (isFinite(idx)) { viewYear = Math.floor(idx / 12); viewMonth = idx % 12; }
      }

      /* ── Каркас ──────────────────────────────────────────────────────── */
      root.textContent = '';
      root.setAttribute('role', 'group');
      var rootLabel = root.getAttribute('aria-label') || root.getAttribute('data-label') || UIKit.locale.t('calendar.label');
      root.setAttribute('aria-label', rootLabel);
      if (range) root.setAttribute('data-range', '');

      var head = document.createElement('div');
      head.className = 'ui-calendar__head';
      var prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'ui-calendar__nav';
      prevBtn.setAttribute('data-calendar-prev', '');
      prevBtn.setAttribute('aria-label', UIKit.locale.t('calendar.prev'));
      prevBtn.innerHTML = PREV;
      var titleEl = document.createElement('div');
      titleEl.className = 'ui-calendar__title';
      titleEl.setAttribute('aria-live', 'polite');
      var nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'ui-calendar__nav';
      nextBtn.setAttribute('data-calendar-next', '');
      nextBtn.setAttribute('aria-label', UIKit.locale.t('calendar.next'));
      nextBtn.innerHTML = NEXT;
      head.appendChild(prevBtn);
      head.appendChild(titleEl);
      head.appendChild(nextBtn);
      root.appendChild(head);

      var table = document.createElement('table');
      table.className = 'ui-calendar__grid';
      table.setAttribute('role', 'grid');
      table.setAttribute('aria-label', rootLabel);
      var thead = document.createElement('thead');
      var headRow = document.createElement('tr');
      headRow.setAttribute('role', 'row');
      var weekLong = [];
      var baseSunday = new Date(2024, 0, 7);
      for (var w = 0; w < 7; w++) {
        var wd = (weekStart + w) % 7;
        weekLong.push(safeFormat(locale, { weekday: 'long' }, addDays(baseSunday, wd)));
        var th = document.createElement('th');
        th.className = 'ui-calendar__weekday';
        th.setAttribute('scope', 'col');
        th.setAttribute('role', 'columnheader');
        var shortName = safeFormat(locale, { weekday: 'short' }, addDays(baseSunday, wd)).replace(/\.$/, '');
        th.setAttribute('abbr', weekLong[w]);
        th.textContent = shortName;
        headRow.appendChild(th);
      }
      thead.appendChild(headRow);
      table.appendChild(thead);
      var tbody = document.createElement('tbody');
      table.appendChild(tbody);
      root.appendChild(table);

      function ensureFocus() {
        if (!focusDate) focusDate = selected[0] || today;
        if (!inView(focusDate) || !isEnabled(focusDate)) {
          var pick = null;
          for (var i = 0; i < selected.length && !pick; i++) if (inView(selected[i]) && isEnabled(selected[i])) pick = selected[i];
          if (!pick && inView(today) && isEnabled(today)) pick = today;
          if (!pick) {
            var dim = daysInMonth(viewYear, viewMonth);
            for (var d = 1; d <= dim; d++) {
              var cand = new Date(viewYear, viewMonth, d);
              if (isEnabled(cand)) { pick = cand; break; }
            }
          }
          focusDate = pick || new Date(viewYear, viewMonth, 1);
        }
      }

      function focusDay(iso) {
        var btn = tbody.querySelector('.ui-calendar__day[data-date="' + iso + '"]');
        if (!btn || btn.disabled) return;
        try { btn.focus({ preventScroll: true }); } catch (e) { try { btn.focus(); } catch (e2) { /* noop */ } }
      }

      function render(opts) {
        opts = opts || {};
        clampViewMonth();
        ensureFocus();
        titleEl.textContent = cap(safeFormat(locale, { month: 'long', year: 'numeric' }, new Date(viewYear, viewMonth, 1)));
        var b = monthBounds();
        var idx = monthIndex(viewYear, viewMonth);
        prevBtn.disabled = idx <= b.min;
        nextBtn.disabled = idx >= b.max;

        tbody.textContent = '';
        var first = new Date(viewYear, viewMonth, 1);
        var offset = (first.getDay() - weekStart + 7) % 7;
        var start = addDays(first, -offset);
        var focusedIso = toISO(focusDate);
        var todayIso = toISO(today);
        var startSel = selected[0] || null;
        var endSel = selected.length > 1 ? selected[1] : null;

        for (var r = 0; r < 6; r++) {
          var tr = document.createElement('tr');
          tr.setAttribute('role', 'row');
          for (var c = 0; c < 7; c++) {
            var date = addDays(start, r * 7 + c);
            var iso = toISO(date);
            var outside = date.getMonth() !== viewMonth || date.getFullYear() !== viewYear;
            var enabled = isEnabled(date);
            var cellSelected = isCellSelected(date);
            var td = document.createElement('td');
            td.className = 'ui-calendar__cell';
            td.setAttribute('role', 'gridcell');
            td.setAttribute('aria-selected', String(cellSelected));
            if (outside) td.classList.add('is-outside');
            if (range) {
              if (startSel && sameDay(date, startSel)) td.classList.add('is-range-start');
              if (endSel && sameDay(date, endSel)) td.classList.add('is-range-end');
              if (startSel && endSel && compareDates(date, startSel) > 0 && compareDates(date, endSel) < 0) td.classList.add('is-in-range');
            }
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ui-calendar__day';
            btn.setAttribute('data-date', iso);
            btn.textContent = String(date.getDate());
            var label = safeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, date);
            if (label) btn.setAttribute('aria-label', label);
            if (iso === todayIso) btn.setAttribute('aria-current', 'date');
            if (!enabled) btn.disabled = true;
            btn.setAttribute('tabindex', iso === focusedIso && enabled ? '0' : '-1');
            td.appendChild(btn);
            tr.appendChild(td);
          }
          tbody.appendChild(tr);
        }
        if (opts.focus) focusDay(focusedIso);
      }

      function values() { return selected.map(toISO); }
      function emitChange() {
        var vals = values();
        var value = vals.join(',');
        root.setAttribute('data-value', value);
        ctx.emit('change', { value: value, values: vals });
      }
      function emitMonth() {
        ctx.emit('month', { year: viewYear, month: viewMonth + 1 });
      }

      function selectDate(date) {
        if (!isEnabled(date)) return;
        if (range) {
          if (selected.length === 0 || selected.length === 2) selected = [date];
          else if (sameDay(date, selected[0])) selected = [date, date];
          else {
            if (compareDates(date, selected[0]) < 0) selected = [date, selected[0]];
            else selected = [selected[0], date];
          }
        } else {
          selected = [date];
        }
        var changedView = !inView(date);
        viewYear = date.getFullYear();
        viewMonth = date.getMonth();
        focusDate = date;
        render({ focus: true });
        emitChange();
        if (changedView) emitMonth();
      }

      function goMonth(delta, opts) {
        opts = opts || {};
        var b = monthBounds();
        var idx = monthIndex(viewYear, viewMonth) + delta;
        idx = Math.max(b.min, Math.min(b.max, idx));
        if (!isFinite(idx) || idx === monthIndex(viewYear, viewMonth)) return false;
        viewYear = Math.floor(idx / 12);
        viewMonth = idx % 12;
        if (focusDate) {
          var day = Math.min(focusDate.getDate(), daysInMonth(viewYear, viewMonth));
          focusDate = new Date(viewYear, viewMonth, day);
        }
        render({ focus: false });
        if (!opts.silent) emitMonth();
        return true;
      }

      ctx.on(prevBtn, 'click', function () { goMonth(-1, {}); });
      ctx.on(nextBtn, 'click', function () { goMonth(1, {}); });

      ctx.on(tbody, 'click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.ui-calendar__day') : null;
        if (!btn || !tbody.contains(btn) || btn.disabled) return;
        var d = parseISO(btn.getAttribute('data-date'));
        if (d) selectDate(d);
      });

      ctx.on(tbody, 'keydown', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.ui-calendar__day') : null;
        if (!btn || !tbody.contains(btn)) return;
        var cur = parseISO(btn.getAttribute('data-date'));
        if (!cur) return;
        var target = null;
        var k = e.key;
        var rtl = getComputedStyle(root).direction === 'rtl';
        if (k === 'ArrowLeft') target = addDays(cur, rtl ? 1 : -1);
        else if (k === 'ArrowRight') target = addDays(cur, rtl ? -1 : 1);
        else if (k === 'ArrowUp') target = addDays(cur, -7);
        else if (k === 'ArrowDown') target = addDays(cur, 7);
        else if (k === 'Home') {
          var off = (cur.getDay() - weekStart + 7) % 7;
          target = addDays(cur, -off);
        } else if (k === 'End') {
          var off2 = (cur.getDay() - weekStart + 7) % 7;
          target = addDays(cur, 6 - off2);
        } else if (k === 'PageUp' || k === 'PageDown') {
          e.preventDefault();
          var dir = k === 'PageUp' ? -1 : 1;
          var stepYears = e.shiftKey ? dir * 12 : dir;
          var b = monthBounds();
          var ni = monthIndex(cur.getFullYear(), cur.getMonth()) + stepYears;
          ni = Math.max(b.min, Math.min(b.max, ni));
          if (!isFinite(ni) || ni === monthIndex(cur.getFullYear(), cur.getMonth())) return;
          var ny = Math.floor(ni / 12), nm = ni % 12;
          target = new Date(ny, nm, Math.min(cur.getDate(), daysInMonth(ny, nm)));
        } else return;
        e.preventDefault();
        if (!target || !isEnabled(target)) return;
        focusDate = target;
        var monthChanged = !inView(target);
        viewYear = target.getFullYear();
        viewMonth = target.getMonth();
        render({ focus: true });
        if (monthChanged) emitMonth();
      });

      /* ── Начальное состояние ─────────────────────────────────────────── */
      function normalizeInitial() {
        var raw = root.getAttribute('data-value') || '';
        var parts = String(raw).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        var dates = parts.map(parseISO).filter(function (d) { return d && isEnabled(d); });
        if (!range) dates = dates.slice(0, 1);
        else dates = dates.slice(0, 2).sort(compareDates);
        selected = dates;
        var monthAttr = /^(\d{4})-(\d{2})$/.exec(root.getAttribute('data-month') || '');
        if (monthAttr) { viewYear = +monthAttr[1]; viewMonth = Math.max(0, Math.min(11, +monthAttr[2] - 1)); }
        else if (selected.length) { viewYear = selected[0].getFullYear(); viewMonth = selected[0].getMonth(); }
        else { viewYear = today.getFullYear(); viewMonth = today.getMonth(); }
        focusDate = selected[0] || today;
        clampViewMonth();
        render({ focus: false });
      }

      function set(v, opts) {
        opts = opts || {};
        var parts = Array.isArray(v) ? v.map(String) : String(v === null || v === undefined ? '' : v).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        var dates = parts.map(parseISO).filter(function (d) { return d && isEnabled(d); });
        if (!range) dates = dates.slice(0, 1);
        else dates = dates.slice(0, 2).sort(compareDates);
        selected = dates;
        if (selected.length) {
          viewYear = selected[0].getFullYear();
          viewMonth = selected[0].getMonth();
          focusDate = selected[0];
        }
        clampViewMonth();
        render({ focus: false });
        if (!opts.silent) emitChange();
      }

      normalizeInitial();

      return {
        get value() { return values().join(','); },
        get values() { return values(); },
        get month() { return { year: viewYear, month: viewMonth + 1 }; },
        set: set,
        clear: function (opts) {
          selected = [];
          render({ focus: false });
          if (!opts || !opts.silent) emitChange();
        },
        goMonth: goMonth,
        refresh: function () { normalizeInitial(); }
      };
    }
  });
})();
