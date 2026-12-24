/* ui-kit · Confirm (JS) — диалог подтверждения поверх Modal.
   API: UIKit.confirm({ title, text, confirmLabel, cancelLabel, tone: 'danger' | 'primary' }) → Promise<boolean>
   Декларативный триггер: <button data-ui-confirm data-confirm-title="Удалить маршрут?" data-confirm-text="…"
     data-confirm-ok="Удалить" data-confirm-cancel="Отмена" data-confirm-tone="danger">Удалить</button>
   События на триггере: ui:confirm:accept {}, ui:confirm:cancel {}.
   Фокус по умолчанию — на «Отмене» (безопасное действие); Escape/backdrop = отмена. */
(function () {
  'use strict';

  var seq = 0;

  UIKit.locale.define({
    'confirm.label': 'Подтверждение',
    'confirm.title': 'Подтвердить действие?',
    'confirm.ok': 'Подтвердить',
    'confirm.cancel': 'Отмена'
  });

  function confirmDialog(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var n = ++seq;
      var wrap = document.createElement('div');
      wrap.className = 'ui-modal ui-confirm';
      wrap.setAttribute('data-ui-modal', '');
      wrap.setAttribute('data-size', 'sm');
      wrap.hidden = true;
      wrap.innerHTML =
        '<div class="ui-modal__backdrop" aria-hidden="true"></div>' +
        '<div class="ui-modal__panel" role="alertdialog" aria-modal="true" tabindex="-1">' +
          '<div class="ui-modal__head"><div>' +
            '<h2 class="ui-modal__title"></h2>' +
            '<p class="ui-modal__desc"></p>' +
          '</div></div>' +
          '<div class="ui-modal__foot">' +
            '<button type="button" class="ui-btn" data-variant="secondary" data-confirm-cancel></button>' +
            '<button type="button" class="ui-btn" data-confirm-ok></button>' +
          '</div>' +
        '</div>';

      var panel = wrap.querySelector('.ui-modal__panel');
      var titleEl = wrap.querySelector('.ui-modal__title');
      var descEl = wrap.querySelector('.ui-modal__desc');
      var cancelBtn = wrap.querySelector('[data-confirm-cancel]');
      var okBtn = wrap.querySelector('[data-confirm-ok]');

      if (opts.title) {
        titleEl.textContent = opts.title;
        titleEl.setAttribute('id', 'ui-confirm-title-' + n);
        panel.setAttribute('aria-labelledby', titleEl.getAttribute('id'));
      } else {
        titleEl.remove();
      }
      if (opts.text) {
        descEl.textContent = opts.text;
        descEl.setAttribute('id', 'ui-confirm-desc-' + n);
        panel.setAttribute('aria-describedby', descEl.getAttribute('id'));
      } else {
        descEl.remove();
      }
      if (!opts.title && !opts.text) panel.setAttribute('aria-label', opts.confirmLabel || UIKit.locale.t('confirm.label'));

      cancelBtn.textContent = opts.cancelLabel || UIKit.locale.t('confirm.cancel');
      cancelBtn.setAttribute('autofocus', '');
      okBtn.textContent = opts.confirmLabel || UIKit.locale.t('confirm.ok');
      okBtn.setAttribute('data-variant', opts.tone === 'danger' ? 'danger' : 'primary');

      document.body.appendChild(wrap);
      UIKit.mount(wrap);
      var modal = UIKit.get(wrap, 'modal');
      var settled = false;
      function settle(ok) {
        if (settled) return;
        settled = true;
        resolve(ok);
      }
      UIKit.on(okBtn, 'click', function () { settle(true); modal.close('confirm'); });
      UIKit.on(cancelBtn, 'click', function () { settle(false); modal.close('cancel'); });
      UIKit.on(wrap, 'ui:modal:close', function (e) {
        if (e.target !== wrap) return;
        settle(false);
        setTimeout(function () { UIKit.destroy(wrap); wrap.remove(); }, 0);
      });
      modal.open(opts.trigger || document.activeElement);
    });
  }

  UIKit.confirm = confirmDialog;

  UIKit.define('confirm', {
    selector: '[data-ui-confirm]',
    create: function (root, ctx) {
      function ask(extra) {
        var o = Object.assign({
          title: root.getAttribute('data-confirm-title') || UIKit.locale.t('confirm.title'),
          text: root.getAttribute('data-confirm-text') || '',
          confirmLabel: root.getAttribute('data-confirm-ok') || UIKit.locale.t('confirm.ok'),
          cancelLabel: root.getAttribute('data-confirm-cancel') || UIKit.locale.t('confirm.cancel'),
          tone: root.getAttribute('data-confirm-tone') || ''
        }, extra || {});
        return confirmDialog(o).then(function (ok) {
          ctx.emit(ok ? 'accept' : 'cancel', {});
          return ok;
        });
      }
      ctx.on(root, 'click', function (e) {
        if (root.tagName === 'A') e.preventDefault();
        ask({ trigger: root });
      });
      return {
        open: function () { return ask({}); },
        ask: ask
      };
    }
  });
})();
