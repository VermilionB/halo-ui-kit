/* ui-kit · Toggle (JS) — переключает aria-pressed по клику, отдаёт событие и API.
   Разметка: <button type="button" class="ui-toggle" data-ui-toggle aria-pressed="false">…</button>
   Событие: ui:toggle:change { pressed, previous }. API: UIKit.get(el, 'toggle') → { pressed, set(v, { silent }), toggle(), refresh() }. */
(function () {
  'use strict';

  UIKit.define('toggle', {
    selector: '[data-ui-toggle]',
    create: function (root, ctx) {
      if (root.tagName === 'BUTTON' && !root.hasAttribute('type')) root.setAttribute('type', 'button');

      function isDisabled() {
        return !!root.disabled || root.getAttribute('aria-disabled') === 'true';
      }
      function current() {
        return root.getAttribute('aria-pressed') === 'true';
      }
      function set(pressed, silent) {
        var next = !!pressed;
        var prev = current();
        root.setAttribute('aria-pressed', String(next));
        root.classList.toggle('is-pressed', next);
        if (next !== prev && !silent) ctx.emit('change', { pressed: next, previous: prev });
        return next;
      }

      /* Начальное состояние: aria-pressed в разметке — приоритетно; data-pressed — сахар для разметки */
      if (!root.hasAttribute('aria-pressed')) {
        root.setAttribute('aria-pressed', root.getAttribute('data-pressed') === 'false' ? 'false' : (root.hasAttribute('data-pressed') ? 'true' : 'false'));
      }
      root.classList.toggle('is-pressed', current());

      ctx.on(root, 'click', function (e) {
        if (isDisabled()) { e.preventDefault(); return; }
        if (root.tagName === 'A') e.preventDefault();
        set(!current(), false);
      });

      return {
        get pressed() { return current(); },
        set: function (v, opts) { return set(v, !!(opts && opts.silent)); },
        toggle: function () {
          if (isDisabled()) return current();
          return set(!current(), false);
        },
        refresh: function () {
          root.classList.toggle('is-pressed', current());
          return current();
        }
      };
    }
  });
})();
