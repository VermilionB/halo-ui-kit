/* ui-kit · Collapsible (JS) — одна раскрывающаяся секция с плавной высотой.
   Разметка: <div class="ui-collapsible" data-ui-collapsible [data-open]>
                <button type="button" class="ui-collapsible__trigger">Заголовок</button>
                <div class="ui-collapsible__panel"><div class="ui-collapsible__content">…</div></div>
              </div>
   JS: type="button", id, aria-controls/expanded, role="region", inert закрытой панели, шеврон.
   Событие: ui:collapsible:change { open }. API: UIKit.get(el, 'collapsible') → { open(), close(), toggle(), isOpen, refresh() }. */
(function () {
  'use strict';

  var CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  UIKit.define('collapsible', {
    selector: '[data-ui-collapsible]',
    create: function (root, ctx) {
      var trigger = ctx.$('.ui-collapsible__trigger') || ctx.$('[data-collapsible-trigger]');
      var panel = ctx.$('.ui-collapsible__panel') || ctx.$('[data-collapsible-panel]');
      if (!trigger || !panel) return {};

      var base = ctx.uid('collapsible');
      if (!trigger.getAttribute('id')) trigger.setAttribute('id', base + '-t');
      if (!panel.getAttribute('id')) panel.setAttribute('id', base + '-p');
      trigger.setAttribute('type', 'button');
      trigger.setAttribute('aria-controls', panel.getAttribute('id'));
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-labelledby', trigger.getAttribute('id'));
      if (root.hasAttribute('data-disabled')) trigger.disabled = true;
      if (!trigger.querySelector('.ui-collapsible__icon')) {
        var ic = document.createElement('span');
        ic.className = 'ui-collapsible__icon';
        ic.setAttribute('aria-hidden', 'true');
        ic.innerHTML = CHEVRON;
        trigger.appendChild(ic);
      }

      function isOpen() { return root.classList.contains('is-open'); }
      function apply(open, silent) {
        var next = !!open;
        var prev = isOpen();
        root.classList.toggle('is-open', next);
        trigger.setAttribute('aria-expanded', String(next));
        if (next) panel.removeAttribute('inert');
        else panel.setAttribute('inert', '');
        if (next !== prev && !silent) ctx.emit('change', { open: next });
      }

      var initial = root.hasAttribute('data-open') || trigger.getAttribute('aria-expanded') === 'true';
      apply(initial, true);

      ctx.on(trigger, 'click', function () {
        if (trigger.disabled) return;
        apply(!isOpen(), false);
      });

      ctx.raf(function () { root.setAttribute('data-ready', ''); });

      return {
        get isOpen() { return isOpen(); },
        open: function () { apply(true, false); },
        close: function () {
          var hadFocus = panel.contains(document.activeElement);
          apply(false, false);
          if (hadFocus) { try { trigger.focus({ preventScroll: true }); } catch (e) { trigger.focus(); } }
        },
        toggle: function () { apply(!isOpen(), false); },
        refresh: function () { apply(isOpen(), true); }
      };
    }
  });
})();
