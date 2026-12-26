# ui-kit — гайд для агентов

> Как пользоваться библиотекой `ui-kit` в проекте: подключение, правила, токены, компоненты, события, API и рецепты.
> Версия кита: 1.0.0 · Язык интерфейсов: русский · Zero dependencies: vanilla CSS + JS, без сборки, работает с `file://`. Все 76 компонентов из инвентаря готовы (52 из v1.0 + 14 из итерации 2 + 7 из итерации 3 + 3 из 4D: SplitButton, TagInput, TreeView).
> Этот файл сверяется с `showcase/manifest.js` чекером `tools/check.mjs` — не удаляй маркеры `inventory` и не расходись с манифестом.
> Машинно-читаемый реестр: `dist/registry.json` (`ui-kit/registry@1`, генерируется `tools/registry.mjs`, синхронность проверяет `tools/check.mjs`) — по каждому из 76 компонентов: id, категория, файлы, корневой селектор, селекторы, классы `.ui-*`, data-атрибуты, JS-имена, API, события `ui:*`, ключи локали. Подключение: `import registry from 'ui-kit/registry.json'` (или `dist/registry.json`).
> TypeScript: `dist/ui-kit.d.ts` (`tools/types.mjs`, проверка `tsc` в `check.mjs`) — `UIKit`, API компонентов через `UIKit.get`, события (`UIKit.EventName`), ключи локали (`UIKit.LocaleKey`), id компонентов (`UIKit.ComponentId`).
> MCP и CLI: `node tools/mcp.mjs` (stdio MCP-сервер: `ui_kit_search`, `ui_kit_list_components`, `ui_kit_get_component`, `ui_kit_get_guide`, `ui_kit_locale_keys`, `ui_kit_setup`) и `node tools/cli.mjs search|show|list|guide|locale|setup|install|mcp` — поиск компонента, его разметка/API/события/локаль/раздел гайда, установка сборки в проект. Живая песочница на витрине — кнопка «Песочница» в топбаре (редактор разметки + превью).

## 1. Подключение (30 секунд)

```html
<!doctype html>
<html lang="ru" data-ui-theme="dark" data-ui-accent="violet">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <!-- Шрифты необязательны: есть системный фолбэк. Самохостинг Geist / Geist Mono (SIL OFL) -->
  <link rel="stylesheet" href="dist/ui-kit.fonts.css">
  <link rel="stylesheet" href="dist/ui-kit.css">
</head>
<body class="ui-root">
  <!-- разметка: классы ui-* и data-ui-* -->
  <script src="dist/ui-kit.js"></script>
</body>
</html>
```

- `data-ui-theme`: `dark` | `light`; **не указывать** = `auto` (по `prefers-color-scheme`, без предпочтений — dark).
- `data-ui-accent`: `violet` (по умолчанию) | `mint` | `mono`. Атрибуты можно ставить на `<html>` или на любой контейнер (локальный скоуп).
- `class="ui-root"` на `<body>` (или корне приложения) включает базовую типографику и сброс.
- JS-компоненты монтируются автоматически (в т.ч. для HTML, вставленного позже, — через `MutationObserver`). Ручная инициализация не нужна.
- Шрифты: `Geist` и `Geist Mono` — единственные; без них используется системный стек. Самохостинг: `dist/ui-kit.fonts.css` + `dist/fonts/*.woff2` (9 сабсетов, ~95 КБ, SIL OFL, ленивая загрузка по `unicode-range`), без Google Fonts.

Анти-FOUC (до первой отрисовки, в `<head>`):

```html
<script>
(function () {
  try {
    var d = document.documentElement;
    var t = localStorage.getItem('ui-kit:theme');
    if (t === 'dark' || t === 'light') d.setAttribute('data-ui-theme', t);
    var a = localStorage.getItem('ui-kit:accent');
    if (a === 'mint' || a === 'mono') d.setAttribute('data-ui-accent', a);
  } catch (e) {}
})();
</script>
```

## 2. Жёсткие правила

1. **Только токены.** Цвета, отступы, радиусы, тени, длительности и кривые — через `var(--ui-*)`. Raw `#hex`, `rgb()`, `rgba()`, `hsl()` в своих стилях запрещены (исключение — сам `tokens.css`). Свои CSS-переменные называй с префиксом `--ui-*` (например `--ui-hero-h`).
2. **Неймспейсы.** Классы кита — `.ui-*`, JS-маркеры — `data-ui-*`, события — `ui:<компонент>:<действие>`, глобал — `UIKit`. Свои классы проекта — со своим префиксом (`.app-*`, `.page-*`), не `ui-*`.
3. **Никаких внешних margin у компонентов.** Раскладка — `display: flex/grid` + `gap`, либо утилиты `.ui-stack`, `.ui-cluster`, `.ui-grid`, `.ui-container`, `.ui-section`. Не оборачивай каждый компонент в лишние `div`.
4. **Нативные элементы и доступность.** `<button type="button">`, `<a href>`, `<input>`, `<select>`, `<textarea>`; у иконочных кнопок обязателен `aria-label`; иконки — `aria-hidden="true"`; состояния — `aria-*` (`aria-invalid`, `aria-busy`, `aria-expanded`, `aria-live`).
5. **Иконки — inline SVG 24×24** с классом `ui-icon`, `fill="none"`, `stroke="currentColor"`, `stroke-width="1.8"`, `stroke-linecap="round"`, `stroke-linejoin="round"`, `aria-hidden="true"`. Никаких эмодзи и иконочных шрифтов.
6. **Тач-таргеты ≥ 44px.** Размеры контролов: `sm` 36px · `md` 44px (по умолчанию) · `lg` 52px.
7. **Не переопределяй внутренности компонентов** (`.ui-btn__…`, `.ui-gauge__tick` и т.п.), если нет явной необходимости. Кастомизация — через токены и переменные компонентов (`--ui-gauge-size`, `--ui-globe-size`, `--ui-chart-aspect`, `--ui-skeleton-w/h`). `!important` не использовать.
8. **Тексты — человеческие, на языке проекта**, без «New ✨» и канцелярита. Заголовки — 600, tracking −0.01…−0.03em; числа — `font-variant-numeric: tabular-nums`.
9. **Движение — по языку кита:** ease-out входы, `--ui-ease-liquid` для жидких бегунков, пружины `UIKit.motion.springs`, без bounce-кривых; `prefers-reduced-motion` — статика (кит уже соблюдает).
10. **Тема и акцент** применяются сами: не хардкодь «тёмные» цвета и не рисуй свои палитры — используй семантические токены (`--ui-surface`, `--ui-text-muted`, `--ui-accent`, …).
11. **HTML-шаблоны** в JS-строках компонентов кита не содержат статических `id="…"` (динамические id — через DOM API). В своём приложении `id` использовать можно.
12. **Контент — из разметки или API**, а не из JS компонента: тексты, пункты, тарифы, периоды передавай атрибутами, разметкой или через API (`setPlans`, `setPeriods`, `showPlan`). Встроенные микротексты (aria-label, объявления, пустые состояния) переопределяются через `UIKit.locale.set({...})` до монтирования — см. §3 «Локаль и микротексты».

## 3. Темы, акценты, ядро

```js
UIKit.theme.get();        // 'auto' | 'dark' | 'light'
UIKit.theme.resolved();   // 'dark' | 'light' (фактическая)
UIKit.theme.set('dark');  // + сохраняет в localStorage ('ui-kit:theme'); { persist: false } — без сохранения
UIKit.theme.toggle();     // auto/dark/light → противоположная фактической
UIKit.accent.get();       // 'violet' | 'mint' | 'mono' | зарегистрированный пользовательский
UIKit.accent.set('mint'); // + сохраняет ('ui-kit:accent')

// Свои акценты (больше трёх): пара light/dark — остальные токены выводятся автоматически
UIKit.accent.define('sunset', { light: '#c2410c', dark: '#fb923c' });
UIKit.accent.set('sunset');
UIKit.accent.options;     // ['violet', 'mint', 'mono', 'sunset']
UIKit.accent.undefine('sunset');
```

- Пользовательский акцент пишется в `<style data-ui-accent-defs>` как `[data-ui-accent="sunset"]{ --ui-accent… }`; можно передать и полный набор `{ accent, hover, active, contrast, soft, softer, glow }`. Встроенные имена `violet/mint/mono` заняты; `define` с невалидным именем/токенами логирует ошибку и ничего не меняет. Альтернатива без JS — переопределить `--ui-accent*` на `:root`/контейнере. В витрине и демо «Halo» `sunset` зарегистрирован как пример (`UIKit.accent.define('sunset', { light: '#c2410c', dark: '#fb923c' })`); `define` вызывается до синхронизации свитчей, а сохранённый `ui-kit:accent` применяется автоматически при регистрации — даже если на `<html>` статически указан `data-ui-accent="violet"` (сохранённый выбор пользователя важнее значения по умолчанию).
- События на `<html>` (всплывают до `document`): `ui:themechange { theme, accent, resolved }`, `ui:accentchange { accent }`.
- Смена темы для canvas/WebGL-эффектов происходит автоматически (палитра читается из токенов).

```js
UIKit.version;                   // '1.0.0'
UIKit.components();              // имена зарегистрированных JS-компонентов
UIKit.get(el, 'gauge');          // API компонента (или null); без второго аргумента — объект всех API элемента
UIKit.get(el, 'prompt-bar').setBusy(false);
UIKit.mount(el);                 // принудительно просканировать поддерево (обычно не нужно — есть MutationObserver)
UIKit.destroy(el);               // размонтировать компоненты в поддереве (чистит слушатели/тикеры/контексты)
UIKit.ready(fn);                 // DOMContentLoaded или сразу
UIKit.on(target, type, fn, opts); // addEventListener, возвращает функцию отписки
UIKit.emit(el, 'ui:my:event', detail); // CustomEvent с bubbles: true
UIKit.motion.reduced;            // live-флаг prefers-reduced-motion
UIKit.motion.springs;            // { soft, base, snappy, tight, wobble } → { w, z }
UIKit.motion.spring(x, 'snappy'); // 0→1 пружина
UIKit.util;                      // { clamp, lerp, seg, easeOut, easeOutQuart, easeOutQuint, easeInOut, easeInOutQuint, spring, kick }
UIKit.ticker.add(fn) → off;      // единый rAF: fn(dt, ts)
UIKit.raf(fn);                   // один кадр
UIKit.color('--ui-accent', el);  // { r, g, b, a } из токена (для canvas)
UIKit.rgba(color, alpha?);       // 'rgba(r,g,b,a)'
UIKit.overlays.inertBackground(el); // сделать фон inert (активен верхний слой); вернёт идемпотентный release()
UIKit.overlays.inertLayers;      // число активных слоёв inert-фона
UIKit.locale.set({ 'select.placeholder': 'Choose…' }); // переопределить микротексты (см. ниже)
UIKit.locale.t('pagination.page', { n: 3 });           // 'Страница 3' (или ваш шаблон '{n}')
```

**Динамическая разметка.** После `container.innerHTML = '…'` компоненты монтируются в микрозадаче. Чтобы вызвать API сразу, используй событие `ui:<name>:mount` на элементе, `requestAnimationFrame` или `setTimeout(…, 0)`:

```js
box.innerHTML = '<div class="ui-gauge" data-ui-gauge data-value="40" aria-label="Доля"></div>';
requestAnimationFrame(() => {
  const gauge = box.querySelector('[data-ui-gauge]');
  UIKit.get(gauge, 'gauge').set(72);
});
```

### Локаль и микротексты (`UIKit.locale`)

Встроенные микротексты кита (aria-label, live-объявления, пустые состояния, подсказки, единицы) по умолчанию русские и собраны в словаре `UIKit.locale`. Приложение переопределяет их **до монтирования** (строки, которые компонент читает при рендере/действии, подхватятся и позже):

```js
UIKit.locale.set({
  'select.placeholder': 'Choose…',
  'pagination.page': 'Page {n}',
  'pagination.current': 'Page {n}, current'
});
UIKit.locale.t('pagination.page', { n: 3 }); // 'Page 3'
UIKit.locale.get('select.placeholder');      // 'Choose…'
UIKit.locale.t('pagination.page');           // 'Page {n}' — незаполненные плейсхолдеры остаются
UIKit.locale.set({ 'select.placeholder': null }); // снять точечное переопределение
UIKit.locale.reset();                        // вернуть все русские дефолты (set(null) — тоже)
UIKit.locale.define({ 'my.key': '…' });      // зарегистрировать свои дефолты (для авторов компонентов)
UIKit.locale.get();                          // объединённый словарь (дефолты + переопределения), копия
```

- Плейсхолдеры — `{name}`; `t(key, vars)` — псевдоним `get(key, vars)`; неизвестный ключ возвращает сам ключ.
- API: `define(map)` (дефолты, обычно в компонентах), `set(map | null)` (переопределения; `null`/`undefined` очищают), `get(key?, vars?)`, `t(key, vars)`, `reset()`.
- Все 95 ключей по компонентам:
  - `tag-input.label | tag-input.placeholder | tag-input.remove` (`{tag}`) `| tag-input.added` (`{tag}`) `| tag-input.removed` (`{tag}`) `| tag-input.limit` (`{max}`) `| tag-input.duplicate` (`{tag}`)
  - `tree-view.label`
  - `select.label | select.placeholder | select.empty`
  - `stepper.label | stepper.decrease | stepper.increase`
  - `slider.label | slider.rangeMin | slider.rangeMax` (плейсхолдер `{label}`)
  - `pagination.label | pagination.prev | pagination.next | pagination.page | pagination.current` (`{n}`)
  - `file-upload.title | file-upload.listLabel | file-upload.remove` (`{name}`) `| file-upload.added` (`{count}`) `| file-upload.addedRejected` (`{added}`, `{rejected}`) `| file-upload.removed` (`{name}`) `| file-upload.cleared | file-upload.rejectType` (`{name}`) `| file-upload.rejectSize` (`{name}`, `{max}`, `{unit}`) `| file-upload.rejectDuplicate` (`{name}`) `| file-upload.rejectCount` (`{max}`) `| file-upload.rejectGeneric` (`{name}`) `| file-upload.unitB | file-upload.unitKb | file-upload.unitMb`
  - `command-palette.label | command-palette.list | command-palette.defaultGroup | command-palette.emptyTitle | command-palette.emptyText`
  - `confirm.label | confirm.title | confirm.ok | confirm.cancel`
  - `toast.region | toast.close`
  - `header.open | header.close`
  - `popover.label | gauge.label | globe.label | dropdown-menu.label`
  - `prompt-bar.recording | prompt-bar.recorded | prompt-bar.recordEmpty | prompt-bar.sent`
  - `resizable.label | resizable.value` (`{value}`) `| input-otp.label`
  - `combobox.label | combobox.toggle | combobox.clear | combobox.empty`
  - `calendar.label | calendar.prev | calendar.next`
  - `date-picker.label | date-picker.placeholder | date-picker.placeholderRange | date-picker.toggle | date-picker.clear`
  - `context-menu.label | hover-card.label`
  - `data-table.selected` (`{count}`) `| data-table.clear | data-table.empty | data-table.loading | data-table.selectAll | data-table.selectRow` (`{name}`) `| data-table.sort` (`{label}`) `| data-table.pages | data-table.range` (`{from}`, `{to}`, `{total}`)
  - `chart.label | chart.noData | chart.series | chart.hint`
  - `message-scroller.label | message-scroller.jump`
  - `code-block.label | code-block.copy | code-block.copied | code-block.error | code-block.copyLabel`
- **Что не в словаре:** контент, который вы передаёте в разметке/API, и русские дефолтные данные блоков `Dashboard` / `Pricing` (`setPeriods`, `setPlans`) — их переопределяйте через API или разметку. Тексты внутри `data-ui-tooltip="…"`, `data-confirm-title="…"`, `data-upload-title="…"` и т.п. тоже ваши.
- Пример переопределения перед инициализацией:

```html
<script src="dist/ui-kit.js"></script>
<script>
  UIKit.locale.set({ 'file-upload.unitMb': 'MB', 'toast.close': 'Close' });
</script>
<!-- ниже — разметка; компоненты смонтируются на DOMContentLoaded уже с новыми строками -->
```

## 4. Токены и утилиты

### Цвета (семантические)

| Назначение | Токены |
| --- | --- |
| Фоны | `--ui-bg`, `--ui-bg-elev-1`, `--ui-bg-elev-2`, `--ui-bg-sunken` |
| Поверхности | `--ui-surface`, `--ui-surface-hover`, `--ui-surface-active`, `--ui-surface-glass`, `--ui-surface-glass-strong`, `--ui-overlay` |
| Текст | `--ui-text`, `--ui-text-muted`, `--ui-text-dim`, `--ui-text-placeholder`, `--ui-text-inverse` |
| Линии | `--ui-line`, `--ui-line-strong`, `--ui-line-glass`, `--ui-frame-gradient` |
| Акцент | `--ui-accent`, `--ui-accent-hover`, `--ui-accent-active`, `--ui-accent-contrast`, `--ui-accent-soft`, `--ui-accent-softer`, `--ui-accent-glow` |
| Статусы | `--ui-success`, `--ui-warning`, `--ui-danger`, `--ui-info` (+ `-soft`, `--ui-danger-contrast`) |
| Прочее | `--ui-focus-ring`, `--ui-selection`, `--ui-highlight`, `--ui-mist-1/2`, `--ui-scrim-fade`, `--ui-glow` |
| Тени/блюр | `--ui-shadow-1/2/3`, `--ui-blur-sm/md/lg` |

### Материал «стекло»

| Токен | Назначение |
| --- | --- |
| `--ui-glass-bg` | фон стекла: градиент `--ui-surface-glass-strong` → `--ui-surface-glass` |
| `--ui-glass-line` | кромка (`--ui-line-glass`) |
| `--ui-glass-highlight` | верхний блик (`--ui-highlight`) |
| `--ui-glass-blur` | радиус blur (16px) |
| `--ui-glass-saturate` | насыщенность backdrop-filter (150%) |
| `--ui-glass-shadow` | тень стекла (`--ui-shadow-2`) |

- Токены **наследуются**: переопредели `--ui-glass-*` на `:root`, секции или контейнере — все glass-элементы внутри сменят материал (у `Select` токены с обёртки копируются на портальный список при открытии).
- `data-variant="glass"` поддерживают: `Button`, `Card`, `Input`, `Textarea`, `Select` (триггер и список), `Stepper`; CSS-фолбэк `LiquidGlass` следует тем же токенам.
- Точечная настройка поверхности поля (на инстансе): `--ui-input-bg`, `--ui-input-bg-disabled`, `--ui-input-bg-readonly`, `--ui-input-line`, `--ui-input-line-hover`, `--ui-input-line-muted`, `--ui-input-gloss` (Input, Textarea, триггер Select); у Stepper — `--ui-stepper-bg`, `--ui-stepper-line`, `--ui-stepper-gloss`.
- «Стекло» — это не только цвет: фон + `backdrop-filter: blur()` + блик + кромка + тень; контраст текста на стекле проверен AA (см. `docs/a11y-audit.md`).

### Шкалы

- **Пространство:** `--ui-space-1` = 4px, `2` = 8, `3` = 12, `4` = 16, `5` = 20, `6` = 24, `7` = 28, `8` = 32, `10` = 40, `12` = 48 … `32`.
- **Радиусы:** `--ui-radius-2xs`, `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `full`.
- **Контролы:** `--ui-control-h-sm/md/lg` (36/44/52), `--ui-control-px-sm/md/lg`, `--ui-tap-min` (44).
- **Сетка:** `--ui-container-max` (1240px), `--ui-gutter`, `--ui-section-y`.
- **Z-index:** `--ui-z-base`, `dropdown`, `sticky`, `drawer`, `modal`, `popover`, `tooltip`, `toast`.
- **Типографика:** `--ui-text-display-1/2`, `--ui-text-h1…h4`, `--ui-text-lead`, `--ui-text-body`, `--ui-text-body-sm`, `--ui-text-caption`, `--ui-text-overline`; веса `--ui-weight-regular/medium/semibold`; `--ui-font-sans`, `--ui-font-mono`.
- **Движение:** `--ui-dur-instant` 100ms, `fast` 160, `base` 240, `slow` 420, `liquid` 520, `reveal` 700, `cinematic` 800, `hero` 1400, `stagger` 70; `--ui-ease-out`, `--ui-ease-in-out`, `--ui-ease-liquid`, `--ui-ease-in`.

### Утилиты

- Раскладка: `.ui-container`, `.ui-section`, `.ui-stack` (вертикальный flex + gap), `.ui-cluster` (горизонтальный flex с переносом), `.ui-grid` (auto-fit сетка: `--ui-grid-min`, `--ui-grid-gap`).
- Текст: `.ui-text-display-1/2`, `.ui-text-h1…h4`, `.ui-text-lead`, `.ui-text-body`, `.ui-text-body-sm`, `.ui-text-caption`, `.ui-text-overline`, `.ui-text-muted`, `.ui-text-dim`, `.ui-text-accent`, `.ui-text-mono`, `.ui-text-center`, `.ui-text-gradient`.
- Сервис: `.ui-sr-only`, `.ui-truncate`, `.ui-root`.

## 5. Инвентарь компонентов

Все 76 компонентов в статусе `ready` — можно использовать: 52 из v1.0, 14 из итерации 2 (волна 6: Toggle, ToggleGroup, Combobox, Calendar, DatePicker, InputOTP, Collapsible, AspectRatio, ScrollArea, Resizable, ContextMenu, HoverCard, NavigationMenu, Menubar), 7 из итерации 3 (волна 7: DataTable, Chart, Message, MessageScroller, Attachment, CodeBlock, Trace) и 3 из итерации 4 (волна 4D: SplitButton, TagInput, TreeView). Таблица сверяется с манифестом чекером (`tools/check.mjs`): при добавлении компонента в манифест его строка должна появиться и здесь.

<!-- inventory:start -->
| id | Компонент | Группа | База | Статус |
| --- | --- | --- | --- | --- |
| button | Button | primitives | `.ui-btn` | ready |
| icon-button | IconButton | primitives | `.ui-btn.ui-icon-btn` | ready |
| split-button | SplitButton | primitives | `.ui-split-btn` | ready |
| link | Link | primitives | `.ui-link` | ready |
| badge | Badge | primitives | `.ui-badge` | ready |
| avatar | Avatar | primitives | `.ui-avatar` | ready |
| spinner | Spinner | primitives | `.ui-spinner` | ready |
| skeleton | Skeleton | primitives | `.ui-skeleton` | ready |
| divider | Divider | primitives | `.ui-divider` | ready |
| kbd | Kbd | primitives | `.ui-kbd` | ready |
| field | Field | forms | `.ui-field` | ready |
| input | Input | forms | `.ui-input` | ready |
| textarea | Textarea | forms | `.ui-textarea` | ready |
| select | Select | forms | `.ui-select-wrap > .ui-select` | ready |
| checkbox | Checkbox | forms | `.ui-checkbox` | ready |
| radio | Radio | forms | `.ui-radio` | ready |
| switch | Switch | forms | `.ui-switch` | ready |
| segmented | Segmented | forms | `.ui-segmented` | ready |
| slider | Slider | forms | `[data-ui-slider]` | ready |
| stepper | Stepper | forms | `[data-ui-stepper]` | ready |
| file-upload | FileUpload | forms | `[data-ui-upload]` | ready |
| header | Header | navigation | `.ui-header` | ready |
| tabs | Tabs | navigation | `[data-ui-tabs]` | ready |
| breadcrumbs | Breadcrumbs | navigation | `.ui-breadcrumbs` | ready |
| pagination | Pagination | navigation | `[data-ui-pagination]` | ready |
| sidebar | Sidebar | navigation | `.ui-sidebar` | ready |
| dropdown-menu | DropdownMenu | navigation | `[data-ui-dropdown]` | ready |
| command-palette | CommandPalette | navigation | `[data-ui-command-palette]` | ready |
| footer | Footer | navigation | `.ui-footer` | ready |
| card | Card | content | `.ui-card` | ready |
| accordion | Accordion | content | `[data-ui-accordion]` | ready |
| table | Table | content | `.ui-table-wrap > .ui-table` | ready |
| stat | Stat | content | `.ui-stat` | ready |
| steps | Steps | content | `.ui-steps` | ready |
| empty-state | EmptyState | content | `.ui-empty` | ready |
| modal | Modal | overlays | `.ui-modal` | ready |
| drawer | Drawer | overlays | `.ui-drawer` | ready |
| alert | Alert | overlays | `.ui-alert` | ready |
| toast | Toast | overlays | `UIKit.toast` / `.ui-toast` | ready |
| confirm | Confirm | overlays | `UIKit.confirm` | ready |
| tooltip | Tooltip | overlays | `[data-ui-tooltip]` | ready |
| popover | Popover | overlays | `[data-ui-popover]` | ready |
| progress | Progress | overlays | `[data-ui-progress]` | ready |
| reveal | Reveal | effects | `[data-ui-reveal]` | ready |
| odometer | Odometer | effects | `[data-ui-odometer]` | ready |
| dot-field | DotField | effects | `[data-ui-dot-field]` | ready |
| glow-chart | GlowChart | effects | `[data-ui-glow-chart]` | ready |
| gauge | Gauge | effects | `[data-ui-gauge]` | ready |
| globe | Globe | effects | `[data-ui-globe]` | ready |
| liquid-glass | LiquidGlass | effects | `[data-ui-liquid-glass]` | ready |
| prompt-bar | PromptBar + PlanCard | blocks | `[data-ui-prompt-bar]` | ready |
| dashboard | Dashboard | blocks | `[data-ui-dashboard]` | ready |
| pricing | Pricing | blocks | `[data-ui-pricing]` | ready |
| toggle | Toggle | forms | `.ui-toggle` | ready |
| toggle-group | ToggleGroup | forms | `.ui-toggle-group` | ready |
| combobox | Combobox | forms | `[data-ui-combobox]` | ready |
| calendar | Calendar | forms | `[data-ui-calendar]` | ready |
| date-picker | DatePicker | forms | `[data-ui-date-picker]` | ready |
| input-otp | InputOTP | forms | `[data-ui-input-otp]` | ready |
| tag-input | TagInput | forms | `.ui-tag-input` | ready |
| collapsible | Collapsible | content | `[data-ui-collapsible]` | ready |
| aspect-ratio | AspectRatio | content | `.ui-aspect` | ready |
| scroll-area | ScrollArea | content | `.ui-scroll-area` | ready |
| resizable | Resizable | content | `[data-ui-resizable]` | ready |
| context-menu | ContextMenu | overlays | `[data-ui-context-menu]` | ready |
| hover-card | HoverCard | overlays | `[data-ui-hover-card]` | ready |
| navigation-menu | NavigationMenu | navigation | `[data-ui-navigation-menu]` | ready |
| menubar | Menubar | navigation | `[data-ui-menubar]` | ready |
| tree-view | TreeView | navigation | `.ui-tree` | ready |
| data-table | DataTable | content | `[data-ui-data-table]` | ready |
| chart | Chart | content | `[data-ui-chart]` | ready |
| message | Message | ai | `.ui-message` | ready |
| message-scroller | MessageScroller | ai | `[data-ui-message-scroller]` | ready |
| attachment | Attachment | ai | `.ui-attachment` | ready |
| code-block | CodeBlock | ai | `[data-ui-code-block]` | ready |
| trace | Trace | ai | `.ui-trace` | ready |
<!-- inventory:end -->

## 6. Примитивы

### Button (`button`)
Варианты (`data-variant`): без атрибута — вторичная (surface + рамка), `primary` — акцентная, `ghost`, `glass`, `danger`, `link`. Размеры (`data-size`): `sm` 36 · по умолчанию 44 · `lg` 52. `data-block` — на всю ширину, `data-state="loading"` + `aria-busy="true"` — загрузка.

```html
<button type="button" class="ui-btn" data-variant="primary">Подключить</button>
<button type="button" class="ui-btn">Подробнее</button>
<button type="button" class="ui-btn" data-variant="ghost" data-size="sm">Отмена</button>
<button type="button" class="ui-btn" data-variant="danger">Удалить</button>
<button type="button" class="ui-btn" data-variant="primary" data-block>
  Оплатить
  <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
</button>
<button type="button" class="ui-btn" data-variant="secondary" data-state="loading" aria-busy="true">Сохраняем</button>
<a class="ui-btn" data-variant="secondary" href="/pricing">Тарифы</a>
```

### IconButton (`icon-button`)
> Системно: любой `<svg>` без явных `width`/`height` внутри `.ui-btn` / `.ui-btn.ui-icon-btn` автоматически получает иконочный размер (1.18em в Button; 20px, 17px для `sm`, 22px для `lg` в IconButton) — как `.ui-icon`. Предпочтительно всё же ставить `class="ui-icon"`. Кнопки-действия внутри полей (Combobox, DatePicker и будущие) используют токены `--ui-field-action-size` (36px, sm 30px) и `--ui-field-action-gap` (4px, sm 3px), чтобы hover-подложка не выходила за обводку.

Та же кнопка: `class="ui-btn ui-icon-btn"` + обязательный `aria-label`.

```html
<button type="button" class="ui-btn ui-icon-btn" data-variant="secondary" aria-label="Настройки">
  <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>
</button>
```

### Группы кнопок без нового компонента
Отдельного `ButtonGroup` в ките нет намеренно: группа кнопок с выбором (один или несколько `aria-pressed`) — это **`ToggleGroup`** (`data-ui-toggle-group`, `data-multiple`, `data-orientation="vertical"`, `data-size`, roving tabindex, событие `ui:toggle-group:change`), а одиночный выбор с «жидким» бегунком — **`Segmented`**. Для простого ряда независимых действий (без состояния выбора) используй flex-контейнер с `gap` и обычные `.ui-btn` — без отдельного класса-обёртки.

### SplitButton (`split-button`)
`.ui-split-btn` — основная кнопка + кнопка-шеврон с меню `DropdownMenu` (`[data-ui-dropdown]`). Размеры `data-size="sm|lg"` на обёртке; `data-variant` у обеих кнопок одинаковый (`primary`, `secondary`, `ghost`, `danger`). Меню, клавиатура и события — от DropdownMenu: `ui:dropdown-menu:open/select { index, value, label }/close`. Шеврон поворачивается по `aria-expanded="true"`; при `disabled` — на обеих кнопках.

```html
<div class="ui-split-btn">
  <button type="button" class="ui-btn" data-variant="primary">Опубликовать</button>
  <div data-ui-dropdown data-placement="bottom-end">
    <button type="button" class="ui-btn ui-icon-btn" data-variant="primary" data-dropdown-trigger aria-label="Другие способы публикации">▾</button>
    <div class="ui-dropdown" data-dropdown-menu role="menu" hidden>
      <button type="button" class="ui-dropdown__item" role="menuitem" data-value="now">Опубликовать сейчас</button>
      <button type="button" class="ui-dropdown__item" role="menuitem" data-value="schedule">Запланировать</button>
    </div>
  </div>
</div>
```

### Link (`link`)
`.ui-link`; `data-tone="muted"` | `"text"` (по умолчанию accent), `data-underline` — подчёркивание всегда, `aria-disabled="true"` — недоступна.

```html
<a class="ui-link" href="/docs">Документация</a>
<a class="ui-link" data-tone="muted" href="/changelog">Изменения</a>
```

### Badge (`badge`)
Варианты `data-variant`: `neutral` (по умолчанию), `accent`, `solid`, `outline`, `success`, `warning`, `danger`, `info`. `data-size="sm"`. Точка: `<i class="ui-badge__dot" aria-hidden="true"></i>`. Внутрь можно SVG `ui-icon`.

```html
<span class="ui-badge" data-variant="success"><i class="ui-badge__dot" aria-hidden="true"></i>Онлайн</span>
<span class="ui-badge" data-variant="accent">AI-отчёт</span>
```

### Avatar (`avatar`)
Инициалы или `<img>`; `data-size`: `sm` 32 · 40 (по умолчанию) · `lg` 48 · `xl` 64; `data-tone="neutral"`; статус — `<i class="ui-avatar__status" aria-hidden="true"></i>` + `data-status="away|busy|offline"`. Для инициалов — `role="img"` и `aria-label` с полным именем.

```html
<span class="ui-avatar" role="img" aria-label="Марк Рубин"><span aria-hidden="true">МР</span></span>
<span class="ui-avatar" data-size="lg"><img src="/mark.jpg" alt="Марк Рубин"></span>
<span class="ui-avatar" role="img" aria-label="Анна Ким"><span aria-hidden="true">АК</span><i class="ui-avatar__status" aria-hidden="true"></i></span>
```

### Spinner (`spinner`)
`.ui-spinner`, `data-size`: `sm` 14 · 18 · `lg` 24 · `xl` 32; `data-tone`: `accent` (по умолчанию), `muted`, `contrast` (или свой `color`). Для скринридеров — `role="status" aria-label="Загрузка"`.

```html
<span class="ui-spinner" data-tone="accent" role="status" aria-label="Загрузка"></span>
```

### Skeleton (`skeleton`)
`.ui-skeleton`, `data-shape`: по умолчанию блок · `text` · `title` · `circle`; ширина/высота — `--ui-skeleton-w`, `--ui-skeleton-h`. Контейнеру — `role="status" aria-label="Загрузка…"`.

```html
<div class="ui-stack" role="status" aria-label="Загрузка карточки">
  <span class="ui-skeleton" data-shape="title" style="--ui-skeleton-w:52%"></span>
  <span class="ui-skeleton" data-shape="text"></span>
  <span class="ui-skeleton" data-shape="text" style="--ui-skeleton-w:70%"></span>
</div>
```

### Divider (`divider`)
`<hr class="ui-divider">`; с подписью — `.ui-divider.ui-divider--label` + `<span>…</span>`; вертикальный — `.ui-divider--vertical` в flex-строке.

```html
<hr class="ui-divider">
<div class="ui-divider ui-divider--label" role="separator"><span>или</span></div>
<span class="ui-divider ui-divider--vertical" role="separator" aria-orientation="vertical"></span>
```

### Kbd (`kbd`)
`<kbd class="ui-kbd">K</kbd>`, `data-size="sm"`; сочетания — несколько `kbd` подряд.

```html
<kbd class="ui-kbd">⌘</kbd> <kbd class="ui-kbd">K</kbd>
```

## 7. Формы

### Field (`field`)
Обёртка поля: `.ui-field`, подпись `.ui-field__label` (+ `.ui-field__req` для `*`), подсказка `.ui-field__hint`, ошибка `.ui-field__error` (`role="alert"`). Ошибка видна при `data-state="invalid"` на `.ui-field` и/или `aria-invalid="true"` на контроле. `data-state="disabled"` — для disabled-контрола. Связывай `label[for]` ↔ `id`, `aria-describedby` ↔ hint/error.

```html
<div class="ui-field" data-state="invalid">
  <label class="ui-field__label" for="email">Email <span class="ui-field__req" aria-hidden="true">*</span></label>
  <input class="ui-input" id="email" name="email" type="email" value="mark@example" aria-invalid="true" aria-describedby="email-hint email-error">
  <p class="ui-field__hint" id="email-hint">Пришлём отчёт о портфеле.</p>
  <p class="ui-field__error" id="email-error" role="alert">Введите корректный email</p>
</div>
```

### Input (`input`)
Нативный `<input class="ui-input">`; `data-size="sm"` 36 · 44 · `"lg"` 52. Иконка слева — `.ui-input-wrap` + `.ui-input-wrap__icon` (`data-size` дублируется на обёртке). Состояния: `disabled`, `readonly`, `aria-invalid="true"` (или `.ui-field[data-state="invalid"]`). `data-variant="glass"` — стекло (материал `--ui-glass-*`, см. §4); поверхность точечно настраивается переменными `--ui-input-bg`, `--ui-input-line`, `--ui-input-line-hover`, `--ui-input-gloss` и др.

```html
<div class="ui-input-wrap">
  <span class="ui-input-wrap__icon" aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></span>
  <input class="ui-input" type="search" placeholder="Поиск по пулам" aria-label="Поиск">
</div>

<input class="ui-input" data-variant="glass" placeholder="0,00" aria-label="Сумма">
<input class="ui-input" style="--ui-input-bg: var(--ui-accent-soft); --ui-input-line: var(--ui-accent);" aria-label="Свои токены">
```

### Textarea (`textarea`)
`<textarea class="ui-textarea" rows="3">`; `data-size="sm|lg"`, `aria-invalid`, `data-variant="glass"` (стекло; те же переменные `--ui-input-*`, что у Input). Авто-рост высоты — добавить `data-ui-textarea` (JS-компонент `textarea`, `resize()` в API); отключить — `data-auto-grow="false"`.

```html
<textarea class="ui-textarea" rows="2" data-ui-textarea placeholder="Комментарий" aria-label="Комментарий"></textarea>
<textarea class="ui-textarea" data-variant="glass" rows="2" placeholder="Комментарий на стекле" aria-label="Комментарий"></textarea>
```

### Select (`select`)
Всегда оборачивай нативный `<select class="ui-select">` в `.ui-select-wrap` (стрелка рисуется обёрткой). JS автоматически улучшает его: combobox-триггер + listbox в `body`, группы `<optgroup>`, клавиатура (стрелки, Home/End, Enter, Esc, Tab, поиск по буквам), `data-size="sm|lg"`. Нативный select остаётся источником значения для формы (`name`, `required`, `reset`). Отключить улучшение — `data-native="true"` на select.

- События: нативный `change` на `<select>` + `ui:select:change { value, index, label }`.
- API: `UIKit.get(select, 'select') → { value, open(), close(), refresh() }`.
- **Стекло:** `data-variant="glass"` на `<select>` — JS переносит вариант на обёртку, триггер и портальный список, а токены `--ui-glass-*` с обёртки копирует на список при открытии (поэтому `style="--ui-glass-bg: …"` на `.ui-select-wrap` меняет и раскрытый список). Нативный фолбэк без JS тоже стилизуется по `data-variant="glass"`. Поверхность триггера настраивается переменными `--ui-input-bg`, `--ui-input-line`, `--ui-input-gloss` (как у Input).

```html
<div class="ui-select-wrap" style="max-width:280px">
  <select class="ui-select" name="asset" aria-label="Актив">
    <optgroup label="Ликвидные пары">
      <option value="nova">NOVA — Nova</option>
      <option value="aqua">AQUA — Aqua</option>
    </optgroup>
    <option value="usdx">USDX</option>
  </select>
</div>

<!-- Стекло: селект, триггер и раскрытый список -->
<div class="ui-select-wrap" style="max-width:280px">
  <select class="ui-select" data-variant="glass" name="asset" aria-label="Актив">
    <option value="nova">NOVA — Nova</option>
    <option value="usdx">USDX</option>
  </select>
</div>
```

### Checkbox (`checkbox`), Radio (`radio`), Switch (`switch`)
Нативные `input` внутри `label`. Группу radio объединяй `name` (или `<fieldset>` + `<legend>`). `indeterminate` — через JS (`input.indeterminate = true`).

```html
<label class="ui-checkbox"><input type="checkbox" name="news" checked><span>Получать новости</span></label>
<label class="ui-radio"><input type="radio" name="plan" value="pro" checked><span>Про</span></label>
<label class="ui-radio"><input type="radio" name="plan" value="scale"><span>Масштаб</span></label>
<label class="ui-switch"><input type="checkbox" role="switch" name="alerts" checked><span>Уведомления</span></label>
```

### Segmented (`segmented`)
JS-компонент с жидким бегунком. Корень `.ui-segmented[data-ui-segmented][role="radiogroup"]`, внутри — `.ui-segmented__knob` и кнопки `.ui-segmented__item[role="radio"][aria-checked][data-value]`. `data-size="sm|lg"`, `data-block`.

- События: `ui:segmented:beforechange { value, index }` (cancelable), `ui:segmented:change { value, index, previous }`.
- API: `UIKit.get(el, 'segmented') → { value, index, set(valueOrIndex), refresh() }`.

```html
<div class="ui-segmented" data-ui-segmented role="radiogroup" aria-label="Период оплаты">
  <span class="ui-segmented__knob" aria-hidden="true"><span class="ui-segmented__knob-in"></span></span>
  <button type="button" class="ui-segmented__item" role="radio" aria-checked="true" data-value="monthly">Помесячно</button>
  <button type="button" class="ui-segmented__item" role="radio" aria-checked="false" data-value="yearly">За год <em>−20%</em></button>
</div>
```

## 8. Эффекты

### Reveal (`reveal`)
`.ui-reveal[data-ui-reveal]` — появление при попадании в зону видимости (translateY + blur + opacity). `data-reveal-y` (px/длина), `data-reveal-blur` (px), `data-reveal-delay` (ms), `data-reveal-once="false"` — повторять при новом появлении. Без JS и при reduced-motion контент виден сразу.

```html
<article class="ui-reveal" data-ui-reveal data-reveal-y="24" data-reveal-delay="70">…</article>
```

### Odometer (`odometer`)
Катушки цифр для чисел/цен. Наследует шрифт и цвет. Атрибуты: `data-value`, `data-prefix`, `data-suffix`, `data-decimals` (0), `data-locale` (`ru-RU`), `data-duration` (700ms), `data-min-digits`, `data-animate="true"` (count-up при появлении). Цифры всегда чёткие — motion blur не используется. Внутри — прозрачный копируемый слой `.ui-odometer__sr` с итогом (выделение мышью и копирование дают отформатированное значение). `value` в API — логическое (командное) значение, поэтому быстрые `set()`/инкременты во время анимации не накапливают дробные остатки.

- Событие: `ui:odometer:done { value }`.
- API: `UIKit.get(el, 'odometer') → { value, set(value, { animate, duration, easing }), refresh() }`.

```html
<span class="ui-odometer" data-ui-odometer data-value="1430" data-prefix="$" data-duration="900" data-animate="true">$1 430</span>
```

### DotField (`dot-field`)
Canvas-поле точек. Контейнеру — `position: relative; overflow: hidden` (или `data-layer="background"` — растянется на `inset: 0`). `data-gap` (14), `data-size` (1), `data-intensity` (1), `data-speed` (1), `data-pointer="false"`, `data-ambient="false"`. Зоны — только через API:

```html
<div style="position:relative;overflow:hidden;min-height:320px">
  <div class="ui-dot-field" data-ui-dot-field data-layer="background" data-gap="18" data-intensity="0.65" aria-hidden="true"></div>
  <div style="position:relative">…контент…</div>
</div>
```

```js
UIKit.get(dots, 'dot-field').setZones([
  { type: 'dome', x: w * 0.5, y: h * 0.6, r: Math.min(w, h) * 0.42, strength: 0.5 }, // светящийся купол
  { type: 'spot', x: w * 0.1, y: h * 0.4, r: 170, strength: 0.28 },                   // мягкое пятно
  { type: 'box', x: 0, y: 0, w: 320, h: 180, mode: 'corners', side: 'bottom', strength: 0.8 } // свечение карточки
]);
// API: { setZones, getZones, setConfig({...}), refresh() }
```

Точки — фон: текст поверх них читается хуже. Приглушай интенсивность и/или клади под контент полупрозрачный scrim цвета `--ui-bg`.

### GlowChart (`glow-chart`)
`.ui-chart[data-ui-glow-chart]`; `data-values="0.2,0.35,…"`, `data-labels='["Пн","Вт",…]'`, `data-format="percent|number"`, `data-animate="false"`; соотношение сторон — `--ui-chart-aspect`. Тултип при наведении/фокусе.

```html
<div class="ui-chart" data-ui-glow-chart data-values="0.2,0.35,0.3,0.55,0.7,0.64,0.8" data-format="percent" aria-label="Доходность за неделю" style="--ui-chart-aspect: 16 / 6"></div>
```

```js
const chart = UIKit.get(el, 'glow-chart');
chart.setFormatter(({ label, fraction, value }) => label + ' · ' + Math.round(value * 100) + '%');
chart.setValues([0.3, 0.42, 0.38, 0.6, 0.75]); // { animate: true } по умолчанию
```

### Gauge (`gauge`)
Кольцевой слайдер: 72 деления, drag, клавиатура (`←/→`, `PageUp/Down`, `Home/End`), ARIA `role="slider"`. Атрибуты: `data-value`, `data-min` (0), `data-max` (100), `data-step` (1), `data-suffix` (`%`), `data-label`, `data-caption`, `data-animate="false"`, `aria-label`. Размер — шириной контейнера (до 240px, `--ui-gauge-size`).

- Событие: `ui:gauge:change { value, fraction, percent }` (летит по ходу анимации).
- API: `UIKit.get(el, 'gauge') → { value, set(v, { animate, duration, easing, silent }), setLabel(text), setCaption(text) }`; `set(v)` анимирует (ease-out 520ms), `{ animate: false }` — мгновенно.

```html
<div class="ui-gauge" data-ui-gauge data-value="58" data-label="Шаг 02" data-caption="заблокировано" aria-label="Доля застейканного капитала" style="max-width:220px"></div>
```

### Globe (`globe`)
Точечный глобус на canvas, вращение мышью/пальцем с инерцией. `data-dots` (520), `data-speed` (0.35), `data-tilt` (0.35), `data-radius` (0.42), `data-label`. Размер — `--ui-globe-size` или ширина контейнера (1:1).

```html
<div class="ui-globe" data-ui-globe data-dots="420" data-speed="0.32" data-tilt="0.35" data-label="Глобус сети" style="--ui-globe-size: 200px"></div>
```

### LiquidGlass (`liquid-glass`)
Жидкое стекло: WebGL2-шейдер + автоматический CSS-фолбэк (`data-glass="css"`). Контент — обычные DOM-элементы внутри. `data-shape="panel"` — скруглённая панель вместо пилюли; `data-webgl="false"` — принудительный CSS-режим. API: `UIKit.get(el, 'liquid-glass') → { mode: 'webgl' | 'css', refresh() }`.

```html
<div class="ui-liquid-glass" data-ui-liquid-glass style="padding: 8px">
  <button type="button" class="ui-btn ui-icon-btn" data-variant="ghost" aria-label="Действие">…</button>
</div>
```

## 9. Блоки

### PromptBar + PlanCard (`prompt-bar`)
AI-промпт-бар на LiquidGlass: ввод, `Enter` — отправить, `Shift+Enter` — перенос, симуляция записи голоса (таймер, волна, подстановка `data-transcript`), состояния `idle | recording | sending`, план-карточка. Полный шаблон разметки — `demo/index.html` (`#dm-prompt`) или `showcase/demos/prompt-bar.js`.

```html
<form class="ui-prompt" data-ui-prompt-bar data-transcript="Покажи портфель за месяц" novalidate>
  <div class="ui-prompt__bar ui-liquid-glass" data-ui-liquid-glass>
    <button type="button" class="ui-prompt__icon-btn" data-prompt-action="attach" aria-label="Добавить вложение">…</button>
    <div class="ui-prompt__field">
      <textarea class="ui-prompt__input" data-prompt-input rows="1" placeholder="Спросите…" aria-label="Запрос"></textarea>
    </div>
    <button type="button" class="ui-prompt__icon-btn" data-prompt-action="mic" aria-label="Голосовой ввод" aria-pressed="false">…</button>
    <button type="submit" class="ui-prompt__send" data-prompt-send aria-label="Отправить запрос">…</button>
  </div>
  <div class="ui-plan-card" data-prompt-plan hidden></div>
  <p class="ui-sr-only" data-prompt-status role="status" aria-live="polite"></p>
</form>
```

- События: `ui:prompt-bar:submit { text, source }` (cancelable), `statechange { state }`, `recordstart`, `recordend { text, simulated }`, `attach`, `planshow { title }`, `planhide`.
- Если приложение не отменило `submit`, PromptBar очищает поле и переходит в `sending` — по завершении вызови `setBusy(false)`.
- API: `UIKit.get(form, 'prompt-bar') → { value, state, setValue(text), focus(), setBusy(bool), startRecording(), stopRecording(), showPlan({ eyebrow, title, items:[{ meta, text, note }] }), hidePlan() }`.

```js
form.addEventListener('ui:prompt-bar:submit', (e) => {
  const api = UIKit.get(form, 'prompt-bar');
  api.showPlan({ eyebrow: 'План · 3 шага', title: 'Собираю ответ…', items: [{ meta: 'Шаг 1', text: 'Смотрю пулы', note: '0.4 с' }] });
  setTimeout(() => { api.hidePlan(); api.setBusy(false); }, 1200);
});
```

### Dashboard (`dashboard`)
Финансовый дашборд Halo (порт): дизайн-канвас 1440×880, `Gauge` и `Globe` — отдельные эффекты внутри, график с выносками, пузыри ликвидности, маршрут. При ширине контейнера ≥ `data-fit-min` (по умолчанию 1024) масштабируется, иначе — внутренний горизонтальный скролл. Полная разметка — `demo/index.html` (`[data-dm-dashboard]`) / `showcase/demos/dashboard.js`; русские данные периодов — в `src/blocks/dashboard/dashboard.js` (`DEFAULT_PERIODS`).

- События: `ui:dashboard:nav { index, label }`, `ui:dashboard:period { index, label }`, `ui:dashboard:stake { percent }`.
- API: `UIKit.get(el, 'dashboard') → { setPeriod(i), setPeriods(list), highlight(zone), layout(), period }`; зоны `highlight`: `'tvl' | 'chart' | 'health' | 'pools' | 'stake' | 'route' | null`.

### Pricing (`pricing`)
Секция тарифов: потоковая раскладка (container query), карточки рендерятся из данных, `Segmented` + `Odometer` + `Reveal` + `DotField`. Полная разметка — `showcase/demos/pricing.js` / `demo/index.html` (`[data-dm-pricing]`).

- События: `ui:pricing:period { period, index }`, `ui:pricing:select { index, plan, period, price }`.
- API: `UIKit.get(el, 'pricing') → { period, selected, plans, setPeriod('monthly'|'yearly'), setPlans(list), select(i), refreshZones() }`.

```js
pricing.addEventListener('ui:pricing:select', (e) => {
  console.log('Выбран тариф:', e.detail.plan, e.detail.period, e.detail.price);
});
```

## 10. Оверлеи и фидбек

### Alert (`alert`)
Встроенное уведомление в потоке страницы. Тоны (`data-tone`): `info` (по умолчанию), `success`, `warning`, `danger`.

```html
<div class="ui-alert" data-tone="warning" role="status">
  <span class="ui-alert__icon" aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 4 2.5 20h19L12 4zM12 10v4M12 17h.01"/></svg></span>
  <div class="ui-alert__body">
    <div class="ui-alert__title">Истекает подписка</div>
    <div class="ui-alert__text">Тариф «Про» действует ещё 3 дня.</div>
    <div class="ui-alert__actions"><button type="button" class="ui-btn" data-variant="primary" data-size="sm">Продлить</button></div>
  </div>
  <button type="button" class="ui-alert__close" aria-label="Закрыть уведомление"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
</div>
```

Закрытие — логика приложения (убрать `.ui-alert` из DOM). Для `danger` уместен `role="alert"`.

### Toast (`toast`)
Всплывающие уведомления в общем контейнере `.ui-toast-region` (правый нижний угол; ≤ 560px — на всю ширину снизу).

```js
UIKit.toast.show({
  tone: 'success', // neutral (по умолчанию) | info | success | warning | danger
  title: 'Изменения сохранены',
  text: 'Портфель синхронизирован с сетью.',
  duration: 4200,  // ms; 0 — не закрывать автоматически
  action: { label: 'Отменить', onClick: () => undo() }
}); // → { el, close() }
UIKit.toast.closeAll(); // или closeAll('danger')
```

Декларативно:

```html
<button type="button" class="ui-btn" data-variant="secondary" data-ui-toast
        data-tone="success" data-title="Изменения сохранены"
        data-text="Портфель синхронизирован." data-duration="4200">Сохранить</button>
```

- События на тосте (всплывают до `document`): `ui:toast:show { tone, title, text }`, `ui:toast:close { reason, tone }` (`reason`: `timeout` · `close` · `action` · `api` · `closeall`).
- `role="status"` (`role="alert"` для `danger`), пауза таймера и полосы прогресса на hover/focus, `action` закрывает тост после нажатия (`keepOpen: true` — оставить).
- Тост — для коротких подтверждений; ошибки полей — `Field`/`Alert`, важные вопросы — `Confirm`/`Modal`.

### Modal (`modal`)
Модальное окно с focus trap, возвратом фокуса, `Esc` и блокировкой прокрутки.

```html
<button type="button" class="ui-btn" data-variant="primary" data-modal-open="invite-modal">Пригласить</button>

<div class="ui-modal" data-ui-modal id="invite-modal" hidden>
  <div class="ui-modal__panel" role="dialog" aria-modal="true" tabindex="-1">
    <div class="ui-modal__head">
      <div>
        <h2 class="ui-modal__title">Пригласить участника</h2>
        <p class="ui-modal__desc">Он получит доступ к портфелю.</p>
      </div>
      <button type="button" class="ui-btn ui-icon-btn" data-variant="ghost" data-modal-close aria-label="Закрыть">…</button>
    </div>
    <div class="ui-modal__body"><!-- Field, Input, Select, Alert… --></div>
    <div class="ui-modal__foot">
      <button type="button" class="ui-btn" data-variant="secondary" data-modal-close>Отмена</button>
      <button type="button" class="ui-btn" data-variant="primary" data-modal-close>Пригласить</button>
    </div>
  </div>
</div>
```

- `data-size="sm|lg"` → 400 / 480 (по умолчанию) / 720px; `data-static="true"` отключает закрытие по фону и `Esc`.
- Backdrop создаётся автоматически; `aria-labelledby` берётся из `.ui-modal__title`; фокус — на `[autofocus]`, иначе первый фокусируемый элемент.
- Фон вне окна получает `inert` (`UIKit.overlays.inertBackground`) и снимается при закрытии/`destroy` до возврата фокуса; вложенные слои пересчитываются, порталы (Select, Popover, Dropdown, Tooltip) и toast-регион остаются доступны.
- API: `UIKit.get(el, 'modal') → { open(trigger?), close(reason?), isOpen }`. События: `ui:modal:open`, `ui:modal:beforeclose { reason }` (cancelable — `e.preventDefault()` оставит окно открытым), `ui:modal:close { reason }` (`backdrop` · `escape` · `close` · `api`).

### Drawer (`drawer`)
Выдвижная панель: `data-side="right"` (по умолчанию) · `"left"` · `"bottom"` (лист до 85% высоты).

```html
<button type="button" class="ui-btn" data-drawer-open="filters-drawer">Фильтры</button>

<div class="ui-drawer" data-ui-drawer data-side="right" id="filters-drawer" hidden>
  <div class="ui-drawer__panel" role="dialog" aria-modal="true" tabindex="-1">
    <div class="ui-drawer__head">
      <div><h2 class="ui-drawer__title">Фильтры</h2><p class="ui-drawer__desc">Уточните подборку пулов.</p></div>
      <button type="button" class="ui-btn ui-icon-btn" data-variant="ghost" data-drawer-close aria-label="Закрыть">…</button>
    </div>
    <div class="ui-drawer__body">…</div>
    <div class="ui-drawer__foot">
      <button type="button" class="ui-btn" data-variant="primary" data-drawer-close data-block>Применить</button>
    </div>
  </div>
</div>
```

- Ширина боковой панели — `--ui-drawer-size` (420px); на ≤ 560px — на весь экран. Закрытие: `[data-drawer-close]`, фон, `Esc`, свайп к краю (touch/pen); `data-static="true"` — без фона/`Esc`. Фон вне панели получает `inert`, как у Modal.
- API: `UIKit.get(el, 'drawer') → { open(trigger?), close(reason?), isOpen }`. События: `ui:drawer:open`, `ui:drawer:beforeclose { reason }` (cancelable), `ui:drawer:close { reason }` (+ `swipe`).

### Confirm (`confirm`)
Диалог подтверждения поверх Modal.

```js
const ok = await UIKit.confirm({
  title: 'Удалить маршрут?',
  text: 'Действие нельзя отменить.',
  confirmLabel: 'Удалить',
  cancelLabel: 'Оставить',
  tone: 'danger' // danger — красная кнопка подтверждения
});
if (ok) deleteRoute();
```

Декларативно:

```html
<button type="button" class="ui-btn" data-variant="danger" data-ui-confirm
        data-confirm-title="Удалить маршрут?" data-confirm-text="Действие нельзя отменить."
        data-confirm-ok="Удалить" data-confirm-cancel="Оставить" data-confirm-tone="danger">Удалить</button>
```

- События на триггере: `ui:confirm:accept`, `ui:confirm:cancel`; API триггера — `UIKit.get(el, 'confirm') → { open(), ask(opts) }`.
- Фокус по умолчанию — на «Отмене» (безопасное действие); `Esc` и клик по фону = отмена (`false`).

### Tooltip (`tooltip`)
Короткая подсказка по наведению/фокусу; слой создаётся в `body` (`role="tooltip"`, `aria-describedby` на триггере).

```html
<button type="button" class="ui-btn ui-icon-btn" data-variant="secondary" aria-label="Скопировать адрес"
        data-ui-tooltip="Скопировать адрес кошелька" data-tooltip-side="bottom" data-tooltip-delay="0">
  <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/></svg>
</button>
```

- `data-tooltip-side`: `top` (по умолчанию) · `bottom` · `left` · `right`; наведение — с задержкой `data-tooltip-delay` (260ms), фокус с клавиатуры — сразу, `Esc` — скрыть; у края экрана сторона переворачивается.
- API: `UIKit.get(el, 'tooltip') → { show(), hide(), isOpen }`; события `ui:tooltip:show`, `ui:tooltip:hide`. Для `disabled`-кнопок оберни в `<span data-ui-tooltip="…">`.

### Popover (`popover`)
Немодальная интерактивная панель у триггера.

```html
<div data-ui-popover data-placement="bottom-start">
  <button type="button" class="ui-btn" data-variant="secondary" data-popover-trigger aria-haspopup="dialog" aria-expanded="false">Фильтры</button>
  <div class="ui-popover" data-popover-panel data-width="sm" hidden>
    <div class="ui-stack" style="gap:10px">
      <label class="ui-checkbox"><input type="checkbox" checked><span>Только прибыльные</span></label>
      <button type="button" class="ui-btn" data-variant="primary" data-size="sm" data-block>Применить</button>
    </div>
  </div>
</div>
```

- `data-placement`: `bottom-start` (по умолчанию) · `bottom-end` · `top-start` · `top-end` · `right` · `left`; у панели `data-width="sm|md"` (240 / 300px).
- Закрытие: клик вне, `Esc` (фокус возвращается на триггер), уход фокуса по `Tab`, повторный клик; панель на время открытия переносится в `body` (position: fixed) и следует за триггером при скролле/ресайзе.
- API: `UIKit.get(el, 'popover') → { open(), close(), toggle(), isOpen }`; события `ui:popover:open`, `ui:popover:close { reason }` (`trigger` · `outside` · `escape` · `blur` · `api`).

### Progress (`progress`)
Полоса и кольцо прогресса.

```html
<div class="ui-progress" data-ui-progress data-value="64" data-label="Загрузка портфеля"></div>
<div class="ui-progress" data-ui-progress data-indeterminate data-label="Ожидание ответа сети"></div>

<div class="ui-progress ui-progress--ring" data-ui-progress data-value="72" data-caption="готово"
     aria-label="Готовность отчёта" style="--ui-progress-size: 132px"></div>
```

- `data-value`, `data-max` (100), `data-tone` (`accent` | `success` | `warning` | `danger`), `data-label`, `data-caption`, `data-indeterminate` (полоса без значения), `data-size` (кольцо, px). `role="progressbar"` и `aria-valuemin/max/now` ставятся автоматически.
- API: `UIKit.get(el, 'progress') → { value, indeterminate, set(v), setIndeterminate(bool), refresh() }`; событие `ui:progress:change { value, percent }`; анимация заполнения — `--ui-dur-slow`.

## 11. Контент

### Card (`card`)
Нейтральный контейнер-поверхность. Слоты (любой можно пропустить): `__media`, `__head` (`__title`, `__desc`), `__body`, `__foot`.

```html
<article class="ui-card">
  <div class="ui-card__head">
    <h3 class="ui-card__title">Обзор портфеля</h3>
    <p class="ui-card__desc">7 дней · 12 активных маршрутов</p>
  </div>
  <div class="ui-card__body"><p>Стоимость портфеля выросла на 12,6% — драйвером стал пул Nova.</p></div>
  <div class="ui-card__foot">
    <span class="ui-badge" data-variant="success" data-size="sm">+12,6%</span>
    <a class="ui-link" style="margin-left:auto" href="/stat">К показателям →</a>
  </div>
</article>

<article class="ui-card" data-variant="glass">…</article>     <!-- стекло + blur -->
<article class="ui-card" data-variant="gradient">…</article>  <!-- градиентная рамка -->
<a class="ui-card" data-interactive href="/routes">…</a>      <!-- кликабельная: hover-подъём -->
<article class="ui-card" data-padding="sm"><div class="ui-card__media"><img …></div>…</article>
```

- `data-variant`: `solid` (по умолчанию) · `glass` · `gradient`; `data-padding`: `none` · `sm` · `lg` (по умолчанию 20px); `data-interactive` — hover-подъём и подсветка рамки (для ссылок/кликабельных карточек).
- Не вкладывай карточки глубоко друг в друга; для метрик есть `Stat`, для пустых списков — `EmptyState`.

### Stat (`stat`)
Карточка показателя: метка, значение, дельта, пояснение; внутрь значения можно положить `Odometer`.

```html
<div class="ui-stat">
  <div class="ui-stat__head">
    <span class="ui-stat__label">TVL портфеля</span>
    <span class="ui-stat__delta" data-trend="up"><!-- svg-стрелка --> 12,6%</span>
  </div>
  <div class="ui-stat__value">
    <span class="ui-odometer" data-ui-odometer data-value="4820316" data-prefix="$" data-animate="true">$4 820 316</span>
  </div>
  <div class="ui-stat__note">За 7 дней · 128 активных маршрутов</div>
</div>
```

- Дельта: `data-trend="up"` (success) · `"down"` (danger) · `"flat"` или `data-tone="neutral"`. Размер: `data-size="sm"`.
- Доп. слоты: `.ui-stat__spark` (SVG-спарклайн, `currentColor`), `.ui-stat__foot`; в значении допустим `<small>` для единицы измерения.

### Steps (`steps`)
Горизонтальные шаги и вертикальный таймлайн. Список — `<ol class="ui-steps">`, пункты — `.ui-steps__item` с маркером и `.ui-steps__content`.

```html
<ol class="ui-steps">
  <li class="ui-steps__item" data-state="done">
    <span class="ui-steps__marker" aria-hidden="true"><!-- svg-галочка или цифра --></span>
    <div class="ui-steps__content"><span class="ui-steps__title">Кошелёк</span><span class="ui-steps__text">Подключён</span></div>
  </li>
  <li class="ui-steps__item" data-state="active" aria-current="step">
    <span class="ui-steps__marker" aria-hidden="true">2</span>
    <div class="ui-steps__content"><span class="ui-steps__title">Маршрут</span><span class="ui-steps__text">NOVA → USDX · 3 пула</span></div>
  </li>
  <li class="ui-steps__item">
    <span class="ui-steps__marker" aria-hidden="true">3</span>
    <div class="ui-steps__content"><span class="ui-steps__title">Подтверждение</span><span class="ui-steps__text">Подпишите в кошельке</span></div>
  </li>
</ol>

<ol class="ui-steps ui-steps--vertical">
  <li class="ui-steps__item" data-state="done">
    <span class="ui-steps__marker" aria-hidden="true">✓</span>
    <div class="ui-steps__content"><span class="ui-steps__time">09:42</span><span class="ui-steps__title">Маршрут построен</span><span class="ui-steps__text">NOVA → USDX</span></div>
  </li>
  <li class="ui-steps__item" data-state="error">…</li>
</ol>
```

- `data-state`: `done` · `active` (+ `aria-current="step"`) · `error`; без атрибута — предстоящий шаг.
- `.ui-steps--vertical` — таймлайн с временем `.ui-steps__time`. На ≤ 560px горизонтальные шаги сами становятся вертикальными. Маркеры декоративны (`aria-hidden="true"`).

### Table (`table`)
Таблица данных: внутри `.ui-table-wrap`; режим `data-mobile="stack"` превращает строки в карточки на ≤ 640px, режим `scroll` (по умолчанию) прокручивает таблицу внутри обёртки.

```html
<div class="ui-table-wrap" data-mobile="stack">
  <table class="ui-table">
    <thead><tr><th>Пул</th><th class="ui-table__num">Ликвидность</th><th class="ui-table__num">APY</th><th>Статус</th></tr></thead>
    <tbody>
      <tr>
        <td data-label="Пул"><b>Nova</b><span class="ui-table__sub">NOVA / USDX</span></td>
        <td data-label="Ликвидность" class="ui-table__num">$2,4 млн</td>
        <td data-label="APY" class="ui-table__num">8,6%</td>
        <td data-label="Статус"><span class="ui-badge" data-variant="success" data-size="sm">Активен</span></td>
      </tr>
    </tbody>
  </table>
</div>
```

- В `stack`-режиме у каждой `<td>` обязателен `data-label` (подпись поля в карточке). `.ui-table__num` — правое выравнивание и `tabular-nums`; `.ui-table__sub` — вторая строка в ячейке; `<caption class="ui-table__caption">` выводится под таблицей.
- Сортируемые колонки: `aria-sort` на `<th>` + кнопка внутри заголовка.

### EmptyState (`empty-state`)
Пустое состояние: иконка в акцентном круге, заголовок, пояснение, действия.

```html
<div class="ui-empty">
  <span class="ui-empty__icon" aria-hidden="true"><!-- svg --></span>
  <h3 class="ui-empty__title">Ничего не найдено</h3>
  <p class="ui-empty__text">Попробуйте изменить запрос или сбросить фильтры.</p>
  <div class="ui-empty__actions">
    <button type="button" class="ui-btn" data-variant="primary">Сбросить фильтры</button>
    <button type="button" class="ui-btn" data-variant="ghost">Создать маршрут</button>
  </div>
</div>
```

- `data-size="sm"` — компактный вариант для виджетов и колонок. Объясняй, почему пусто и что сделать дальше; для ошибок загрузки — `Alert` с тоном `danger`.

### Accordion (`accordion`)
Аккордеон: один открытый раздел по умолчанию, `data-multiple="true"` — несколько; плавное раскрытие, клавиатура.

```html
<div class="ui-accordion" data-ui-accordion>
  <div class="ui-accordion__item" data-open>
    <button type="button" class="ui-accordion__trigger">Как считается доходность портфеля?</button>
    <div class="ui-accordion__panel">
      <div class="ui-accordion__content"><p>Доходность считается по средневзвешенной стоимости позиций…</p></div>
    </div>
  </div>
  <div class="ui-accordion__item">
    <button type="button" class="ui-accordion__trigger">Почему APY меняется в течение дня?</button>
    <div class="ui-accordion__panel">
      <div class="ui-accordion__content"><p>APY зависит от загрузки пулов и объёма торгов…</p></div>
    </div>
  </div>
</div>
```

- JS сам добавляет шеврон, `id`, `aria-controls` / `aria-expanded`, `role="region"`; `data-open` на пункте — открыт изначально.
- Клавиатура: `↑/↓` — соседний заголовок, `Home/End` — первый/последний, `Enter/Space` — переключить (нативная кнопка).
- API: `UIKit.get(el, 'accordion') → { open(i), close(i), toggle(i), openIndexes, refresh() }`; событие `ui:accordion:change { index, open, openIndexes }`.
- Без JS (до монтирования) панели раскрыты; при reduced-motion раскрытие мгновенное.

## 12. Навигация

### Header (`header`)
Sticky-шапка сайта: навигация в строке на десктопе, мобильное меню с бургером на ≤ 900px.

```html
<header class="ui-header" data-ui-header>
  <div class="ui-header__in">
    <a class="ui-header__brand" href="/"><!-- svg --> Halo</a>
    <nav class="ui-header__nav" aria-label="Основная навигация">
      <a class="ui-header__link" href="/features" aria-current="page">Возможности</a>
      <a class="ui-header__link" href="/pricing">Тарифы</a>
      <a class="ui-header__link" href="/dashboard">Дашборд</a>
    </nav>
    <div class="ui-header__actions">
      <button type="button" class="ui-btn" data-variant="primary" data-size="sm">Начать</button>
      <button type="button" class="ui-btn ui-icon-btn ui-header__burger" data-header-toggle aria-label="Открыть меню" aria-expanded="false">
        <svg data-burger="open" …>…</svg><svg data-burger="close" …>…</svg>
      </button>
    </div>
  </div>
</header>
```

- JS создаёт панель `.ui-header__panel` с клонами ссылок `.ui-header__nav` (своя панель — `<div class="ui-header__panel" data-header-panel hidden>…</div>`), синхронизирует `aria-expanded` / `aria-label` бургера, закрывает меню по клику на ссылку/вне, `Esc` и при ширине > 900px.
- API: `UIKit.get(el, 'header') → { open(), close(), toggle(), isOpen }`; события `ui:header:open`, `ui:header:close`.

### Tabs (`tabs`)
Вкладки с контентными панелями и жидким бегунком. Варианты: линия (по умолчанию) и `data-variant="pill"`.

```html
<div class="ui-tabs" data-ui-tabs>
  <div class="ui-tabs__list" role="tablist" aria-label="Разделы портфеля">
    <button type="button" class="ui-tabs__tab" data-value="overview" aria-selected="true">Обзор</button>
    <button type="button" class="ui-tabs__tab" data-value="pools">Пулы</button>
    <button type="button" class="ui-tabs__tab" data-value="routes">Маршруты</button>
  </div>
  <div class="ui-tabs__panel" data-tab-panel="overview">…</div>
  <div class="ui-tabs__panel" data-tab-panel="pools">…</div>
  <div class="ui-tabs__panel" data-tab-panel="routes">…</div>
</div>
```

- JS связывает вкладки и панели по `data-value` / `data-tab-panel` (`id`, `aria-controls`, `aria-labelledby`, `role="tab"` / `"tabpanel"`), прячет неактивные панели, двигает бегунок (`--ui-dur-liquid`, ease-out). Клавиатура: `←/→` (по кругу), `Home/End`; `disabled`-вкладки пропускаются.
- API: `UIKit.get(el, 'tabs') → { value, index, select(valueOrIndex), refresh() }`; событие `ui:tabs:change { index, value, previous }`.
- Для переключателя без панелей (период, вид графика) бери `Segmented`, а не `Tabs`.

### Breadcrumbs (`breadcrumbs`)
```html
<nav class="ui-breadcrumbs" aria-label="Хлебные крошки">
  <ol class="ui-breadcrumbs__list">
    <li class="ui-breadcrumbs__item"><a class="ui-breadcrumbs__link" href="/">Главная</a></li>
    <li class="ui-breadcrumbs__item"><a class="ui-breadcrumbs__link" href="/portfolio">Портфель</a></li>
    <li class="ui-breadcrumbs__item"><span class="ui-breadcrumbs__current" aria-current="page">Маршруты</span></li>
  </ol>
</nav>
```

- Разделители — псевдоэлемент. Длинный путь переносится; `data-compact` на `<nav>` скрывает промежуточные пункты на ≤ 560px (остаются первый и текущий). Текущая страница — `aria-current="page"` без ссылки.

### Pagination (`pagination`)
```html
<nav class="ui-pagination" data-ui-pagination data-pages="12" data-page="5" aria-label="Страницы"></nav>
```
- JS сам рисует кнопки: «назад», страницы с многоточиями, «вперёд»; текущая — `aria-current="page"`. При ширине контейнера < 420px включается компактный режим (`1 … 5 … 12`). Клавиатура: `←/→` — предыдущая/следующая.
- Компактный режим зависит от ширины самого компонента: внутри flex-контейнера с `align-items: center` задай `<nav>` `style="width:100%"` (иначе он сожмётся по содержимому и включит компактный вид раньше времени).
- API: `UIKit.get(el, 'pagination') → { page, pages, set(n), next(), prev(), setPages(n) }`; событие `ui:pagination:change { page, pages, previous }` — по нему загружай данные.

### DropdownMenu (`dropdown-menu`)
Меню действий у триггера (roving focus, портал в `body`).

```html
<div data-ui-dropdown data-placement="bottom-end">
  <button type="button" class="ui-btn ui-icon-btn" data-variant="secondary" data-dropdown-trigger aria-label="Действия">…</button>
  <div class="ui-dropdown" data-dropdown-menu role="menu" hidden>
    <div class="ui-dropdown__label">Управление</div>
    <button type="button" class="ui-dropdown__item" role="menuitem" data-value="rename"><!-- svg --><span>Переименовать</span><kbd class="ui-kbd" data-size="sm">R</kbd></button>
    <div class="ui-dropdown__sep" role="separator"></div>
    <button type="button" class="ui-dropdown__item" role="menuitem" data-tone="danger" data-value="delete"><!-- svg --><span>Удалить</span></button>
  </div>
</div>
```

- `data-placement`: `bottom-end` (по умолчанию) · `bottom-start` · `top-end` · `top-start` · `right` · `left`.
- Клавиатура: `↑/↓` по кругу, `Home/End`, печать — поиск по первой букве, `Enter/Space` — выбор, `Esc` — закрыть и вернуть фокус на триггер, `Tab` — закрыть, клик вне — закрыть.
- События: `ui:dropdown-menu:open`, `ui:dropdown-menu:select { index, value, label }`, `ui:dropdown-menu:close { reason }`; API: `UIKit.get(el, 'dropdown-menu') → { open(), close(), toggle(), isOpen }`.

### CommandPalette (`command-palette`)
Командная палитра `⌘K` / `Ctrl+K`. Один экземпляр на страницу.

```html
<div class="ui-cmd" data-ui-command-palette hidden>
  <div class="ui-cmd__dialog" role="dialog" aria-modal="true" aria-label="Командная палитра">
    <div class="ui-cmd__search">
      <span class="ui-cmd__search-icon" aria-hidden="true"><!-- svg лупы --></span>
      <input class="ui-cmd__input" data-cmd-input type="text" placeholder="Поиск команд…" aria-label="Поиск команд">
      <kbd class="ui-kbd ui-cmd__esc" data-size="sm">Esc</kbd>
    </div>
    <div class="ui-cmd__list" data-cmd-list role="listbox" aria-label="Команды"></div>
    <div class="ui-cmd__foot"><!-- подсказки клавиш --></div>
  </div>
</div>
```

```js
const palette = UIKit.get(el, 'command-palette');
palette.setCommands([
  { id: 'portfolio', label: 'Открыть портфель', group: 'Навигация', hint: 'G P', keywords: 'портфель tvl', icon: '<svg …>…</svg>', run: () => go('/portfolio') },
  { id: 'month', label: 'Показать портфель за месяц', group: 'Действия', keywords: '30 дней' }
]);
```

- Открытие: `⌘K` / `Ctrl+K` (`data-hotkey="false"` — отключить) или клик по `[data-cmd-open]`; закрытие — `Esc`, клик по фону, выбор команды. Поиск — по `label`, `group`, `keywords` (без учёта регистра и ё/е). Фокус заперт в диалоге, `↑/↓` + `Enter` работают из поля ввода (`aria-activedescendant`). Фон страницы получает `inert`; палитра может открываться поверх Modal/Drawer — активен только верхний слой.
- Команда: `{ id, label, group, keywords, hint, icon, run({ api, close }), keepOpen }`; `run` вызывается после закрытия палитры (фокус уже возвращён).
- События: `ui:command-palette:open`, `ui:command-palette:run { id, label, index }`, `ui:command-palette:close { reason }`; API: `UIKit.get(el, 'command-palette') → { open(), close(), toggle(), setCommands(list), isOpen }`.

### Sidebar (`sidebar`)
Боковая панель приложения: в потоке на десктопе, off-canvas на ≤ 900px.

```html
<button type="button" class="ui-btn ui-icon-btn" data-sidebar-toggle="app-sidebar" aria-label="Открыть меню">…</button>

<aside class="ui-sidebar" data-ui-sidebar id="app-sidebar" aria-label="Навигация">
  <div class="ui-sidebar__head">
    <span class="ui-sidebar__title">Halo</span>
    <button type="button" class="ui-btn ui-icon-btn ui-sidebar__close" data-variant="ghost" data-sidebar-close aria-label="Закрыть меню">…</button>
  </div>
  <nav class="ui-sidebar__nav">
    <div class="ui-sidebar__group">
      <div class="ui-sidebar__label">Портфель</div>
      <a class="ui-sidebar__link" href="/" aria-current="page"><!-- svg --><span>Обзор</span></a>
      <a class="ui-sidebar__link" href="/pools"><!-- svg --><span>Пулы</span><span class="ui-sidebar__badge">6</span></a>
    </div>
  </nav>
  <div class="ui-sidebar__foot">v1.0.0</div>
</aside>
```

- Ширина — `--ui-sidebar-w` (248px). На ≤ 900px выезжает слева с затемнением (backdrop создаёт JS), блокирует прокрутку, запирает фокус, помечает контент `inert` (backdrop остаётся кликабельным), закрывается по `Esc`, фону, `[data-sidebar-close]`, клику по ссылке и при возврате на десктопную ширину.
- API: `UIKit.get(el, 'sidebar') → { open(), close(), toggle(), isOpen }`; события `ui:sidebar:open`, `ui:sidebar:close`.

### Footer (`footer`)
CSS-only подвал сайта.

```html
<footer class="ui-footer">
  <div class="ui-footer__in">
    <div class="ui-footer__brand">
      <a class="ui-footer__logo" href="/"><!-- svg --> Halo</a>
      <p class="ui-footer__about">Короткое описание продукта.</p>
    </div>
    <nav class="ui-footer__cols" aria-label="Подвал сайта">
      <div class="ui-footer__col">
        <div class="ui-footer__title">Продукт</div>
        <a class="ui-footer__link" href="/features">Возможности</a>
        <a class="ui-footer__link" href="/pricing">Тарифы</a>
      </div>
      <div class="ui-footer__col">…</div>
    </nav>
  </div>
  <div class="ui-footer__bottom">
    <div class="ui-footer__in ui-footer__bottom-in">
      <span>© 2026 Halo</span>
      <div class="ui-footer__legal">
        <a class="ui-footer__link" href="/privacy">Конфиденциальность</a>
        <span class="ui-footer__status"><i aria-hidden="true"></i>uptime 99,98%</span>
      </div>
    </div>
  </div>
</footer>
```

- На ≤ 760px верхняя часть складывается в одну колонку, колонки ссылок — сетка `auto-fit minmax(140px, 1fr)`. Навигация — `<nav aria-label="Подвал сайта">`, 2–4 группы по 3–5 ссылок.

## 13. Тяжёлые формы

### Slider (`slider`)
Ползунок значения и диапазона: JS строит трек, акцентное заполнение и бегунки.

```html
<!-- Одиночное значение -->
<div class="ui-slider" data-ui-slider data-min="0" data-max="100" data-step="1" data-value="40"
     data-suffix="%" data-label="Комиссия маршрута"></div>

<!-- Диапазон: data-range и два значения через запятую -->
<div class="ui-slider" data-ui-slider data-range data-min="0" data-max="15" data-step="0.5"
     data-value="4.5,9" data-suffix="%" data-label="Диапазон APY"></div>
```

- Атрибуты: `data-min` (0), `data-max` (100), `data-step` (1), `data-value` (число или `"a,b"`), `data-range`, `data-suffix`, `data-label`, `data-disabled`.
- Перетаскивание (pointer capture) следует напрямую; клик по треку переставляет значение (у диапазона — ближайший бегунок). Клавиатура на бегунке: `←/↓` — минус шаг, `→/↑` — плюс шаг, `PageUp/PageDown` — ×10, `Home/End` — края (бегунки не перескакивают друг друга).
- API: `UIKit.get(el, 'slider') → { value, values, set(v, { silent }), refresh() }`; события `ui:slider:input { value, values }` (во время перетаскивания) и `ui:slider:change { value, values }` (отпускание, клавиатура, `set`).

### Stepper (`stepper`)
Числовое поле со счётчиком: кнопки «−/+», ввод, границы, ARIA `spinbutton`.

```html
<div class="ui-stepper" data-ui-stepper data-min="1" data-max="12" data-step="1" data-value="3"
     data-label="Количество маршрутов"></div>

<div class="ui-stepper" data-ui-stepper data-size="sm" data-min="0" data-max="100" data-step="5"
     data-value="25" data-suffix="%" data-label="Лимит газа"></div>

<div class="ui-stepper" data-ui-stepper data-variant="glass" data-min="1" data-max="10" data-step="0.5"
     data-value="2.5" data-label="Плечо"></div>
```

- Атрибуты: `data-min`, `data-max` (если не задан — без верхней границы), `data-step` (1), `data-value`, `data-suffix`, `data-label`, `data-size="sm"`, `data-disabled`, `data-variant="glass"` (стекло; переменные `--ui-stepper-bg`, `--ui-stepper-line`, `--ui-stepper-gloss`).
- Кнопки блокируются на границах; в поле можно печатать — значение применяется по `Enter` или потере фокуса, приводится к шагу и границам, `Esc` возвращает текущее. Клавиатура: `↑/→` плюс шаг, `↓/←` минус шаг, `PageUp/PageDown` ×10, `Home/End` — границы.
- API: `UIKit.get(el, 'stepper') → { value, set(v, { silent }), stepUp(), stepDown(), refresh() }`; событие `ui:stepper:change { value, previous }`.

### FileUpload (`file-upload`)
Зона загрузки файлов: выбор по клику/Enter и drag-and-drop, валидация, список с удалением.

```html
<div class="ui-upload" data-ui-upload
     data-title="Перетащите файлы сюда или нажмите, чтобы выбрать"
     data-hint="PDF, CSV или изображения · до 10 МБ"
     data-accept=".pdf,.csv,.png,.jpg" data-max-size="10" data-max-files="5" data-multiple></div>
```

- Атрибуты: `data-title`, `data-hint`, `data-accept` (расширения `.pdf`, MIME `application/pdf`, шаблоны `image/*`), `data-max-size` (МБ на файл), `data-max-files`, `data-multiple` (без него — один файл, новый заменяет старый), `data-disabled`.
- JS строит кнопку-зону, скрытый `input[type=file]`, список файлов (имя, размер, кнопка удаления) и `sr-only` статус (`aria-live="polite"`).
- События: `ui:file-upload:add { files }`, `ui:file-upload:reject { name, reason, maxMb?, maxFiles? }` (`reason`: `type` · `size` · `duplicate` · `count`), `ui:file-upload:remove { file, name, index }`, `ui:file-upload:clear {}`.
- API: `UIKit.get(el, 'file-upload') → { files, add(fileList|array), remove(i), clear(), open() }`. Компонент не отправляет файлы на сервер — это делает приложение по событию `add`.

## 14. Рецепты

### Страница-лендинг

```html
<body class="ui-root">
  <header class="ui-container" style="display:flex;align-items:center;gap:16px;height:64px">
    <a class="ui-link" data-tone="text" href="#top"><b>Бренд</b></a>
    <nav class="ui-cluster" style="margin-left:auto;gap:8px">
      <a class="ui-link" data-tone="muted" href="#features">Возможности</a>
      <a class="ui-link" data-tone="muted" href="#pricing">Тарифы</a>
      <button type="button" class="ui-btn" data-variant="primary" data-size="sm">Попробовать</button>
    </nav>
  </header>
  <main>
    <section class="ui-section ui-container" id="top">
      <div class="ui-stack" style="max-width:640px;gap:16px;align-items:flex-start">
        <span class="ui-badge" data-variant="accent">AI-копайлот</span>
        <h1 class="ui-text-display-1 ui-text-gradient">Заголовок продукта</h1>
        <p class="ui-text-lead ui-text-muted">Одно-два предложения о ценности.</p>
        <div class="ui-cluster">
          <button type="button" class="ui-btn" data-variant="primary" data-size="lg">Начать</button>
          <button type="button" class="ui-btn" data-variant="ghost" data-size="lg">Демо</button>
        </div>
      </div>
    </section>
    <section class="ui-section ui-container" id="features">
      <div class="ui-grid" style="--ui-grid-min: 260px;--ui-grid-gap: 16px">
        <article class="ui-card ui-reveal" data-ui-reveal>
          <div class="ui-card__head"><h3 class="ui-card__title">Заголовок</h3></div>
          <div class="ui-card__body"><p>Короткое описание.</p></div>
        </article>
      </div>
    </section>
  </main>
  <footer class="ui-container ui-text-caption ui-text-dim" style="padding-block:24px">© 2026 Бренд</footer>
</body>
```

> В ките готов весь набор из инвентаря: для карточек — `Card` (`.ui-card`), для метрик — `Stat`, для пустых списков — `EmptyState`, шапка и подвал — `Header` и `Footer`, навигация — `Tabs` / `Sidebar` / `Breadcrumbs` / `Pagination` / `DropdownMenu` / `CommandPalette`, тяжёлые формы — `Slider` / `Stepper` / `FileUpload`, оверлеи — `Modal` / `Drawer` / `Popover` / `Tooltip` / `Toast` / `Confirm`. Не выдумывай классы `.ui-*`, которых нет в инвентаре (например `.ui-calendar`, `.ui-datepicker`) — для них бери нативные элементы и токены.

### Форма

```html
<form class="ui-stack" style="max-width:420px;gap:16px" novalidate>
  <div class="ui-field">
    <label class="ui-field__label" for="f-email">Email</label>
    <input class="ui-input" id="f-email" name="email" type="email" autocomplete="email" placeholder="you@example.com">
  </div>
  <div class="ui-field">
    <label class="ui-field__label" for="f-plan">Тариф</label>
    <div class="ui-select-wrap">
      <select class="ui-select" id="f-plan" name="plan">
        <option value="start">Старт</option>
        <option value="pro">Про</option>
      </select>
    </div>
  </div>
  <label class="ui-checkbox"><input type="checkbox" name="terms" required><span>Согласен с условиями</span></label>
  <button type="submit" class="ui-btn" data-variant="primary" data-block>Продолжить</button>
</form>
```

### Форма на стекле

```html
<!-- Токены --ui-glass-* на контейнере меняют все glass-элементы внутри (включая список Select) -->
<div style="padding:24px;border-radius:var(--ui-radius-xl);
            background:radial-gradient(70% 90% at 15% 10%, var(--ui-mist-1), transparent 70%), var(--ui-bg-sunken);
            --ui-glass-bg: linear-gradient(160deg, color-mix(in srgb, var(--ui-accent) 24%, transparent), color-mix(in srgb, var(--ui-accent) 8%, transparent));
            --ui-glass-line: color-mix(in srgb, var(--ui-accent) 42%, var(--ui-line-glass));">
  <div class="ui-stack" style="gap:14px;max-width:360px">
    <div class="ui-field">
      <label class="ui-field__label" for="g-asset">Актив</label>
      <div class="ui-select-wrap">
        <select class="ui-select" id="g-asset" data-variant="glass"><option>NOVA</option><option>USDX</option></select>
      </div>
    </div>
    <div class="ui-field">
      <label class="ui-field__label" for="g-amount">Сумма</label>
      <input class="ui-input" id="g-amount" data-variant="glass" placeholder="0,00" inputmode="decimal">
    </div>
    <button type="button" class="ui-btn" data-variant="glass" data-block>Обменять</button>
  </div>
</div>
```

### Метрика с анимацией

```html
<div class="ui-stat">
  <div class="ui-stat__head">
    <span class="ui-stat__label">TVL портфеля</span>
    <span class="ui-stat__delta" data-trend="up"><!-- svg --> +12,6%</span>
  </div>
  <div class="ui-stat__value">
    <span class="ui-odometer" data-ui-odometer data-value="4820316" data-prefix="$" data-animate="true">$4 820 316</span>
  </div>
  <div class="ui-stat__note">За 7 дней · 128 активных маршрутов</div>
</div>
```

### Обработка событий

```js
document.addEventListener('ui:segmented:change', (e) => console.log(e.target, e.detail.value));
document.addEventListener('ui:select:change', (e) => console.log(e.detail));
document.addEventListener('ui:gauge:change', (e) => console.log(e.detail.percent));
```

## 15. Анти-паттерны (так нельзя)

- `color: #fff`, `background: rgba(0,0,0,.5)`, `padding: 13px` в своих стилях вместо токенов (для отступов вне шкалы — `--ui-space-*` или `calc()` от них).
- Свои классы `.ui-card`, `.ui-title`, `.ui-modal` для того, чего нет в инвентаре (конфликт с будущими компонентами и ложное ожидание).
- `!important`, `outline: none` без замены на `:focus-visible`, переопределение внутренних классов компонентов.
- `<div onclick>` вместо `<button>`; иконочные кнопки без `aria-label`; иконки без `aria-hidden="true"`.
- Эмодзи вместо иконок; PNG-иконки; иконочные шрифты.
- Кастомные палитры и «свои» тёмные цвета; инлайновые hex-градиенты.
- Кастомные bounce/elastic CSS-кривые, бесконечные декоративные анимации (кит уважает `prefers-reduced-motion`, твои — тоже должны).
- Внешние `margin` на компонентах для раскладки; вложенные `div`-обёртки без нужды.
- `UIKit.get(el, 'modal')` сразу после `innerHTML` без rAF/события `mount` — компонент монтируется в микрозадаче, API в этот момент ещё `null`.
- Классы `.ui-*`, которых нет в инвентаре (`.ui-calendar`, `.ui-datepicker`, `.ui-chip` и т.п.), — для нового используй нативные элементы, готовые компоненты и токены.
- Переписывать `aria-label`/тексты компонентов кита «поверх» после монтирования вместо `UIKit.locale.set({...})` до монтирования; открывать Modal/Drawer/CommandPalette без встроенного `inert`-фона (он уже встроен — не отключай и не дублируй свой).

## 16. Чек-лист перед сдачей работы

- [ ] Все цвета/отступы/радиусы/тени/длительности — через `var(--ui-*)`; raw-цветов нет.
- [ ] Тема проверена в dark и light, акцент — минимум violet и mono; локальный скоуп `data-ui-theme` не ломает контент.
- [ ] Клавиатура: фокус видим, Tab-порядок логичен, Enter/Space/Escape работают, оверлеи закрываются, фон модальных слоёв получает `inert`.
- [ ] Интерактивные элементы ≥ 44px по высоте на мобильном (или `md`/`lg` контролы).
- [ ] 390px и 1440px: нет горизонтального скролла страницы, длинные подписи не обрезаны.
- [ ] `prefers-reduced-motion`: анимации отключены, контент виден.
- [ ] Тексты на языке проекта, без заглушек «Lorem ipsum» и эмодзи; если язык не русский — микротексты кита переопределены через `UIKit.locale.set({...})` до монтирования (ключи — §3).
- [ ] Использованы только компоненты со статусом `ready` из инвентаря; разметка сверена с примерами из этого гайда.
- [ ] Если менял сам кит: `node tools/build.mjs && node tools/check.mjs && node tools/demo-audit.mjs && node tools/qa.mjs`.

## 17. Где смотреть живые примеры

- Витрина: `showcase/index.html#/<id>` (например `#/button`, `#/modal`, `#/toast`, `#/prompt-bar`, `#/gauge`, `#/dashboard`); каждая страница содержит примеры разметки и описание API.
- Демо «Halo»: `demo/index.html` — сквозной сценарий на всех блоках (Header, Footer, Stat, PromptBar, Dashboard, Pricing, Modal, Drawer, CommandPalette ⌘K).
- Исходники компонентов: `src/primitives/`, `src/effects/`, `src/blocks/` — в шапке каждого файла краткое описание разметки, атрибутов и API.
- Полные требования и конвенции: `SPEC.md`.

## 18. Итерация 2 — формы, раскладка, оверлеи и навигация

### Toggle (`toggle`)
`.ui-toggle[data-ui-toggle]` — кнопка с `aria-pressed="true|false"`, варианты `data-variant="default|outline|ghost"`, размеры `data-size="sm|md|lg"`, `data-block`, `disabled`. JS переключает `aria-pressed` по клику/`Enter`/`Space`, шлёт `ui:toggle:change { pressed, previous }`; API `UIKit.get(el, 'toggle') → { pressed, set(v, { silent }), toggle(), refresh() }`.

```html
<button type="button" class="ui-toggle" data-ui-toggle aria-pressed="false">В избранное</button>
<button type="button" class="ui-toggle" data-ui-toggle data-variant="outline" aria-pressed="true">Показать нули</button>
```

### ToggleGroup (`toggle-group`)
`.ui-toggle-group[data-ui-toggle-group][role="group"][aria-label]` с кнопками `.ui-toggle.ui-toggle-group__item[data-value][aria-pressed]`. По умолчанию выбран один (roving tabindex, `←/→/↑/↓/Home/End`), `data-multiple` — несколько, `data-allow-empty` — можно снять выбор, `data-orientation="vertical"`, `data-size`, `data-block`. Событие `ui:toggle-group:change { value, values }` (в multiple `value = null`); API `{ value, values, set(v, { silent }), refresh() }`.

### InputOTP (`input-otp`)
`.ui-otp[data-ui-input-otp][data-length="6"][data-mode="numeric|text"][data-name]` + настоящий `input.ui-otp__input[data-otp-input]` (можно не указывать — JS создаст). Ячейки `.ui-otp__slots` строятся по `data-length`; ввод/вставка/autofill идут через прозрачный input (`autocomplete="one-time-code"`, `inputmode`). Атрибуты: `data-label`, `data-required`, `data-disabled`, `data-readonly`, `aria-invalid="true"` на input. События `ui:input-otp:change { value, complete }`, `ui:input-otp:complete { value }`; API `{ value, set(v, { silent }), clear(opts), focus(), refresh() }`; ключ локали `input-otp.label`.

### TagInput (`tag-input`)
`.ui-tag-input[data-ui-tag-input]` — поле ввода тегов-чипов (JS строит внутри `.ui-tag-input__control`, чипы `.ui-tag-input__tag` с кнопками удаления и `<input class="ui-tag-input__field">`). Атрибуты корня: `data-value` (начальные теги через запятую), `data-name` (создаёт скрытый `input[type="hidden"]` для формы), `data-max` (лимит: поле получает `data-full`, лишние теги не добавляются), `data-separator` (по умолчанию `,`), `data-placeholder`, `data-label`, `data-size="sm|lg"`, `data-disabled`. Клавиатура: `Enter` или разделитель — добавить, `Backspace` в пустом поле — удалить последний тег, `Tab` — кнопки удаления; вставка списка через запятую/переносы добавляет несколько тегов; дубликаты (без учёта регистра) игнорируются. Событие `ui:tag-input:change { values }`; API `UIKit.get(el, 'tag-input') → { values, add(v), remove(v|index), clear(), refresh() }`. Ключи локали: `tag-input.label/placeholder/remove/added/removed/limit/duplicate`.

```html
<div class="ui-tag-input" data-ui-tag-input data-name="skills" data-value="Figma, React" data-max="6"
     data-label="Навыки" data-placeholder="Добавить навык…"></div>
```

### Combobox (`combobox`)
`.ui-combobox[data-ui-combobox][data-mode="strict|free"][data-name][data-value]` → `.ui-combobox__control > input.ui-combobox__input[data-combobox-input]` + `.ui-combobox__popup[data-combobox-list][role="listbox"]` с `.ui-combobox__option[role="option"][data-value]` (внутри `__option-label` и `__option-meta`). JS создаёт кнопки toggle/clear, скрытый input для формы, фильтрует по подстроке (регистр/ё), управляет `aria-activedescendant`, `↑/↓/Home/End/Enter/Esc/Tab`. `strict` (по умолчанию) — только значение из списка; `free` — произвольный текст. Атрибуты: `data-clearable="false"`, `data-size="sm"`, `data-disabled`, `data-required`, `data-options='[{"value","label","meta","keywords"}]'` (если опции не в разметке). События `ui:combobox:open/close/change { value, label, source }`; API `{ value, label, open(), close(), toggle(), setOptions(list), setValue(v, { silent }), refresh() }`; ключи `combobox.*`.

### Calendar (`calendar`)
`.ui-calendar[data-ui-calendar]` — пустой контейнер (JS строит шапку и `table[role="grid"]`). Атрибуты: `data-value` (`YYYY-MM-DD`, для диапазона `start,end` + `data-range`), `data-min`, `data-max`, `data-week-start` (1), `data-locale` (`ru-RU`), `data-month` (`YYYY-MM`), `data-today` (`YYYY-MM-DD` для детерминированных демо/тестов), `data-label`. Клавиатура: `←/→/↑/↓`, `Home/End`, `PageUp/PageDown`, `Shift+PageUp/PageDown`, `Enter/Space`. События `ui:calendar:change { value, values }`, `ui:calendar:month { year, month }`; API `{ value, values, month, set(v, { silent }), clear(opts), goMonth(delta, opts), refresh() }`; ключи `calendar.*`.

### DatePicker (`date-picker`)
`.ui-date-picker[data-ui-date-picker][data-mode="single|range"][data-value][data-name][data-min][data-max][data-locale][data-week-start][data-today][data-placeholder][data-clearable="false"]` → `.ui-date-picker__control > input.ui-date-picker__input[data-date-picker-input]` (readonly). JS создаёт кнопки календаря/очистки, скрытый input (`data-name`), портал-попап с `Calendar` (через `UIKit.mount`), зеркалирует тему/акцент, закрывает по `Esc`/клику вне/уходу фокуса. События `ui:date-picker:open/close/change { value, values, formatted, source }`; API `{ value, values, open(), close(), toggle(), set(v, { silent }), clear(opts), refresh() }`; ключи `date-picker.*`.

### Collapsible (`collapsible`)
`.ui-collapsible[data-ui-collapsible][data-open][data-variant="plain"][data-disabled]` → `.ui-collapsible__trigger` + `.ui-collapsible__panel > .ui-collapsible__content` (внутри `.ui-collapsible__inner` или `<p>`). JS добавляет шеврон, `aria-expanded/controls`, `role="region"`, `inert` закрытой панели; раскрытие `grid-template-rows` (`--ui-dur-base`). Событие `ui:collapsible:change { open }`; API `{ open(), close(), toggle(), isOpen, refresh() }`.

### AspectRatio (`aspect-ratio`)
CSS-only: `.ui-aspect` с `--ui-aspect: 16 / 9` (по умолчанию), `--ui-aspect-fit`, `--ui-aspect-radius`; прямые `img/video/iframe/svg/canvas` или `.ui-aspect__content` растягиваются на контейнер. `data-fit="contain|cover"`, `data-variant="plain|circle"`.

### ScrollArea (`scroll-area`)
CSS-only: `.ui-scroll-area` + `.ui-scroll-area__inner`; `--ui-scroll-max-h` (280px), `data-orientation="vertical|horizontal|both"`, `data-size="sm"`, `data-padding="none"`. Тонкий скроллбар на токенах, `overscroll-behavior: contain`. Для клавиатуры: `tabindex="0" role="region" aria-label="…"` на контейнере.

### Resizable (`resizable`)
`.ui-resizable[data-ui-resizable][data-direction="horizontal|vertical"][data-min="20"][data-max="80"][data-value="40"][data-step="5"][data-default][data-disabled]` + две `.ui-resizable__panel`; разделитель `.ui-resizable__handle[role="separator"]` с `__grip` создаётся JS при отсутствии. Drag (pointer capture), клавиатура (`←/→` или `↑/↓`, `Shift`, `Home/End`), двойной клик — `data-default`. События `ui:resizable:input/change { value }`; API `{ value, set(v, { silent }), refresh() }`; ключи `resizable.*`.

### ContextMenu (`context-menu`)
`.ui-context-menu[data-ui-context-menu]` → `.ui-context-menu__area[tabindex="0"]` + `.ui-context-menu__menu[data-context-menu][role="menu"]` с `.ui-context-menu__item[role="menuitem"][data-value][data-tone="danger"][disabled]`, `__sep`, `__label`, `__hint`, `__item-label`. Открытие: правый клик, `ContextMenu` / `Shift+F10`, API. Меню портал в `body`, у курсора с зажимом; `↑/↓/Home/End` + typeahead, `Enter/Space`, `Esc`, `Tab`, клик вне, scroll/resize. События `ui:context-menu:open/select/close`; API `{ open(x, y), close(), isOpen }`; ключ `context-menu.label`.

### HoverCard (`hover-card`)
`.ui-hover-card[data-ui-hover-card][data-side="bottom|top|left|right"][data-align="start|center|end"][data-delay="240"][data-close-delay="120"]` → `[data-hover-card-trigger]` + `.ui-hover-card__panel[data-hover-card-panel]` (слоты `__head/__avatar/__title/__sub/__text/__stats/__stat/__foot`). Наведение с задержкой и фокус (мгновенно); панель в `body`, `overlays.place`; «мост» до панели, `Esc`, клик вне, уход фокуса; `Tab` с триггера ведёт в первый интерактивный элемент панели. События `ui:hover-card:open/close`; API `{ open(), close(), isOpen }`; ключ `hover-card.label`.

### NavigationMenu (`navigation-menu`)
`nav.ui-navigation-menu[data-ui-navigation-menu][aria-label]` → `.ui-navigation-menu__list > .ui-navigation-menu__item`; пункт с панелью: `.ui-navigation-menu__trigger[data-nav-trigger]` + `.ui-navigation-menu__panel[data-nav-panel]` со ссылками `.ui-navigation-menu__link` (`__link-title` + `__link-desc`, опционально `__foot`). Наведение/клик, задержка закрытия `data-close-delay`, `←/→` по триггерам, `↓` открывает и фокусирует первую ссылку, `↑/↓` в панели, `Esc`, клик вне, `Tab`; на ≤ 768px — вертикальный аккордеон. События `ui:navigation-menu:open { index, reason }` / `close { reason }`; API `{ open(i), close(), isOpen, index }`.

### Menubar (`menubar`)
`.ui-menubar[data-ui-menubar][role="menubar"][aria-label]` → `.ui-menubar__menu` с `.ui-menubar__trigger[data-menubar-trigger][role="menuitem"]` и `.ui-menubar__dropdown[data-menubar-dropdown][role="menu"]`; пункты `.ui-menubar__item[role="menuitem"][data-value][data-tone="danger"][disabled]` (`__item-label`, `__shortcut`), `__sep`, `__label`. Roving tabindex по триггерам (`←/→`, `Home/End`), `↓/Enter/Space/↑` открывают, в меню `↑/↓/Home/End`, `←/→` переключают меню, `Enter/Space` выбирают, `Esc`/`Tab`/клик вне закрывают. События `ui:menubar:open { index, reason }`, `ui:menubar:select { menu, index, value, label }`, `ui:menubar:close { reason }`; API `{ open(i), close(), isOpen, index }`. Тексты — из разметки, ключи локали не нужны.

## 19. Итерация 3 — данные, AI-чат и RTL

### DataTable (`data-table`)
`.ui-data-table[data-ui-data-table]` — слой поведения поверх реальной `<table class="ui-table" data-table-el>`. Атрибуты корня: `data-page-size` (5), `data-selectable`, `data-sort="key:desc"`, `data-selected="nova,delta"`, `data-loading="true"`, `data-empty-title`, `data-empty-text`. В `thead`: `th[data-sortable][data-key][data-sort-type="number|text"]`; в `tbody`: `tr[data-row-key]`, у числовых ячеек `class="ui-table__num"` и `data-sort-value` (если текст отличается от числа). JS создаёт: кнопки сортировки в `th` (цикл `asc → desc → none`, `aria-sort="ascending|descending|none"`), колонку чекбоксов (`data-table-select-all` в шапке с `indeterminate`, `data-table-select` в строках, `class="is-selected"`), панель «Выбрано: N» + «Сбросить выбор», подвал с диапазоном и встроенным `Pagination` (монтируется через `UIKit.mount`), `EmptyState` при пустом `tbody` и скелетон загрузки поверх таблицы (`aria-busy`). События: `ui:data-table:sort { key, dir }`, `ui:data-table:select { selected }`, `ui:data-table:page { page, pages }`, `ui:data-table:export { filename, rows, csv }`. API `UIKit.get(el, 'data-table') → { selected, page, pages, sort, setPage(n), setPageSize(n), setLoading(bool), clearSelection(), exportCSV(filename?) → CSV-строка, refresh() }` (экспорт всех строк в текущем порядке сортировки: RFC 4180-экранирование, BOM для Excel, скачивание `Blob`). Ключи локали: `data-table.*`. Доступность: сортировка — настоящие `<button>` в `th`, счётчик выбранных — `role="status" aria-live="polite"`, подпись каждой строки — первая ячейка (`data-table.selectRow`).

```html
<div class="ui-data-table" data-ui-data-table data-page-size="5" data-selectable data-sort="apy:desc">
  <table class="ui-table" data-table-el>
    <thead><tr>
      <th data-sortable data-key="pool">Пул</th>
      <th class="ui-table__num" data-sortable data-key="apy" data-sort-type="number">APY</th>
    </tr></thead>
    <tbody>
      <tr data-row-key="nova"><td data-label="Пул">Nova</td><td data-label="APY" class="ui-table__num" data-sort-value="7.4">7,4%</td></tr>
    </tbody>
  </table>
</div>
```

### Chart (`chart`)
`.ui-chart[data-ui-chart][data-type="area|bar|line"]` — SVG-график; данные из атрибутов: `data-labels="Пн,Вт,…"`, `data-series='[{"name","data":[…],"tone":"accent|info|success|warning|danger"}]'` (или `data-values="1,2,3"` + `data-series-name` для одной серии), `data-prefix`, `data-unit`, `data-compact="true"`, `data-legend="true|false"`, `data-height` (260), `data-title`, `data-desc`. JS строит шапку, легенду, SVG (ось Y с «красивым» максимумом и 4 делениями, сетка, подписи X, серии, band/guide активной точки), тултип (`role="status" aria-live="polite"`) и скрытую таблицу значений для скринридеров. Управление: наведение/касание, `←/→/Home/End` на области графика (`role="group" tabindex="0"`), `Esc` скрывает тултип; `ResizeObserver` перерисовывает по ширине. Событие: `ui:chart:point { index, label, values: [{ name, value }] }`. API `{ setData({ labels, series, type, title, desc, prefix, unit, compact, legend }), refresh() }`. Ключи: `chart.*`. Значения неотрицательные; пустые/нечисловые пропускаются, при отсутствии данных — `chart.noData`.

```html
<div class="ui-chart" data-ui-chart data-type="area" data-title="TVL" data-labels="Пн,Вт,Ср"
     data-series='[{"name":"TVL","data":[12,18,15],"tone":"accent"}]' data-prefix="$" data-unit=" млн"></div>
```

### Message (`message`)
CSS-only сообщение AI-чата: `<article class="ui-message" data-role="assistant|user|system">` с `__avatar` (инициалы/иконка/фото, `aria-hidden`), `__main` → `__head` (`__name`, `<time class="ui-message__time" datetime>`), `__bubble` → `__text` (поддерживает абзацы, списки, `<code>`, `white-space: pre-wrap`, `unicode-bidi: plaintext` для смешанных языков) и `__attachments` (сюда вкладываются Attachment/CodeBlock/Trace), ниже `__actions`. Модификаторы: `data-variant="bubble|plain"` (plain убирает пузырь), `data-continued` (скрыть аватар и шапку у продолжения группы), `data-streaming` (мигающий курсор в конце текста; при пустом `__text` показываются три точки `.ui-message__typing i`). Группа — `.ui-message-group` (`data-gap="sm"`). Assistant — у inline-start с акцентным аватаром, user — у inline-end (`flex-direction: row-reverse`) с акцентной подложкой, system — компактная центрированная плашка. Все отступы/радиусы логические — RTL работает без правок. Ключей локали нет (текст из разметки).

### MessageScroller (`message-scroller`)
`.ui-message-scroller[data-ui-message-scroller]` (высота `--ui-scroller-h`, по умолчанию 420px) → `.ui-message-scroller__viewport[data-scroller-viewport]` → `.ui-message-scroller__content[data-scroller-content][role="log"][aria-live="polite"]` (если обёрток нет — JS создаст и перенесёт содержимое). Пока пользователь у нижнего края (`data-at-bottom="true"`, допуск `data-threshold="48"`), новые узлы и стриминг (`MutationObserver`, `ResizeObserver`) удерживают ленту внизу; после прокрутки вверх следование останавливается и показывается кнопка `.ui-message-scroller__jump[data-scroller-jump]` (создаёт JS; текст из `data-jump-label` или `message-scroller.jump`, при новых сообщениях `data-has-new="true"`). Атрибуты: `data-start="top"` — не прокручивать вниз при монтировании. Viewport получает `tabindex="0"` и `aria-label` (`message-scroller.label`). Событие: `ui:message-scroller:atbottom { atBottom }`. API `{ scrollToBottom({ smooth }), scrollTo(target, { smooth }), refresh(), isAtBottom, following }` (`target` — число, элемент или селектор). При `prefers-reduced-motion` плавная прокрутка заменяется мгновенной.

```html
<div class="ui-message-scroller" data-ui-message-scroller style="--ui-scroller-h: 480px">
  <div class="ui-message-scroller__viewport" data-scroller-viewport>
    <div class="ui-message-scroller__content" data-scroller-content role="log" aria-live="polite">…</div>
  </div>
</div>
```

### Attachment (`attachment`)
CSS-only карточка вложения: `.ui-attachment[data-state="ready|uploading|error"][data-size="sm"]` с `__icon` (svg), `__body` → `__name`, `__meta`, опциональный `__status`, прогресс `__progress[role="progressbar"]` → `__progress-bar` (ширина `calc(var(--ui-attachment-progress, 0) * 1%)`, т.е. задавайте `style="--ui-attachment-progress: 64"`), и кнопка `__remove` (`<button type="button" aria-label="Удалить …">`; скройте `hidden`, если удаление недоступно). В `uploading` видны полоса прогресса и пульсация иконки (отключается при `prefers-reduced-motion`), в `error` — красные рамка/имя/статус. Имена обрезаются многоточием; кнопка удаления на coarse-указателях 44px. В лентах используйте `data-size="sm"` внутри `.ui-message__attachments`.

### CodeBlock (`code-block`)
`.ui-code[data-ui-code-block][data-language][data-title][data-line-numbers="false"]` + `<pre><code>…</code></pre>`. JS строит шапку (`__lang`, `__title`, кнопка `__copy`), жёлоб нумерации `__gutter` (`aria-hidden`, `user-select: none`; отключается `data-line-numbers="false"`), live-статус `role="status"` и переносит `<pre>` в `__body` с горизонтальной прокруткой (`direction: ltr` для кода в любой локали). Копирование: `navigator.clipboard.writeText`, при отказе/недоступности — фолбэк `textarea` + `execCommand('copy')`; успех — «Скопировано» + галочка на 1,8 с, событие `ui:code-block:copy { code }`; ошибка — `ui:code-block:error { code, error }` и текст `code-block.error` в статусе. API `{ copy() → Promise<boolean>, code }`. Ключи: `code-block.*`. Ведущий и хвостовые переводы строк нормализуются; корень получает `role="group"` и `aria-label`.

### Trace (`trace`)
CSS-only трейс шагов агента на нативном `<details class="ui-trace" data-ui-trace open>`: `<summary class="ui-trace__summary">` с `__title`, `__meta` и `__chevron` (svg-стрелка; поворачивается при `open`, зеркалируется в RTL), затем `<ol class="ui-trace__steps">` с `<li class="ui-trace__step" data-status="pending|running|done|error">`. Внутри шага: `__marker` (рисуется CSS: точка / вращающееся кольцо / галочка / крестик; `aria-hidden`), `__step-body` → `__step-title` (можно с чипом `__tool`), `__step-text`, `__step-meta`, вложенный блок `__detail` (`div` или `<details>` с `<summary>` и `<pre>`). Между шагами — вертикальная линия; у `error` заголовок и маркер красные. Меняйте `data-status` в рантайме — перерисовка не нужна. Клавиатура и `open` — нативные (`Enter/Space`). Ключей локали нет.

### TreeView (`tree-view`)
`.ui-tree[data-ui-tree]` — семантическое дерево файлов/навигации (`role="tree"`, пункты `treeitem`, вложенные списки `group`); JS оборачивает подпись `.ui-tree__label` в `.ui-tree__row` с шевроном `.ui-tree__chevron` (клик по нему сворачивает ветку, клик по названию выбирает). Атрибуты корня: `data-label` (`aria-label`), `data-selected` (значения через запятую), `data-multiple` (`aria-multiselectable="true"`, переключение выбранных), `data-size="sm"`; у ветки `data-open` — изначально раскрыта. Клавиатура: `↑/↓` — видимые пункты, `→` — раскрыть/к первому ребёнку, `←` — свернуть/к родителю, `Home/End` — крайние, `Enter` — раскрыть/выбрать, `Space` — выбрать (в multiple — переключить); roving tabindex. События: `ui:tree-view:select { value, values }`, `ui:tree-view:toggle { value, expanded }`. API `UIKit.get(el, 'tree-view') → { values, select(v), toggle(v), expand(v, open?), collapseAll(), refresh() }`. Ключ локали: `tree-view.label`.

```html
<ul class="ui-tree" data-ui-tree data-label="Файлы проекта" data-selected="src/app">
  <li class="ui-tree__item" data-value="src" data-open><span class="ui-tree__label">src</span>
    <ul class="ui-tree__group">
      <li class="ui-tree__item" data-value="src/app"><span class="ui-tree__label">app</span></li>
    </ul>
  </li>
  <li class="ui-tree__item" data-value="README.md"><span class="ui-tree__label">README.md</span></li>
</ul>
```

### RTL / направление письма
- **Включается атрибутом** `dir="rtl"` на `<html>` или на любом контейнере (например, `<section dir="rtl" lang="ar">`). Компоненты используют логические свойства (`inset-inline-*`, `margin-inline-*`, `padding-inline-*`, `border-inline-*`, `border-start-start-radius`, `text-align: start|end`), поэтому зеркалируются без переопределений.
- **Порталы.** `UIKit.overlays.place(floating, anchor, { side, align, gap })` определяет направление у якоря, выставляет `dir` плавающему слою и трактует `align="start|end"` логически: в RTL `start` выравнивает по правому краю якоря (inline-start), `end` — по левому; `side="left|right"` остаются физическими. Это автоматически работает для `DropdownMenu`, `Popover`, `Tooltip`, `HoverCard`, `DatePicker`. `Select` и `ContextMenu` зеркалируют `dir` и привязку к inline-start самостоятельно (их порталы в `body`).
- **Клавиатура и значения.** В `Slider` значение зеркалируется (в RTL минимум справа), drag и `←/→` учитывают направление; `Calendar` (`←/→`), `NavigationMenu` и `Menubar` (`←/→`) меняют шаг/пункт в визуальном направлении; `Tabs`/`Segmented`/`Steps`/`Switch`/`Sidebar`/`Drawer`/`Toast`/`Progress`/`Avatar`/`Input`/`Select`/`Combobox` зеркалируют раскладку и бегунки.
- **Числа и код.** Числовые ячейки `.ui-table__num` сохраняют LTR-порядок текста (`direction: ltr`) и выравниваются по inline-end; `CodeBlock` и `Pre` в `Trace` всегда `direction: ltr`.
- **Исключения (осознанные, проверяются `tools/check.mjs` как warning-список):** `src/blocks/dashboard/dashboard.css` — фиксированная дизайн-канва с абсолютными координатами; `src/primitives/tabs/tabs.css` и `src/primitives/segmented/segmented.css` — бегунок позиционируется JS в физических координатах (порядок элементов уже зеркалируется flex-раскладкой); `src/primitives/slider/slider.css` — физический якорь fill/thumb, значение зеркалируется в `slider.js`.
- **Проверка.** На `#/tokens` есть секция «RTL / направление» с фикстурой `[data-rtl-fixture]` (ToggleGroup, Switch, Segmented, Select, DatePicker, DropdownMenu, Message, DataTable); QA-блок «RTL» проверяет направление, выравнивание порталов по inline-start, зеркалирование сообщений/таблицы и отсутствие переполнения на 1440 и 390.
