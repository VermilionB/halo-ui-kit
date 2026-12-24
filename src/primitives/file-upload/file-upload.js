/* ui-kit · FileUpload (JS) — dropzone: выбор файлов, drag-and-drop, валидация, список, удаление.
   Разметка: <div class="ui-upload" data-ui-upload data-title="…" data-hint="…" data-accept=".pdf,.csv,image/*"
                   data-max-size="10" data-max-files="5" data-multiple></div>
   События: ui:file-upload:add { files }, ui:file-upload:reject { name, reason, maxMb?, maxFiles? },
             ui:file-upload:remove { file, name, index }, ui:file-upload:clear {}.
   API: UIKit.get(el, 'file-upload') → { files, add(list), remove(i), clear(), open() }.
   Причины отказа: 'type' | 'size' | 'duplicate' | 'count'. Одиночный режим (без data-multiple): новый файл заменяет старый. */
(function () {
  'use strict';

  UIKit.locale.define({
    'file-upload.title': 'Выберите файл',
    'file-upload.listLabel': 'Выбранные файлы',
    'file-upload.remove': 'Удалить файл {name}',
    'file-upload.added': 'Добавлено файлов: {count}.',
    'file-upload.addedRejected': 'Добавлено файлов: {added}. Отклонено: {rejected}.',
    'file-upload.removed': 'Файл «{name}» удалён.',
    'file-upload.cleared': 'Список файлов очищен.',
    'file-upload.rejectType': 'Файл «{name}»: недопустимый тип.',
    'file-upload.rejectSize': 'Файл «{name}» больше {max} {unit}.',
    'file-upload.rejectDuplicate': 'Файл «{name}» уже добавлен.',
    'file-upload.rejectCount': 'Достигнут лимит файлов: {max}.',
    'file-upload.rejectGeneric': 'Файл «{name}» не добавлен.',
    'file-upload.unitB': 'Б',
    'file-upload.unitKb': 'КБ',
    'file-upload.unitMb': 'МБ'
  });

  var ICON_UPLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>';
  var ICON_FILE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' ' + UIKit.locale.t('file-upload.unitB');
    if (bytes < 1048576) return (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0).replace('.', ',') + ' ' + UIKit.locale.t('file-upload.unitKb');
    return (bytes / 1048576).toFixed(1).replace('.', ',') + ' ' + UIKit.locale.t('file-upload.unitMb');
  }
  function matchesAccept(file, accept) {
    if (!accept) return true;
    var rules = accept.split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
    if (!rules.length) return true;
    var name = String(file.name || '').toLowerCase();
    var type = String(file.type || '').toLowerCase();
    for (var i = 0; i < rules.length; i++) {
      var rule = rules[i];
      if (rule.charAt(0) === '.') { if (name.length >= rule.length && name.slice(-rule.length) === rule) return true; }
      else if (rule.slice(-2) === '/*') { if (type.indexOf(rule.slice(0, -1)) === 0) return true; }
      else if (type === rule) return true;
    }
    return false;
  }

  UIKit.define('file-upload', {
    selector: '[data-ui-upload]',
    create: function (root, ctx) {
      var disabled = root.hasAttribute('data-disabled');
      var files = [];

      /* ── Разметка ───────────────────────────────────────────────────── */
      root.textContent = '';
      var zone = document.createElement('button');
      zone.type = 'button';
      zone.className = 'ui-upload__zone';
      if (disabled) zone.disabled = true;
      var ic = document.createElement('span');
      ic.className = 'ui-upload__icon';
      ic.setAttribute('aria-hidden', 'true');
      ic.innerHTML = ICON_UPLOAD;
      var titleEl = document.createElement('span');
      titleEl.className = 'ui-upload__title';
      titleEl.textContent = root.getAttribute('data-title') || UIKit.locale.t('file-upload.title');
      var hintEl = document.createElement('span');
      hintEl.className = 'ui-upload__hint';
      hintEl.textContent = root.getAttribute('data-hint') || '';
      if (!hintEl.textContent) hintEl.hidden = true;
      zone.appendChild(ic);
      zone.appendChild(titleEl);
      zone.appendChild(hintEl);

      var input = document.createElement('input');
      input.type = 'file';
      input.className = 'ui-upload__input';
      input.tabIndex = -1;
      input.setAttribute('aria-hidden', 'true');
      if (root.hasAttribute('data-multiple')) input.multiple = true;
      if (root.getAttribute('data-accept')) input.accept = root.getAttribute('data-accept');

      var listEl = document.createElement('ul');
      listEl.className = 'ui-upload__list';
      listEl.setAttribute('role', 'list');
      listEl.setAttribute('aria-label', root.getAttribute('data-list-label') || UIKit.locale.t('file-upload.listLabel'));
      listEl.hidden = true;

      var statusEl = document.createElement('p');
      statusEl.className = 'ui-sr-only';
      statusEl.setAttribute('role', 'status');
      statusEl.setAttribute('aria-live', 'polite');

      root.appendChild(zone);
      root.appendChild(input);
      root.appendChild(listEl);
      root.appendChild(statusEl);

      function announce(text) { statusEl.textContent = text; }

      function renderList() {
        listEl.textContent = '';
        listEl.hidden = !files.length;
        files.forEach(function (file, i) {
          var li = document.createElement('li');
          li.className = 'ui-upload__item';
          var fic = document.createElement('span');
          fic.className = 'ui-upload__file-icon';
          fic.setAttribute('aria-hidden', 'true');
          fic.innerHTML = ICON_FILE;
          var meta = document.createElement('div');
          meta.className = 'ui-upload__meta';
          var name = document.createElement('div');
          name.className = 'ui-upload__name';
          name.textContent = file.name;
          name.setAttribute('title', file.name);
          var size = document.createElement('div');
          size.className = 'ui-upload__size';
          size.textContent = fmtSize(file.size);
          meta.appendChild(name);
          meta.appendChild(size);
          var rm = document.createElement('button');
          rm.type = 'button';
          rm.className = 'ui-upload__remove';
          rm.setAttribute('data-file-index', String(i));
          rm.setAttribute('aria-label', UIKit.locale.t('file-upload.remove', { name: file.name }));
          rm.innerHTML = ICON_X;
          li.appendChild(fic);
          li.appendChild(meta);
          li.appendChild(rm);
          listEl.appendChild(li);
        });
      }

      function rejectText(r) {
        if (r.reason === 'type') return UIKit.locale.t('file-upload.rejectType', { name: r.name });
        if (r.reason === 'size') return UIKit.locale.t('file-upload.rejectSize', { name: r.name, max: r.maxMb, unit: UIKit.locale.t('file-upload.unitMb') });
        if (r.reason === 'duplicate') return UIKit.locale.t('file-upload.rejectDuplicate', { name: r.name });
        if (r.reason === 'count') return UIKit.locale.t('file-upload.rejectCount', { max: r.maxFiles });
        return UIKit.locale.t('file-upload.rejectGeneric', { name: r.name });
      }

      function addFiles(list) {
        if (disabled) return [];
        var incoming = Array.prototype.slice.call(list || []);
        if (!incoming.length) return [];
        var accept = root.getAttribute('data-accept') || '';
        var maxMb = parseFloat(root.getAttribute('data-max-size'));
        var maxBytes = isFinite(maxMb) && maxMb > 0 ? maxMb * 1024 * 1024 : 0;
        var multiple = root.hasAttribute('data-multiple');
        var maxFiles = parseInt(root.getAttribute('data-max-files') || '0', 10) || 0;
        var added = [], rejected = [];
        incoming.forEach(function (file) {
          if (matchesAccept(file, accept)) {
            if (maxBytes && file.size > maxBytes) { rejected.push({ name: file.name, reason: 'size', maxMb: maxMb }); return; }
            var dup = files.some(function (f) { return f.name === file.name && f.size === file.size; });
            if (dup) { rejected.push({ name: file.name, reason: 'duplicate' }); return; }
            if (!multiple) {
              files.length = 0;
              added.length = 0;
              files.push(file);
              added.push(file);
              return;
            }
            if (maxFiles && files.length >= maxFiles) { rejected.push({ name: file.name, reason: 'count', maxFiles: maxFiles }); return; }
            files.push(file);
            added.push(file);
          } else {
            rejected.push({ name: file.name, reason: 'type' });
          }
        });
        if (added.length) {
          renderList();
          ctx.emit('add', { files: added.slice() });
        }
        rejected.forEach(function (r) { ctx.emit('reject', r); });
        if (added.length && rejected.length) announce(UIKit.locale.t('file-upload.addedRejected', { added: added.length, rejected: rejected.length }));
        else if (added.length) announce(UIKit.locale.t('file-upload.added', { count: added.length }));
        else if (rejected.length) announce(rejectText(rejected[rejected.length - 1]));
        return added.slice();
      }

      function removeAt(i) {
        var idx = parseInt(i, 10);
        if (isNaN(idx) || idx < 0 || idx >= files.length) return;
        var file = files[idx];
        files.splice(idx, 1);
        renderList();
        ctx.emit('remove', { file: file, name: file.name, index: idx });
        announce(UIKit.locale.t('file-upload.removed', { name: file.name }));
      }
      function clear() {
        if (!files.length) return;
        files.length = 0;
        renderList();
        ctx.emit('clear', {});
        announce(UIKit.locale.t('file-upload.cleared'));
      }
      function openPicker() {
        if (disabled) return;
        try { input.click(); } catch (e) { /* noop */ }
      }

      ctx.on(zone, 'click', openPicker);
      ctx.on(input, 'change', function () {
        if (input.files && input.files.length) addFiles(input.files);
        input.value = '';
      });
      ctx.on(listEl, 'click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.ui-upload__remove') : null;
        if (!btn || !listEl.contains(btn)) return;
        removeAt(btn.getAttribute('data-file-index'));
      });

      /* Drag-and-drop */
      var dragDepth = 0;
      function hasFiles(e) {
        var dt = e.dataTransfer;
        if (!dt) return false;
        var types = dt.types ? Array.prototype.slice.call(dt.types) : [];
        return types.indexOf('Files') !== -1 || (dt.files && dt.files.length > 0);
      }
      ctx.on(root, 'dragenter', function (e) {
        if (disabled || !hasFiles(e)) return;
        e.preventDefault();
        dragDepth++;
        root.setAttribute('data-drag', 'true');
      });
      ctx.on(root, 'dragover', function (e) {
        if (disabled || !hasFiles(e)) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
        root.setAttribute('data-drag', 'true');
      });
      ctx.on(root, 'dragleave', function (e) {
        if (disabled) return;
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) root.removeAttribute('data-drag');
      });
      ctx.on(root, 'drop', function (e) {
        if (disabled) return;
        e.preventDefault();
        dragDepth = 0;
        root.removeAttribute('data-drag');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
      });

      return {
        get files() { return files.slice(); },
        add: addFiles,
        remove: removeAt,
        clear: clear,
        open: openPicker
      };
    }
  });
})();
