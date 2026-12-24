/* ui-kit · Accordion (JS) — один или несколько открытых разделов, клавиатура, плавное раскрытие.
   Разметка: <div class="ui-accordion" data-ui-accordion [data-multiple="true"]>
                <div class="ui-accordion__item" [data-open]>
                  <button type="button" class="ui-accordion__trigger">Вопрос</button>
                  <div class="ui-accordion__panel"><div class="ui-accordion__content"><p>Ответ</p></div></div>
                </div>
              </div>
   Клавиатура: ↑/↓ — соседний заголовок, Home/End — первый/последний, Enter/Space — переключить (нативная кнопка).
   Событие: ui:accordion:change { index, open, openIndexes }. API: UIKit.get(el, 'accordion') → { open(i), close(i), toggle(i), openIndexes }. */
(function () {
  'use strict';

  var CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  UIKit.define('accordion', {
    selector: '[data-ui-accordion]',
    create: function (root, ctx) {
      var single = root.getAttribute('data-multiple') !== 'true';
      var items = ctx.$$('.ui-accordion__item');
      var base = ctx.uid('acc');

      items.forEach(function (item, i) {
        var trigger = item.querySelector('.ui-accordion__trigger');
        var panel = item.querySelector('.ui-accordion__panel');
        if (!trigger || !panel) return;
        if (!trigger.getAttribute('id')) trigger.setAttribute('id', base + '-t' + i);
        if (!panel.getAttribute('id')) panel.setAttribute('id', base + '-p' + i);
        trigger.setAttribute('type', 'button');
        trigger.setAttribute('aria-controls', panel.getAttribute('id'));
        panel.setAttribute('role', 'region');
        panel.setAttribute('aria-labelledby', trigger.getAttribute('id'));
        if (!trigger.querySelector('.ui-accordion__icon')) {
          var ic = document.createElement('span');
          ic.className = 'ui-accordion__icon';
          ic.setAttribute('aria-hidden', 'true');
          ic.innerHTML = CHEVRON;
          trigger.appendChild(ic);
        }
        var initial = item.hasAttribute('data-open') || trigger.getAttribute('aria-expanded') === 'true';
        item.classList.toggle('is-open', initial);
        trigger.setAttribute('aria-expanded', String(initial));
      });

      function triggerOf(item) { return item ? item.querySelector('.ui-accordion__trigger') : null; }
      function isOpen(item) { return !!item && item.classList.contains('is-open'); }
      function indexes() {
        var out = [];
        items.forEach(function (it, idx) { if (isOpen(it)) out.push(idx); });
        return out;
      }
      function setOpen(item, shouldOpen, silent) {
        var idx = items.indexOf(item);
        if (idx === -1) return;
        if (shouldOpen && single) {
          items.forEach(function (other) {
            if (other === item || !isOpen(other)) return;
            other.classList.remove('is-open');
            var ot = triggerOf(other);
            if (ot) ot.setAttribute('aria-expanded', 'false');
          });
        }
        item.classList.toggle('is-open', !!shouldOpen);
        var trigger = triggerOf(item);
        if (trigger) trigger.setAttribute('aria-expanded', String(!!shouldOpen));
        if (!silent) ctx.emit('change', { index: idx, open: !!shouldOpen, openIndexes: indexes() });
      }

      ctx.on(root, 'click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('.ui-accordion__trigger') : null;
        if (!t || !root.contains(t)) return;
        var item = t.closest('.ui-accordion__item');
        setOpen(item, !isOpen(item), false);
      });

      ctx.on(root, 'keydown', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('.ui-accordion__trigger') : null;
        if (!t) return;
        var idx = -1;
        items.forEach(function (it, i) { if (it.contains(t)) idx = i; });
        if (idx === -1) return;
        var next = -1;
        if (e.key === 'ArrowDown') next = (idx + 1) % items.length;
        else if (e.key === 'ArrowUp') next = (idx - 1 + items.length) % items.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = items.length - 1;
        else return;
        e.preventDefault();
        var nt = triggerOf(items[next]);
        if (nt) nt.focus();
      });

      /* Включаем transition после первого кадра, чтобы начальное состояние не анимировалось */
      ctx.raf(function () { root.setAttribute('data-ready', ''); });

      return {
        open: function (i) { setOpen(items[i], true, false); },
        close: function (i) { setOpen(items[i], false, false); },
        toggle: function (i) { setOpen(items[i], !isOpen(items[i]), false); },
        refresh: function () { if (single) { var first = -1; items.forEach(function (it, i) { if (isOpen(it)) { if (first === -1) first = i; else setOpen(it, false, true); } }); } },
        get openIndexes() { return indexes(); }
      };
    }
  });
})();
