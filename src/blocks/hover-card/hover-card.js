/* ui-kit · HoverCard (JS) — богатая карточка по наведению/фокусу: портал в body, «мост» до панели, задержки.
   Разметка: <div class="ui-hover-card" data-ui-hover-card data-side="bottom" data-align="start" data-delay="240" data-close-delay="120">
                <a class="ui-hover-card__trigger" href="#" data-hover-card-trigger>@nova</a>
                <div class="ui-hover-card__panel" data-hover-card-panel hidden>…</div>
              </div>
   События: ui:hover-card:open { reason }, ui:hover-card:close { reason }. API: { open(), close(), isOpen }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'hover-card.label': 'Подробнее'
  });

  UIKit.define('hover-card', {
    selector: '[data-ui-hover-card]',
    create: function (root, ctx) {
      var trigger = ctx.$('[data-hover-card-trigger]') || ctx.$('.ui-hover-card__trigger');
      var panel = ctx.$('[data-hover-card-panel]') || ctx.$('.ui-hover-card__panel');
      if (!trigger || !panel) return {};

      var side = root.getAttribute('data-side') || 'bottom';
      var align = root.getAttribute('data-align') || 'start';
      var delay = parseFloat(root.getAttribute('data-delay') || '240');
      if (!isFinite(delay) || delay < 0) delay = 240;
      var closeDelay = parseFloat(root.getAttribute('data-close-delay') || '120');
      if (!isFinite(closeDelay) || closeDelay < 0) closeDelay = 120;

      if (!trigger.classList.contains('ui-hover-card__trigger')) trigger.classList.add('ui-hover-card__trigger');
      if (!panel.classList.contains('ui-hover-card__panel')) panel.classList.add('ui-hover-card__panel');
      if (!panel.getAttribute('id')) panel.setAttribute('id', ctx.uid('hover-card'));
      var panelId = panel.getAttribute('id');
      trigger.setAttribute('aria-controls', panelId);
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-expanded', 'false');
      panel.setAttribute('role', panel.getAttribute('role') || 'dialog');
      if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
      if (!panel.hasAttribute('aria-label') && !panel.hasAttribute('aria-labelledby')) {
        var triggerText = (trigger.textContent || '').replace(/\s+/g, ' ').trim();
        panel.setAttribute('aria-label', triggerText || UIKit.locale.t('hover-card.label'));
      }

      var home = panel.parentNode;
      var open = false;
      var showTimer = 0;
      var hideTimer = 0;
      var suppressFocus = false;

      function mirrorScope() {
        ['data-ui-theme', 'data-ui-accent'].forEach(function (attr) {
          var holder = root.closest('[' + attr + ']');
          if (holder) panel.setAttribute(attr, holder.getAttribute(attr));
          else panel.removeAttribute(attr);
        });
      }
      function place() {
        if (!open) return;
        UIKit.overlays.place(panel, trigger, { side: side, align: align, gap: 8 });
      }
      function openFn(reason) {
        clearTimeout(showTimer); showTimer = 0;
        clearTimeout(hideTimer); hideTimer = 0;
        if (open) return;
        open = true;
        root.setAttribute('data-open', 'true');
        trigger.setAttribute('aria-expanded', 'true');
        mirrorScope();
        if (panel.parentNode !== document.body) document.body.appendChild(panel);
        panel.hidden = false;
        panel.setAttribute('data-open', 'false');
        place();
        ctx.raf(function () { if (open) { panel.setAttribute('data-open', 'true'); place(); } });
        ctx.emit('open', { reason: reason || 'api' });
      }
      function closeFn(reason, restoreFocus) {
        clearTimeout(showTimer); showTimer = 0;
        if (!open) return;
        open = false;
        root.removeAttribute('data-open');
        trigger.setAttribute('aria-expanded', 'false');
        panel.setAttribute('data-open', 'false');
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () {
          hideTimer = 0;
          if (open) return;
          panel.hidden = true;
          if (home && panel.parentNode === document.body) home.appendChild(panel);
        }, UIKit.motion.reduced ? 0 : 140);
        if (restoreFocus) {
          var alreadyFocused = document.activeElement === trigger;
          if (!alreadyFocused) suppressFocus = true;
          try { trigger.focus({ preventScroll: true }); } catch (e) { try { trigger.focus(); } catch (e2) { /* noop */ } }
          if (!alreadyFocused) ctx.raf(function () { suppressFocus = false; });
        }
        ctx.emit('close', { reason: reason || 'api' });
      }
      function scheduleOpen(reason) {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
        hideTimer = 0;
        if (open) return;
        if (UIKit.motion.reduced || delay === 0) { openFn(reason); return; }
        showTimer = setTimeout(function () { showTimer = 0; openFn(reason); }, delay);
      }
      function scheduleClose(reason) {
        clearTimeout(showTimer); showTimer = 0;
        if (!open) return;
        clearTimeout(hideTimer);
        hideTimer = setTimeout(function () { hideTimer = 0; if (open) closeFn(reason, false); }, UIKit.motion.reduced ? 0 : closeDelay);
      }
      function cancelScheduledClose() {
        clearTimeout(hideTimer); hideTimer = 0;
      }

      /* Триггер: наведение и фокус */
      ctx.on(trigger, 'pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        scheduleOpen('hover');
      });
      ctx.on(trigger, 'pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        scheduleClose('hover');
      });
      ctx.on(trigger, 'focusin', function () {
        if (suppressFocus) { suppressFocus = false; return; }
        cancelScheduledClose(); clearTimeout(showTimer); showTimer = 0; openFn('focus');
      });
      ctx.on(trigger, 'focusout', function (e) {
        var to = e.relatedTarget;
        if (to && (trigger.contains(to) || panel.contains(to))) return;
        scheduleClose('focus');
      });
      /* Tab с триггера при открытой карточке ведёт в первый интерактивный элемент панели */
      ctx.on(trigger, 'keydown', function (e) {
        if (!open || e.key !== 'Tab' || e.shiftKey) return;
        var f = UIKit.overlays.focusables(panel);
        if (!f.length) return;
        e.preventDefault();
        cancelScheduledClose();
        try { f[0].focus({ preventScroll: true }); } catch (err) { f[0].focus(); }
      });

      /* Панель: «мост» для курсора и фокуса */
      ctx.on(panel, 'pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        cancelScheduledClose();
      });
      ctx.on(panel, 'pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        scheduleClose('hover');
      });
      ctx.on(panel, 'focusin', function () { cancelScheduledClose(); });
      ctx.on(panel, 'focusout', function (e) {
        var to = e.relatedTarget;
        if (to && (trigger.contains(to) || panel.contains(to))) return;
        scheduleClose('focus');
      });

      ctx.on(document, 'pointerdown', function (e) {
        if (!open) return;
        if (root.contains(e.target) || panel.contains(e.target)) return;
        closeFn('outside', false);
      }, true);
      ctx.on(document, 'keydown', function (e) {
        if (!open || e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        closeFn('escape', true);
      }, true);
      ctx.on(window, 'resize', function () { if (open) place(); });
      ctx.on(window, 'scroll', function (e) {
        if (!open) return;
        if (e.target && e.target !== document && panel.contains(e.target)) return;
        place();
      }, true);

      ctx.own(function () {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
        if (open) {
          open = false;
          root.removeAttribute('data-open');
          trigger.setAttribute('aria-expanded', 'false');
        }
        if (home && panel.parentNode === document.body) home.appendChild(panel);
        panel.hidden = true;
      });

      return {
        open: function () { openFn('api'); },
        close: function () { closeFn('api', false); },
        get isOpen() { return open; }
      };
    }
  });
})();
