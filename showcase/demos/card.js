/* showcase · демо «Card» — карточка-контейнер */
UIKIT_DEMOS['card'] = function (root) {
  var bgStyle = 'padding:22px;border-radius:var(--ui-radius-xl);width:100%;background:radial-gradient(70% 90% at 20% 10%, var(--ui-mist-1), transparent 70%), radial-gradient(60% 80% at 90% 90%, var(--ui-mist-2), transparent 70%), var(--ui-bg-sunken)';
  var gridStyle = 'display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))';

  var solid =
    '<article class="ui-card">' +
      '<div class="ui-card__head">' +
        '<h3 class="ui-card__title">Обзор портфеля</h3>' +
        '<p class="ui-card__desc">7 дней · 12 активных маршрутов</p>' +
      '</div>' +
      '<div class="ui-card__body"><p>Стоимость портфеля выросла на 12,6% — драйвером стал пул Nova.</p></div>' +
      '<div class="ui-card__foot"><span class="ui-badge" data-variant="success" data-size="sm">+12,6%</span><a class="ui-link" style="margin-left:auto" href="#/stat">К показателям →</a></div>' +
    '</article>';

  var glass =
    '<article class="ui-card" data-variant="glass">' +
      '<div class="ui-card__head">' +
        '<h3 class="ui-card__title">Live-отчёт</h3>' +
        '<p class="ui-card__desc">Обновляется каждые 15 секунд</p>' +
      '</div>' +
      '<div class="ui-card__body"><p>Стеклянная карточка поверх фона: blur, внутренний блик и полупрозрачная рамка.</p></div>' +
      '<div class="ui-card__foot"><button type="button" class="ui-btn" data-variant="primary" data-size="sm">Открыть отчёт</button></div>' +
    '</article>';

  var gradient =
    '<article class="ui-card" data-variant="gradient">' +
      '<div class="ui-card__head">' +
        '<h3 class="ui-card__title">Pro-режим</h3>' +
        '<p class="ui-card__desc">Градиентная рамка из --ui-frame-gradient</p>' +
      '</div>' +
      '<div class="ui-card__body"><p>Автоматические маршруты, приоритетная поддержка и расширенная аналитика.</p></div>' +
      '<div class="ui-card__foot"><button type="button" class="ui-btn" data-variant="primary" data-size="sm">Подключить</button></div>' +
    '</article>';

  var variants = '<div style="' + bgStyle + '"><div style="' + gridStyle + '">' + solid + glass + gradient + '</div></div>';

  var vcode = [
    '<article class="ui-card">                         <!-- solid: --ui-surface + hairline -->',
    '  <div class="ui-card__head">',
    '    <h3 class="ui-card__title">Обзор портфеля</h3>',
    '    <p class="ui-card__desc">7 дней · 12 активных маршрутов</p>',
    '  </div>',
    '  <div class="ui-card__body"><p>Стоимость портфеля выросла на 12,6%…</p></div>',
    '  <div class="ui-card__foot"><span class="ui-badge" data-variant="success">+12,6%</span></div>',
    '</article>',
    '',
    '<article class="ui-card" data-variant="glass">…</article>     <!-- стекло + blur -->',
    '<article class="ui-card" data-variant="gradient">…</article>  <!-- градиентная рамка -->'
  ].join('\n');

  var mediaSvg =
    '<svg viewBox="0 0 320 120" role="img" aria-label="Мини-график доходности" preserveAspectRatio="none">' +
      '<path d="M0 96 L40 84 L80 90 L120 64 L160 70 L200 44 L240 52 L280 26 L320 16 L320 120 L0 120 Z" fill="var(--ui-accent-soft)"/>' +
      '<path d="M0 96 L40 84 L80 90 L120 64 L160 70 L200 44 L240 52 L280 26 L320 16" fill="none" stroke="var(--ui-accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';

  var more =
    '<div style="' + gridStyle + ';width:100%">' +
      '<article class="ui-card" data-padding="sm" style="gap:0">' +
        '<div class="ui-card__media">' + mediaSvg + '</div>' +
        '<div class="ui-card__head"><h3 class="ui-card__title">С медиа и data-padding="sm"</h3><p class="ui-card__desc">SVG-обложка занимает всю ширину карточки</p></div>' +
        '<div class="ui-card__body"><p>Внутри media можно положить изображение, график или иллюстрацию.</p></div>' +
      '</article>' +
      '<a class="ui-card" data-interactive href="#/accordion">' +
        '<div class="ui-card__head">' +
          '<h3 class="ui-card__title">Интерактивная карточка-ссылка</h3>' +
          '<p class="ui-card__desc">data-interactive на &lt;a&gt; или кликабельном элементе</p>' +
        '</div>' +
        '<div class="ui-card__body"><p>Hover приподнимает карточку и подсвечивает рамку акцентом; работает focus-visible с клавиатуры.</p></div>' +
        '<div class="ui-card__foot"><span class="ui-link">Открыть раздел →</span></div>' +
      '</a>' +
    '</div>';

  var mcode = [
    '<!-- Карточка-ссылка: href + data-interactive -->',
    '<a class="ui-card" data-interactive href="/routes">',
    '  <div class="ui-card__head">',
    '    <h3 class="ui-card__title">Маршруты</h3>',
    '    <p class="ui-card__desc">Автоматический подбор пулов</p>',
    '  </div>',
    '  <div class="ui-card__body"><p>Короткое описание раздела.</p></div>',
    '  <div class="ui-card__foot"><span class="ui-link">Открыть раздел →</span></div>',
    '</a>',
    '',
    '<!-- Обложка: .ui-card__media; отступы: data-padding="none|sm|lg" -->'
  ].join('\n');

  root.innerHTML =
    SC.section('Варианты',
      'Три материала одной формы: <code>solid</code> (по умолчанию — <code>--ui-surface</code> + hairline-рамка + тень), <code>glass</code> (стекло с blur и внутренним бликом, хорошо читается поверх фона) и <code>gradient</code> (рамка 1px из <code>--ui-frame-gradient</code>, реагирует на тему и акцент). Слоты: <code>__media</code>, <code>__head</code> (<code>__title</code>, <code>__desc</code>), <code>__body</code>, <code>__foot</code> — любой можно пропустить.',
      SC.example(variants, vcode, { col: true })) +
    SC.section('Медиа и интерактивность',
      'Карточка с обложкой: <code>.ui-card__media</code> выносит изображение на всю ширину и скругляет верхние углы; <code>data-padding="sm|none|lg"</code> меняет внутренние отступы (по умолчанию 20px). <code>data-interactive</code> включает hover-подъём и подсветку рамки — для карточек-ссылок и кликабельных плиток; фокус с клавиатуры виден через <code>:focus-visible</code>. Карточка ничего не знает о содержимом: внутри работают любые компоненты кита и утилиты типографики.',
      SC.example(more, mcode, { col: true })) +
    SC.section('Когда использовать',
      '<p class="sc-note"><code>Card</code> — нейтральный контейнер-поверхность. Для показателей с дельтой есть <a class="ui-link" href="#/stat">Stat</a>, для пустых списков — <a class="ui-link" href="#/empty-state">EmptyState</a>. Не вкладывайте карточки глубоко друг в друга: для групп внутри используйте <code>Divider</code> и отступы, а не ещё одну рамку.</p>');
};
