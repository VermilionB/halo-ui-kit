/* ui-kit · MessageScroller (JS) — автопрокрутка ленты сообщений к низу, кнопка «К новым сообщениям».
   Разметка: <div class="ui-message-scroller" data-ui-message-scroller style="--ui-scroller-h: 440px">
                <div class="ui-message-scroller__viewport" data-scroller-viewport>
                  <div class="ui-message-scroller__content" data-scroller-content role="log" aria-live="polite">…</div>
                </div>
              </div>
   События/API/атрибуты — см. message-scroller.css. */
(function () {
  'use strict';

  UIKit.locale.define({
    'message-scroller.label': 'Лента сообщений',
    'message-scroller.jump': 'К новым сообщениям'
  });

  var JUMP_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="M6 13l6 6 6-6"/></svg>';

  UIKit.define('message-scroller', {
    selector: '[data-ui-message-scroller]',
    create: function (root, ctx) {
      if (!root.classList.contains('ui-message-scroller')) root.classList.add('ui-message-scroller');
      var viewport = ctx.$('[data-scroller-viewport]') || ctx.$('.ui-message-scroller__viewport');
      var content = ctx.$('[data-scroller-content]') || ctx.$('.ui-message-scroller__content');

      /* Если разметка упрощённая — создаём viewport/content и переносим содержимое */
      if (!viewport) {
        viewport = document.createElement('div');
        viewport.className = 'ui-message-scroller__viewport';
        viewport.setAttribute('data-scroller-viewport', '');
        if (!content) {
          content = document.createElement('div');
          content.className = 'ui-message-scroller__content';
          content.setAttribute('data-scroller-content', '');
          while (root.firstChild) content.appendChild(root.firstChild);
          viewport.appendChild(content);
        } else {
          content.parentNode.insertBefore(viewport, content);
          viewport.appendChild(content);
        }
        root.appendChild(viewport);
      } else if (!content) {
        content = ctx.$('[data-scroller-content]') || ctx.$('.ui-message-scroller__content');
        if (!content) {
          content = document.createElement('div');
          content.className = 'ui-message-scroller__content';
          content.setAttribute('data-scroller-content', '');
          while (viewport.firstChild) content.appendChild(viewport.firstChild);
          viewport.appendChild(content);
        }
      }

      var threshold = Math.max(0, parseInt(root.getAttribute('data-threshold') || '48', 10) || 48);
      var atBottom = true;
      var following = root.getAttribute('data-start') !== 'top';
      var rafScheduled = false;
      var scrollRaf = false;
      var smoothPending = false;

      /* Доступность: viewport фокусируем для клавиатурной прокрутки, content — live-лог */
      if (!viewport.hasAttribute('tabindex')) viewport.setAttribute('tabindex', '0');
      if (!content.hasAttribute('role')) content.setAttribute('role', 'log');
      if (!content.hasAttribute('aria-live')) content.setAttribute('aria-live', 'polite');
      if (!content.hasAttribute('aria-relevant')) content.setAttribute('aria-relevant', 'additions text');
      if (!viewport.getAttribute('aria-label') && !content.getAttribute('aria-label')) {
        content.setAttribute('aria-label', UIKit.locale.t('message-scroller.label'));
      }

      /* Кнопка «К новым сообщениям» */
      var jump = ctx.$('[data-scroller-jump]');
      if (!jump) {
        jump = document.createElement('button');
        jump.type = 'button';
        jump.className = 'ui-message-scroller__jump';
        jump.setAttribute('data-scroller-jump', '');
        jump.innerHTML = JUMP_ICON;
        var jumpLabel = document.createElement('span');
        jumpLabel.setAttribute('data-scroller-jump-label', '');
        jump.appendChild(jumpLabel);
        root.appendChild(jump);
      }
      var jumpLabelEl = jump.querySelector('[data-scroller-jump-label]') || jump;
      jumpLabelEl.textContent = root.getAttribute('data-jump-label') || UIKit.locale.t('message-scroller.jump');
      jump.setAttribute('aria-label', jumpLabelEl.textContent);
      jump.hidden = true;

      function distance() {
        return viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
      }
      function computeAtBottom() {
        return distance() <= threshold + 1;
      }
      function syncUI(emit) {
        var next = computeAtBottom();
        var changed = next !== atBottom;
        atBottom = next;
        root.setAttribute('data-at-bottom', String(atBottom));
        root.classList.toggle('is-following', following);
        jump.hidden = atBottom;
        if (atBottom) jump.setAttribute('data-has-new', 'false');
        if (changed && emit !== false) ctx.emit('atbottom', { atBottom: atBottom });
      }
      function pinBottom() {
        viewport.scrollTop = viewport.scrollHeight;
        syncUI(true);
      }
      function scheduleFollow() {
        if (rafScheduled) return;
        rafScheduled = true;
        ctx.raf(function () {
          rafScheduled = false;
          if (following) pinBottom();
          else syncUI(true);
        });
      }

      function scrollToBottom(opts) {
        opts = opts || {};
        following = true;
        var smooth = opts.smooth === true && !ctx.reduced();
        jump.setAttribute('data-has-new', 'false');
        if (!smooth) {
          pinBottom();
          return;
        }
        var top = viewport.scrollHeight;
        if (typeof viewport.scrollTo === 'function') {
          viewport.scrollTo({ top: top, behavior: 'smooth' });
        } else {
          viewport.scrollTop = top;
        }
        smoothPending = true;
        atBottom = true;
        root.setAttribute('data-at-bottom', 'true');
        jump.hidden = true;
        root.classList.add('is-following');
        ctx.emit('atbottom', { atBottom: true });
        if (ctx.reduced()) {
          /* без анимации scrollTo мгновенный — сбрасываем флаг сразу */
          ctx.raf(function () { if (computeAtBottom()) smoothPending = false; });
        }
      }
      function scrollTo(target, opts) {
        opts = opts || {};
        var smooth = opts.smooth !== false && !ctx.reduced();
        var top = null;
        if (typeof target === 'number') {
          top = target;
        } else {
          var node = target;
          if (typeof target === 'string') node = content.querySelector(target) || ctx.$(target);
          if (node && node.getBoundingClientRect) {
            top = node.getBoundingClientRect().top - viewport.getBoundingClientRect().top + viewport.scrollTop;
          }
        }
        if (top === null || isNaN(top)) return;
        var behavior = smooth ? 'smooth' : 'auto';
        if (typeof viewport.scrollTo === 'function') viewport.scrollTo({ top: top, behavior: behavior });
        else viewport.scrollTop = top;
        if (!smooth) {
          following = computeAtBottom();
          syncUI(true);
        } else {
          following = false;
          syncUI(true);
        }
      }

      ctx.on(viewport, 'scroll', function () {
        if (scrollRaf) return;
        scrollRaf = true;
        ctx.raf(function () {
          scrollRaf = false;
          var next = computeAtBottom();
          if (smoothPending) {
            if (next) { smoothPending = false; following = true; syncUI(true); }
            return;
          }
          following = next;
          if (!atBottom) jump.setAttribute('data-has-new', 'false');
          syncUI(true);
        });
      }, { passive: true });

      ctx.on(jump, 'click', function () {
        jump.setAttribute('data-has-new', 'false');
        scrollToBottom({ smooth: true });
        try { viewport.focus({ preventScroll: true }); } catch (e) { /* noop */ }
      });

      /* Новые узлы и стриминг текста: следим, если пользователь внизу */
      var mo = new MutationObserver(function () {
        if (following) {
          scheduleFollow();
        } else {
          if (distance() > threshold) jump.setAttribute('data-has-new', 'true');
          syncUI(true);
        }
      });
      mo.observe(content, { childList: true, subtree: true, characterData: true });
      ctx.own(function () { mo.disconnect(); });

      /* Изменение размеров контейнера/контента */
      var ro = null;
      if (window.ResizeObserver) {
        ro = new ResizeObserver(function () {
          if (following) {
            viewport.scrollTop = viewport.scrollHeight;
          }
          syncUI(true);
        });
        ro.observe(viewport);
        ro.observe(content);
        ctx.own(function () { ro.disconnect(); });
      }

      function refresh() {
        if (following) pinBottom();
        else syncUI(true);
      }

      /* Стартовое состояние */
      if (following) pinBottom();
      else {
        viewport.scrollTop = 0;
        syncUI(true);
      }

      ctx.own(function () {
        if (jump && jump.parentNode === root) jump.remove();
        root.removeAttribute('data-at-bottom');
        root.classList.remove('is-following');
      });

      return {
        scrollToBottom: scrollToBottom,
        scrollTo: scrollTo,
        refresh: refresh,
        get isAtBottom() { return computeAtBottom(); },
        get following() { return following; }
      };
    }
  });
})();
