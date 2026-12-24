/* ui-kit · Segmented (JS) — жидкий бегунок, клавиатура (radiogroup по WAI-ARIA APG), события.
   Событие: ui:segmented:change { value, index, previous }
   API: UIKit.get(el, 'segmented') → { value, index, set(valueOrIndex), refresh() }
   data-value на корне задаёт начальный выбор по value пункта. Работает без JS (см. CSS). */
(function () {
  'use strict';

  UIKit.define('segmented', {
    selector: '[data-ui-segmented]',
    create: function (root, ctx) {
      var knob = ctx.$('.ui-segmented__knob');
      var knobIn = knob ? knob.querySelector('.ui-segmented__knob-in') : null;
      var items = ctx.$$('.ui-segmented__item');
      if (!items.length) return {};

      root.setAttribute('role', root.getAttribute('role') || 'radiogroup');
      items.forEach(function (it) {
        if (!it.hasAttribute('role')) it.setAttribute('role', 'radio');
      });

      function valueOf(item) {
        return item.getAttribute('data-value') || '';
      }
      function isDisabled(item) { return item.disabled || item.getAttribute('aria-disabled') === 'true'; }

      /* Начальный индекс: data-value на корне → aria-checked="true" → первый доступный */
      var initial = -1;
      var rootValue = root.getAttribute('data-value');
      if (rootValue) {
        items.some(function (it, i) { if (valueOf(it) === rootValue) { initial = i; return true; } return false; });
      }
      if (initial < 0) {
        items.some(function (it, i) { if (it.getAttribute('aria-checked') === 'true') { initial = i; return true; } return false; });
      }
      if (initial < 0 || isDisabled(items[initial])) {
        initial = 0;
        for (var i = 0; i < items.length; i++) { if (!isDisabled(items[i])) { initial = i; break; } }
      }
      var current = initial;
      var pendingInstant = null;

      function clearInstantLater() {
        if (pendingInstant) { pendingInstant(); pendingInstant = null; }
        pendingInstant = UIKit.raf(function () {
          pendingInstant = UIKit.raf(function () {
            pendingInstant = null;
            root.removeAttribute('data-instant');
          });
        });
      }

      function place(index, animate) {
        var item = items[index];
        if (!item || !knob) return;
        if (!animate) root.setAttribute('data-instant', '');
        knob.style.setProperty('--ui-seg-x', item.offsetLeft + 'px');
        knob.style.setProperty('--ui-seg-w', item.offsetWidth + 'px');
        if (!animate) {
          /* принудительный reflow, чтобы transition не поехал от нулевой позиции */
          void knob.offsetWidth;
          clearInstantLater();
        }
      }

      function liquidTokens() {
        var cs = getComputedStyle(root);
        var dur = (cs.getPropertyValue('--ui-dur-liquid') || '').trim();
        var ease = (cs.getPropertyValue('--ui-ease-liquid') || '').trim();
        var ms = /ms$/.test(dur) ? parseFloat(dur) : (/s$/.test(dur) ? parseFloat(dur) * 1000 : 520);
        return { duration: isNaN(ms) ? 520 : ms, easing: ease || 'cubic-bezier(.86,0,.07,1)' };
      }

      function stretch() {
        if (!knobIn || UIKit.motion.reduced) return;
        if (knobIn.__uiAnim) { try { knobIn.__uiAnim.cancel(); } catch (e) { /* noop */ } }
        var t = liquidTokens();
        var anim = knobIn.animate(
          [
            { transform: 'scaleX(1)' },
            { transform: 'scaleX(1.11)', offset: 0.5 },
            { transform: 'scaleX(1)' }
          ],
          { duration: t.duration, easing: t.easing }
        );
        knobIn.__uiAnim = anim;
        anim.onfinish = function () { if (knobIn.__uiAnim === anim) knobIn.__uiAnim = null; };
      }

      function select(index, opts) {
        opts = opts || {};
        index = Math.max(0, Math.min(items.length - 1, index));
        if (isDisabled(items[index])) return;
        var previous = current;
        var changed = index !== current;
        if (changed && !opts.silent) {
          var proceed = ctx.emit('beforechange', { value: valueOf(items[index]), index: index, previous: previous }, { cancelable: true });
          if (!proceed) return;
        }
        current = index;
        items.forEach(function (it, i) {
          var on = i === index;
          it.setAttribute('aria-checked', on ? 'true' : 'false');
          it.setAttribute('tabindex', on ? '0' : '-1');
        });
        place(index, true);
        if (changed) {
          stretch();
          if (opts.focus) items[index].focus();
          if (!opts.silent) {
            ctx.emit('change', { value: valueOf(items[index]), index: index, previous: previous });
          }
        }
      }

      function step(dir) {
        var n = items.length;
        for (var k = 1; k <= n; k++) {
          var i = ((current + dir * k) % n + n) % n;
          if (!isDisabled(items[i])) { select(i, { focus: true }); return; }
        }
      }
      function edge(last) {
        for (var k = 0; k < items.length; k++) {
          var i = last ? items.length - 1 - k : k;
          if (!isDisabled(items[i])) { select(i, { focus: true }); return; }
        }
      }

      items.forEach(function (it, i) {
        ctx.on(it, 'click', function () { select(i); });
        ctx.on(it, 'keydown', function (e) {
          switch (e.key) {
            case 'ArrowRight':
            case 'ArrowDown': e.preventDefault(); step(1); break;
            case 'ArrowLeft':
            case 'ArrowUp': e.preventDefault(); step(-1); break;
            case 'Home': e.preventDefault(); edge(false); break;
            case 'End': e.preventDefault(); edge(true); break;
            default: break;
          }
        });
      });

      /* Начальное состояние (без анимации и без события) */
      items.forEach(function (it, i) {
        it.setAttribute('aria-checked', i === current ? 'true' : 'false');
        it.setAttribute('tabindex', i === current ? '0' : '-1');
      });
      place(current, false);

      /* Перепозиционирование при изменении размеров/шрифтов */
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { place(current, false); });
        ro.observe(root);
        items.forEach(function (it) { ro.observe(it); });
        ctx.own(function () { ro.disconnect(); });
      }
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { if (document.contains(root)) place(current, false); });
      }

      ctx.own(function () {
        if (pendingInstant) { pendingInstant(); pendingInstant = null; }
        root.removeAttribute('data-instant');
        if (!knobIn) return;
        if (knobIn.__uiAnim) { try { knobIn.__uiAnim.cancel(); } catch (e) { /* noop */ } }
        knobIn.__uiAnim = null;
      });

      return {
        get value() { return valueOf(items[current]); },
        get index() { return current; },
        set: function (valueOrIndex) {
          if (typeof valueOrIndex === 'number') { select(valueOrIndex); return; }
          for (var i = 0; i < items.length; i++) {
            if (valueOf(items[i]) === String(valueOrIndex)) { select(i); return; }
          }
        },
        refresh: function () { place(current, false); }
      };
    }
  });
})();
