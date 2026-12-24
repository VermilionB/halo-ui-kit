/* ui-kit · Reveal (JS) — вход элементов при появлении в зоне видимости.
   data-reveal-y (px-число или CSS-длина), data-reveal-blur (px), data-reveal-delay (ms),
   data-reveal-once="false" — проигрывать заново при повторном появлении.
   При prefers-reduced-motion ничего не скрывает и не анимирует. */
(function () {
  'use strict';

  function cssLen(value, unit) {
    if (!value) return '';
    value = String(value).trim();
    return /^-?[\d.]+$/.test(value) ? value + unit : value;
  }

  UIKit.define('reveal', {
    selector: '[data-ui-reveal]',
    create: function (root, ctx) {
      if (UIKit.motion.reduced) return {};

      var y = cssLen(root.getAttribute('data-reveal-y'), 'px');
      var blur = cssLen(root.getAttribute('data-reveal-blur'), 'px');
      var delay = cssLen(root.getAttribute('data-reveal-delay') || root.getAttribute('data-delay'), 'ms');
      if (y) root.style.setProperty('--ui-reveal-y', y);
      if (blur) root.style.setProperty('--ui-reveal-blur', blur);
      if (delay) root.style.setProperty('--ui-reveal-delay', delay);

      var once = root.getAttribute('data-reveal-once') !== 'false';
      var done = false;
      var safety = 0;

      function finish() {
        if (safety) { clearTimeout(safety); safety = 0; }
        if (root.getAttribute('data-reveal-state') === 'in') root.setAttribute('data-reveal-state', 'done');
      }

      function play() {
        if (done) return;
        done = true;
        ctx.raf(function () {
          root.setAttribute('data-reveal-state', 'in');
          /* страховка: transitionend может не прийти (display/скрытие/отмена) */
          safety = setTimeout(finish, 1500);
        });
      }

      function hide() {
        if (safety) { clearTimeout(safety); safety = 0; }
        done = false;
        root.setAttribute('data-reveal-state', 'out');
      }

      ctx.on(root, 'transitionend', function (e) {
        if (e.target === root && e.propertyName === 'opacity') finish();
      });

      var stop = UIKit.visible(root, function (visible) {
        if (visible) play();
        else if (!once && root.getAttribute('data-reveal-state') === 'in') hide();
      }, { threshold: 0.12 });
      ctx.own(stop);
      ctx.own(function () { if (safety) clearTimeout(safety); });

      root.setAttribute('data-reveal-state', 'out');
      return {};
    }
  });
})();
