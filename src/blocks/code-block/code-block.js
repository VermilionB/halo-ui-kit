/* ui-kit · CodeBlock (JS) — шапка (язык/заголовок), нумерация строк, копирование с фолбэком, live-статус.
   Разметка: <div class="ui-code" data-ui-code-block data-language="JS" data-title="Подключение">
                <pre><code>…</code></pre>
              </div>
   События: ui:code-block:copy { code }, ui:code-block:error { code, error }.
   API: UIKit.get(el, 'code-block') → { copy() → Promise<boolean>, code }. */
(function () {
  'use strict';

  UIKit.locale.define({
    'code-block.label': 'Код',
    'code-block.copy': 'Копировать',
    'code-block.copied': 'Скопировано',
    'code-block.error': 'Не удалось скопировать',
    'code-block.copyLabel': 'Копировать код в буфер обмена'
  });

  var ICON_COPY = '<svg class="ui-code__icon-copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
  var ICON_CHECK = '<svg class="ui-code__icon-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  UIKit.define('code-block', {
    selector: '[data-ui-code-block]',
    create: function (root, ctx) {
      if (!root.classList.contains('ui-code')) root.classList.add('ui-code');
      var pre = ctx.$('pre');
      var createdPre = false;
      var createdCode = false;
      var code = null;

      if (!pre) {
        pre = document.createElement('pre');
        createdPre = true;
        code = document.createElement('code');
        createdCode = true;
        code.textContent = root.textContent || '';
        pre.appendChild(code);
        root.textContent = '';
        root.appendChild(pre);
      } else {
        code = pre.querySelector('code');
        if (!code) {
          code = document.createElement('code');
          createdCode = true;
          while (pre.firstChild) code.appendChild(pre.firstChild);
          pre.appendChild(code);
        }
      }

      var hadPreClass = pre.classList.contains('ui-code__pre');
      var hadTabindex = pre.hasAttribute('tabindex');
      pre.classList.add('ui-code__pre');
      /* Длинные строки прокручиваются по горизонтали — регион должен быть достижим с клавиатуры */
      if (!hadTabindex) pre.setAttribute('tabindex', '0');
      var langText = root.getAttribute('data-language') || '';
      var titleText = root.getAttribute('data-title') || '';

      /* Нормализация: один ведущий и хвостовые переводы строк не показываем и не копируем */
      var raw = String(code.textContent || '').replace(/^\r?\n/, '').replace(/\r\n/g, '\n').replace(/\n+$/, '');
      if (code.textContent !== raw) code.textContent = raw;

      /* ── Шапка ─────────────────────────────────────────────────────── */
      var head = document.createElement('div');
      head.className = 'ui-code__head';
      var meta = document.createElement('span');
      meta.className = 'ui-code__meta';
      var langEl = document.createElement('span');
      langEl.className = 'ui-code__lang';
      langEl.textContent = langText || (titleText ? '' : UIKit.locale.t('code-block.label'));
      if (!langEl.textContent) langEl.hidden = true;
      meta.appendChild(langEl);
      var titleEl = null;
      if (titleText) {
        titleEl = document.createElement('span');
        titleEl.className = 'ui-code__title';
        titleEl.textContent = titleText;
        meta.appendChild(titleEl);
      }
      head.appendChild(meta);

      var copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'ui-code__copy';
      copyBtn.setAttribute('data-code-copy', '');
      copyBtn.setAttribute('aria-label', UIKit.locale.t('code-block.copyLabel'));
      copyBtn.innerHTML = ICON_COPY + ICON_CHECK;
      var copyText = document.createElement('span');
      copyText.className = 'ui-code__copy-text';
      copyText.setAttribute('data-code-copy-text', '');
      copyText.textContent = UIKit.locale.t('code-block.copy');
      copyBtn.appendChild(copyText);
      head.appendChild(copyBtn);
      root.insertBefore(head, root.firstChild);

      /* ── Тело: жёлоб нумерации + pre ──────────────────────────────── */
      var body = document.createElement('div');
      body.className = 'ui-code__body';
      pre.parentNode.insertBefore(body, pre);
      var gutter = document.createElement('span');
      gutter.className = 'ui-code__gutter';
      gutter.setAttribute('aria-hidden', 'true');
      var showNumbers = root.getAttribute('data-line-numbers') !== 'false';
      var lines = raw.split('\n');
      var numbers = [];
      for (var i = 0; i < lines.length; i++) numbers.push(String(i + 1));
      gutter.textContent = numbers.join('\n');
      gutter.hidden = !showNumbers;
      body.appendChild(gutter);
      body.appendChild(pre);

      /* ── Live-статус ──────────────────────────────────────────────── */
      var statusEl = document.createElement('span');
      statusEl.className = 'ui-code__status ui-sr-only';
      statusEl.setAttribute('role', 'status');
      statusEl.setAttribute('aria-live', 'polite');
      root.appendChild(statusEl);

      var hadRole = root.hasAttribute('role');
      var hadAriaLabel = root.hasAttribute('aria-label');
      if (!hadRole) root.setAttribute('role', 'group');
      if (!hadAriaLabel) root.setAttribute('aria-label', titleText || langText || UIKit.locale.t('code-block.label'));

      var resetTimer = 0;
      function resetCopied() {
        if (resetTimer) { clearTimeout(resetTimer); resetTimer = 0; }
        copyBtn.setAttribute('data-copied', 'false');
        copyText.textContent = UIKit.locale.t('code-block.copy');
      }
      function markCopied() {
        if (resetTimer) clearTimeout(resetTimer);
        copyBtn.setAttribute('data-copied', 'true');
        copyText.textContent = UIKit.locale.t('code-block.copied');
        statusEl.textContent = UIKit.locale.t('code-block.copied');
        resetTimer = setTimeout(function () {
          resetTimer = 0;
          copyBtn.setAttribute('data-copied', 'false');
          copyText.textContent = UIKit.locale.t('code-block.copy');
          statusEl.textContent = '';
        }, 1800);
      }
      function markError() {
        if (resetTimer) { clearTimeout(resetTimer); resetTimer = 0; }
        copyBtn.setAttribute('data-copied', 'false');
        copyText.textContent = UIKit.locale.t('code-block.copy');
        statusEl.textContent = UIKit.locale.t('code-block.error');
      }
      function fallbackCopy(text) {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.setAttribute('aria-hidden', 'true');
        ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;pointer-events:none;';
        document.body.appendChild(ta);
        var ok = false;
        try {
          ta.select();
          if (ta.setSelectionRange) ta.setSelectionRange(0, text.length);
          ok = document.execCommand('copy');
        } catch (e) { ok = false; }
        if (ta.parentNode) ta.parentNode.removeChild(ta);
        return ok;
      }
      function currentCode() { return String(code.textContent || ''); }
      function copy() {
        var text = currentCode();
        function success() {
          markCopied();
          ctx.emit('copy', { code: text });
          return true;
        }
        function failure(err) {
          markError();
          ctx.emit('error', { code: text, error: err ? String(err) : '' });
          return false;
        }
        var promise = null;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try { promise = navigator.clipboard.writeText(text); } catch (e) { promise = null; }
        }
        if (promise && typeof promise.then === 'function') {
          return promise.then(function () { return success(); }, function (err) {
            return fallbackCopy(text) ? success() : failure(err);
          });
        }
        return Promise.resolve(fallbackCopy(text) ? success() : failure('clipboard-unavailable'));
      }

      ctx.on(copyBtn, 'click', function () { copy(); });

      ctx.own(function () {
        if (resetTimer) clearTimeout(resetTimer);
        if (head.parentNode) head.remove();
        if (statusEl.parentNode) statusEl.remove();
        if (body.parentNode) {
          if (pre.parentNode === body) body.parentNode.insertBefore(pre, body);
          body.remove();
        }
        if (!hadPreClass) pre.classList.remove('ui-code__pre');
        if (!hadTabindex) pre.removeAttribute('tabindex');
        if (createdCode) {
          while (code.firstChild) pre.appendChild(code.firstChild);
          code.remove();
        }
        if (createdPre) pre.remove();
        if (!hadRole) root.removeAttribute('role');
        if (!hadAriaLabel) root.removeAttribute('aria-label');
      });

      return {
        copy: copy,
        get code() { return currentCode(); }
      };
    }
  });
})();
