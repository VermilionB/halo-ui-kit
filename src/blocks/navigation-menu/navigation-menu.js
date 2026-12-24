/* ui-kit · NavigationMenu (JS) — мега-меню: hover/click, задержка закрытия, клавиатура ←/→, ↓, Esc.
   Разметка: <nav class="ui-navigation-menu" data-ui-navigation-menu aria-label="…">
                <ul class="ui-navigation-menu__list">
                  <li class="ui-navigation-menu__item">
                    <button type="button" class="ui-navigation-menu__trigger" data-nav-trigger>Продукт …</button>
                    <div class="ui-navigation-menu__panel" data-nav-panel hidden>…ссылки…</div>
                  </li>
                  <li class="ui-navigation-menu__item"><a class="ui-navigation-menu__trigger" href="#pricing">Тарифы</a></li>
                </ul>
              </nav>
   Наведение открывает панель; уход с пункта/меню закрывает с задержкой data-close-delay (180ms).
   События: ui:navigation-menu:open { index }, ui:navigation-menu:close { reason }.
   API: UIKit.get(el, 'navigation-menu') → { open(i), close(), isOpen, index }. */
(function () {
  'use strict';

  UIKit.define('navigation-menu', {
    selector: '[data-ui-navigation-menu]',
    create: function (root, ctx) {
      var triggers = ctx.$$('.ui-navigation-menu__trigger');
      if (!triggers.length) return {};
      var panels = triggers.map(function (tr) {
        var item = tr.closest('.ui-navigation-menu__item') || tr.parentElement;
        return item ? (item.querySelector('.ui-navigation-menu__panel') || item.querySelector('[data-nav-panel]')) : null;
      });
      var closeDelay = parseFloat(root.getAttribute('data-close-delay') || '180');
      if (!isFinite(closeDelay) || closeDelay < 0) closeDelay = 180;
      var base = ctx.uid('navmenu');
      var openIndex = -1;
      var openedBy = '';
      var hideTimers = [];
      var closeTimer = 0;
      var modalHover = !!window.matchMedia && !window.matchMedia('(max-width: 768px)').matches;

      triggers.forEach(function (tr, i) {
        var panel = panels[i];
        if (!tr.getAttribute('id')) tr.setAttribute('id', base + '-t' + i);
        if (!panel) return;
        if (!panel.getAttribute('id')) panel.setAttribute('id', base + '-p' + i);
        if (tr.tagName === 'BUTTON' && !tr.hasAttribute('type')) tr.setAttribute('type', 'button');
        tr.setAttribute('aria-controls', panel.getAttribute('id'));
        tr.setAttribute('aria-expanded', 'false');
        if (!tr.hasAttribute('aria-haspopup')) tr.setAttribute('aria-haspopup', 'true');
        panel.hidden = true;
        panel.setAttribute('data-open', 'false');
      });

      function triggerOf(i) { return triggers[i] || null; }
      function panelOf(i) { return panels[i] || null; }
      function clearHideTimer(i) {
        if (hideTimers[i]) { clearTimeout(hideTimers[i]); hideTimers[i] = 0; }
      }
      function clearCloseTimer() {
        if (closeTimer) { clearTimeout(closeTimer); closeTimer = 0; }
      }
      function setOpenState(i, on) {
        var tr = triggerOf(i), panel = panelOf(i);
        if (!tr || !panel) return;
        if (on) {
          clearHideTimer(i);
          panel.hidden = false;
          panel.setAttribute('data-open', 'false');
          tr.setAttribute('aria-expanded', 'true');
          tr.setAttribute('data-open', 'true');
          var item = tr.closest('.ui-navigation-menu__item');
          if (item) item.classList.add('is-open');
          ctx.raf(function () { if (openIndex === i && !panel.hidden) panel.setAttribute('data-open', 'true'); });
        } else {
          tr.setAttribute('aria-expanded', 'false');
          tr.removeAttribute('data-open');
          var it = tr.closest('.ui-navigation-menu__item');
          if (it) it.classList.remove('is-open');
          panel.setAttribute('data-open', 'false');
          clearHideTimer(i);
          hideTimers[i] = setTimeout(function () {
            hideTimers[i] = 0;
            if (openIndex !== i) panel.hidden = true;
          }, UIKit.motion.reduced ? 0 : 160);
        }
      }
      function closeFn(reason, restoreFocus) {
        if (openIndex < 0) return;
        var prev = openIndex;
        openIndex = -1;
        openedBy = '';
        clearCloseTimer();
        setOpenState(prev, false);
        root.removeAttribute('data-open');
        if (restoreFocus) {
          var tr = triggerOf(prev);
          if (tr) { try { tr.focus({ preventScroll: true }); } catch (e) { try { tr.focus(); } catch (e2) { /* noop */ } } }
        }
        ctx.emit('close', { reason: reason || 'api' });
      }
      function openFn(i, reason, focusPanel) {
        var tr = triggerOf(i), panel = panelOf(i);
        if (!tr || !panel || tr.disabled) return;
        clearCloseTimer();
        if (openIndex === i) {
          if (focusPanel) focusFirst(i);
          return;
        }
        if (openIndex >= 0) {
          var prev = openIndex;
          setOpenState(prev, false);
          ctx.emit('close', { reason: 'switch' });
        }
        openIndex = i;
        openedBy = reason || 'api';
        root.setAttribute('data-open', 'true');
        setOpenState(i, true);
        if (focusPanel) {
          ctx.raf(function () { if (openIndex === i) focusFirst(i); });
        }
        ctx.emit('open', { index: i, reason: reason || 'api' });
      }
      function focusFirst(i) {
        var panel = panelOf(i);
        if (!panel) return;
        var list = UIKit.overlays.focusables(panel);
        var target = list[0];
        if (!target) target = panel;
        try { target.focus({ preventScroll: true }); } catch (e) { try { target.focus(); } catch (e2) { /* noop */ } }
      }
      function scheduleClose(reason) {
        clearCloseTimer();
        if (openIndex < 0) return;
        closeTimer = setTimeout(function () {
          closeTimer = 0;
          if (openIndex >= 0) closeFn(reason || 'hover', false);
        }, UIKit.motion.reduced ? 0 : closeDelay);
      }

      function moveTrigger(from, dir, openIfOpen) {
        var n = triggers.length;
        var idx = from;
        for (var step = 0; step < n; step++) {
          idx = (idx + dir + n) % n;
          if (!triggers[idx].disabled) break;
        }
        var target = triggers[idx];
        if (!target || target.disabled) return;
        if (openIfOpen && openIndex >= 0) {
          if (panelOf(idx)) openFn(idx, 'keyboard', true);
          else {
            closeFn('keyboard', false);
            try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
          }
        } else {
          try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
        }
      }

      ctx.on(root, 'pointerover', function (e) {
        if (!modalHover) return;
        if (e.pointerType === 'touch') return;
        if (!root.contains(e.target)) return;
        clearCloseTimer();
        var tr = e.target && e.target.closest ? e.target.closest('.ui-navigation-menu__trigger') : null;
        if (!tr) return;
        var idx = triggers.indexOf(tr);
        if (idx === -1 || !panelOf(idx) || tr.disabled) return;
        if (openIndex !== idx) openFn(idx, 'hover', false);
      });
      ctx.on(root, 'pointerout', function (e) {
        if (!modalHover) return;
        if (e.pointerType === 'touch') return;
        var to = e.relatedTarget;
        if (to && root.contains(to)) return;
        scheduleClose('hover');
      });
      ctx.on(root, 'pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        clearCloseTimer();
      });
      ctx.on(root, 'pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        scheduleClose('hover');
      });

      ctx.on(root, 'click', function (e) {
        var tr = e.target && e.target.closest ? e.target.closest('.ui-navigation-menu__trigger') : null;
        if (tr && root.contains(tr)) {
          var idx = triggers.indexOf(tr);
          if (idx === -1 || !panelOf(idx)) return;
          e.preventDefault();
          if (openIndex === idx) {
            /* Меню могло открыться наведением — первый клик оставляет его открытым,
               повторный клик закрывает */
            if (openedBy === 'hover') { openedBy = 'click'; return; }
            closeFn('toggle', true);
          } else openFn(idx, 'click', false);
          return;
        }
        var link = e.target && e.target.closest ? e.target.closest('.ui-navigation-menu__link') : null;
        if (link && root.contains(link) && openIndex >= 0) closeFn('select', false);
      });

      ctx.on(root, 'keydown', function (e) {
        var t = e.target;
        var tr = t && t.closest ? t.closest('.ui-navigation-menu__trigger') : null;
        if (tr && root.contains(tr)) {
          var idx = triggers.indexOf(tr);
          var rtl = getComputedStyle(root).direction === 'rtl';
          if (e.key === 'ArrowRight') { e.preventDefault(); moveTrigger(idx, rtl ? -1 : 1, true); return; }
          if (e.key === 'ArrowLeft') { e.preventDefault(); moveTrigger(idx, rtl ? 1 : -1, true); return; }
          if ((e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') && panelOf(idx)) {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              openFn(idx, 'keyboard', true);
            }
            /* Enter/Space: нативная кнопка вызовет click → click-обработчик откроет/закроет */
            return;
          }
          if (e.key === 'Escape' && openIndex >= 0) { e.preventDefault(); e.stopPropagation(); closeFn('escape', true); return; }
          return;
        }
        var inPanel = t && t.closest ? t.closest('.ui-navigation-menu__panel') : null;
        if (inPanel && root.contains(inPanel)) {
          if (e.key === 'Escape' && openIndex >= 0) {
            e.preventDefault();
            e.stopPropagation();
            closeFn('escape', true);
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            var focusables = UIKit.overlays.focusables(inPanel);
            if (!focusables.length) return;
            var cur = focusables.indexOf(document.activeElement);
            if (cur === -1) return;
            e.preventDefault();
            var next = (cur + (e.key === 'ArrowDown' ? 1 : -1) + focusables.length) % focusables.length;
            try { focusables[next].focus({ preventScroll: true }); } catch (err) { focusables[next].focus(); }
          }
        }
      });

      ctx.on(root, 'focusout', function (e) {
        if (openIndex < 0) return;
        var to = e.relatedTarget;
        if (to && root.contains(to)) return;
        if (!to) return;
        closeFn('blur', false);
      });
      ctx.on(document, 'pointerdown', function (e) {
        if (openIndex < 0) return;
        if (root.contains(e.target)) return;
        closeFn('outside', false);
      }, true);

      ctx.own(function () {
        clearCloseTimer();
        hideTimers.forEach(function (t) { if (t) clearTimeout(t); });
        hideTimers = [];
        if (openIndex >= 0) {
          var prev = openIndex;
          openIndex = -1;
          openedBy = '';
          setOpenState(prev, false);
          root.removeAttribute('data-open');
        }
      });

      return {
        get isOpen() { return openIndex >= 0; },
        get index() { return openIndex; },
        open: function (i) {
          i = parseInt(i, 10);
          if (!isNaN(i) && triggerOf(i) && panelOf(i)) openFn(i, 'api', false);
        },
        close: function () { closeFn('api', false); }
      };
    }
  });
})();
