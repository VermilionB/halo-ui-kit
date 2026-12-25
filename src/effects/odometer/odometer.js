/* ui-kit · Odometer (JS) — механические катушки цифр.
   Атрибуты: data-value (число), data-prefix, data-suffix, data-decimals (0), data-locale (ru-RU),
             data-duration (700ms), data-min-digits (1), data-animate ("true" — въезд от 0 при появлении).
   API: UIKit.get(el, 'odometer') → { value, set(value, { animate, duration, easing }), refresh() }
   Событие: ui:odometer:done { value }. При reduced-motion — мгновенная установка без анимации. */
(function () {
  'use strict';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function digitsOf(n) {
    n = Math.floor(Math.abs(n));
    var d = 0;
    do { d++; n = Math.floor(n / 10); } while (n >= 1);
    return Math.max(1, d);
  }
  function span(cls) {
    var el = document.createElement('span');
    el.className = cls;
    return el;
  }

  UIKit.define('odometer', {
    selector: '[data-ui-odometer]',
    create: function (root, ctx) {
      var opts = {
        prefix: root.getAttribute('data-prefix') || '',
        suffix: root.getAttribute('data-suffix') || '',
        decimals: Math.max(0, parseInt(root.getAttribute('data-decimals') || '0', 10) || 0),
        locale: root.getAttribute('data-locale') || 'ru-RU',
        duration: Math.max(0, parseInt(root.getAttribute('data-duration') || '700', 10) || 700),
        minDigits: Math.max(1, parseInt(root.getAttribute('data-min-digits') || '1', 10) || 1)
      };

      var formatter;
      try {
        formatter = new Intl.NumberFormat(opts.locale, {
          minimumFractionDigits: opts.decimals,
          maximumFractionDigits: opts.decimals
        });
      } catch (e) {
        formatter = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: opts.decimals, maximumFractionDigits: opts.decimals });
      }
      var decimalSep = ',';
      try {
        formatter.formatToParts(1.1).forEach(function (p) { if (p.type === 'decimal') decimalSep = p.value; });
      } catch (e) { /* noop */ }

      /* Разметка: sr-текст + префикс + катушки + дробная часть + суффикс */
      root.textContent = '';
      var sr = span('ui-odometer__sr');
      root.appendChild(sr);
      if (opts.prefix) {
        var pre = span('ui-odometer__affix');
        pre.textContent = opts.prefix;
        pre.setAttribute('aria-hidden', 'true');
        root.appendChild(pre);
      }
      var reels = span('ui-odometer__reels');
      reels.setAttribute('aria-hidden', 'true');
      root.appendChild(reels);
      var pointEl = null, fracEl = null;
      if (opts.decimals > 0) {
        pointEl = span('ui-odometer__point');
        pointEl.textContent = decimalSep;
        pointEl.setAttribute('aria-hidden', 'true');
        fracEl = span('ui-odometer__frac');
        fracEl.setAttribute('aria-hidden', 'true');
        root.appendChild(pointEl);
        root.appendChild(fracEl);
      }
      if (opts.suffix) {
        var post = span('ui-odometer__affix');
        post.textContent = opts.suffix;
        post.setAttribute('aria-hidden', 'true');
        root.appendChild(post);
      }

      /* Катушки по степеням десяти: cols[k], k=0 — единицы (справа) */
      var cols = [];
      function ensureCols(count) {
        while (cols.length < count) {
          var k = cols.length;
          var wrap = span('ui-odometer__col');
          var reel = span('ui-odometer__reel');
          for (var r = 0; r < 2; r++) {
            for (var d = 0; d < 10; d++) {
              var s = document.createElement('span');
              s.textContent = String(d);
              reel.appendChild(s);
            }
          }
          wrap.appendChild(reel);
          reels.insertBefore(wrap, reels.firstChild);
          var sep = null;
          if (k > 0 && k % 3 === 0) {
            sep = document.createElement('i');
            sep.className = 'ui-odometer__sep';
            sep.textContent = '\u2009';
            reels.insertBefore(sep, wrap.nextSibling);
          }
          cols.push({ wrap: wrap, reel: reel, sep: sep, shown: -1, blur: -1 });
        }
      }

      /* Слой выделения/копирования .ui-odometer__sr строится теми же колонками, что и катушки:
         цифра = span шириной 1ch, разделитель групп = .28em — тогда подсветка выделения
         пиксель-в-пиксель совпадает с видимыми цифрами, а копируется форматированная строка. */
      var lastSrKey = '';
      function renderSr(rounded, formatted) {
        var key = opts.prefix + '|' + formatted + '|' + opts.suffix;
        if (key === lastSrKey) return;
        lastSrKey = key;
        sr.textContent = '';
        function add(cls, text) {
          var s = document.createElement('span');
          s.className = cls;
          s.textContent = text;
          sr.appendChild(s);
        }
        if (opts.prefix) add('ui-odometer__sr-affix', opts.prefix);
        var parts = null;
        try { parts = formatter.formatToParts ? formatter.formatToParts(rounded) : null; } catch (e) { parts = null; }
        if (parts) {
          parts.forEach(function (p) {
            if (p.type === 'integer') {
              for (var i = 0; i < p.value.length; i++) add('ui-odometer__sr-col', p.value.charAt(i));
            } else if (p.type === 'group') add('ui-odometer__sr-sep', p.value);
            else if (p.type === 'decimal') add('ui-odometer__sr-point', p.value);
            else if (p.type === 'fraction') add('ui-odometer__sr-frac', p.value);
            else add('ui-odometer__sr-affix', p.value);
          });
        } else {
          for (var i = 0; i < formatted.length; i++) add('ui-odometer__sr-col', formatted.charAt(i));
        }
        if (opts.suffix) add('ui-odometer__sr-affix', opts.suffix);
      }

      /* v — текущее отображаемое значение (может быть дробным во время вращения);
         blurByPower — массив скоростей (цифр/с) по степеням для motion-blur */
      function renderValue(v, speed) {
        v = Math.max(0, v);
        ensureCols(Math.max(opts.minDigits, digitsOf(v)));
        for (var k = 0; k < cols.length; k++) {
          var c = cols[k];
          var pw = Math.pow(10, k);
          var posRaw = k === 0 ? v : Math.floor(v / pw) + clamp((v % pw) - (pw - 1), 0, 1);
          var pos = ((posRaw % 10) + 10) % 10;
          c.reel.style.transform = 'translateY(' + (-pos * 1.1).toFixed(4) + 'em)';

          var show = k === 0 ? 1 : clamp((v - pw * 0.92) / (pw * 0.08), 0, 1);
          if (c.shown !== show) {
            c.shown = show;
            if (k > 0) c.wrap.style.width = show.toFixed(3) + 'ch';
            c.wrap.style.opacity = show <= 0 ? '0' : show < 1 ? show.toFixed(3) : '1';
            if (c.sep) {
              c.sep.style.opacity = show <= 0 ? '0' : show.toFixed(3);
              c.sep.style.width = show <= 0 ? '0' : '';
            }
          }

          var b = 0;
          if (speed) {
            var factor = k === 0 ? 1 : k === 1 ? 0.5 : 0.28;
            b = clamp(speed * 0.0028 * factor, 0, 2.4);
          }
          if (Math.abs(c.blur - b) > 0.03) {
            c.blur = b;
            c.reel.style.filter = b > 0.06 ? 'blur(' + b.toFixed(2) + 'px)' : '';
          }
        }
        var rounded = Math.round(v * 100) / 100;
        var formatted = formatter.format(rounded);
        renderSr(rounded, formatted);
        if (fracEl) {
          var parts = formatted.split(decimalSep);
          fracEl.textContent = parts.length > 1 ? parts[1] : '';
        }
      }

      /* Анимация значения */
      var cancelAnim = null;
      function stopAnim() {
        if (cancelAnim) { cancelAnim(); cancelAnim = null; }
      }
      var current = 0;   /* видимое значение (может быть дробным в середине анимации) */
      var target = 0;    /* логическое (командное) значение: его возвращает API value и от него считают инкременты */

      function set(value, o) {
        o = o || {};
        value = Number(value);
        if (!isFinite(value)) return;
        stopAnim();
        target = value;
        var animate = o.animate !== false && !UIKit.motion.reduced && (o.duration === undefined ? opts.duration : o.duration) > 0;
        var from = current;
        /* Прерывание анимации: едем от текущего видимого положения к точному новому значению;
           повторные set() во время анимации не должны накапливать дробные остатки в target */
        if (!animate || from === value) {
          current = value;
          renderValue(value, 0);
          return;
        }
        var to = value;
        var dur = o.duration === undefined ? opts.duration : o.duration;
        var ease = typeof o.easing === 'function' ? o.easing : UIKit.util.easeOut;
        var t0 = performance.now();
        var prevV = from;
        cancelAnim = ctx.ticker.add(function (dt, ts) {
          var p = clamp((ts - t0) / dur, 0, 1);
          var v = from + (to - from) * ease(p);
          var speed = Math.abs(v - prevV) / Math.max(dt, 1 / 240);
          prevV = v;
          current = v;
          renderValue(v, speed);
          if (p >= 1) {
            stopAnim();
            current = to;
            renderValue(to, 0);
            ctx.emit('done', { value: to });
          }
        });
      }

      /* Начальное значение */
      var raw = root.getAttribute('data-value');
      var initial = raw !== null ? parseFloat(raw) : parseFloat(String(sr.textContent || root.textContent).replace(/[^\d.,-]/g, '').replace(',', '.'));
      if (!isFinite(initial)) initial = 0;
      var animateIn = root.hasAttribute('data-animate') && !UIKit.motion.reduced;
      current = animateIn ? 0 : initial;
      target = initial;
      renderValue(current, 0);

      if (animateIn) {
        var stopVis = UIKit.visible(root, function (visible) {
          if (!visible) return;
          stopVis();
          set(initial);
        }, { threshold: 0.25 });
        ctx.own(stopVis);
      }

      ctx.own(stopAnim);

      return {
        get value() { return target; },
        set: set,
        refresh: function () { renderValue(current, 0); }
      };
    }
  });
})();
