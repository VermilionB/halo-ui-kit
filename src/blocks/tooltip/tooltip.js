/* ui-kit · Tooltip (JS) — всплывающая подсказка на триггере [data-ui-tooltip].
   Атрибуты: data-ui-tooltip (текст; псевдоним data-tooltip), data-tooltip-side (top|bottom|left|right, по умолчанию top),
             data-tooltip-delay (ms при наведении; при фокусе с клавиатуры — сразу).
   Слой .ui-tooltip (role="tooltip", динамический id + aria-describedby на триггере) живёт в body.
   События: ui:tooltip:show {}, ui:tooltip:hide {}. API: UIKit.get(el, 'tooltip') → { show(), hide(), isOpen }. */
(function () {
  'use strict';

  UIKit.define('tooltip', {
    selector: '[data-ui-tooltip]',
    create: function (root, ctx) {
      var text = root.getAttribute('data-ui-tooltip') || root.getAttribute('data-tooltip') || '';
      if (!text) return {};
      var side = root.getAttribute('data-tooltip-side') || 'top';
      var delay = parseFloat(root.getAttribute('data-tooltip-delay') || '260');
      if (isNaN(delay) || delay < 0) delay = 260;

      var tip = document.createElement('div');
      tip.className = 'ui-tooltip';
      tip.setAttribute('role', 'tooltip');
      tip.setAttribute('data-side', side);
      tip.setAttribute('data-open', 'false');
      tip.hidden = true;
      tip.textContent = text;
      tip.setAttribute('id', ctx.uid('tip'));
      document.body.appendChild(tip);
      var tipId = tip.getAttribute('id');
      var prevDescribed = root.getAttribute('aria-describedby') || '';
      root.setAttribute('aria-describedby', (prevDescribed ? prevDescribed + ' ' : '') + tipId);

      var open = false, showTimer = 0, hideTimer = 0;

      function place() {
        UIKit.overlays.place(tip, root, { side: side, align: 'center', gap: 8 });
      }
      function showNow() {
        showTimer = 0;
        if (open) return;
        open = true;
        tip.hidden = false;
        place();
        ctx.raf(function () { if (open) tip.setAttribute('data-open', 'true'); });
        ctx.emit('show', {});
      }
      function show(immediate) {
        clearTimeout(hideTimer);
        hideTimer = 0;
        if (open) return;
        if (immediate || UIKit.motion.reduced) { showNow(); return; }
        if (!showTimer) showTimer = setTimeout(showNow, delay);
      }
      function hide() {
        if (showTimer) { clearTimeout(showTimer); showTimer = 0; }
        if (!open) return;
        open = false;
        tip.setAttribute('data-open', 'false');
        hideTimer = setTimeout(function () {
          hideTimer = 0;
          if (!open) tip.hidden = true;
        }, UIKit.motion.reduced ? 0 : 170);
        ctx.emit('hide', {});
      }

      ctx.on(root, 'pointerenter', function (e) { if (e.pointerType !== 'touch') show(false); });
      ctx.on(root, 'pointerleave', hide);
      ctx.on(root, 'pointerdown', hide);
      ctx.on(root, 'focusin', function () { show(true); });
      ctx.on(root, 'focusout', hide);
      ctx.on(document, 'keydown', function (e) { if (e.key === 'Escape' && open) hide(); });
      ctx.on(window, 'scroll', function () { if (open) place(); }, true);
      ctx.on(window, 'resize', function () { if (open) place(); });

      ctx.own(function () {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
        if (prevDescribed) root.setAttribute('aria-describedby', prevDescribed);
        else root.removeAttribute('aria-describedby');
        tip.remove();
      });

      return {
        show: function () { show(true); },
        hide: hide,
        get isOpen() { return open; }
      };
    }
  });
})();
