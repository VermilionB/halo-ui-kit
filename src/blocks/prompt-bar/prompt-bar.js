/* ui-kit · PromptBar + PlanCard (JS) — реальный ввод, симуляция записи голоса, состояния, план.
   Разметка: <form class="ui-prompt" data-ui-prompt-bar novalidate>… (см. showcase/demos/prompt-bar.js)
   Состояния: idle → recording (кнопка с микрофоном; таймер + волна) → idle/sending.
   Отправка: Enter (без Shift) или кнопка. Событие ui:prompt-bar:submit { text, source } (cancelable).
   Если приложение не отменило submit — поле очищается, состояние sending; приложение обязано
   вызвать api.setBusy(false) (или api.setBusy(true/false)) по завершении обработки.
   События: ui:prompt-bar:statechange { state }, ui:prompt-bar:submit, ui:prompt-bar:recordstart,
            ui:prompt-bar:recordend { text, simulated }, ui:prompt-bar:attach {}, ui:prompt-bar:planshow { title },
            ui:prompt-bar:planhide {}.
   API: value, setValue, focus, setBusy(bool), startRecording, stopRecording, showPlan(opts), hidePlan, state. */
(function () {
  'use strict';

  UIKit.locale.define({
    'prompt-bar.recording': 'Идёт запись. Нажмите ещё раз, чтобы завершить.',
    'prompt-bar.recorded': 'Запись завершена.',
    'prompt-bar.recordEmpty': 'Запись завершена — текст не распознан.',
    'prompt-bar.sent': 'Запрос отправлен, ожидайте ответа.'
  });

  var MAX_INPUT_H = 148;

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  UIKit.define('prompt-bar', {
    selector: '[data-ui-prompt-bar]',
    create: function (root, ctx) {
      var input = ctx.$('[data-prompt-input]');
      var micBtn = ctx.$('[data-prompt-action="mic"]');
      var attachBtn = ctx.$('[data-prompt-action="attach"]');
      var wave = ctx.$('[data-prompt-wave]');
      var recTime = ctx.$('[data-prompt-rec-time]');
      var planEl = ctx.$('[data-prompt-plan]');
      var statusEl = ctx.$('[data-prompt-status]');
      var sendBtn = ctx.$('[data-prompt-send]') || ctx.$('button[type="submit"]');
      if (!input) return {};

      /* Полоски волны записи */
      if (wave && !wave.children.length) {
        for (var i = 0; i < 30; i++) {
          var bar = document.createElement('i');
          bar.style.setProperty('--ui-prompt-i', String(i));
          wave.appendChild(bar);
        }
      }

      var state = 'idle';
      var lastSource = null;
      var recStart = 0;
      var timerCancel = null;
      var planTimer = 0;

      function setState(next) {
        if (next === state) return;
        state = next;
        root.setAttribute('data-state', next);
        if (sendBtn) sendBtn.disabled = next === 'sending';
        input.readOnly = next === 'sending';
        if (micBtn) micBtn.setAttribute('aria-pressed', String(next === 'recording'));
        ctx.emit('statechange', { state: next });
      }

      function autoGrow() {
        /* Высоту задаёт только содержимое: переносящийся placeholder (на узких экранах)
           не должен раздувать пустое поле — иначе бар «прыгает» при вводе текста */
        var ph = input.placeholder;
        input.style.height = 'auto';
        if (ph) input.placeholder = '';
        var h = input.scrollHeight;
        if (ph) input.placeholder = ph;
        if (!h) { input.style.height = ''; return; }
        var clamped = Math.min(h, MAX_INPUT_H);
        input.style.height = clamped + 'px';
        input.style.overflowY = h > MAX_INPUT_H ? 'auto' : 'hidden';
      }

      function announce(text) {
        if (statusEl) statusEl.textContent = text;
      }

      /* ── Запись (симуляция) ─────────────────────────────────────────── */
      function tickTimer() {
        var s = Math.max(0, Math.floor((performance.now() - recStart) / 1000));
        var mm = Math.floor(s / 60);
        var ss = s % 60;
        if (recTime) recTime.textContent = mm + ':' + (ss < 10 ? '0' : '') + ss;
      }
      function startRecording() {
        if (state === 'sending' || state === 'recording') return;
        recStart = performance.now();
        lastSource = 'voice';
        setState('recording');
        announce(UIKit.locale.t('prompt-bar.recording'));
        ctx.emit('recordstart', {});
        if (timerCancel) timerCancel();
        tickTimer();
        timerCancel = ctx.ticker.add(tickTimer);
      }
      function stopRecording() {
        if (state !== 'recording') return;
        if (timerCancel) { timerCancel(); timerCancel = null; }
        var transcript = root.getAttribute('data-transcript') || '';
        var fromSample = false;
        if (!input.value.trim() && transcript) {
          input.value = transcript;
          fromSample = true;
          lastSource = 'voice';
          autoGrow();
        }
        setState('idle');
        var text = input.value.trim();
        if (recTime) recTime.textContent = '0:00';
        announce(text ? UIKit.locale.t('prompt-bar.recorded') : UIKit.locale.t('prompt-bar.recordEmpty'));
        ctx.emit('recordend', { text: text, simulated: fromSample });
        input.focus();
        try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) { /* noop */ }
      }

      /* ── Отправка ───────────────────────────────────────────────────── */
      function submit() {
        if (state === 'sending') return;
        if (state === 'recording') stopRecording();
        var text = input.value.trim();
        if (!text) { input.focus(); return; }
        var source = lastSource || 'text';
        var proceed = ctx.emit('submit', { text: text, source: source }, { cancelable: true });
        if (!proceed) return;
        input.value = '';
        lastSource = null;
        input.style.height = '';
        input.style.overflowY = 'hidden';
        setState('sending');
        announce(UIKit.locale.t('prompt-bar.sent'));
      }

      /* ── План (PlanCard) ────────────────────────────────────────────── */
      function showPlan(opts) {
        opts = opts || {};
        if (!planEl) return;
        if (planTimer) { clearTimeout(planTimer); planTimer = 0; }
        if (!planEl.hasAttribute('aria-live')) planEl.setAttribute('aria-live', 'polite');
        var items = Array.isArray(opts.items) ? opts.items : [];
        var html = '';
        var idx = 0;
        if (opts.eyebrow) {
          html += '<div class="ui-plan-card__eyebrow" style="--ui-plan-i:' + idx + '">' + esc(opts.eyebrow) + '</div>';
          idx++;
        }
        if (opts.title) {
          html += '<div class="ui-plan-card__title" style="--ui-plan-i:' + idx + '">' + esc(opts.title) + '</div>';
          idx++;
        }
        html += '<div class="ui-plan-card__list">' + items.map(function (it) {
          it = it || {};
          var row = '<div class="ui-plan-card__row" style="--ui-plan-i:' + idx + '">';
          if (it.meta) row += '<span class="ui-plan-card__meta">' + esc(it.meta) + '</span>';
          row += '<span class="ui-plan-card__text">' + esc(it.text || it.label || '') + '</span>';
          if (it.note) row += '<span class="ui-plan-card__note">' + esc(it.note) + '</span>';
          row += '</div>';
          idx++;
          return row;
        }).join('') + '</div>';
        planEl.innerHTML = html;
        planEl.hidden = false;
        planEl.setAttribute('data-open', 'false');
        void planEl.offsetWidth;
        ctx.raf(function () { planEl.setAttribute('data-open', 'true'); });
        ctx.emit('planshow', { title: opts.title || '' });
      }
      function hidePlan() {
        if (!planEl || planEl.hidden) return;
        planEl.setAttribute('data-open', 'false');
        if (planTimer) clearTimeout(planTimer);
        planTimer = setTimeout(function () {
          planTimer = 0;
          if (planEl.getAttribute('data-open') !== 'true') planEl.hidden = true;
        }, UIKit.motion.reduced ? 0 : 460);
        ctx.emit('planhide', {});
      }

      /* ── Слушатели ──────────────────────────────────────────────────── */
      ctx.on(root, 'submit', function (e) { e.preventDefault(); submit(); });
      ctx.on(input, 'input', function () { lastSource = null; autoGrow(); });
      ctx.on(input, 'keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          submit();
        }
      });
      if (micBtn) ctx.on(micBtn, 'click', function () {
        if (state === 'recording') stopRecording(); else startRecording();
      });
      if (attachBtn) ctx.on(attachBtn, 'click', function () { ctx.emit('attach', {}); });
      if (sendBtn && sendBtn.getAttribute('type') !== 'submit') ctx.on(sendBtn, 'click', function () { submit(); });

      root.setAttribute('data-state', state);
      autoGrow();
      /* Адаптивность: при смене ширины (поворот экрана, ресайз) и после загрузки шрифтов
         пересчитываем высоту — иначе перенесённый текст остаётся обрезанным */
      if (window.ResizeObserver) {
        var lastW = 0;
        var ro = new ResizeObserver(function () {
          var w = input.clientWidth;
          if (Math.abs(w - lastW) < 0.5) return;
          lastW = w;
          autoGrow();
        });
        ro.observe(input);
        ctx.own(function () { ro.disconnect(); });
      } else {
        ctx.on(window, 'resize', autoGrow);
      }
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { if (document.contains(root)) autoGrow(); });
      }

      ctx.own(function () {
        if (timerCancel) timerCancel();
        if (planTimer) clearTimeout(planTimer);
        input.style.height = '';
        input.style.overflowY = '';
        input.readOnly = false;
      });

      return {
        get value() { return input.value; },
        get state() { return state; },
        setValue: function (text) {
          input.value = text === null || text === undefined ? '' : String(text);
          lastSource = null;
          autoGrow();
        },
        focus: function () { input.focus(); },
        setBusy: function (busy) {
          if (busy) {
            if (state === 'recording') stopRecording();
            setState('sending');
          } else if (state === 'sending') {
            setState('idle');
          }
        },
        startRecording: startRecording,
        stopRecording: stopRecording,
        showPlan: showPlan,
        hidePlan: hidePlan
      };
    }
  });
})();
