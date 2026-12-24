/* ui-kit · InputOTP (JS) — одноразовый код: настоящий input поверх ячеек, маска, вставка, события.
   Разметка: <div class="ui-otp" data-ui-input-otp data-length="6" data-mode="numeric" data-name="code">
                <input class="ui-otp__input" data-otp-input name="code" type="text" aria-label="Код подтверждения">
              </div>
   Если input не указан в разметке, JS создаст его (name — из data-name, aria-label — из data-label или UIKit.locale).
   События: ui:input-otp:change { value, complete }, ui:input-otp:complete { value }.
   API: UIKit.get(el, 'input-otp') → { value, set(v, { silent }), clear(opts), focus(), refresh() }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'input-otp.label': 'Код подтверждения'
  });

  UIKit.define('input-otp', {
    selector: '[data-ui-input-otp]',
    create: function (root, ctx) {
      var length = parseInt(root.getAttribute('data-length') || '6', 10);
      if (!isFinite(length) || length < 1) length = 6;
      length = Math.min(12, length);
      var mode = root.getAttribute('data-mode') === 'text' ? 'text' : 'numeric';
      root.setAttribute('data-length', String(length));

      var input = ctx.$('[data-otp-input]') || ctx.$('.ui-otp__input');
      if (!input) {
        input = document.createElement('input');
        input.className = 'ui-otp__input';
        input.setAttribute('data-otp-input', '');
        root.appendChild(input);
      }
      input.setAttribute('type', 'text');
      input.setAttribute('inputmode', mode === 'numeric' ? 'numeric' : 'text');
      input.setAttribute('autocomplete', input.getAttribute('autocomplete') || 'one-time-code');
      input.setAttribute('autocapitalize', mode === 'text' ? 'characters' : 'off');
      input.setAttribute('autocorrect', 'off');
      input.setAttribute('spellcheck', 'false');
      /* Длину ограничивает JS (slice после очистки), а не maxlength: иначе вставка
         форматированного кода «482 916» обрезалась бы браузером до очистки пробелов */
      input.removeAttribute('maxlength');
      if (!input.getAttribute('name') && root.getAttribute('data-name')) input.setAttribute('name', root.getAttribute('data-name'));
      if (!input.hasAttribute('aria-label') && !input.hasAttribute('aria-labelledby')) {
        input.setAttribute('aria-label', root.getAttribute('data-label') || UIKit.locale.t('input-otp.label'));
      }
      if (root.hasAttribute('data-required')) input.required = true;
      if (root.hasAttribute('data-disabled') && root.getAttribute('data-disabled') !== 'false') input.disabled = true;
      if (root.hasAttribute('data-readonly') && root.getAttribute('data-readonly') !== 'false') input.readOnly = true;
      if (root.getAttribute('aria-invalid') === 'true' && !input.hasAttribute('aria-invalid')) input.setAttribute('aria-invalid', 'true');

      function sanitize(raw) {
        var s = String(raw === null || raw === undefined ? '' : raw);
        if (mode === 'numeric') return s.replace(/[^0-9]/g, '');
        return s.replace(/[^0-9a-zA-Z\u0400-\u04FF]/g, '').toUpperCase();
      }

      /* Ячейки */
      var slotsEl = document.createElement('div');
      slotsEl.className = 'ui-otp__slots';
      slotsEl.setAttribute('aria-hidden', 'true');
      var slots = [];
      for (var i = 0; i < length; i++) {
        var slot = document.createElement('span');
        slot.className = 'ui-otp__slot';
        slot.setAttribute('data-slot', String(i));
        slotsEl.appendChild(slot);
        slots.push(slot);
      }
      root.insertBefore(slotsEl, input);

      var initial = sanitize(input.value).slice(0, length);
      input.value = initial;
      var last = initial;

      function updateActive() {
        var active = -1;
        if (document.activeElement === input && !input.disabled) {
          var pos = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
          if (input.value.length >= length) active = length - 1;
          else active = Math.max(0, Math.min(pos, input.value.length, length - 1));
        }
        slots.forEach(function (el, idx) {
          el.textContent = input.value[idx] || '';
          el.classList.toggle('is-filled', idx < input.value.length);
          el.classList.toggle('is-active', idx === active);
        });
        if (active >= 0) root.setAttribute('data-active', String(active));
        else root.removeAttribute('data-active');
      }
      function updateComplete() {
        var complete = input.value.length === length;
        root.setAttribute('data-complete', String(complete));
        return complete;
      }
      function refresh() {
        updateActive();
        updateComplete();
      }
      function commit(next, opts) {
        opts = opts || {};
        var clean = sanitize(next).slice(0, length);
        var prev = last;
        var prevComplete = prev.length === length;
        input.value = clean;
        last = clean;
        refresh();
        if (!opts.silent && clean !== prev) {
          var complete = clean.length === length;
          ctx.emit('change', { value: clean, complete: complete });
          if (complete && !prevComplete) ctx.emit('complete', { value: clean });
        }
      }

      ctx.on(input, 'input', function () { commit(input.value, {}); });
      ctx.on(input, 'focus', refresh);
      ctx.on(input, 'blur', function () { ctx.raf(refresh); });
      ctx.on(input, 'keyup', refresh);
      ctx.on(input, 'click', refresh);
      ctx.on(input, 'select', refresh);

      refresh();

      return {
        get value() { return input.value; },
        set: function (v, opts) { commit(v, opts || {}); },
        clear: function (opts) { commit('', opts || {}); },
        focus: function () { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } },
        refresh: function () {
          if (input.value !== last) commit(input.value, {});
          else refresh();
        }
      };
    }
  });
})();
