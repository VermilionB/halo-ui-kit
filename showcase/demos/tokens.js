/* showcase · демо «Токены» (tokens) — живая документация дизайн-системы */
UIKIT_DEMOS['tokens'] = function (root) {
  var esc = SC.esc;

  /* ── 1. Семантические цвета ─────────────────────────────────────────── */
  var colorGroups = [
    { title: 'Фоны', tokens: [
      ['--ui-bg', 'Фон страницы'], ['--ui-bg-elev-1', 'Приподнятый фон'], ['--ui-bg-elev-2', 'Второй уровень'],
      ['--ui-bg-sunken', 'Утопленный фон']
    ]},
    { title: 'Поверхности', tokens: [
      ['--ui-surface', 'Базовые карточки'], ['--ui-surface-hover', 'Hover'], ['--ui-surface-active', 'Active'],
      ['--ui-surface-glass', 'Стекло'], ['--ui-surface-glass-strong', 'Плотное стекло'], ['--ui-overlay', 'Затемнение оверлеев']
    ]},
    { title: 'Текст', tokens: [
      ['--ui-text', 'Основной'], ['--ui-text-muted', 'Приглушённый'], ['--ui-text-dim', 'Тусклый (декор)'], ['--ui-text-inverse', 'Инверсия']
    ]},
    { title: 'Линии', tokens: [
      ['--ui-line', 'Базовая'], ['--ui-line-strong', 'Усиленная'], ['--ui-line-glass', 'Стеклянная рамка']
    ]},
    { title: 'Акцент (следует за выбранным акцентом)', tokens: [
      ['--ui-accent', 'Заливка'], ['--ui-accent-hover', 'Hover'], ['--ui-accent-active', 'Active'],
      ['--ui-accent-contrast', 'Текст на акценте'], ['--ui-accent-soft', 'Мягкая заливка'],
      ['--ui-accent-softer', 'Ещё мягче'], ['--ui-accent-glow', 'Свечение']
    ]},
    { title: 'Статусы', tokens: [
      ['--ui-success', 'Success'], ['--ui-success-soft', 'Success soft'], ['--ui-warning', 'Warning'],
      ['--ui-warning-soft', 'Warning soft'], ['--ui-danger', 'Danger'], ['--ui-danger-soft', 'Danger soft'],
      ['--ui-info', 'Info'], ['--ui-info-soft', 'Info soft']
    ]}
  ];

  function tokenGrid(tokens) {
    return '<div class="sc-swatches-grid">' + tokens.map(function (t) {
      return '<div class="sc-token">' +
        '<div class="sc-token__well"><i style="background:var(' + t[0] + ')"></i></div>' +
        '<code>' + t[0] + '</code><span>' + esc(t[1]) + '</span></div>';
    }).join('') + '</div>';
  }

  var colorsHtml = colorGroups.map(function (g) {
    return '<h3 class="sc-subhead">' + esc(g.title) + '</h3>' + tokenGrid(g.tokens);
  }).join('');

  /* ── 2. Акценты: три колонки одновременно ───────────────────────────── */
  var accents = [
    ['violet', 'violet · Lumora'],
    ['mint', 'mint · Halo'],
    ['mono', 'mono · Liquid Button']
  ];
  var accentsHtml = '<div class="sc-accents">' + accents.map(function (a) {
    return '<div class="sc-accent-col" data-ui-accent="' + a[0] + '">' +
      '<div class="sc-accent-col__top"><span class="sc-accent-col__name">' + esc(a[1]) + '</span><span class="sc-accent-col__state">' + a[0] + '</span></div>' +
      '<div class="sc-accent-col__sample"><span>Aa · Кнопка</span><small>' + a[0] + '</small></div>' +
      '<div class="sc-accent-col__row" aria-hidden="true"><i class="sc-accent-col__soft"></i><i class="sc-accent-col__softer"></i><i class="sc-accent-col__glow"></i></div>' +
      '</div>';
  }).join('') + '</div>';

  /* ── 3. Скоуп темы и акцента на контейнере ──────────────────────────── */
  function scopeCard(theme, accent, title, text) {
    return '<div class="sc-scope" data-ui-theme="' + theme + '" data-ui-accent="' + accent + '">' +
      '<span class="sc-scope__tag">' + theme + ' · ' + accent + '</span>' +
      '<div class="sc-scope__title">' + esc(title) + '</div>' +
      '<p class="sc-scope__text">' + esc(text) + '</p>' +
      '<span class="sc-scope__pill">Кнопка</span>' +
      '<div class="sc-scope__row" aria-hidden="true">' +
        '<i style="background:var(--ui-accent-soft)"></i><i style="background:var(--ui-accent-softer)"></i>' +
        '<i style="background:var(--ui-surface)"></i><i style="background:var(--ui-line)"></i>' +
      '</div></div>';
  }
  var scopeHtml = '<div class="sc-scopes" style="width:100%">' +
    scopeCard('light', 'violet', 'Светлая · violet', 'Тёплая светлая база, мягкие тени, фиолетовый акцент.') +
    scopeCard('dark', 'mint', 'Тёмная · mint', 'Глубокий графит, мятное свечение, стеклянные поверхности.') +
    scopeCard('light', 'mono', 'Светлая · mono', 'Монохром: строгий графит без цветного акцента.') +
    '</div>';
  var scopeCode = [
    '<!-- Тема и акцент переключаются на любом контейнере -->',
    '<div data-ui-theme="light" data-ui-accent="mint">',
    '  ...компоненты внутри автоматически светлые и мятные...',
    '</div>',
    '',
    '<!-- Программно -->',
    'UIKit.theme.set("light");   // "dark" | "light" | "auto"',
    'UIKit.accent.set("mint");   // "violet" | "mint" | "mono"'
  ].join('\n');

  /* ── 4. Типографика ─────────────────────────────────────────────────── */
  var typeRows = [
    ['--ui-text-display-1', 'display-1 · 40→64', 'ui-text-display-1', 'Портфель под управлением AI'],
    ['--ui-text-display-2', 'display-2 · 32→48', 'ui-text-display-2', 'Простые тарифы. Серьёзный результат.'],
    ['--ui-text-h1', 'h1 · 28→40', 'ui-text-h1', 'Спросите Halo о доходности'],
    ['--ui-text-h2', 'h2 · 24→32', 'ui-text-h2', 'Ликвидность и стейкинг в одном окне'],
    ['--ui-text-h3', 'h3 · 20→24', 'ui-text-h3', 'Лучший маршрут обмена'],
    ['--ui-text-h4', 'h4 · 18→20', 'ui-text-h4', 'Награды и разблокировка'],
    ['--ui-text-body-lg', 'body-lg · 16→18', 'ui-text-lead', 'Спросите Halo о доходности, рисках и пулах — и получите ответ прямо в цифрах.'],
    ['--ui-text-body', 'body · 16', '', 'Базовый размер текста для интерфейсов и лендингов.'],
    ['--ui-text-body-sm', 'body-sm · 14', 'ui-text-body-sm', 'Вспомогательный текст, подписи полей и описания.'],
    ['--ui-text-caption', 'caption · 12', 'ui-text-caption ui-text-muted', 'Сноски, подсказки и метаданные.'],
    ['--ui-text-overline', 'overline · 11 · mono', 'ui-text-overline ui-text-accent', 'Plans for every kind of team'],
    ['--ui-text-mono', 'Geist Mono · tabular-nums', 'ui-text-mono', '1 234 567.89 $ · 98.2% · 0x7a…f3']
  ];
  var typeHtml = '<div class="sc-type">' + typeRows.map(function (r) {
    return '<div class="sc-type__row">' +
      '<div class="sc-type__meta"><code>' + r[0] + '</code><span>' + esc(r[1]) + '</span></div>' +
      '<div class="sc-type__sample ' + r[2] + '">' + esc(r[3]) + '</div></div>';
  }).join('') + '</div>';

  /* ── 5. Пространство, радиусы, тени ─────────────────────────────────── */
  var spaces = [['1', 4], ['2', 8], ['3', 12], ['4', 16], ['5', 20], ['6', 24], ['8', 32], ['10', 40], ['12', 48], ['16', 64], ['24', 96]];
  var spacesHtml = '<div class="sc-spaces">' + spaces.map(function (s) {
    return '<div class="sc-space"><span>--ui-space-' + s[0] + '</span>' +
      '<div class="sc-space__bar" style="width:var(--ui-space-' + s[0] + ')"></div><em>' + s[1] + 'px</em></div>';
  }).join('') + '</div>';

  var radii = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', 'full'];
  var radiiHtml = '<div class="sc-radii">' + radii.map(function (r) {
    return '<div class="sc-radius"><div class="sc-radius__box" style="border-radius:var(--ui-radius-' + r + ')"></div>' +
      '<code>--ui-radius-' + r + '</code></div>';
  }).join('') + '</div>';

  var shadows = [
    ['--ui-shadow-1', '1 · тонкая тень', ''],
    ['--ui-shadow-2', '2 · карточки и поповеры', ''],
    ['--ui-shadow-3', '3 · панели и модалки', ''],
    ['--ui-glow', 'glow · акцентное свечение', 'background:linear-gradient(135deg,var(--ui-accent-soft),var(--ui-surface));']
  ];
  var shadowsHtml = '<div class="sc-shadows">' + shadows.map(function (s) {
    return '<div class="sc-shadow"><div class="sc-shadow__box" style="box-shadow:var(' + s[0] + ');' + s[2] + '"></div>' +
      '<code>' + s[0] + '</code><span class="ui-text-caption ui-text-dim">' + esc(s[1]) + '</span></div>';
  }).join('') + '</div>';

  /* ── 6. Движение ────────────────────────────────────────────────────── */
  var motionDefs = [
    ['--ui-dur-fast', '--ui-ease-out', 'fast · выход'],
    ['--ui-dur-base', '--ui-ease-out', 'base · выход'],
    ['--ui-dur-base', '--ui-ease-in-out', 'base · вход-выход'],
    ['--ui-dur-slow', '--ui-ease-out', 'slow · выход'],
    ['--ui-dur-cinematic', '--ui-ease-out', 'cinematic · выход']
  ];
  var motionHtml = '<div class="sc-motion">' + motionDefs.map(function (m) {
    return '<div class="sc-motion__row" data-dur="' + m[0] + '" data-ease="' + m[1] + '">' +
      '<div class="sc-motion__meta"><b>' + esc(m[2]) + '</b><span>' + m[0] + ' · ' + m[1] + '</span></div>' +
      '<div class="sc-motion__track"><i class="sc-motion__dot"></i></div>' +
      '<button type="button" class="ui-btn sc-motion__play" data-variant="secondary" data-size="sm">Проиграть</button></div>';
  }).join('') + '</div>';

  /* ── 7. Контраст (считается вживую из токенов) ──────────────────────── */
  var pairs = [
    { label: 'Основной текст на фоне', fg: '--ui-text', bg: '--ui-bg', min: 4.5 },
    { label: 'Приглушённый текст на фоне', fg: '--ui-text-muted', bg: '--ui-bg', min: 4.5 },
    { label: 'Основной текст на поверхности', fg: '--ui-text', bg: '--ui-surface', min: 4.5 },
    { label: 'Приглушённый текст на поверхности', fg: '--ui-text-muted', bg: '--ui-surface', min: 4.5 },
    { label: 'Текст на акцентной заливке', fg: '--ui-accent-contrast', bg: '--ui-accent', min: 4.5 },
    { label: 'Акцентный текст / иконка на фоне', fg: '--ui-accent', bg: '--ui-bg', min: 4.5 },
    { label: 'Акцентный текст на поверхности', fg: '--ui-accent', bg: '--ui-surface', min: 4.5 },
    { label: 'Success на фоне', fg: '--ui-success', bg: '--ui-bg', min: 4.5 },
    { label: 'Warning на фоне', fg: '--ui-warning', bg: '--ui-bg', min: 4.5 },
    { label: 'Danger на фоне', fg: '--ui-danger', bg: '--ui-bg', min: 4.5 },
    { label: 'Info на фоне', fg: '--ui-info', bg: '--ui-bg', min: 4.5 }
  ];
  var contrastHtml = '<div class="sc-contrast" aria-label="Таблица контраста для текущей темы и акцента">' +
    '<div class="sc-contrast__row is-head"><span>Пара</span><span class="sc-contrast__tokens">Токены</span><span class="sc-contrast__ratio">Контраст</span><span class="sc-contrast__aa">Норма</span></div>' +
    pairs.map(function (p, i) {
      return '<div class="sc-contrast__row" data-pair="' + i + '">' +
        '<div class="sc-contrast__sample"><span class="sc-contrast__chip" style="background:var(' + p.bg + ');color:var(' + p.fg + ')" aria-hidden="true">Aa</span>' +
        '<span class="sc-contrast__label">' + esc(p.label) + '</span></div>' +
        '<span class="sc-contrast__tokens">' + p.fg + '<br>' + p.bg + '</span>' +
        '<span class="sc-contrast__ratio" data-ratio>—</span>' +
        '<span class="sc-contrast__aa" data-aa>…</span></div>';
    }).join('') + '</div>';

  /* ── RTL: зеркалирование через dir="rtl" ────────────────────────────── */
  var rtlPreview =
    '<div class="sc-stack" style="gap:16px;width:100%;max-width:820px">' +
      '<div class="sc-stack" dir="rtl" lang="ru" data-rtl-fixture style="gap:14px;width:100%">' +
        '<div class="sc-row" style="gap:10px;flex-wrap:wrap;align-items:center">' +
          '<div class="ui-toggle-group" data-ui-toggle-group role="group" aria-label="Вид портфеля (RTL)">' +
            '<button type="button" class="ui-toggle ui-toggle-group__item" data-value="grid" aria-pressed="true">Сетка</button>' +
            '<button type="button" class="ui-toggle ui-toggle-group__item" data-value="list" aria-pressed="false">Список</button>' +
            '<button type="button" class="ui-toggle ui-toggle-group__item" data-value="table" aria-pressed="false">Таблица</button>' +
          '</div>' +
          '<label class="ui-switch"><input type="checkbox" role="switch" checked><span>Уведомления</span></label>' +
          '<div class="ui-segmented" data-ui-segmented role="radiogroup" aria-label="Период (RTL)">' +
            '<span class="ui-segmented__knob" aria-hidden="true"><span class="ui-segmented__knob-in"></span></span>' +
            '<button type="button" class="ui-segmented__item" role="radio" aria-checked="true" data-value="monthly">Месяц</button>' +
            '<button type="button" class="ui-segmented__item" role="radio" aria-checked="false" data-value="yearly">Год</button>' +
          '</div>' +
        '</div>' +
        '<div class="sc-row" style="gap:12px;flex-wrap:wrap;align-items:flex-start">' +
          '<div style="flex:1 1 210px;max-width:300px">' +
            '<span class="sc-label" style="display:block;margin-bottom:6px">Select · портал по inline-start</span>' +
            '<select class="ui-select" data-rtl-select aria-label="Актив (RTL)">' +
              '<option value="nova">Nova · 7,4%</option>' +
              '<option value="aqua">Aqua · 6,8%</option>' +
              '<option value="delta">Delta · 8,1%</option>' +
            '</select>' +
          '</div>' +
          '<div style="flex:1 1 210px;max-width:300px">' +
            '<span class="sc-label" style="display:block;margin-bottom:6px">DatePicker · календарь в RTL</span>' +
            '<div class="ui-date-picker" data-ui-date-picker data-mode="single" data-value="2026-12-23" data-locale="ru-RU" data-week-start="1" data-today="2026-12-23" data-min="2026-12-01" data-max="2027-01-31" data-rtl-date>' +
              '<div class="ui-date-picker__control">' +
                '<input class="ui-date-picker__input" data-date-picker-input type="text" placeholder="Выберите дату" aria-label="Дата (RTL)">' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div data-ui-dropdown data-placement="bottom-start" data-rtl-dropdown style="flex:0 0 auto">' +
            '<button type="button" class="ui-btn" data-variant="secondary" data-dropdown-trigger aria-haspopup="menu" aria-expanded="false">Действия</button>' +
            '<div class="ui-dropdown" data-dropdown-menu role="menu" hidden>' +
              '<div class="ui-dropdown__label">RTL-меню</div>' +
              '<button type="button" class="ui-dropdown__item" role="menuitem" data-value="rename"><span>Переименовать</span><kbd class="ui-kbd" data-size="sm">R</kbd></button>' +
              '<button type="button" class="ui-dropdown__item" role="menuitem" data-value="copy"><span>Дублировать</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ui-message-group" data-rtl-msg>' +
          '<article class="ui-message" data-role="assistant">' +
            '<span class="ui-message__avatar" aria-hidden="true">AI</span>' +
            '<div class="ui-message__main">' +
              '<header class="ui-message__head"><span class="ui-message__name">Ассистент</span><time class="ui-message__time" datetime="12:04">12:04</time></header>' +
              '<div class="ui-message__bubble"><div class="ui-message__text">В RTL сообщение ассистента прижато к правому краю (inline-start), пузырь и «хвост» зеркалируются логическими свойствами.</div></div>' +
            '</div>' +
          '</article>' +
          '<article class="ui-message" data-role="user">' +
            '<span class="ui-message__avatar" aria-hidden="true">' + SC.icon('user') + '</span>' +
            '<div class="ui-message__main">' +
              '<header class="ui-message__head"><span class="ui-message__name">Вы</span><time class="ui-message__time" datetime="12:05">12:05</time></header>' +
              '<div class="ui-message__bubble"><div class="ui-message__text">Ответ пользователя — у противоположного края (inline-end).</div></div>' +
            '</div>' +
          '</article>' +
        '</div>' +
        '<div class="ui-data-table" data-ui-data-table data-rtl-table data-page-size="3" data-selectable data-sort="apy:desc">' +
          '<table class="ui-table" data-table-el>' +
            '<caption class="ui-table__caption">DataTable в RTL: заголовки, числа и чекбоксы зеркалируются</caption>' +
            '<thead><tr>' +
              '<th scope="col" data-sortable data-key="pool">Пул</th>' +
              '<th scope="col" class="ui-table__num" data-sortable data-key="apy" data-sort-type="number">APY</th>' +
              '<th scope="col" class="ui-table__num" data-sortable data-key="tvl" data-sort-type="number">TVL</th>' +
            '</tr></thead>' +
            '<tbody>' +
              '<tr data-row-key="nova"><td data-label="Пул"><b>Nova</b></td><td data-label="APY" class="ui-table__num" data-sort-value="7.4">7,4%</td><td data-label="TVL" class="ui-table__num" data-sort-value="2400">$2,4 млн</td></tr>' +
              '<tr data-row-key="delta"><td data-label="Пул"><b>Delta</b></td><td data-label="APY" class="ui-table__num" data-sort-value="8.1">8,1%</td><td data-label="TVL" class="ui-table__num" data-sort-value="1600">$1,6 млн</td></tr>' +
              '<tr data-row-key="pulse"><td data-label="Пул"><b>Pulse</b></td><td data-label="APY" class="ui-table__num" data-sort-value="9.2">9,2%</td><td data-label="TVL" class="ui-table__num" data-sort-value="640">$640 тыс.</td></tr>' +
              '<tr data-row-key="aqua"><td data-label="Пул"><b>Aqua</b></td><td data-label="APY" class="ui-table__num" data-sort-value="6.8">6,8%</td><td data-label="TVL" class="ui-table__num" data-sort-value="1200">$1,2 млн</td></tr>' +
            '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>' +
      '<p class="sc-events" data-rtl-out role="status" aria-live="polite">RTL-фикстура: откройте Select, DatePicker или меню «Действия» — порталы получат dir="rtl" и выровняются по inline-start</p>' +
    '</div>';

  var rtlCode = [
    '<div dir="rtl" lang="ru">',
    '  <div class="ui-message-group">',
    '    <article class="ui-message" data-role="assistant">…</article>',
    '    <article class="ui-message" data-role="user">…</article>',
    '  </div>',
    '  <div class="ui-data-table" data-ui-data-table data-selectable>…</div>',
    '</div>',
    '',
    '<!-- Портал Select/DatePicker/Dropdown получает dir якоря и позиционируется по inline-start -->',
    '<!-- Карта исключений: dashboard (дизайн-канва), JS-бегунки Tabs/Segmented, Slider (зеркалит значение в JS) -->'
  ].join('\n');

  /* ── Сборка страницы ────────────────────────────────────────────────── */
  root.innerHTML =
    SC.section('Семантические цвета', 'Компоненты используют только семантические токены. Значения зависят от темы, а акцентные — ещё и от выбранного акцента. Переключите тему и акцент в шапке — всё на странице обновится.', colorsHtml) +

    SC.section('Три акцента', 'Каждый акцент — это не только заливка, но и целый набор производных: hover, active, текст на акценте, мягкие фоны и свечение. Все три показаны одновременно через <code>data-ui-accent</code> на контейнерах.', accentsHtml) +

    SC.section('Темы со скоупом', 'Тема и акцент — это атрибуты <code>data-ui-theme</code> и <code>data-ui-accent</code>. Они работают на <code>&lt;html&gt;</code> и на любом вложенном контейнере: три карточки ниже одновременно показывают разные комбинации.',
      SC.example(scopeHtml, scopeCode, { dots: true })) +

    SC.section('Типографика', 'Одна пара шрифтов — Geist и Geist Mono. Шкала fluid: размеры плавно растут через <code>clamp()</code>, числа всегда табличные.', typeHtml) +

    SC.section('Пространство и форма', 'Шкала отступов кратна 4px, радиусы — от 8 до 36px и полный. Тени и свечение — три уровня глубины плюс акцентный glow.',
      '<h3 class="sc-subhead">Отступы</h3>' + spacesHtml +
      '<h3 class="sc-subhead">Радиусы</h3>' + radiiHtml +
      '<h3 class="sc-subhead">Тени</h3>' + shadowsHtml) +

    SC.section('Движение', 'Длительности и easing — общие токены. Кнопка «Проиграть» читает значения прямо из CSS-переменных; при <code>prefers-reduced-motion</code> точка перемещается без анимации.', motionHtml) +

    SC.section('Контраст', 'Таблица считается вживую из текущих токенов: тема × акцент. Ориентир — WCAG 2.2 AA: 4.5 : 1 для обычного текста.', contrastHtml) +

    SC.section('RTL / направление',
      'Направление письма задаётся атрибутом <code>dir="rtl"</code> на любом контейнере или на <code>&lt;html&gt;</code>. Компоненты используют логические свойства (<code>margin-inline-*</code>, <code>padding-inline-*</code>, <code>inset-inline-*</code>, <code>border-start-*</code>, <code>text-align: start|end</code>), поэтому раскладка, отступы и углы зеркалируются без правок. Порталы (<code>Select</code>, <code>DatePicker</code>, <code>DropdownMenu</code>, <code>Popover</code>, <code>Tooltip</code>, <code>HoverCard</code>, <code>ContextMenu</code>) копируют <code>dir</code> якоря и выравниваются по inline-start (в RTL — по правому краю триггера); <code>UIKit.overlays.place</code> трактует <code>align="start|end"</code> логически. Клавиатурные стрелки в <code>Slider</code>, <code>Calendar</code>, <code>MenuBar</code>, <code>NavigationMenu</code> учитывают направление, <code>Slider</code> зеркалит значение (0 — справа). Осознанные исключения: <code>Dashboard</code> — фиксированная дизайн-канва с абсолютными координатами; <code>Tabs</code>/<code>Segmented</code> — бегунок позиционируется JS в физических координатах (порядок элементов уже зеркалируется flex-раскладкой); <code>Slider</code>/<code>Chart</code>/<code>CodeBlock</code> — внутренние координатные слои.',
      SC.example(rtlPreview, rtlCode, { col: true }));

  /* ── Движение: воспроизведение ──────────────────────────────────────── */
  function parseDur(v) {
    v = String(v).trim();
    if (v.slice(-2) === 'ms') return parseFloat(v) || 0;
    if (v.slice(-1) === 's') return (parseFloat(v) || 0) * 1000;
    return 240;
  }
  root.querySelectorAll('.sc-motion__row').forEach(function (row) {
    var btn = row.querySelector('.sc-motion__play');
    var dot = row.querySelector('.sc-motion__dot');
    var track = row.querySelector('.sc-motion__track');
    var dur = parseDur(SC.tokenValue('transitionDuration', row.getAttribute('data-dur')));
    var ease = SC.tokenValue('transitionTimingFunction', row.getAttribute('data-ease'));
    var anim = null;
    btn.addEventListener('click', function () {
      var dist = Math.max(0, track.clientWidth - 28);
      if (anim) { try { anim.cancel(); } catch (e) {} anim = null; }
      if (UIKit.motion.reduced) {
        dot.style.transform = 'translateX(' + dist + 'px)';
        setTimeout(function () { dot.style.transform = ''; }, 900);
        return;
      }
      anim = dot.animate(
        [{ transform: 'translateX(0)' }, { transform: 'translateX(' + dist + 'px)' }],
        { duration: dur, easing: ease, fill: 'forwards' }
      );
      anim.onfinish = function () {
        setTimeout(function () { if (anim) { anim.cancel(); anim = null; } }, 450);
      };
    });
  });

  /* ── Контраст: расчёт ───────────────────────────────────────────────── */
  function luminance(c) {
    function f(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }
  function contrast(fg, bg) {
    var a = fg.a === undefined ? 1 : fg.a;
    var f = { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a) };
    var l1 = luminance(f), l2 = luminance(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  var rows = root.querySelectorAll('.sc-contrast [data-pair]');
  function updateContrast() {
    pairs.forEach(function (p, i) {
      var row = rows[i];
      if (!row) return;
      var fg = UIKit.color(p.fg, root);
      var bg = UIKit.color(p.bg, root);
      var rEl = row.querySelector('[data-ratio]');
      var aEl = row.querySelector('[data-aa]');
      if (!fg || !bg) {
        rEl.textContent = '—';
        aEl.textContent = 'н/д';
        aEl.className = 'sc-contrast__aa is-fail';
        return;
      }
      var ratio = contrast(fg, bg);
      var pass = ratio >= p.min;
      rEl.textContent = ratio.toFixed(2) + ' : 1';
      aEl.textContent = pass ? 'AA ✓' : 'ниже AA';
      aEl.className = 'sc-contrast__aa ' + (pass ? 'is-pass' : 'is-fail');
    });
  }
  updateContrast();
  document.addEventListener('ui:themechange', updateContrast);
  SC.onCleanup(function () { document.removeEventListener('ui:themechange', updateContrast); });

  /* ── RTL-фикстура: лог событий ──────────────────────────────────────── */
  var rtlOut = root.querySelector('[data-rtl-out]');
  function rtlLog(text) { if (rtlOut) rtlOut.textContent = text; }
  root.addEventListener('ui:select:change', function (e) {
    if (e.target && e.target.hasAttribute('data-rtl-select')) rtlLog('ui:select:change → ' + e.detail.label + ' (dir="' + (e.target.getAttribute('dir') || 'rtl') + '")');
  });
  root.addEventListener('ui:date-picker:change', function (e) {
    if (e.target && e.target.hasAttribute('data-rtl-date')) rtlLog('ui:date-picker:change → ' + e.detail.formatted);
  });
  root.addEventListener('ui:dropdown-menu:select', function (e) {
    rtlLog('ui:dropdown-menu:select → ' + e.detail.label);
  });
  root.addEventListener('ui:data-table:sort', function (e) {
    if (e.target && e.target.hasAttribute('data-rtl-table')) rtlLog('ui:data-table:sort → ' + (e.detail.key || '—') + ':' + (e.detail.dir || '—'));
  });
};
