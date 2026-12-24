# PLAN — рабочий план ui-kit (итерации 2–4, техдолг)
- 2026-12-24 — Итерация 4, волна 4A закрыта: минификация dist/ui-kit.min.css (218.7 КБ, gzip 31.6) + ui-kit.min.js (237.9 КБ, gzip 72.1) на dev-only esbuild и проверка в check.mjs; CI .github/workflows/ci.yml (build+check+demo-audit+qa — зелёный на GitHub, ~8 мин); OG-превью 1200×630 и метатеги og/twitter; скриншоты README + бейджи; SPEC v1.9; Pages задеплоен и отдаёт og-image и .min-файлы. Следующая — волна 4B (инженерное качество).

> Живой чек-лист, чтобы контекст не терялся при сжатии сессии. Источник требований — `SPEC.md` (v1.9), статус — `STATUS.md`, история — `CHANGELOG.md`.
> Отметки: `[ ]` — не начато, `[~]` — в работе, `[x]` — готово и проверено (`build + check + demo-audit`, для волны — `qa`).

## Как работаем (протокол)

1. Один компонент = одна законченная итерация: `src/<layer>/<name>/<name>.css` (+ `<name>.js`, если нужен интерактив) → демо `showcase/demos/<id>.js` → строка в `showcase/manifest.js` (`status: 'ready'`) → ленивая загрузка `showcase/demos/<id>.js` при заходе на страницу (`showcase/showcase.js`; наличие файла и загрузчика проверяет `check.mjs`) → описание в `docs/agent-guide.md` (inventory + секция) → тесты в `tools/qa/*.mjs` → `node tools/build.mjs && node tools/check.mjs && node tools/demo-audit.mjs`.
2. Правила SPEC §3/§12: только токены; классы `.ui-*`, маркеры `data-ui-*`, события `ui:<name>:<action>`, глобал `UIKit`; без raw-цветов, `!important` (кроме `utilities.css`), статических `id` в JS-строках, прямых `addEventListener`/`requestAnimationFrame`/`getElementById` в компонентах (только `ctx.on`, `ctx.raf`/`ctx.ticker`); без кириллицы в JS-строках вне `UIKit.locale.define({...})` (проверяет `check.mjs`); микротексты — через `UIKit.locale`; модальные/слои — с `inert`-фоном; `prefers-reduced-motion`, клавиатура, ARIA, тач-таргеты ≥ 44px, 390/1440.
3. После каждого под-этапа: `build + check + demo-audit`, обновить `STATUS.md`/`PLAN.md`/`CHANGELOG.md` (для волны). В конце волны — `node tools/qa.mjs` (все страницы 390/light, контраст, a11y, `file://`, reduced-motion).
4. `SPEC.md` меняется только по согласованию; запись в §14.

## Итерация 1 (P0, SPEC v1.6) — DONE

- [x] SPEC v1.6 (стекло §4.8, locale, inert, догфудинг, QA-блоки)
- [x] `UIKit.locale` (50 ключей, 14 компонентов) + правило `check.mjs`
- [x] `UIKit.overlays.inertBackground` (Modal/Drawer/CommandPalette/Sidebar, вложенные слои, порталы, toast)
- [x] Демо «Halo» на `Header/Footer/Stat/Card/Modal/Drawer/CommandPalette`
- [x] QA: 390/light по всем 54 страницам, locale, inert, догфудинг; 170 ok / 0 fail
- [x] `LICENSE` MIT, `package.json` (`license`, `exports`, `files`, `test`/`demo-audit`), `AGENTS.md`, `README.md`, `llms.txt`, `docs/agent-guide.md`, `docs/a11y-audit.md`, `docs/audit-1.0.md`, `STATUS.md`, `CHANGELOG.md`

## Итерация 2 (P1) — «компоненты первой необходимости» (14 новых компонентов)

Цель: закрыть функциональные пробелы из `docs/audit-1.0.md` (P1): комбобокс, даты, тумблеры, контекстные/ховер-меню, OTP, соотношения, скролл/ресурс-панели, меню навигации. Итог: **66 компонентов / 68 страниц витрины** (52 + 14).

### Волна 2A — простые примитивы и раскладка (7)

- [x] `aspect-ratio` — `primitives/aspect-ratio/` (CSS-only). `.ui-aspect` + `--ui-aspect` (по умолчанию 16/9), `--ui-aspect-fit` (cover/contain), direct media/`.ui-aspect__content`; страница `#/aspect-ratio`.
- [x] `toggle` — `primitives/toggle/` (CSS + JS). `.ui-toggle[data-ui-toggle]`, `aria-pressed`, `data-variant="default|outline|ghost"`, `data-size="sm|md|lg"`; клик меняет `aria-pressed`, событие `ui:toggle:change`, API `{ pressed, set, toggle, refresh }`. Ключи locale не нужны (текст в разметке).
- [x] `toggle-group` — `primitives/toggle-group/` (CSS + JS). `.ui-toggle-group[data-ui-toggle-group]` + элементы `.ui-toggle-group__item` (`data-value`, `aria-pressed`), `data-multiple` для мультивыбора; single — ровно один выбран, roving tabindex + стрелки ←/→/↑/↓; события `ui:toggle-group:change { value, values }`, API `{ value, values, set, refresh }`.
- [x] `collapsible` — `primitives/collapsible/` (CSS + JS). `.ui-collapsible[data-ui-collapsible]` + `[data-collapsible-trigger]` + `.ui-collapsible__panel[data-collapsible-panel] > .ui-collapsible__content`; `data-open`; плавное раскрытие `grid-template-rows` (как Accordion), шеврон, `aria-expanded/controls`, клавиатура Enter/Space; API `{ open, close, toggle, isOpen }`, событие `ui:collapsible:change { open }`.
- [x] `scroll-area` — `primitives/scroll-area/` (CSS-only). `.ui-scroll-area`: кастомный скроллбар на токенах, `--ui-scroll-max-h`, `data-orientation="vertical|horizontal"`, `overscroll-behavior: contain`, `:focus-visible`; пример с `tabindex="0" role="region" aria-label="…"`.
- [x] `resizable` — `primitives/resizable/` (CSS + JS). `.ui-resizable[data-ui-resizable]` + две `.ui-resizable__panel` + `.ui-resizable__handle[role="separator"]`; `data-direction="horizontal|vertical"`, `data-min`, `data-max`, `data-value` (%), `data-step`; drag мышью/пальцем (pointer capture), клавиатура (стрелки/Home/End), `aria-valuenow/min/max`, `--ui-resize`; события `ui:resizable:input/change { value }`, API `{ value, set, refresh }`; locale-ключи label-фолбэков.
- [x] `input-otp` — `primitives/input-otp/` (CSS + JS). `.ui-otp[data-ui-input-otp]` + `input.ui-otp__input[data-otp-input]` (реальный ввод, `name`, `autocomplete="one-time-code"`), слоты `.ui-otp__slot` строятся JS по `data-length` (6), `data-mode="numeric|text"`; вставка/удаление/стрелки/Backspace, активный слот, `data-complete`, события `ui:input-otp:change { value, complete }` и `complete { value }`, API `{ value, set, clear, focus, refresh }`; locale `input-otp.label`.

### Волна 2B — формы и оверлеи (5)

- [x] `combobox` — `primitives/combobox/` (CSS + JS). `.ui-combobox[data-ui-combobox]` + `input.ui-combobox__input[data-combobox-input]` + `.ui-combobox__popup[data-combobox-list][role=listbox]` с опциями `.ui-combobox__option[role=option][data-value]` (или `setOptions`); фильтрация по подстроке (нормализация регистра/ё), `data-mode="strict|free"` (по умолчанию strict), `aria-activedescendant`, ↑/↓/Home/End/Enter/Esc/Tab, клик/клик вне, кнопки toggle/clear (создаёт JS, если нет в разметке), скрытый input для формы (`data-name`), пустое состояние; события `ui:combobox:open/close/change`, API `{ value, label, open, close, toggle, setOptions, setValue, refresh }`; locale `combobox.*`.
- [x] `calendar` — `primitives/calendar/` (CSS + JS). `.ui-calendar[data-ui-calendar]`, `data-value` (ISO `YYYY-MM-DD`), `data-range` (диапазон `start,end`), `data-min/data-max`, `data-week-start` (1), `data-locale` (`ru-RU`); сетка `table[role=grid]`, дни-кнопки, roving tabindex, стрелки/Home/End/PageUp/PageDown/Enter/Space, aria-selected/aria-current, вне-месячные дни, диапазон (`is-range-start/end/in-range`); API `{ value, values, month, set, clear, goMonth, refresh }`; события `ui:calendar:change { value, values }`, `ui:calendar:month`; locale `calendar.*`.
- [x] `date-picker` — `blocks/date-picker/` (CSS + JS). `.ui-date-picker[data-ui-date-picker]` + input (readonly, форматированная дата) + кнопки toggle/clear + popup с встроенным `Calendar` (через `UIKit.mount`, портал в body, `overlays.place`, зеркалирование темы/акцента); `data-mode="single|range"`, `data-value`, `data-min/data-max`, `data-name`, `data-locale`; выбор single закрывает popup, range — после второго клика; клавиатура, клик вне, Esc, возврат фокуса; события `ui:date-picker:open/close/change`, API `{ value, values, open, close, set, clear, refresh }`; locale `date-picker.*`.
- [x] `context-menu` — `blocks/context-menu/` (CSS + JS). `.ui-context-menu[data-ui-context-menu]` + `.ui-context-menu__area` + меню `.ui-context-menu__menu[role=menu]` (пункты `.ui-context-menu__item`, `data-value`, `data-tone="danger"`, `disabled`, разделители, подписи/подсказки); открытие по `contextmenu` (ПКМ) и клавиатуре (Shift+F10 / ContextMenu), портал в body, позиция у курсора с зажимом в экран; roving focus ↑/↓/Home/End, Enter/Space, Esc, Tab, клик вне, scroll/resize; события `ui:context-menu:open/select/close`, API `{ open(x,y), close, isOpen }`; locale `context-menu.label`.
- [x] `hover-card` — `blocks/hover-card/` (CSS + JS). `.ui-hover-card[data-ui-hover-card]` + trigger + panel; портал в body, `overlays.place` (side/align), hover с задержкой + мост до панели, focus с клавиатуры, Esc/клик вне/уход фокуса, `aria-expanded/controls`, панель `role=dialog`; API `{ open, close, isOpen }`, события `ui:hover-card:open/close`; locale `hover-card.label`.

### Волна 2C — навигация (2)

- [x] `navigation-menu` — `blocks/navigation-menu/` (CSS + JS). `nav.ui-navigation-menu[data-ui-navigation-menu]` + список триггеров `.ui-navigation-menu__trigger[data-nav-trigger]` + панели `.ui-navigation-menu__panel[data-nav-panel]` (мега-меню сеткой), hover/click, задержка закрытия, ArrowLeft/Right между триггерами, ArrowDown/Enter открывает и фокусирует первый пункт, Esc возвращает фокус, клик вне/Tab; мобильный режим (≤768px) — вертикальный список, панели в потоке; события `ui:navigation-menu:open/close`, API `{ open(i), close, isOpen, index }`; locale `navigation-menu.*` при необходимости.
- [x] `menubar` — `blocks/menubar/` (CSS + JS). `.ui-menubar[data-ui-menubar][role=menubar]` + `.ui-menubar__menu` + `.ui-menubar__trigger[role=menuitem]` + `.ui-menubar__dropdown[role=menu]` (пункты `.ui-menubar__item`, `data-value`, `data-tone="danger"`, `data-shortcut`, разделители); roving focus по menubar (←/→), ↓/Enter/Space открывает, ↑/↓/Home/End в меню, ←/→ переключает открытые меню, Esc закрывает с возвратом фокуса, клик вне, Tab; события `ui:menubar:open/select/close`, API `{ open(i), close, isOpen, index }`; locale не нужны (тексты в разметке).

### Волна 2 — интеграция и проверка (после 2A+2B+2C)

- [x] `showcase/manifest.js`: 14 пунктов `ready` в группы `forms` / `content` / `navigation` / `overlays` (+ summary, wave: 6).
- [x] `showcase/index.html`: подключены 14 `demos/<id>.js`.
- [x] `showcase/demos/*.js`: 14 страниц (описание, живые примеры, код, API/события, a11y/reduced-motion, 390).
- [x] `docs/agent-guide.md`: inventory 66/66; раздел «18. Итерация 2…»; список ключей `UIKit.locale` дополнен до 67.
- [x] `tools/qa.mjs`: блок «Волна 6» (14 компонентов + мобильные 390), locale-тест расширен до 67 ключей; все 68 страниц автоматически в 390/light/a11y.
- [x] `docs/a11y-audit.md` дополнен новыми группами; `SPEC.md` v1.7 (волна 6, 66 компонентов / 68 страниц, запись в §14); `PLAN.md` — живой план.
- [x] `CHANGELOG.md` — раздел «Итерация 2 (P1)»; `STATUS.md` — итог, факт размеров, счётчики.
- [x] Полный прогон: `node tools/build.mjs; node tools/check.mjs; node tools/demo-audit.mjs; node tools/qa.mjs` — зелёный (**187 проверок `ok`, 0 провалов**; 68 страниц в 390/light, CSS 294.4 КБ + JS 414.2 КБ, gzip 52.0 + 95.6).

### Заметки по дизайну (чтобы не потерять)

- Все новые компоненты — в стиле кита: `@layer ui.primitives|ui.blocks`, фон `--ui-surface`/`--ui-bg-elev-2`, кольцо `--ui-focus-ring`, радиусы `--ui-radius-*`, тайминги `--ui-dur-*`, `prefers-reduced-motion` (JS-ветки + CSS-страховка), тач-таргеты ≥ 44px, никаких raw-цветов.
- Интерактив без JS деградирует разумно: `aspect-ratio`/`scroll-area` — CSS-only; `toggle` — обычная кнопка; `collapsible` — контент виден; `combobox` — текстовый input; `calendar`/`date-picker`/`menubar`/`context-menu`/`hover-card`/`resizable`/`input-otp` — семантическая разметка/скрытые панели.
- Порталы (`date-picker`, `context-menu`, `hover-card`): монтировать в `body`, при открытии зеркалировать `data-ui-theme`/`data-ui-accent` (как `select.js`), закрывать по клику вне/Esc; не забывать `ctx.own` для очистки.
- Все JS-компоненты: `UIKit.define('...', { selector, create(root, ctx) })`, `ctx.on/ctx.raf/ctx.uid/ctx.own`, `UIKit.locale.define/t`, `ctx.emit(...)`; `destroy()` через `ctx.own` и `AbortController` ядра.

## Итерация 3 — данные, AI, RTL (волна 7)

Цель: закрыть вторую половину P1 из `docs/audit-1.0.md`: DataTable, Chart-блок, AI-chat-набор, RTL. Итог: **73 компонента / 75 страниц витрины** (66 + 7: `data-table`, `chart`, `message`, `message-scroller`, `attachment`, `code-block`, `trace`), 46 JS-компонентов. Реестр/MCP — отдельным пунктом в конце (по запросу).

### Волна 7A — DataTable (1)

- [x] `data-table` — `blocks/data-table/` (CSS + JS). `.ui-data-table[data-ui-data-table]` поверх реальной `<table class="ui-table" data-table-el>`: сортировка по `th[data-sortable][data-key]` (цикл asc → desc → none, `aria-sort`, `data-sort="key:dir"`, `data-sort-type="number|text"`, `data-sort-value`), выбор строк (`data-selectable`: чекбоксы в шапке/строках, select-all с indeterminate, `selected`, `clearSelection`), пагинация через встроенный `Pagination` (`data-page-size`, монтируется `UIKit.mount`, `ui:pagination:change` → страница), пустое состояние `EmptyState` (`data-table.empty`), загрузка `setLoading(true)` — скелетон поверх таблицы + `aria-busy`; события `ui:data-table:sort/select/page`, API `{ selected, page, pages, sort, setPage, setPageSize, setLoading, clearSelection, refresh }`; locale `data-table.*`; страница `#/data-table`.

### Волна 7B — Chart-блок (1)

- [x] `chart` — `blocks/chart/` (CSS + JS). `.ui-chart[data-ui-chart][data-type="area|bar|line"]`: SVG-график по данным (`data-labels`, `data-series` JSON / `data-values`, `setData({ labels, series, type?, title?, desc?, prefix?, unit?, compact? })`), несколько серий с тонами (`accent/info/success/warning/danger`), оси Y (nice max + 4 деления) и X, сетка, легенда, подписи значений, тултип при наведении/касании и с клавиатуры (`←/→/Home/End/Esc`), скрытая таблица для скринридеров, ResizeObserver (перерисовка по ширине контейнера), CSS-токены темы/акцента (`--ui-tone`), `prefers-reduced-motion`; события `ui:chart:point { index, label, values }`; API `{ setData, refresh }`; locale `chart.*`; страница `#/chart`.

### Волна 7C — AI-chat набор (5)

- [x] `message` — `blocks/message/` (CSS-only). `.ui-message[data-role="assistant|user|system"]` с `__avatar`, `__main`, `__head` (`__name`, `__time`), `__bubble`, `__text`, `__actions`, `__attachments`, `data-variant="bubble|plain"`, `data-streaming` (индикатор набора), группы сообщений; логические свойства для RTL; страница `#/message`.
- [x] `message-scroller` — `blocks/message-scroller/` (CSS + JS). `.ui-message-scroller[data-ui-message-scroller]` с viewport/content (`role="log"`, `aria-live="polite"`), автопрокрутка к низу при новых сообщениях/стриминге, кнопка «К новым сообщениям» (`[data-scroller-jump]`, создаётся JS), `data-at-bottom`, `ResizeObserver`/`MutationObserver`; API `{ scrollToBottom(opts), scrollTo(target), refresh(), isAtBottom, following }`, события `ui:message-scroller:atbottom { atBottom }`; locale `message-scroller.*`; страница `#/message-scroller` с мини-чатом.
- [x] `attachment` — `primitives/attachment/` (CSS-only). `.ui-attachment` (`data-state="ready|uploading|error"`, `data-size="sm"`): иконка, имя, метаданные, статус/прогресс (`--ui-attachment-progress`), кнопка удаления `.ui-attachment__remove`; страница `#/attachment`.
- [x] `code-block` — `blocks/code-block/` (CSS + JS). `.ui-code[data-ui-code-block][data-language][data-title]` + `<pre><code>`: JS строит шапку (язык/заголовок), кнопку копирования, нумерованные строки (`data-line-numbers="false"` — выкл), копирование с фолбэком, `role="status"`; события `ui:code-block:copy { code }`, `ui:code-block:error`, API `{ copy(), code }`; locale `code-block.*`; страница `#/code-block`.
- [x] `trace` — `primitives/trace/` (CSS-only). `<details class="ui-trace" data-ui-trace>` с `<summary class="ui-trace__summary">` (заголовок, мета, шеврон) и `<ol class="ui-trace__steps">` с шагами `.ui-trace__step[data-status="pending|running|done|error"]` (маркер, заголовок, текст, время/инструмент, вложенный детальный блок); страница `#/trace`.
- [x] AI-chat демо на странице `#/message-scroller`: лента с `Message`, `Attachment`, `CodeBlock`, `Trace`, streaming-индикатор, кнопка «К новым сообщениям».

### Волна 7D — RTL

- [x] CSS: перевод физических свойств (`left/right`, `margin-left/right`, `padding-left/right`, `border-left/right`, `text-align: left/right`, углы) на логические (`inset-inline-*`, `margin-inline-*`, `padding-inline-*`, `border-inline-*`, `text-align: start/end`, `border-start-start-radius` и т.п.) в компонентах; разумные исключения (Dashboard design-canvas, декоративные координаты) — задокументировать.
- [x] `overlays.place`: `align="start|end"` учитывает `dir="rtl"` (start = inline-start: справа в RTL); `select.js` позиционирует портал по inline-start триггера в RTL; проверить `date-picker`, `dropdown-menu`, `popover`, `navigation-menu`, `menubar`, `context-menu`, `hover-card`.
- [x] RTL-акценты в CSS: зеркалирование directional-трансформов/иконок, где нужно (Sidebar off-canvas, Drawer left/right, Tabs/Segmented индикаторы, Switch, Progress/Steps и т.п. — по результатам проверки).
- [x] Витрина: секция «RTL / направление» на `#/tokens` (или отдельный демо-блок) + QA-фикстура `dir="rtl"` с ключевыми компонентами; проверки отсутствия overflow, зеркального позиционирования меню/селекта/date-picker, RTL-сообщений и DataTable.
- [x] `tools/qa.mjs`: блок «RTL» (desktop + 390), проверка `direction: rtl`, выравнивания порталов, отсутствия overflow, скриншот; `check.mjs` при необходимости — счётчик физических свойств как warning (не ошибка).

### Волна 7 — интеграция и проверка

- [x] `showcase/manifest.js`: 7 пунктов `ready` (wave: 7) в группы `content`/`blocks` (и новая группа `ai` — «AI и чат» — для `message`, `message-scroller`, `attachment`, `code-block`, `trace`); `showcase/index.html` — 7 скриптов; 7 демо-страниц.
- [x] `docs/agent-guide.md`: inventory 73/73, раздел «19. Итерация 3…», ключи локали (`data-table.*`, `chart.*`, `message-scroller.*`, `code-block.*`), RTL-раздел (правила: логические свойства, `dir="rtl"`, `overlays.place`).
- [x] `tools/qa.mjs`: блок «Волна 7» — DataTable (сортировка/выбор/пагинация/loading/empty), Chart (3 типа, серии, легенда, тултип, клавиатура, таблица), MessageScroller (авто-скролл, jump), CodeBlock (копирование, строки), Message/Attachment/Trace (рендер/состояния), RTL; locale-тест расширен новыми ключами; все 75 страниц в 390/light/a11y.
- [x] `docs/a11y-audit.md` дополнить; `SPEC.md` v1.8 (волна 7, 73/75, запись в §14); `CHANGELOG.md`, `STATUS.md`, `PLAN.md` — итог и факты.
- [x] Полный прогон `build + check + demo-audit + qa` — зелёный (**215 проверок `ok`, 0 провалов**; 7 новых страниц + RTL 1440/390; все 75 страниц в 390/light/a11y; CSS 351.1 КБ + JS 483.6 КБ, gzip 62.6 + 111.4).
- [ ] Registry JSON (`dist/registry.json` или `docs/registry.json`) + CLI/MCP-обёртка — после волны 7, по запросу (не блокирует приёмку итерации 3).

## Итерация 4 — упаковка, качество и развитие (после v1.0.0)

Цель: превратить готовый кит в публичный продукт, который легко показать, подключить, поддерживать и развивать. Волны идут по соотношению «отдача / усилия»; каждая волна закрывается `build + check + demo-audit` (для QA-волн — `qa`), обновлением docs и пушем в `VermilionB/halo-ui-kit`.

### Волна 4A — быстрые победы (публикация и доверие)

- [x] **Минифицированная сборка:** `tools/build.mjs` дополнительно пишет `dist/ui-kit.min.css` и `dist/ui-kit.min.js` (dev-only `esbuild` через `transformSync`, рантайм по-прежнему zero-dependency); `package.json` `exports` — `./ui-kit.min.css`, `./ui-kit.min.js`; `check.mjs` проверяет наличие/свежесть/синтаксис min-файлов и печатает размеры regular + min + gzip; обычные `dist/ui-kit.*` не меняются.
- [x] **CI на GitHub Actions:** `.github/workflows/ci.yml` — на `push`/`pull_request`/`workflow_dispatch`: `npm ci` → `build` → `check` → `demo-audit` → `qa` (playwright-core + Chrome на ubuntu-latest); `timeout-minutes: 30`, `concurrency`; бейдж CI в README. Проверено: CI-запуск на GitHub Actions — success (≈8 мин), Pages — success.
- [x] **OG-превью ссылок:** `tools/og.mjs` (Playwright, 1200×630) генерирует `showcase/og-image.png` и `demo/og-image.png`; в `showcase/index.html`, `demo/index.html` и лаунчере — `og:type/site_name/locale/title/description/url/image` + `twitter:card/title/description/image` с абсолютными URL `https://vermilionb.github.io/halo-ui-kit/…`; обновить share-архив.
- [x] **README:** бейджи (CI, Deploy to GitHub Pages, demo online, version, license), таблица скриншотов `docs/screenshots/` (витрина тёмная/светлая, демо «Halo»), ссылки на живое демо и витрину.

### Волна 4B — инженерное качество

- [x] **Разбить `tools/qa.mjs`** (310 КБ, ~12 мин) на модули `tools/qa/*.mjs` (helpers/waves/rtl/a11y/pages) + последовательный/параллельный запуск; полный прогон короче, вывод и итоговые счётчики `ok/fail` сохраняются. Сделано: оркестратор `tools/qa.mjs` + стенд `tools/qa/harness.mjs` + 17 модулей (core, wave1, wave2, demo, wave4-overlays/content/nav/forms, glass, i18n, wave6, wave7, rtl, search, wave5, pages, file-reduced); параллельность `QA_JOBS=3`, буферизованный вывод по модулям, итог `✓ QA пройден: 223 проверок ok, 0 провалов`; время **~202 с** вместо ~12 мин.
- [x] **Unit-тесты чистых функций** на встроенном `node --test` (`tests/*.test.mjs`): `pageItems`, `snap`, `formatSize`, интерполяция `UIKit.locale`, date helpers, `matchesQuery`; `npm run unit`. Чистые функции вынесены в `src/core/pure.js` (`UIKit.util.*`, загружается первым в dist), компоненты используют их; 6 тестов, 60+ утверждений — ✓.
- [x] **Скриншот-регрессия:** `tools/visual.mjs` — baseline + pixel diff (порог), 20–30 ключевых страниц/состояний (dark/light/390, ключевые оверлеи); `npm run visual`; опционально шаг CI. Сделано: 24 состояния (12 dark, 6 light, 6 mobile 390), эталон `tests/visual/baseline/*.png`, diff в `tests/visual/diff/` (gitignore), порог 0.1% пикселей (>16 по каналу); внешние шрифты в захвате блокируются (детерминизм переносов), `--update`/`--only=`; 24/24 ✓. В CI не вынесен: эталон снят на Windows с локальными шрифтами.
- [x] **A11y-автопрогон:** axe-core (dev-only) по всем страницам витрины + проверки `forced-colors`/zoom 200%. Сделано: `tools/a11y.mjs` (`npm run a11y`, devDependency `axe-core` 4.14.1) — axe WCAG 2.0/2.1/2.2 A+AA на 75 страницах витрины + демо + лаунчере (**0 нарушений** на 77 страницах), `forced-colors: active` (5 страниц: контролы не исчезают, есть HCM-слой в `utilities.css`), zoom 200% (12 страниц + демо на 720×450 @2x без горизонтального скролла); в CI. Исправлено по итогам: DatePicker aria на триггере, `tabindex="0"` у `pre` CodeBlock/примеров, `role="img"` GlowChart, контраст accent-Badge (`--ui-accent-hover`), `aria-disabled` у disabled-Field в демо, бренд витрины.
- [x] **Ревизия 60 неиспользуемых токенов:** задействовать или пометить в `tokens.css` как публичный резерв; отчёт в docs. Факт: из 176 токенов не используются в `src/` 59 (42 сырые палитры + 17 семантических резервов); не удаляем — помечены в шапке `tokens.css` как публичный резерв, отчёт `docs/tokens-audit.md`.
- [x] **Performance-бюджет:** контроль размеров regular/min/gzip в `check.mjs` (информационно + порог предупреждения), Lighthouse-смоук на GitHub Pages. Сделано: `check.mjs` печатает regular/min/gzip и предупреждает при gzip CSS > 90 КБ / JS > 160 КБ; витрина и демо переведены на `.min`-сборку и ленивую загрузку демо (`showcase/demos/<id>.js` по требованию: 8 запросов вместо 82); перф-смоук `tools/perf.mjs` (Playwright + CDP: вес по типам, запросы, TTFB/FCP/LCP/CLS, mobile 390 @2x, CPU ×2, кэш выключен; жёсткие бюджеты веса, тайминги — предупреждения) — в CI `perf --local`; PSI API без ключа упёрся в квоту, поэтому вместо тяжёлой зависимости `lighthouse` — собственный Lighthouse-подобный смоук на Playwright/CDP.

### Волна 4C — DX и упаковка для агентов

- [ ] **Registry JSON** (`dist/registry.json`): id, категория, файлы, селекторы, data-атрибуты, API, события, ключи локали; генератор `tools/registry.mjs` из `showcase/manifest.js` + исходников; проверка синхронизации в `check.mjs`; `package.json` `exports` — `./registry.json`.
- [ ] **TypeScript-декларации** (`dist/ui-kit.d.ts`): `UIKit`, API компонентов, `ui:*` события, ключи локали; проверка синтаксиса (dev-only `typescript` или парсер) в `check.mjs`.
- [ ] **MCP/CLI-обёртка над registry** (по запросу): поиск/список/установка компонента агентом.
- [ ] **Самохостинг шрифтов:** `dist/fonts/*.woff2` (Geist / Geist Mono, SIL OFL) + опциональный `ui-kit.fonts.css`; витрина/демо/лаунчер без Google Fonts, системный фолбэк сохраняется.
- [ ] **npm-публикация и GitHub Release:** проверить свободное имя (например `halo-ui-kit`), `npm publish`, тег `v1.0.0`, релизные ассеты, CDN-подключение (jsDelivr/unpkg) в README.
- [ ] **Онлайн-песочница на витрине:** редактирование разметки/атрибутов выбранного компонента → живое превью.

### Волна 4D — новые возможности (по запросу)

- [ ] **Формы:** `Combobox` с мультивыбором и чипами, `TreeView`, `Carousel`, `ButtonGroup`/`SplitButton`, `TagInput`.
- [ ] **Данные:** `DataTable` — мультисортировка, закрепление/ресайз колонок, серверная пагинация, inline-редактирование, экспорт CSV; `Chart` — donut/pie, stacked bars, спарклайны для `Stat`, экспорт PNG; `DatePicker` — выбор времени, пресеты периодов, несколько месяцев.
- [ ] **AI-чат:** `Questionnaire`/уточняющие карточки, цитаты-маркеры, reasoning-блок, prompt-suggestions, markdown в `Message`.
- [ ] **Темы:** пользовательский акцент через API, плотность `data-density="compact|comfortable"`, high-contrast тема.
- [ ] **i18n:** плюрализация (`Intl.PluralRules`), локализованный формат даты в `DatePicker`, английская версия витрины/доков.
- [ ] **Контент:** страница «What's new» на витрине, рецепты (админка, настройки, чат), второе демо-приложение помимо «Halo».

## Техдолг / P2 (в бэклоге)

- [x] Авто-скриншот-регрессия (baseline + diff) — `tools/visual.mjs` (4B).
- [x] Unit-тесты чистых функций (`pageItems`, `snap`, `formatSize`, locale interpolation, date helpers) — `tests/pure.test.mjs` (4B).
- [x] Разбиение `tools/qa.mjs` на модули — `tools/qa/*.mjs` (4B).
- [x] Ревизия/документирование неиспользуемых токенов (59 резервных из 176) — `docs/tokens-audit.md` (4B).
- [ ] Glass-примеры на страницах Input/Textarea/Stepper/Card/Button.
- [ ] Публикация в npm (проверить имя `ui-kit`, `npm publish`).

## Журнал выполнения (дата — что сделано)

- 2026-12-23 — Итерация 1 (P0) завершена: SPEC v1.6, `UIKit.locale`, `inert`-фон, догфудинг демо, QA 170 ok, LICENSE/package metadata.
- 2026-12-23 — Создан `PLAN.md`; старт итерации 2 (волна 2A).
- 2026-12-23 — Итерация 2 (волна 6) реализована: 14 компонентов (2 CSS-only + 12 JS), 14 страниц витрины, манифест/`index.html`/гайд (инвентарь 66, раздел 18, 67 ключей локали), SPEC v1.7, `docs/a11y-audit.md`, QA-блок «Волна 6» + locale-тест. Исправлены найденные при отладке баги: Combobox передавал обёртку вместо опции в Enter (value=undefined); InputOTP терял последний символ при вставке с буквой из-за `maxlength`; DatePicker закрывался при `focusout` с `relatedTarget=null` после перерисовки календаря в range; NavigationMenu закрывался кликом после hover-открытия. Полный `qa.mjs` зелёный: 187 `ok`, 0 провалов; 68 страниц в 390/light/a11y; сборка 294.4 + 414.2 КБ (gzip 52.0 + 95.6). Итерация 2 закрыта; следующий шаг — итерация 3 (DataTable, Chart, AI-chat, RTL) по этому плану.
- 2026-12-23 — Итерация 3 (волна 7) реализована: 7 компонентов (4 JS + 3 CSS-only: DataTable, Chart, MessageScroller, CodeBlock + Message, Attachment, Trace), 7 страниц витрины и новая группа «AI и чат» (73 компонента, 75 страниц, 46 JS), 87 ключей локали (+20), RTL: логические свойства в компонентах, зеркалирование порталов (`overlays.place`, Select, ContextMenu), RTL-стрелки Slider/Calendar/NavigationMenu/Menubar, секция «RTL / направление» на `#/tokens`, warning-счётчик физических свойств в `check.mjs`. SPEC v1.8, гайд (раздел 19 + RTL), a11y-аудит, CHANGELOG/STATUS обновлены. Полный `qa.mjs` зелёный: **215 `ok`, 0 провалов** (включая «Волну 7» и «RTL» 1440/390); все 75 страниц в 390/light/a11y; сборка 351.1 + 483.6 КБ (gzip 62.6 + 111.4). Итерация 3 закрыта; в бэклоге — техдолг/P2 (скриншот-регрессия, unit-тесты, разбиение `qa.mjs`, ревизия токенов, glass-примеры, registry/MCP, npm) и пункт Registry JSON ниже.
- 2026-12-23 — Пост-релизные правки по отзывам пользователя: (1) `ToggleGroup` vertical — концентричные скругления пунктов `calc(var(--ui-radius-lg) - var(--ui-tg-pad))`; (2) `Attachment` — равномерные отступы 8px/6px, концентричные иконка и кнопка удаления, увеличены зазоры текста/прогресса, вложения в `Message` по верху; (3) аудит всех паддингов и радиусов (DOM-проверка 75 страниц + ручной разбор): концентричные радиусы пунктов DropdownMenu/Select/Combobox/ContextMenu/Menubar/NavigationMenu/CommandPalette, `Chart` (`--ui-chart-pad`), `FileUpload` (иконка radius-xs), `DataTable` (EmptyState без радиуса); (4) в меню витрины над «Обзор» добавлен поиск по компонентам (`.sc-search`: фильтр по названию/id/описанию/группе, `/`, Enter/↓, Esc, очистка, пустое состояние, live-статус, мобильный 44px). QA: блок «Поиск по компонентам в меню витрины» (1440 + 390), полный прогон — **222 `ok`, 0 провалов**; сборка 353.1 + 483.6 КБ (gzip 63.3 + 111.4).
- 2026-12-23 — Фикс скелетона загрузки DataTable: слой загрузки сделан непрозрачным (без просвечивающей blur-подложки), скелетон повторяет шапку и строки таблицы по пропорциям колонок (`--ui-data-table-cols`), высотам шапки/строк (`--ui-data-table-head-h`/`--ui-data-table-row-h`), с квадратом-чекбоксом в колонке выбора и разделителями строк; на время загрузки прокрутка таблицы получает `inert`. QA-проверка DataTable дополнена (шапка + 5 строк, высота строк = реальной, 36 полос, 6 треков, непрозрачность, `inert`).
- 2026-12-24 — Ссылки на демо «Halo» из витрины (шапка `.sc-demo-cta`, карточка `.sc-demo-link` внизу сайдбара, кнопка в hero обзора) + QA-проверка перехода; share-пакет `share/ui-kit-showcase.zip` (лаунчер, витрина, демо, dist, README) и раздел README «Показать без VPS» — чтобы показать кит без сервера/публикации.
- 2026-12-24 — Деплой на GitHub Pages: `.github/workflows/pages.yml` (`build`/`check`/`demo-audit`/`pages` → `upload-pages-artifact@v3` → `deploy-pages@v4`) и `tools/pages.mjs` (`_site/`: лаунчер + dist + showcase + demo + favicon + `.nojekyll`), `npm run pages`; `.gitignore` (`_site/`, дубли share-пакета); проверено под подпапкой `/ui-kit/`; README — пошаговый деплой.
- 2026-12-24 — Итерация 4, волна 4B закрыта (инженерное качество). (1) `tools/qa.mjs` разбит на оркестратор + стенд `tools/qa/harness.mjs` + 17 модулей `tools/qa/*.mjs`, параллельность `QA_JOBS=3`, буферизованный вывод и итоговый счётчик `ok/fail`: **223 ok, 0 fail за 202 с** (было ~12 мин). (2) Чистые функции вынесены в `src/core/pure.js` (`UIKit.util.*`: интерполяция, `pageItems`, `snapValue`, `formatSize`, даты, поиск), 6 unit-тестов `tests/pure.test.mjs` (`npm run unit`). (3) `tools/a11y.mjs` (axe-core 4.14.1, WCAG 2.1/2.2 AA): 77 страниц — 0 нарушений; исправлены DatePicker aria, `pre` CodeBlock/примеров (`tabindex="0"`), `role="img"` GlowChart, контраст accent-Badge, `aria-disabled` у Field; добавлен `@media (forced-colors)` слой в `utilities.css`; forced-colors (5 страниц) и zoom 200% (12 страниц + демо) — ✓. (4) `tools/visual.mjs`: 24 состояния (dark/light/390), эталон `tests/visual/baseline/`, порог 0.1%, внешние шрифты блокируются — 24/24 ✓ (в CI не вынесен из-за платформенных шрифтов). (5) Ревизия токенов: 59 из 176 — публичный резерв, `docs/tokens-audit.md`. (6) `check.mjs` — мягкий бюджет gzip (90/160 КБ, факт 64.5/113.6); showcase/demo переведены на `.min`-сборку и ленивую загрузку демо (8 запросов вместо 82); `tools/perf.mjs` (Playwright+CDP) — смоук на GitHub Pages/локально, в CI `perf --local`. (7) CI дополнен шагами `unit`, `a11y`, `perf --local`; README/AGENTS/a11y-audit/share-архив обновлены. Следующая — волна 4C (DX и упаковка для агентов).
