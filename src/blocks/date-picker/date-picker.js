/* ui-kit · DatePicker (JS) — поле даты/периода + портальный попап с компонентом Calendar.
   Разметка: <div class="ui-date-picker" data-ui-date-picker data-mode="single|range" data-value="2026-12-23"
                  data-name="date" data-locale="ru-RU" data-week-start="1" data-min="…" data-max="…">
                <div class="ui-date-picker__control">
                  <input class="ui-date-picker__input" data-date-picker-input type="text" aria-label="Дата">
                </div>
              </div>
   Клавиатура: Enter/Space/ArrowDown на поле — открыть; внутри календаря — стрелки/PageUp/PageDown/Enter; Esc — закрыть.
   События: ui:date-picker:open {}, ui:date-picker:close { reason }, ui:date-picker:change { value, values, formatted, source }.
   API: UIKit.get(el, 'date-picker') → { value, values, open(), close(), toggle(), set(v, { silent }), clear(opts), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'date-picker.label': 'Дата',
    'date-picker.placeholder': 'Выберите дату',
    'date-picker.placeholderRange': 'Выберите период',
    'date-picker.toggle': 'Открыть календарь',
    'date-picker.clear': 'Очистить'
  });

  var CAL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>';
  var CLEAR_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function parseISO(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return null;
    return d;
  }
  function formatIso(iso, locale) {
    var d = parseISO(iso);
    if (!d) return '';
    try { return new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d); }
    catch (e) { return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.' + d.getFullYear(); }
  }

  UIKit.define('date-picker', {
    selector: '[data-ui-date-picker]',
    create: function (root, ctx) {
      var input = ctx.$('[data-date-picker-input]') || ctx.$('.ui-date-picker__input');
      if (!input) return {};
      var range = root.getAttribute('data-mode') === 'range' || root.hasAttribute('data-range');
      var locale = root.getAttribute('data-locale') || 'ru-RU';
      var clearable = root.getAttribute('data-clearable') !== 'false';
      var disabled = root.hasAttribute('data-disabled') && root.getAttribute('data-disabled') !== 'false';
      var base = ctx.uid('datepicker');

      var control = ctx.$('.ui-date-picker__control') || input.parentElement;
      if (!control || !control.classList.contains('ui-date-picker__control')) {
        control = document.createElement('div');
        control.className = 'ui-date-picker__control';
        if (input.parentNode) input.parentNode.insertBefore(control, input);
        control.appendChild(input);
      }
      input.setAttribute('type', 'text');
      input.setAttribute('readonly', '');
      input.setAttribute('autocomplete', 'off');
      if (!input.hasAttribute('placeholder')) {
        input.setAttribute('placeholder', UIKit.locale.t(range ? 'date-picker.placeholderRange' : 'date-picker.placeholder'));
      }
      if (!input.hasAttribute('aria-label') && !input.hasAttribute('aria-labelledby')) {
        input.setAttribute('aria-label', root.getAttribute('data-label') || UIKit.locale.t('date-picker.label'));
      }
      input.setAttribute('aria-haspopup', 'dialog');
      input.setAttribute('aria-expanded', 'false');

      /* Скрытый input для формы */
      var formName = root.getAttribute('data-name') || input.getAttribute('name') || '';
      if (input.getAttribute('name') && formName) input.removeAttribute('name');
      var valueInput = ctx.$('[data-date-picker-value]');
      var madeValueInput = false;
      if (!valueInput && formName) {
        valueInput = document.createElement('input');
        valueInput.type = 'hidden';
        valueInput.setAttribute('data-date-picker-value', '');
        valueInput.setAttribute('name', formName);
        root.appendChild(valueInput);
        madeValueInput = true;
      }

      /* Кнопки toggle / clear */
      var toggleBtn = ctx.$('[data-date-picker-toggle]');
      var madeToggle = false;
      if (!toggleBtn) {
        toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'ui-date-picker__toggle';
        toggleBtn.setAttribute('data-date-picker-toggle', '');
        toggleBtn.innerHTML = CAL_ICON;
        control.appendChild(toggleBtn);
        madeToggle = true;
      }
      toggleBtn.setAttribute('aria-label', toggleBtn.getAttribute('aria-label') || UIKit.locale.t('date-picker.toggle'));
      toggleBtn.setAttribute('aria-controls', base + '-popup');

      var clearBtn = null;
      var madeClear = false;
      if (clearable) {
        clearBtn = ctx.$('[data-date-picker-clear]');
        if (!clearBtn) {
          clearBtn = document.createElement('button');
          clearBtn.type = 'button';
          clearBtn.className = 'ui-date-picker__clear';
          clearBtn.setAttribute('data-date-picker-clear', '');
          clearBtn.innerHTML = CLEAR_ICON;
          control.appendChild(clearBtn);
          madeClear = true;
        }
        clearBtn.setAttribute('aria-label', clearBtn.getAttribute('aria-label') || UIKit.locale.t('date-picker.clear'));
      }
      if (disabled) {
        input.disabled = true;
        toggleBtn.disabled = true;
        if (clearBtn) clearBtn.disabled = true;
      }

      /* Попап + Calendar */
      var popup = document.createElement('div');
      popup.className = 'ui-date-picker__popup';
      popup.setAttribute('id', base + '-popup');
      popup.setAttribute('role', 'dialog');
      popup.setAttribute('aria-label', root.getAttribute('aria-label') || input.getAttribute('aria-label') || UIKit.locale.t('date-picker.label'));
      popup.hidden = true;
      popup.setAttribute('data-open', 'false');
      var calEl = document.createElement('div');
      calEl.className = 'ui-calendar';
      calEl.setAttribute('data-ui-calendar', '');
      if (range) calEl.setAttribute('data-range', '');
      ['data-value', 'data-min', 'data-max', 'data-locale', 'data-week-start', 'data-today', 'data-month'].forEach(function (attr) {
        if (root.hasAttribute(attr)) calEl.setAttribute(attr, root.getAttribute(attr));
      });
      if (!calEl.hasAttribute('data-locale')) calEl.setAttribute('data-locale', locale);
      popup.appendChild(calEl);
      root.appendChild(popup);
      UIKit.mount(calEl);
      var calApi = UIKit.get(calEl, 'calendar');

      var open = false;
      var hideTimer = 0;
      var lastValue = calApi ? calApi.value : '';
      var home = popup.parentNode;

      function values() { return calApi ? calApi.values : []; }
      function syncDisplay() {
        var vals = values();
        var text = '';
        if (vals.length === 2) text = formatIso(vals[0], locale) + ' — ' + formatIso(vals[1], locale);
        else if (vals.length === 1) text = formatIso(vals[0], locale) + (range ? ' — …' : '');
        input.value = text;
        if (text) input.title = text; else input.removeAttribute('title');
        if (clearBtn) clearBtn.hidden = vals.length === 0;
        if (valueInput) valueInput.value = vals.join(',');
        root.setAttribute('data-value', vals.join(','));
      }
      function emitChange(source) {
        var vals = values();
        var value = vals.join(',');
        if (value === lastValue) return;
        lastValue = value;
        ctx.emit('change', { value: value, values: vals, formatted: input.value, source: source || 'select' });
      }
      function mirrorScope() {
        ['data-ui-theme', 'data-ui-accent'].forEach(function (attr) {
          var holder = root.closest('[' + attr + ']');
          if (holder) popup.setAttribute(attr, holder.getAttribute(attr));
          else popup.removeAttribute(attr);
        });
      }
      function place() {
        if (!open) return;
        UIKit.overlays.place(popup, control, { side: 'bottom', align: 'start', gap: 6 });
      }
      function focusCalendar() {
        if (!calApi) return;
        var day = popup.querySelector('.ui-calendar__day[tabindex="0"]');
        if (day) {
          try { day.focus({ preventScroll: true }); } catch (e) { try { day.focus(); } catch (e2) { /* noop */ } }
        }
      }
      function openFn(reason) {
        if (open || disabled || !calApi) return;
        clearTimeout(hideTimer);
        open = true;
        root.setAttribute('data-open', 'true');
        input.setAttribute('aria-expanded', 'true');
        toggleBtn.setAttribute('aria-expanded', 'true');
        mirrorScope();
        if (popup.parentNode !== document.body) document.body.appendChild(popup);
        popup.hidden = false;
        popup.setAttribute('data-open', 'false');
        place();
        ctx.raf(function () { if (open) { popup.setAttribute('data-open', 'true'); place(); } });
        focusCalendar();
        ctx.emit('open', { reason: reason || 'api' });
      }
      function closeFn(reason, restoreFocus) {
        if (!open) return;
        open = false;
        root.removeAttribute('data-open');
        input.setAttribute('aria-expanded', 'false');
        toggleBtn.setAttribute('aria-expanded', 'false');
        popup.setAttribute('data-open', 'false');
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () {
          hideTimer = 0;
          if (open) return;
          popup.hidden = true;
          if (home && popup.parentNode === document.body) home.appendChild(popup);
        }, UIKit.motion.reduced ? 0 : 180);
        if (restoreFocus) { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }
        ctx.emit('close', { reason: reason || 'api' });
      }
      function clearValue(source, opts) {
        opts = opts || {};
        if (!calApi) return;
        calApi.clear({ silent: true });
        syncDisplay();
        if (!opts.silent) emitChange(source || 'clear');
      }

      /* ── События календаря ──────────────────────────────────────────── */
      ctx.on(calEl, 'ui:calendar:change', function (e) {
        if (e.target !== calEl) return;
        var vals = (e.detail && e.detail.values) || [];
        syncDisplay();
        emitChange('select');
        if (vals.length === 2 || (!range && vals.length === 1)) closeFn('select', true);
      });

      /* ── События поля ───────────────────────────────────────────────── */
      ctx.on(input, 'click', function () { if (!open) openFn('input'); });
      ctx.on(input, 'keydown', function (e) {
        if (open) return;
        if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openFn('keyboard');
        }
      });
      ctx.on(toggleBtn, 'pointerdown', function (e) { e.preventDefault(); });
      ctx.on(toggleBtn, 'click', function (e) {
        e.preventDefault();
        if (disabled) return;
        if (open) closeFn('toggle', true);
        else openFn('toggle');
      });
      if (clearBtn) {
        ctx.on(clearBtn, 'pointerdown', function (e) { e.preventDefault(); });
        ctx.on(clearBtn, 'click', function (e) {
          e.preventDefault();
          if (disabled) return;
          if (open) closeFn('clear', true);
          clearValue('clear', {});
          try { input.focus({ preventScroll: true }); } catch (err) { input.focus(); }
        });
      }
      function onFocusOut(e) {
        if (!open) return;
        var to = e.relatedTarget;
        /* relatedTarget=null бывает при перерисовке сетки календаря (фокус вернётся в попап) —
           не закрываем; клик вне и Esc обрабатываются отдельно */
        if (!to) return;
        if (root.contains(to) || popup.contains(to)) return;
        closeFn('blur', false);
      }
      ctx.on(root, 'focusout', onFocusOut);
      ctx.on(popup, 'focusout', onFocusOut);
      ctx.on(document, 'pointerdown', function (e) {
        if (!open) return;
        if (root.contains(e.target) || popup.contains(e.target)) return;
        closeFn('outside', false);
      }, true);
      ctx.on(document, 'keydown', function (e) {
        if (!open || e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        closeFn('escape', true);
      }, true);
      ctx.on(window, 'resize', function () { if (open) place(); });
      ctx.on(window, 'scroll', function () { if (open) place(); }, true);

      ctx.own(function () {
        clearTimeout(hideTimer);
        if (popup.parentNode) popup.remove();
        if (madeToggle) toggleBtn.remove();
        if (madeClear && clearBtn) clearBtn.remove();
        if (madeValueInput && valueInput) valueInput.remove();
        input.removeAttribute('readonly');
        input.removeAttribute('aria-haspopup');
        input.removeAttribute('aria-expanded');
      });

      syncDisplay();

      return {
        get value() { return values().join(','); },
        get values() { return values(); },
        open: function () { openFn('api'); },
        close: function () { closeFn('api', false); },
        toggle: function () { if (open) closeFn('toggle', false); else openFn('toggle'); },
        set: function (v, opts) {
          opts = opts || {};
          if (!calApi) return;
          calApi.set(v, { silent: true });
          syncDisplay();
          if (!opts.silent) emitChange('api');
        },
        clear: function (opts) { clearValue('api', opts || {}); },
        refresh: function () { if (calApi) { calApi.refresh(); syncDisplay(); } }
      };
    }
  });
})();
