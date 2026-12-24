# ui-kit — a11y-аудит v1.0.0

> Дата: 2026-12-23 · Версия кита: 1.0.0 · Ориентир: **WCAG 2.2 AA** (для интерактивных компонентов и текста).
> Часть проверок автоматизирована в `tools/qa.mjs` (блоки «Волна 5 — контраст токенов и a11y-смоук», «i18n», «Волна 6», «Волна 7», «RTL», сценарии `inert` в Modal/Drawer/CommandPalette/Sidebar и демо), часть — чек-лист ручной проверки ниже.

## 1. Автоматические проверки (QA)

| Проверка | Как | Результат |
| --- | --- | --- |
| Контраст токенов | 17 пар × 2 темы × 3 акцента + 6 пар «текст поверх стекла» (`surface-glass-strong` / `surface-glass` на `--ui-bg`) × 3 текстовых тона × 2 × 3 = 138 замеров; полупрозрачные цвета композитятся на фон; формула WCAG 2.x | **138/138 ≥ 4.5**, минимум **4.68** (`light/violet text-dim on bg`) |
| Доступные имена | Все видимые `button`, `a[href]`, `[role=button/tab/radio/slider/switch/combobox/menuitem/option]` на 75 страницах витрины и в демо | 0 нарушений |
| Метки полей | Все видимые `input`, `select`, `textarea`: `aria-label`, `aria-labelledby`, `title`, `label[for]` или `label`-предок | 0 нарушений |
| Изображения | `img` без `alt` | 0 |
| Уникальность `id` | Дубли `id` в документе | 0 |
| `tabindex > 0` | Положительный tabindex | 0 |
| Структура | `lang="ru"`, `meta[name=viewport]`, ровно один `h1` | ✓ на всех страницах |
| Клавиатура и фокус | Сценарии QA: Modal (focus trap, Tab-цикл, Esc, возврат фокуса), Drawer, Confirm (фокус на «Отмене»), Popover (Esc → триггер), DropdownMenu (↑/↓/Home/End, Esc → триггер), CommandPalette (⌘K, ↑/↓/Enter/Esc, focus trap), Sidebar off-canvas, Tabs (←/→/Home/End, disabled пропускаются), Accordion (↑/↓/Enter), Segmented (radiogroup), Select (combobox/listbox, поиск), Slider (клавиатура, диапазон не пересекается), Stepper (spinbutton, Home/End), FileUpload (кнопка-зона Enter/Space, удаление), Toast (Esc не требуется — закрытие кнопкой/таймером) | ✓ |
| `prefers-reduced-motion` | Глобальная страховка в `utilities.css` (`animation/transition-duration: .01ms !important`, `scroll-behavior: auto`) + JS-ветки `UIKit.motion.reduced`; QA: сценарии демо и волны 2 при `reducedMotion: 'reduce'` (0 анимаций) | ✓ |
| `inert`-фон модальных слоёв | QA: Modal (фон получает `inert`, `inertLayers=1`, Select-портал внутри модалки не inert), Drawer, CommandPalette, Sidebar off-canvas (контент inert, backdrop кликабелен); вложенная палитра ⌘K поверх Modal (модалка inert, `locks=2`, `inertLayers=2`); после закрытия `inert` снят, фокус возвращён; Collapsible помечает закрытую панель `inert` | ✓ |
| Волна 6 (итерация 2) | QA: 14 новых страниц (1440/390), Toggle/ToggleGroup (click, стрелки, roving tabindex, multiple), Collapsible (inert, высота 0), ScrollArea (PageDown), Resizable (drag, Home/Shift+Arrow, двойной клик, aria-value*), InputOTP (вставка с буквой, ячейки, complete, Backspace, text/invalid), Combobox (фильтр, Enter, Esc-возврат, strict blur, clear, free), Calendar (min/max, стрелки, границы месяцев, range, en-US), DatePicker (портал, фокус, выбор, range, Esc, clear), ContextMenu (ПКМ, Shift+F10, стрелки, Esc, danger), HoverCard (hover, «мост», focus, Tab в панель, Esc), NavigationMenu (hover, клик, переключение, стрелки, Esc), Menubar (roving, ←/→, выбор, Esc, в экране); мобильные 390 для NavigationMenu/Menubar/DatePicker | ✓ |
| Волна 7 (итерация 3) | QA: 7 новых страниц (1440/390), DataTable (сортировка asc→desc→none с `aria-sort`, select-all/indeterminate, сброс, выбор строки, пагинация, `setPageSize`, `aria-busy` + скелетон, пустое состояние EmptyState), Chart (area/bar/line, легенда, оси, тултип по ←/→/End/Esc и наведению, `setData`, пустые данные, скрытая таблица с `caption`/`scope`, ResizeObserver), MessageScroller (старт у низа, `role="log"`, `aria-live`, кнопка «К новым сообщениям» 44px, `atbottom`, отправка формы, стриминг), CodeBlock (шапка, жёлоб `aria-hidden`/`user-select:none`, копирование + фолбэк + ошибка, `role="status"`), Message (роли, `data-continued`, plain, стриминг), Attachment (готово/загрузка/ошибка, `progressbar`, удаление), Trace (`details/summary` ≥48px, 4 статуса, вложенные детали, смена `data-status`) | ✓ |
| RTL | QA на `#/tokens` с фикстурой `[data-rtl-fixture][dir="rtl"]` (1440 и 390): зеркалирование Message (assistant справа/start, user слева/end), колонок DataTable и LTR-чисел, кнопок DatePicker; Switch-бегунок влево; порталы Select/DatePicker/DropdownMenu получают `dir="rtl"`, выровнены по inline-start (правый край триггера) и остаются в экране; календарь зеркалирован (пн справа), `ArrowLeft` → следующий день; Slider зеркалит значение (20% справа, `←` увеличивает); переполнения нет | ✓ |

## 2. Контраст токенов (измерено в браузере, WCAG 2.x)

Полупрозрачные токены (`--ui-text-muted`, `--ui-text-dim`, `--ui-*-soft`) композитятся на соответствующий фон. В v1.0.0 `--ui-text-dim` поднят (тёмная `.42 → .50`, светлая `.44 → .58`), а светлые статусные цвета чуть затемнены — все пары прошли AA ≥ 4.5.

| Пара | dark/violet | dark/mint | dark/mono | light/violet | light/mint | light/mono |
| --- | --- | --- | --- | --- | --- | --- |
| `text` на `bg` | 18.05 | 18.05 | 18.05 | 17.95 | 17.95 | 17.95 |
| `text` на `surface` | 16.99 | 16.99 | 16.99 | 19.52 | 19.52 | 19.52 |
| `text` на `bg-elev-2` | 17.02 | 17.02 | 17.02 | 19.52 | 19.52 | 19.52 |
| `text-muted` на `bg` | 7.09 | 7.09 | 7.09 | 5.38 | 5.38 | 5.38 |
| `text-muted` на `surface` | 6.97 | 6.97 | 6.97 | 5.53 | 5.53 | 5.53 |
| `text-muted` на `bg-elev-2` | 6.97 | 6.97 | 6.97 | 5.53 | 5.53 | 5.53 |
| `text-dim` на `bg` | 4.90 | 4.90 | 4.90 | 4.68 | 4.68 | 4.68 |
| `text-dim` на `surface` | 4.91 | 4.91 | 4.91 | 4.80 | 4.80 | 4.80 |
| `accent` на `bg` | 5.82 | 11.88 | 18.03 | 5.97 | 4.91 | 17.09 |
| `accent` на `surface` | 5.48 | 11.18 | 16.97 | 6.50 | 5.34 | 18.58 |
| `accent-contrast` на `accent` | 5.75 | 11.28 | 17.72 | 6.50 | 5.34 | 18.58 |
| `success` на `surface` | 11.18 | 11.18 | 11.18 | 5.94 | 5.94 | 5.94 |
| `warning` на `surface` | 10.62 | 10.62 | 10.62 | 6.17 | 6.17 | 6.17 |
| `danger` на `surface` | 6.41 | 6.41 | 6.41 | 6.03 | 6.03 | 6.03 |
| `info` на `surface` | 9.11 | 9.11 | 9.11 | 5.78 | 5.78 | 5.78 |
| `success` на `success-soft` | 9.62 | 9.62 | 9.62 | 4.75 | 4.75 | 4.75 |
| `warning` на `warning-soft` | 9.20 | 9.20 | 9.20 | 4.93 | 4.93 | 4.93 |
| `danger` на `danger-soft` | 5.97 | 5.97 | 5.97 | 4.80 | 4.80 | 4.80 |
| `info` на `info-soft` | 8.03 | 8.03 | 8.03 | 4.69 | 4.69 | 4.69 |

> Минимальный запас — 4.68 (text-dim в светлой теме). Дополнительно проверены 36 пар «текст (`text`, `text-muted`, `text-dim`) поверх стекла» — слои `--ui-surface-glass-strong` и `--ui-surface-glass`, скомпозитенные на `--ui-bg`: все ≥ 4.5 (входят в 138 замеров QA). Декоративные элементы (`--ui-line`, `--ui-line-strong`) не являются текстом контента и по WCAG не нормируются; placeholder — 56% текста (контраст ≥ 4.5 на поверхности и на стекле).

## 3. Ручной чек-лист по компонентам

| Группа | Семантика | Клавиатура | ARIA / фокус | Примечания |
| --- | --- | --- | --- | --- |
| Button, IconButton, Link | `<button type="button">`, `<a href>`; disabled — атрибут `disabled` / `aria-disabled` | Enter/Space, Tab | `:focus-visible`; у IconButton обязателен `aria-label` | loading: `data-state="loading"` + `aria-busy="true"` |
| Badge, Avatar, Spinner | текст/`role="img"` + `aria-label`; Spinner `role="status"` | — | `aria-hidden` у декоративных частей | Skeleton-группы получают `role="status"` |
| Field, Input, Textarea, Select, Checkbox, Radio, Switch | нативные `input`/`select`/`textarea` в `label` или с `label[for]` | Tab, стрелки, Enter/Space | Field: `aria-describedby`, ошибка `role="alert"`, `aria-invalid`; Select-триггер `combobox` + `listbox`, нативный select — источник значения; Switch — `role="switch"` | Textarea авто-рост не ломает считывание |
| Segmented, Tabs | `radiogroup` / `tablist` + `tab`/`tabpanel` | стрелки, Home/End, Tab | `aria-checked`, `aria-selected`, `aria-controls/labelledby`; roving tabindex | бегунок декоративен (`aria-hidden`) |
| Accordion | кнопки-заголовки + `region` | ↑/↓/Home/End, Enter/Space | `aria-expanded`, `aria-controls`, `aria-labelledby`; без JS панели открыты | высота анимируется, контент не теряется |
| Breadcrumbs, Pagination | `nav[aria-label]`, `ol`; кнопки страниц | Tab, ←/→ (Pagination) | `aria-current="page"`, `aria-label` у страниц и стрелок; фокус сохраняется после перерисовки | компактный режим < 420px |
| Header, Sidebar, Footer | `header`, `nav[aria-label]`, `aside`, `footer` | Tab, Esc (меню/off-canvas) | `aria-expanded/controls` у бургеров; focus trap, scroll-lock и `inert`-фон контента у Sidebar на мобильных; `aria-current="page"` | ссылки панели ≥ 44px |
| DropdownMenu, Popover, Tooltip | `role="menu"`/`menuitem`, `dialog`, `tooltip` | ↑/↓/Home/End, typeahead, Esc, Tab | `aria-haspopup/expanded/controls`; возврат фокуса на триггер; Tooltip — `aria-describedby` | Tooltip не для интерактивного контента |
| Modal, Drawer, Confirm, CommandPalette | `dialog`/`alertdialog` + `aria-modal`, `listbox`/`option` | focus trap, Esc, Tab | возврат фокуса; `inert`-фон (`UIKit.overlays.inertBackground`, активен верхний слой); `aria-labelledby/describedby`; Confirm — фокус на «Отмене»; CommandPalette — `aria-activedescendant` | `data-static` отключает закрытие по фону/Esc осознанно |
| Toast, Alert | `role="status"` (danger/alert — `role="alert"`), `aria-live="polite"` | кнопка закрытия/действия в Tab-порядке | пауза таймера при hover/focus; текст ошибок — в `Alert`/`Field` | тост не единственный носитель важной информации |
| Card, Stat, Steps, Table, EmptyState | `article`, `ol`, `table` + `th`/`caption`, заголовки | — | `aria-current="step"` у активного шага; Table: `th`, `caption`, `data-label` для stack-режима | Table в stack-режиме сохраняет `thead` для скринридеров |
| Slider, Stepper | `role="slider"` (бегунки), `role="spinbutton"` (поле) | стрелки, PageUp/Down, Home/End, Enter/Esc | `aria-valuemin/max/now/valuetext`, `aria-label` («… — минимум/максимум») | `valuenow` — машинное число, `valuetext` — человеческое («4,5%») |
| FileUpload | `button`-зона + скрытый `input[type=file]`, список `ul/li` | Tab, Enter/Space, кнопки удаления | `aria-label` у зоны/удаления, `role="status"` для добавления/отклонения | drag-and-drop — дополнение, не замена кнопке |
| Toggle, ToggleGroup | `button` + `aria-pressed`; группа `role="group"` | Enter/Space; single — ←/→/↑/↓/Home/End (roving tabindex) | `aria-pressed` синхронизируется с состоянием; `disabled` пропускается | Toggle — независимое вкл/выкл, ToggleGroup — один/несколько |
| Collapsible | кнопка-триггер + `region` | Enter/Space, Tab | `aria-expanded/controls`, `role="region"`, закрытая панель `inert` | без JS панель раскрыта |
| Combobox | `input[role=combobox][aria-controls]` + `listbox`/`option` | ↑/↓/Home/End, Enter, Esc, Tab, печать | `aria-expanded`, `aria-activedescendant`, `aria-selected`, `aria-autocomplete="list"` | strict сбрасывает несовпавший текст при уходе; free разрешает произвольный |
| Calendar, DatePicker | `table[role=grid]`, `gridcell` с кнопками-днями; DatePicker — `dialog`-попап | стрелки, Home/End, PageUp/Down, Shift+PageUp/Down, Enter/Space, Esc | `aria-selected`, `aria-current="date"`, roving tabindex, `aria-label` дней из локали; DatePicker — `aria-expanded/controls`, возврат фокуса | DatePicker монтирует Calendar в портал body |
| InputOTP | один настоящий `input` (прозрачный поверх ячеек) + декоративные `aria-hidden` ячейки | ввод, вставка, Backspace, стрелки, Tab | `aria-label`, `inputmode`, `autocomplete="one-time-code"`, `aria-invalid`; `data-complete` | не использовать для паролей/длинных текстов |
| ContextMenu, HoverCard | `role="menu"`/`menuitem`; `dialog` у HoverCard | ПКМ/Shift+F10/ContextMenu, ↑/↓/Home/End/typeahead, Enter/Space, Esc, Tab; HoverCard — focus, Tab в панель, Esc | фокус на пунктах/в панели, возврат фокуса, `aria-expanded/controls`, `aria-haspopup` | меню/HoverCard порталятся в body |
| NavigationMenu, Menubar | `nav`/`ul`/`button`/`a`; Menubar — `role="menubar"`/`menuitem`/`menu` | ←/→, ↓/Enter/Space, ↑/↓/Home/End, Esc, Tab | `aria-expanded/controls`, `aria-haspopup`, roving tabindex; на ≤768px NavigationMenu — вертикальный аккордеон | оба закрываются по клику вне и уходу фокуса |
| AspectRatio, ScrollArea, Resizable | CSS-контейнеры; Resizable — `role="separator"` с `tabindex="0"` | ScrollArea — `tabindex="0"` (нативная прокрутка); Resizable — ←/→ или ↑/↓, Shift, Home/End, двойной клик | Resizable — `aria-orientation`, `aria-valuemin/max/now/valuetext`; ScrollArea — `role="region"` + `aria-label` в разметке | AspectRatio/ScrollArea — CSS-only |
| DataTable | реальная `<table class="ui-table">` + `thead/tbody/th[scope]`, `caption`; сортировка — `<button>` в `th` | Tab/Enter/Space по кнопкам сортировки, чекбоксам, страницам Pagination | `aria-sort` на активном `th`, `aria-label` у кнопок сортировки и чекбоксов строк, select-all с `indeterminate`; счётчик выбранных — `role="status" aria-live="polite"`; загрузка — `aria-busy` + скрытый текст | пустое состояние — `EmptyState`; таблица прокручивается внутри поверхности |
| Chart | SVG `role="img"` + скрытая таблица значений (`<table class="ui-sr-only">` с `caption`/`scope`) | область графика `role="group" tabindex="0"`: ←/→/Home/End, Esc; тултип `role="status" aria-live="polite"` | `aria-label` с заголовком и подсказкой об управлении; легенда `role="list"` | `ResizeObserver`, при reduce переходы отключены |
| Message, MessageScroller | `article`/`<time datetime>`, кнопки действий; лента — `role="log" aria-live="polite" aria-relevant="additions text"` | Tab по кнопкам действий и вложениям; viewport ленты `tabindex="0"` (нативная прокрутка); кнопка «К новым сообщениям» — `button` ≥ 44px | `aria-label` у сообщения/ленты, `aria-hidden` у аватара и индикатора набора; кнопка перехода с `aria-label` | `unicode-bidi: plaintext` для смешанных языков; RTL автоматически |
| Attachment | `div`-карточка, кнопка удаления — настоящий `button` | Tab, Enter/Space на удалении | `aria-label` у кнопки удаления, `role="progressbar" aria-valuemin/max/now` у загрузки, иконки `aria-hidden`; на coarse-указателях кнопка 44px | статусы читаются текстом (`__status`), не только цветом |
| CodeBlock | `<pre><code>` + шапка; кнопка копирования — `button` | Tab, Enter/Space; горизонтальная прокрутка `<pre>` | корень `role="group" aria-label`; результат копирования — `role="status" aria-live="polite"`; жёлоб нумерации `aria-hidden`/`user-select:none` | код и жёлоб всегда `direction: ltr`; ошибка копирования озвучивается текстом |
| Trace | нативный `<details>` + `<summary>` + `<ol>` шагов | Enter/Space на summary и вложенных `<details>` (нативно) | `summary` ≥ 48px с `:focus-visible`; маркеры `aria-hidden`; статус шага — в тексте и `data-status`; `<ol>` сообщает позицию шага | без JS раскрывается нативно; RTL зеркалирует шевроны |
| Reveal, Odometer, DotField, GlowChart, Gauge, Globe, LiquidGlass | Gauge — `role="slider"` + клавиатура; Odometer — `sr`-итог; DotField/LiquidGlass — `aria-hidden` | Gauge: стрелки, Page, Home/End | `aria-label` у графиков/глобуса; Gauge `aria-valuemin/max/now/text` | при reduce — статичные финальные состояния, без циклов |
| PromptBar + PlanCard | `form`, `textarea`, кнопки | Enter — отправить, Shift+Enter — перенос, Tab | `aria-label`, `aria-pressed` у микрофона, `sr-only` статус (`aria-live`), план — `aria-live` | запись голоса — симуляция, статус озвучивается |
| Dashboard, Pricing | семантические секции, `tablist`, `button` | Tab, стрелки, Enter/Space | Gauge/Globe внутри — отдельные доступные компоненты; `aria-live` у событийных выводов | график — `role="img"` + подпись |

## 4. Принципы, заложенные в компоненты

- **Нативные элементы — основа.** Кнопки, ссылки, поля, select, checkbox/radio/switch остаются нативными; JS добавляет поведение и ARIA поверх (прогрессивное улучшение: без JS формы и контент работают).
- **Фокус всегда видим.** `:focus-visible` с токеном `--ui-focus-ring`; внутри составных контролов (Select, PromptBar, CommandPalette) `outline: none` только там, где фокус-стиль даёт обёртка/бегунок/следующий элемент.
- **Модальные слои:** focus trap + возврат фокуса + `scroll-lock` (ref-counted) + `inert`-фон (стек слоёв, активен верхний; порталы Select/Popover/Dropdown/Tooltip и toast-регион исключены) + `Esc`; `beforeclose` (cancelable) у Modal/Drawer. `inert` снимается до возврата фокуса, чтобы инициатор снова стал фокусируемым.
- **Движение уважает `prefers-reduced-motion`:** CSS-страховка + JS-ветки; при reduce всё приходит в финальное состояние сразу.
- **Иконки декоративны** (`aria-hidden="true"`), смысл несут текст и `aria-label`.
- **RTL — через логические свойства и направление якоря:** раскладка, отступы, углы и выравнивание зеркалируются автоматически; порталы получают `dir` и inline-start-выравнивание от якоря (`UIKit.overlays.place`, Select, ContextMenu); стрелки клавиатуры и Slider учитывают направление; числовые ячейки таблиц и блоки кода сохраняют LTR-порядок. Осознанные исключения перечислены в `docs/agent-guide.md` (§19, «RTL / направление письма») и проверяются `tools/check.mjs` как warning-список.

## 4a. Автопрогон axe-core, forced-colors и zoom 200% (итерация 4B, 2026-12-24)

`npm run a11y` (`tools/a11y.mjs`, dev-only `axe-core` 4.14.1 + Playwright) — отдельный от QA прогон, входит в CI:

| Проверка | Охват | Результат |
| --- | --- | --- |
| axe-core WCAG 2.0/2.1/2.2 A+AA (`wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`) | 75 страниц витрины (`#/id`), демо «Halo», лаунчер | **0 нарушений** на 77 страницах |
| forced-colors (Windows High Contrast, эмуляция `forcedColors: 'active'`) | видимые контролы (button/a/input/select/textarea/role=*), наличие CSS `@media (forced-colors)` | все контролы сохраняют размеры; в `utilities.css` добавлен слой HCM: фокус `Highlight`, рамки контролов/оверлеев, заливки Checkbox/Radio/Switch/Progress/Slider системными цветами |
| zoom 200% / reflow (720×450 @2x = 1440×900 при 200%) | 12 ключевых страниц витрины + демо | без горизонтального скролла |

Исправлено по итогам axe: `aria-expanded`/`aria-haspopup` перенесены с текстового `input` DatePicker на кнопку-триггер; `tabindex="0"` у прокручиваемых `pre` в CodeBlock и примерах витрины; `role="img"` для GlowChart с `aria-label`; контраст акцентного Badge (`--ui-accent-hover` на `--ui-accent-soft`, было 4.49 → AA); `aria-disabled="true"` на демо-обёртках недоступных Field; ссылка-бренд витрины без конфликтующего `aria-label`.

## 5. Что осталось за рамками (осознанно)

- Ручной прогон скринридерами (NVDA/VoiceOver) — автоматика проверяет имена/метки/ARIA-атрибуты, но не дикторскую речь; рекомендуется перед продакшеном конкретного продукта.
- `forced-colors` покрыт базовым HCM-слоем (фокус, рамки, контролы, прогресс/ползунок); декоративные градиенты и тени в HCM намеренно отключаются системой.
- Даты/время в демо — статичные строки (без `time`-элементов), это данные демо, а не компонент.
