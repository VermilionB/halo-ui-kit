# ui-kit

[![CI](https://github.com/VermilionB/halo-ui-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/VermilionB/halo-ui-kit/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/VermilionB/halo-ui-kit/actions/workflows/pages.yml/badge.svg)](https://github.com/VermilionB/halo-ui-kit/actions/workflows/pages.yml)
[![Demo online](https://img.shields.io/badge/demo-online-6A48F0)](https://vermilionb.github.io/halo-ui-kit/demo/)
[![Version](https://img.shields.io/badge/version-1.0.0-6A48F0)](CHANGELOG.md)
[![License](https://img.shields.io/badge/license-MIT-46E0A4)](LICENSE)

Собственная премиальная UI-библиотека: дизайн-токены, примитивы, формы, данные (DataTable, Chart), AI-чат (Message, MessageScroller, Attachment, CodeBlock, Trace), навигация, оверлеи, signature-эффекты и крупные блоки. **Vanilla CSS + JS, ноль runtime-зависимостей**, тёмная и светлая темы, три акцента, материал «стекло» (`--ui-glass-*`, `data-variant="glass"`), локализация микротекстов (`UIKit.locale`), `inert`-фон модальных слоёв, RTL (`dir="rtl"`), доступность (ориентир WCAG 2.2 AA). Лицензия — [MIT](LICENSE).

- **Репозиторий:** [github.com/VermilionB/halo-ui-kit](https://github.com/VermilionB/halo-ui-kit) · **Демо онлайн (GitHub Pages):** [vermilionb.github.io/halo-ui-kit](https://vermilionb.github.io/halo-ui-kit/)
- **Спецификация (источник правды):** [`SPEC.md`](SPEC.md)
- **Текущий статус и следующие шаги:** [`STATUS.md`](STATUS.md) · [`PLAN.md`](PLAN.md) (живой план итераций 2–4 и техдолга; итерации 2–3 закрыты, идёт итерация 4)
- **История изменений:** [`CHANGELOG.md`](CHANGELOG.md)
- **Гайд для агентов (как использовать кит в проекте):** [`docs/agent-guide.md`](docs/agent-guide.md) · [`llms.txt`](llms.txt) · машинно-читаемый реестр [`dist/registry.json`](dist/registry.json) (76 компонентов: селекторы, data-атрибуты, API, события, локаль) · TypeScript-декларации [`dist/ui-kit.d.ts`](dist/ui-kit.d.ts) · MCP-сервер `tools/mcp.mjs` и CLI `tools/cli.mjs` (поиск/список/установка компонентов)
- **Песочница на витрине:** кнопка «Песочница» в топбаре — редактирование разметки и атрибутов выбранного компонента с живым превью в iframe, конфигуратор акцента (два color-пикера для светлой и тёмной темы → `UIKit.accent.define('sb-custom', { light, dark })`, превью перекрашивается сразу, «Сбросить акцент») и переключатель темы превью (тёмная/светлая)
- **A11y-аудит и контраст:** [`docs/a11y-audit.md`](docs/a11y-audit.md) · **аудит дублирования компонентов:** [`docs/components-audit.md`](docs/components-audit.md)
- **Повторный аудит v1.0 и сравнение с shadcn/ui:** [`docs/audit-1.0.md`](docs/audit-1.0.md)
- **Инструкция для агентов по разработке кита:** [`AGENTS.md`](AGENTS.md)

## Быстрый старт

```html
<!-- 1. Шрифты (необязательно — есть системный фолбэк). Самохостинг Geist / Geist Mono (SIL OFL) -->
<link rel="stylesheet" href="dist/ui-kit.fonts.css">

<!-- 2. Стили кита -->
<link rel="stylesheet" href="dist/ui-kit.css">

<!-- 3. Тема и акцент — на <html> или на любом контейнере -->
<html lang="ru" data-ui-theme="dark" data-ui-accent="violet">
<body class="ui-root">
  <!-- разметка компонентов: классы ui-* + data-ui-* -->

  <!-- 4. Скрипт кита — один раз, до </body> -->
  <script src="dist/ui-kit.js"></script>
</body>
```

Работает по `http://` и напрямую с `file://` (классические скрипты, без `fetch` и сборщиков). Для продакшна и CDN есть минифицированные версии: `dist/ui-kit.min.css` (~219 КБ, gzip 32 КБ) и `dist/ui-kit.min.js` (~238 КБ, gzip 72 КБ).

## Скриншоты

| Витрина · тёмная тема | Витрина · светлая тема (токены) |
| --- | --- |
| ![Витрина ui-kit, тёмная тема](docs/screenshots/showcase-dark.png) | ![Токены ui-kit, светлая тема](docs/screenshots/showcase-light.png) |

![Демо «Halo»](docs/screenshots/demo-dark.png)

### Показать без VPS

- **Готовый архив:** [`share/ui-kit-showcase.zip`](share/ui-kit-showcase.zip) (~420 КБ) — распакуйте и откройте `index.html` двойным кликом: внутри страница-лаунчер, витрина (78 страниц), демо «Halo» и `dist/`. Работает из `file://`, без сервера.
- **Публичная ссылка без сервера:** перетащите распакованную папку `ui-kit-showcase` на [Netlify Drop](https://app.netlify.com/drop) или залейте в GitHub Pages / Cloudflare Pages / Vercel — сборка не требуется, другу дайте ссылку на `/showcase/` или `/demo/` (корень — лаунчер).
- **Временно со своего ПК:** `node tools/serve.mjs 4173` + `cloudflared tunnel --url http://localhost:4173` (бесплатный туннель без аккаунта) или в той же Wi‑Fi сети — `http://<ваш-IP>:4173/showcase/`.

### Деплой на GitHub Pages (готовый workflow)

В проекте уже есть `.github/workflows/pages.yml` и сборщик `tools/pages.mjs` — он собирает `_site/` (лаунчер, `dist/`, `showcase/`, `demo/`, `favicon.svg`, `.nojekyll`), а workflow собирает кит, гоняет `check`/`demo-audit` и публикует артефакт.

1. Репозиторий: [github.com/VermilionB/halo-ui-kit](https://github.com/VermilionB/halo-ui-kit) (публичный). Для форка/нового репозитория — создайте пустой **публичный** репозиторий на GitHub.
2. В папке проекта выполните:
   ```bash
   git init
   git add .
   git commit -m "ui-kit 1.0.0"
   git branch -M main
   git remote add origin https://github.com/VermilionB/halo-ui-kit.git
   git push -u origin main
   ```
3. В репозитории: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. После push откроется вкладка **Actions** → workflow «Deploy to GitHub Pages» (2–3 минуты). Если первый запуск был до включения Pages — нажмите **Re-run all jobs** или сделайте пустой коммит. Ссылки:
   - `https://vermilionb.github.io/halo-ui-kit/` — лаунчер (витрина + демо + токены);
   - `https://vermilionb.github.io/halo-ui-kit/showcase/` — витрина компонентов;
   - `https://vermilionb.github.io/halo-ui-kit/demo/` — демо «Halo».

Локальная проверка: `node tools/pages.mjs` → откройте `_site/index.html` (или `npx serve _site`); `_site/` в `.gitignore`. Альтернатива без Actions: `npx gh-pages -d share/ui-kit-showcase` и Source: ветка `gh-pages` / root.

### Темы и акценты

| Атрибут | Значения | Где задавать |
|---|---|---|
| `data-ui-theme` | `dark` · `light` (нет атрибута → `prefers-color-scheme`) | `<html>` или любой контейнер |
| `data-ui-accent` | `violet` (по умолчанию) · `mint` · `mono` · любой акцент, зарегистрированный через `UIKit.accent.define()` | `<html>` или любой контейнер |

```js
UIKit.theme.set('light');    // 'dark' | 'light' | 'auto' (запоминается в localStorage)
UIKit.theme.toggle();
UIKit.accent.set('mint');    // 'violet' | 'mint' | 'mono' | свой зарегистрированный акцент
UIKit.theme.resolved();      // фактическая тема с учётом системной
document.addEventListener('ui:themechange', (e) => console.log(e.detail));
```

**Свои акценты (больше трёх тем).** Встроенных акцентов три, но через API можно зарегистрировать любое количество своих — токены пишутся в `<style data-ui-accent-defs>` как `[data-ui-accent="имя"]{ --ui-accent… }` и работают через `data-ui-accent="имя"` и `UIKit.accent.set('имя')` (сохраняется в `localStorage`):

```js
UIKit.accent.define('sunset', { light: '#c2410c', dark: '#fb923c' }); // hover/active/contrast/soft/softer/glow выводятся автоматически
UIKit.accent.set('sunset');
UIKit.accent.options;        // ['violet', 'mint', 'mono', 'sunset']
UIKit.accent.undefine('sunset');
```

Можно передать и полный набор `{ accent, hover, active, contrast, soft, softer, glow }` (или дополнить пару `{ light, dark }` отдельными токенами). Без JS те же переменные переопределяются в CSS на `:root` или любом контейнере (`--ui-accent`, `--ui-accent-hover`, `--ui-accent-active`, `--ui-accent-contrast`, `--ui-accent-soft`, `--ui-accent-softer`, `--ui-accent-glow`). В витрине и демо «Halo» так добавлен четвёртый акцент **sunset** (свитч в топбаре; в демо `sunset` регистрируется в `demo/demo.js` до синхронизации свитчей). Сохранённый выбор восстанавливается после перезагрузки, даже если на `<html>` статически указан `data-ui-accent="violet"`: ядро запоминает незарегистрированный сохранённый акцент и применяет его при `define()`.

Без мигания темы при загрузке — маленький inline-скрипт в `<head>` (см. `showcase/index.html`).

### Микротексты и локаль

Генерируемые строки компонентов (`aria-label`, объявления, пустые состояния, единицы) по умолчанию русские и собраны в `UIKit.locale`; переопределите их до монтирования:

```js
UIKit.locale.set({
  'select.placeholder': 'Choose…',
  'pagination.page': 'Page {n}',
  'file-upload.unitMb': 'MB'
});
UIKit.locale.t('pagination.page', { n: 3 }); // 'Page 3'
UIKit.locale.reset();                        // вернуть русские дефолты
```

Список всех 95 ключей и правила — в [`docs/agent-guide.md`](docs/agent-guide.md#локаль-и-микротексты-uilocale). Данные демо-блоков `Dashboard`/`Pricing` — контент, а не микротексты, и задаются через API/разметку.

### Стекло и стек модальных слоёв

```html
<!-- стекло: data-variant="glass" у Button, Card, Input, Textarea, Select, Stepper -->
<input class="ui-input" data-variant="glass" placeholder="0,00">
<!-- свои токены стекла на контейнере — наследуются всеми glass-элементами, включая портал Select -->
<section style="--ui-glass-bg: linear-gradient(160deg, var(--ui-accent-soft), transparent); --ui-glass-line: var(--ui-accent)">
  <div class="ui-select-wrap"><select class="ui-select" data-variant="glass">…</select></div>
</section>
```

Modal, Drawer, CommandPalette и Sidebar (off-canvas) автоматически помечают фон `inert` (`UIKit.overlays.inertBackground(el)`), вложенные слои пересчитываются, порталы и toast-регион остаются доступны.

### RTL

```html
<html lang="ar" dir="rtl">
```

Компоненты собраны на логических свойствах (`inset-inline-*`, `margin-inline-*`, `border-start-*`, `text-align: start|end`), поэтому зеркалируются автоматически. Порталы (Select, DatePicker, DropdownMenu, Popover, Tooltip, HoverCard, ContextMenu) получают `dir` якоря и выравниваются по inline-start; `UIKit.overlays.place(..., { align: 'start' | 'end' })` трактует выравнивание логически. `Slider` зеркалит значение, `Calendar`/`NavigationMenu`/`Menubar` — стрелки. Правила и осознанные исключения — в [`docs/agent-guide.md`](docs/agent-guide.md), §19; живая фикстура — на `#/tokens` (секция «RTL / направление»).

## Что внутри

```
src/
  styles/      tokens.css (шкалы, темы, акценты, --ui-glass-*), base.css, utilities.css
  core/        core.js (define/mount/destroy, MutationObserver, тикер, темы, цвет, UIKit.locale)
               overlays.js (focus trap, scroll lock, inert-фон, позиционирование)
  primitives/  базовые компоненты, формы и раскладка (42: + Toggle, ToggleGroup, Combobox, Calendar, InputOTP, Collapsible, AspectRatio, ScrollArea, Resizable, Attachment, Trace)
  effects/     signature-эффекты (7: canvas/SVG/WebGL)
  blocks/      блоки (24: PromptBar, Dashboard, Pricing, Modal, Drawer, CommandPalette, DatePicker, ContextMenu, HoverCard, NavigationMenu, Menubar, DataTable, Chart, Message, MessageScroller, CodeBlock, …)
tools/
  build.mjs      конкатенация исходников → dist/ui-kit.css + .js и .min.css + .min.js (dev-only esbuild)
  check.mjs      линтер конвенций: raw-цвета, неймспейсы, i18n, манифест ↔ гайд, свежесть dist + .min
  demo-audit.mjs проверка аргументов SC.section / SC.example в демо витрины
  pages.mjs      сборка _site/ для GitHub Pages (лаунчер + dist + showcase + demo)
  og.mjs         генерация OG-превью 1200×630 (showcase/og-image.png, demo/og-image.png)
  screens.mjs    скриншоты для README (docs/screenshots/*.png, 1440×900)
  serve.mjs      дев-сервер: http://localhost:4173/showcase/ и /demo/
  qa.mjs         QA (Playwright + системный Chrome, dev-only): темы, волны 1–7, RTL, 1440/390 все страницы, контраст, a11y, inert, locale, file://
dist/          готовые файлы для подключения
docs/          agent-guide.md (гайд для агентов), a11y-audit.md, audit-1.0.md (аудит и сравнение с shadcn/ui)
llms.txt       краткая точка входа для агентов со ссылками на гайд
showcase/      витрина-документация: 78 страниц (76 компонентов + «Обзор» и «Токены»), все ready; работает с file://
demo/          демо-приложение «Halo» на компонентах кита: Header, Footer, Stat, Card, PromptBar, Dashboard, Pricing, Modal, Drawer, CommandPalette
```

## Разработка

```bash
node tools/build.mjs        # пересобрать dist (css/js/min + registry.json)
node tools/registry.mjs     # только dist/registry.json — реестр компонентов из манифеста, гайда и исходников
node tools/types.mjs        # только dist/ui-kit.d.ts — TypeScript-декларации из реестра и ядра (проверка tsc в check)
node tools/check.mjs        # конвенции, i18n, синхронизация манифеста/гайда/registry, свежесть сборки
node tools/demo-audit.mjs   # аргументы SC.section / SC.example в демо витрины
node tools/serve.mjs        # http://localhost:4173/showcase/  ·  http://localhost:4173/demo/
node tools/qa.mjs           # полный QA (или npm test): 18 модулей tools/qa/*.mjs параллельно (QA_JOBS=3, 234 проверки, ~3.3 мин): волны 1–7, RTL, темы, 1440/390 все страницы, контраст 138 пар, a11y, inert, locale 87 ключей, file://, reduced-motion, песочница
npm run unit                # unit-тесты чистых функций (node --test): pageItems, snapValue, formatSize, даты, interpolate, matchesQuery
npm run a11y                # axe-core WCAG 2.1/2.2 AA по 78 страницам витрины + демо + лаунчеру, forced-colors, zoom 200%
npm run visual              # скриншот-регрессия (24 состояния: dark/light/390; эталон — tests/visual/baseline; обновить: npm run visual:update)
npm run perf                # перф-смоук живой витрины на GitHub Pages (вес, запросы, TTFB/FCP/LCP/CLS); локально: npm run perf -- --local
node tools/pages.mjs        # собрать _site/ для GitHub Pages
node tools/og.mjs           # перегенерировать OG-превью (showcase/og-image.png, demo/og-image.png)
node tools/screens.mjs      # перегенерировать скриншоты для README (docs/screenshots/)
node tools/cli.mjs search date   # CLI по реестру: list | search | show | guide | locale | setup | install | mcp
node tools/mcp.mjs          # MCP-сервер (stdio JSON-RPC 2.0) для Claude Desktop / Cursor / OpenCode
```

### MCP и CLI для агентов

`tools/mcp.mjs` — MCP-сервер без зависимостей над `dist/registry.json` и `docs/agent-guide.md` (stdio, JSON-RPC 2.0, newline-delimited + Content-Length). Инструменты: `ui_kit_search`, `ui_kit_list_components`, `ui_kit_get_component` (полная карточка + раздел гайда + HTML-примеры), `ui_kit_get_guide` (`setup/rules/tokens/inventory/recipes/checklist/rtl/component`), `ui_kit_locale_keys`, `ui_kit_setup`.

```json
{
  "mcpServers": {
    "ui-kit": { "command": "node", "args": ["D:/Projects/ui-kit/tools/mcp.mjs"] }
  }
}
```

CLI `tools/cli.mjs` (`npm run cli -- ...`) умеет то же из терминала и умеет установить готовую сборку в проект:

```bash
node tools/cli.mjs search date
node tools/cli.mjs show select            # селекторы, классы, data-*, API, события, локаль, раздел гайда
node tools/cli.mjs install ./vendor/ui-kit --fonts   # ui-kit.min.css/js, шрифты, d.ts, registry.json + сниппет
node tools/cli.mjs list --js --json
```

`tools/qa.mjs` (оркестратор + модули `tools/qa/*.mjs`), `a11y.mjs`, `visual.mjs`, `perf.mjs`, `og.mjs`, `screens.mjs` — dev-инструменты (devDependencies: `playwright-core` — использует установленный Chrome/Edge, путь можно задать через `CHROME_PATH`; `axe-core` — WCAG-аудит; `esbuild` — только для минификации при сборке). В потребительскую сборку они не попадают. Витрина и демо подключают минифицированные `dist/ui-kit.min.*`, а демо-страницы витрины грузятся лениво (`showcase/demos/<id>.js`) — первый экран укладывается в ~150 КБ gzip и 8 запросов.

CI (`.github/workflows/ci.yml`) на каждый push/PR запускает `build + check + demo-audit + unit + qa + a11y + perf --local`. Скриншот-регрессия `visual` в CI не входит: эталон снят на Windows с локальными шрифтами (в Linux-окружении метрики шрифтов другие) — запускайте локально после UI-правок.

## Что уже готово

- **Волна 0:** токены, темы dark/light, 3 акцента, ядро `UIKit`, витрина, каркас демо.
- **Волна 1:** Button, IconButton, Link, Badge, Avatar, Spinner, Skeleton, Divider, Kbd, Field, Input, Textarea, Select, Checkbox, Radio, Switch, Segmented.
- **Волна 2:** эффекты Reveal, Odometer, DotField, GlowChart, Gauge, Globe, LiquidGlass (WebGL2 + CSS-фолбэк); блоки PromptBar + PlanCard, Dashboard (порт Halo), Pricing — с демо-страницами в витрине (`#/prompt-bar`, `#/dashboard`, `#/pricing`, …).
- **Волна 3:** сквозное демо **«Halo»** (`demo/index.html`): промпт-бар с голосом-симуляцией и чипами → план → ответ ассистента → дашборд с подсветкой зон и инсайтами → тарифы с тостом. Открывается по `http://localhost:4173/demo/` или напрямую `demo/index.html`.
- **Гайд для агентов:** [`docs/agent-guide.md`](docs/agent-guide.md) + [`llms.txt`](llms.txt) — подключение, жёсткие правила, токены, инвентарь всех компонентов (сверяется с манифестом в `check.mjs`), разметка, события, API, рецепты, анти-паттерны и чек-лист.
- **Волна 4 (25/25, завершена):** оверлеи и фидбек — `Modal`, `Drawer`, `Confirm`, `Toast` (`UIKit.toast`), `Tooltip`, `Popover`, `Alert`, `Progress` + ядро `UIKit.overlays`; контент — `Card`, `Accordion`, `Table`, `Stat`, `Steps`, `EmptyState`; навигация — `Header`, `Tabs`, `Breadcrumbs`, `Pagination`, `Sidebar`, `DropdownMenu`, `CommandPalette`, `Footer`; тяжёлые формы — `Slider`, `Stepper`, `FileUpload`. Демо «Halo» переведено на `ui-toast`.
- **Волна 5 (v1.0.0):** версия 1.0.0, стекло как материал (`--ui-glass-*`, `data-variant="glass"` у Button/Card/Input/Textarea/Select/Stepper), контраст токенов AA (138 пар ≥ 4.5, включая 36 пар «текст на стекле»), a11y-аудит и автоматический смоук по всем 54 страницам и демо, README-гайды (HTML / React / Vue), `docs/agent-guide.md`, `llms.txt`, `docs/a11y-audit.md`, финальный `dist/`.
- **Итерация 1 (P0, v1.6):** `UIKit.locale` и i18n всех генерируемых микротекстов (50 ключей на тот момент, правило в `check.mjs`); `inert`-фон модальных слоёв (`UIKit.overlays.inertBackground`, вложенные слои, порталы и toast исключены); демо «Halo» переведено на `Header`, `Footer`, `Stat`, `Card`, `Modal`, `Drawer`, `CommandPalette` (⌘K); QA: 390-overflow по всем страницам, light-тема 1440 по всем страницам + демо; `LICENSE` (MIT), `package.json` (`license`, `exports`, `files`, `test`); `docs/audit-1.0.md`.
- **Итерация 2 (P1, v1.7, волна 6):** 14 новых компонентов — `Toggle`, `ToggleGroup`, `Combobox`, `Calendar`, `DatePicker`, `InputOTP`, `Collapsible`, `AspectRatio`, `ScrollArea`, `Resizable`, `ContextMenu`, `HoverCard`, `NavigationMenu`, `Menubar`. `UIKit.locale` расширен до 67 ключей; QA-блок «Волна 6» (функциональные сценарии + мобильные 390) и прогон всех 68 страниц витрины на 390 и в light-теме 1440; гайд для агентов дополнен разделом 18, манифест/инвентарь — 66 компонентами.
- **Итерация 3 (P1, v1.8, волна 7):** 7 новых компонентов — данные `DataTable` (сортировка, выбор, пагинация, загрузка, EmptyState) и `Chart` (SVG area/bar/line, оси, легенда, тултип, клавиатура, скрытая таблица); AI-чат — `Message`, `MessageScroller` (автопрокрутка + «К новым сообщениям»), `Attachment`, `CodeBlock` (нумерация строк, копирование с фолбэком), `Trace`. RTL: логические CSS-свойства, зеркалирование порталов (`overlays.place`, Select, ContextMenu), RTL-стрелки Slider/Calendar/NavigationMenu/Menubar, секция «RTL / направление» на `#/tokens` и QA-блок «RTL». `UIKit.locale` расширен до 87 ключей; 73 компонента (46 JS), 75 страниц витрины.
- **Итерация 4 (в работе, SPEC v1.10):** **4A** — минифицированные `dist/ui-kit.min.css` / `ui-kit.min.js`, CI на GitHub Actions, OG-превью 1200×630 и метатеги `og:*`/`twitter:*`, бейджи и скриншоты в README. **4B** — QA разбит на параллельные модули `tools/qa/*.mjs` (18 модулей, 234 проверки, ~3.3 мин вместо ~12), unit-тесты на `node --test` (12), axe-core WCAG 2.1/2.2 AA + forced-colors + zoom 200% (`tools/a11y.mjs`, 0 нарушений на 77 страницах), скриншот-регрессия (`tools/visual.mjs`, 24 состояния), ревизия токенов (`docs/tokens-audit.md`), бюджеты размеров и перф-смоук (`tools/perf.mjs`); витрина и демо переведены на `.min`-сборку и ленивую загрузку демо. **4C (часть)** — машинно-читаемый реестр `dist/registry.json` (73 компонента: селекторы, data-атрибуты, API, события, локаль), TypeScript-декларации `dist/ui-kit.d.ts` (типизированные `UIKit`, API, события и ключи локали; проверка `tsc` в `check.mjs`), самохостинг шрифтов Geist / Geist Mono (`dist/ui-kit.fonts.css` + `dist/fonts/*.woff2`, SIL OFL, без Google Fonts), MCP-сервер и CLI над реестром, онлайн-песочница на витрине. npm-публикация и GitHub Release отложены (нужен доступ/токен). **4D** — `SplitButton`, `TagInput`, `TreeView`, экспорт CSV в `DataTable`, аудит дублирования (`docs/components-audit.md`; `ButtonGroup` отклонён как дублирующий `ToggleGroup`/`Segmented`): 76 компонентов, 78 страниц витрины. Дальше по `PLAN.md`: `Carousel`, `Combobox` с мультивыбором, остальные данные, AI-чат, темы, i18n, контент.
- **Статус:** v1.0.0 (SPEC v1.10) — волны 0–5 и волны 4A–4C завершены, идёт волна 4D: 76 компонентов (48 JS), 78 страниц showcase, 0 runtime-зависимостей. План и техдолг — в `PLAN.md`.

## Язык движения

Единый signature-стиль из Lumora, Liquid Button и Halo (SPEC 4.5): уверенный вход с ease-out, жидкие переключения (`--ui-ease-liquid`, бегунки с растяжением `scaleX`), пружины `soft/base/snappy/tight/wobble`, hover/press за 100–160ms, числа через одометр, графики с прорисовкой, ambient-фон с низкой амплитудой. Всё движение выключается при `prefers-reduced-motion` (статичные финальные состояния).

## Принципы

- **Только токены.** Сырые цвета — лишь в `src/styles/tokens.css`; в компонентах запрещены и ловятся `tools/check.mjs`.
- **Единый визуальный язык.** Общие материалы (surface, glass, hairline-рамка, accent glow, mist), одна типографика Geist + Geist Mono, один набор состояний и motion-токенов.
- **Неймспейсы.** Классы `.ui-*`, переменные `--ui-*`, JS-маркеры `data-ui-*`, события `ui:*`, глобал `UIKit`.
- **Доступность.** Реальные `button`/`input`/`a`, клавиатура, ARIA, видимый `focus-visible`, тач-таргеты ≥ 44px, `prefers-reduced-motion`.
- **Прогрессивное улучшение.** Без JS/WebGL2/сетевых шрифтов интерфейс остаётся рабочим и красивым.
- **Контракт компонента.** `UIKit.define(name, { create(root, ctx) })`; API инстанса + `destroy()`; авто-монтирование и корректная очистка при удалении из DOM.

Полные требования, инвентарь волн и Definition of Done — в [`SPEC.md`](SPEC.md).

## Использование в проектах

### TypeScript

Декларации лежат в `dist/ui-kit.d.ts` (экспорт `UIKit` + глобал `window.UIKit`): типизированы `UIKit.theme/accent/locale/motion/util/overlays/toast`, `UIKit.get(el, 'select')` (и ещё 29 документированных API компонентов возвращают точный тип), события `UIKit.EventName`, ключи локали `UIKit.LocaleKey`, id компонентов `UIKit.ComponentId`. Машинно-читаемый реестр — `dist/registry.json`.

```ts
import UIKit from 'ui-kit/ui-kit.js';           // или <script src="dist/ui-kit.js"> + /// <reference types="ui-kit" />
UIKit.theme.set('light');                        // 'dark' | 'light' | 'auto'
const select = UIKit.get(document.querySelector('select'), 'select');
select?.open();
UIKit.locale.set({ 'select.placeholder': 'Choose…' });
UIKit.on(document, 'ui:themechange', (e) => console.log(e.detail.resolved));
```

### Чистый HTML

```html
<link rel="stylesheet" href="dist/ui-kit.css">
...
<div class="ui-gauge" data-ui-gauge data-value="58" data-label="Шаг 02" aria-label="Доля"></div>
<button type="button" class="ui-btn" data-variant="primary" data-modal-open="invite">Пригласить</button>
<script src="dist/ui-kit.js"></script>
<script>
  // Компоненты монтируются сами (MutationObserver); API доступен после монтирования
  const gauge = document.querySelector('[data-ui-gauge]');
  document.addEventListener('ui:gauge:change', (e) => console.log(e.detail));
  requestAnimationFrame(() => UIKit.get(gauge, 'gauge').set(72));
</script>
```

### React

```jsx
// main.jsx — один раз в точке входа: стили и скрипт кита (глобал window.UIKit)
import './dist/ui-kit.css';
import './dist/ui-kit.js';

import { useEffect, useRef } from 'react';

export function GaugeWidget() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const gauge = UIKit.get(el, 'gauge');          // компонент уже смонтирован ядром кита
    gauge?.set(72);
    const onChange = (e) => console.log(e.detail);
    el.addEventListener('ui:gauge:change', onChange);
    return () => el.removeEventListener('ui:gauge:change', onChange); // при удалении узла ядро само вызовет destroy()
  }, []);
  return <div ref={ref} className="ui-gauge" data-ui-gauge data-value="58" aria-label="Доля" />;
}
```

- Атрибуты в JSX — через `data-*` и `aria-*` как есть (`data-variant="primary"`, `aria-label="Закрыть"`).
- Для порталов/динамических списков дополнительно ничего не нужно: `MutationObserver` монтирует новые узлы; при размонтировании компоненты очищают слушатели, тикеры и WebGL-контексты.
- Next.js / SSR: подключай `ui-kit.js` только на клиенте (например, `<Script src="/dist/ui-kit.js" strategy="afterInteractive" />` или динамический `import()` в `useEffect`), стили — в корневом layout.

### Vue 3

```vue
<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
// стили и скрипт кита подключаются один раз в main.js / index.html (window.UIKit)

const el = ref(null);
let gauge;
const onChange = (e) => console.log(e.detail);

onMounted(() => {
  gauge = UIKit.get(el.value, 'gauge');   // узел уже в DOM — ядро смонтировало компонент
  gauge?.set(72);
  el.value.addEventListener('ui:gauge:change', onChange);
});
onBeforeUnmount(() => el.value?.removeEventListener('ui:gauge:change', onChange));
</script>

<template>
  <div ref="el" class="ui-gauge" data-ui-gauge data-value="58" aria-label="Доля"></div>
</template>
```

- События кита (`ui:*`) — обычные `CustomEvent` с `bubbles: true`, поэтому их можно слушать и на корне приложения (`document.addEventListener('ui:toast:show', …)`).
- Не передавай объекты/функции через атрибуты: данные и команды — через API (`UIKit.get(el, 'pricing').setPlans(...)`, `setCommands(...)`, `showPlan(...)`).

## Браузеры

Последние 2 версии Chrome, Edge, Firefox, Safari (десктоп) + Safari iOS / Chrome Android. Требуются CSS `@layer`, `:where()`, `color-mix()`, `light-dark()`, `clamp()`, container queries, `ResizeObserver`, `IntersectionObserver`.
