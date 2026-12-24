/* ui-kit · Textarea (JS-улучшение) — авто-рост высоты по содержимому.
   <textarea class="ui-textarea" data-ui-textarea rows="2"></textarea>
   data-auto-grow="false" — отключить. Без JS поле работает как обычная textarea. */
(function () {
  'use strict';

  UIKit.define('textarea', {
    selector: '[data-ui-textarea]',
    create: function (root, ctx) {
      if (root.tagName !== 'TEXTAREA') return {};
      var auto = root.getAttribute('data-auto-grow') !== 'false';

      function resize() {
        if (!auto) return;
        root.style.height = 'auto';
        var h = root.scrollHeight;
        /* если элемент скрыт (display:none), не схлопываем его в 0 */
        root.style.height = h > 0 ? h + 'px' : '';
      }

      ctx.on(root, 'input', resize);
      ctx.on(window, 'resize', resize);
      ctx.own(function () { root.style.height = ''; });

      resize();
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { if (document.contains(root)) resize(); });
      }

      return { resize: resize };
    }
  });
})();
