# ui-kit — SPEC: требования и ограничения (v1.10)

> **Статус:** действует (v1.10). Единственный источник правды по проекту.
> **Дата:** 2026-12-25
> **Проект:** `D:\Projects\ui-kit`
> **Исходники-референсы (только чтение):** `D:\Projects\ui-components\`

---

## 0. Как пользоваться документом

- Это **единственный источник правды** по требованиям, ограничениям и конвенциям проекта.
- В начале каждой сессии агент **обязан** прочитать `SPEC.md` (этот файл) и `STATUS.md` целиком до написания кода. В проекте лежит `AGENTS.md` — короткий указатель на этот протокол.
- Если реальность расходится со SPEC — **остановиться**, записать противоречие в `STATUS.md` → «Открытые вопросы» и спросить пользователя, а не решать молча.
- Изменения в SPEC вносятся только по согласованию с пользователем, с записью в «Журнал изменений SPEC» (раздел 14).
- В конце каждой сессии — обновить `STATUS.md` (протокол — раздел 11).
- Слова «ОБЯЗАТЕЛЬНО», «ЗАПРЕЩЕНО», «СЛЕДУЕТ» трактуются буквально.

---

## 1. Видение и цель

**Что строим:** `ui-kit` — собственную премиальную UI-библиотеку: дизайн-система (токены, темы) + примитивы + формы + навигация + оверлеи + signature-эффекты + крупные блоки, с витриной-документацией (`showcase`) и демо-приложением «Halo» (`demo`).

**Для чего:** собирать красивые интерактивные и премиальные проекты (лендинги, промо, дашборды, AI-инструменты) без привязки к фреймворку — вставлять в чистый HTML, React, Vue, Next и т.д.

**Главная ценность:** не набор разрозненных «вау-кусков», а **цельная система**: любой набор компонентов на одной странице выглядит и ведёт себя как один продукт.

**Визуальный язык** (общий для всего кита): тёмная и светлая базы, стеклянные поверхности, тонкие градиентные рамки (hairline), акцентное свечение (glow), мягкие mist-пятна, аккуратная типографика Geist, «дорогие» микроанимации. Три исходных компонента задают три акцента: **violet** (Lumora), **mint** (Halo), **mono** (Liquid Button).

**Объём:** полная библиотека (≈45–50 компонентов), но волнами, с демо в первой волне (раздел 7).

### Артефакты проекта

1. `dist/ui-kit.css` + `dist/ui-kit.js` — подключаемые файлы (классические, IIFE, глобал `UIKit`; работают с `file://`); `dist/ui-kit.min.css` + `dist/ui-kit.min.js` — минифицированные версии для продакшна/CDN (dev-only `esbuild`, рантайм по-прежнему zero-dependency). OG-превью 1200×630: `showcase/og-image.png`, `demo/og-image.png`.
2. `src/` — исходники по слоям (версия 1.0.0 в `core.js`).
3. `showcase/` — витрина-документация: 75 страниц (73 компонента + «Обзор» и «Токены»), все `ready`.
4. `demo/` — демо-приложение «Halo» (русский язык; собирается на компонентах кита).
5. `docs/agent-guide.md` — гайд для агентов-потребителей кита; `llms.txt` — краткая точка входа; `docs/a11y-audit.md` — аудит доступности и контраста; `docs/audit-1.0.md` — повторный аудит v1.0 и сравнение с shadcn/ui; `docs/screenshots/` — скриншоты для README (генерируются `tools/screens.mjs`).
6. `SPEC.md`, `STATUS.md`, `PLAN.md`, `AGENTS.md`, `CHANGELOG.md`, `README.md`.
7. `LICENSE` (MIT), `package.json` (version 1.0.0, license, `homepage`/`repository`, `exports` включая `.min`-файлы, `files`, скрипты `build/check/verify/demo-audit/pages/og/screens/serve/qa/test`).
8. `tools/` — `build.mjs`, `check.mjs`, `serve.mjs`, `qa.mjs`, `demo-audit.mjs`, `pages.mjs`, `og.mjs`, `screens.mjs`; dev-инструменты используют dev-only `playwright-core` + системный Chrome (QA, OG, скриншоты) и `esbuild` (только минификация при сборке), в runtime-зависимости не входят. CI: `.github/workflows/ci.yml` (build + check + demo-audit + QA на push/PR) и `.github/workflows/pages.yml` (деплой `_site/` на GitHub Pages).

---

## 2. Ключевые принципы

### 2.1 Единство дизайн-языка (главное требование)

- **Один визуальный словарь:** материалы (surface, glass, hairline-рамка, accent glow, mist), одна типографическая пара (Geist + Geist Mono), одна шкала отступов и радиусов, одна моушн-логика.
- **Один набор состояний:** `default / hover / active / focus-visible / disabled / loading / selected / invalid` — одинаковые по смыслу и близкие по ощущениям во всех компонентах.
- **Один способ взаимодействия:** одинаковые ховер-подсветки, одинаковая реакция на нажатие, одинаковый focus-ring, одинаковые тайминги для одинаковых действий.
- **Только токены:** цвет, радиус, тень, длительность, шрифт — из семантических/компонентных токенов. Нет токена — он добавляется в `tokens.css` (если нужен в 2+ местах) или объявляется как компонентный.
- **Кросс-совместимость:** каждый компонент должен визуально «дружить» с любым другим. Проверка — смешанные showcase-секции без визуального диссонанса.
- В `showcase` все примеры показываются на одном демо-канвасе (одинаковый фон, стекло, отступы), а не в случайных рамках.
- Любое отступление от общего языка (другая форма кнопки, другой радиус, другой тип анимации) — только через новый вариант в системе, а не «локальный стиль ради этого места».

### 2.2 Премиальность

- Выверенные межстрочные и трекинг, `tabular-nums` для чисел, плавные переходы, отсутствие «дёрганья» и layout shift.
- Продуманные hover / press / loading / disabled; состояния загрузки (skeleton, spinner), пустые и ошибочные состояния — там, где применимо.
- Анимации осмысленные, с единым easing. Вход ≤ 600 мс, кроме signature-сцен.
- Форматирование чисел через `Intl.NumberFormat` (разделители разрядов, знаки, единицы).
- Иконки — собственный inline-SVG набор: 24×24, stroke 1.8, `currentColor`, скруглённые концы.

### 2.3 Доступность (a11y) — ориентир WCAG 2.2 AA

- Контраст текста ≥ 4.5:1 (крупный ≥ 3:1), UI-элементов и границ ≥ 3:1.
- Интерактив — только реальные `button`, `a`, `input`, `select`, `textarea` или элементы с корректной ARIA-ролью и клавиатурной поддержкой. Кликабельные `div`/`span` — ЗАПРЕЩЕНЫ.
- Клавиатура по WAI-ARIA APG: Tab/Shift+Tab, Enter/Space, стрелки в группах (tabs, segmented, radio, menu, accordion), Escape закрывает оверлеи, focus trap в modal/drawer, возврат фокуса.
- Модальные слои (Modal, Drawer, CommandPalette, Sidebar off-canvas) помечают фон `inert` через `UIKit.overlays.inertBackground(root)`: активен только верхний слой, вложенные слои пересчитываются, toast-регион и порталы (Select, Popover, Dropdown, Tooltip) остаются доступны; при закрытии/destroy `inert` снимается до возврата фокуса.
- Видимый `:focus-visible` на всех фокусируемых элементах.
- ARIA синхронизируется с состоянием: `aria-expanded`, `aria-selected`, `aria-checked`, `aria-pressed`, `aria-disabled`, `aria-invalid`, `aria-busy`, `aria-live`.
- Тач-таргеты ≥ 44×44 px (визуально меньше — зона больше).
- `prefers-reduced-motion: reduce` — обязательный статичный/упрощённый вариант для каждого движения.
- Декоративные иконки — `aria-hidden="true"`, смысловые — с подписью.

### 2.4 Прогрессивное улучшение

- Базовая разметка и стили работают без JS; JS добавляет интерактив.
- Без WebGL2 (или при отключённом шейдере) — красивый CSS-фолбэк, без ошибок и пустых мест.
- Без сетевых шрифтов — системный фолбэк, вёрстка не ломается.
- Недоступный `localStorage` — тема просто не запоминается.
- `file://` — всё работает: классические скрипты и стили, без `fetch`, без ES-модулей в `dist`.

### 2.5 Zero dependencies

- Ноль runtime-зависимостей: никаких React/Vue/jQuery/lodash/GSAP/Three.js и т.п.
- Никаких внешних CSS/JS-библиотек и иконочных шрифтов. Единственный внешний ресурс — Google Fonts (Geist 400/500/600, Geist Mono 500) по `<link>`.
- Анимации управляют своим DOM/canvas/rAF и **не переписываются** в состояние React/Vue. Интеграция во фреймворки — через разметку + авто-монтирование (раздел 9).

### 2.6 Практичность: кит для реальных проектов, а не «кит ради кита»

- **Минимальная разметка и разумные дефолты.** Типовой случай работает без настройки: `<button class="ui-btn" data-variant="primary">`, поле с `label`, нативный `<select>` с классом. Дефолтный вариант — самый частый в жизни.
- **Реальные сценарии, а не только витрина вариантов.** Формы: нативные `name/value`, отправка формы, `disabled`, `required`, корректный autofill. Длинные тексты: перенос или обрезка без поломки. Состояния: пусто/загрузка/ошибка — там, где применимо. Несколько экземпляров на странице, динамическое добавление и удаление.
- **Минимальный API.** Варианты и размеры — только через `data-*`. Никаких ручек «на всякий случай»: если вариант не показан в showcase как типовой сценарий — он не добавляется.
- **CSS-only, где можно.** Button, Badge, Input, Checkbox, Radio, Divider, Kbd — без JS. JS только там, где поведение невозможно выразить нативно (Segmented, Tabs, Modal, …). Исключение — `Select`: нативный `<select>` остаётся фолбэком и источником значения формы, поверх него JS строит кастомный список в стиле кита (комбобокс + listbox).
- **Независимость от раскладки.** Компонент работает в любой колонке/контейнере и **не задаёт внешних `margin`** (только внутренние отступы); внешние отступы — забота страницы и утилит `.ui-stack/.ui-cluster`. Ширина — по содержимому или `100%` с `data-block`, а не фиксированные px.
- **Dogfooding.** Витрина и демо собираются на компонентах кита: в «Halo» хром и интерактив — `.ui-header`, `.ui-footer`, `.ui-stat`, `.ui-modal`, `.ui-drawer`, CommandPalette (⌘K), PromptBar, Dashboard, Pricing, Toast. Если в реальном использовании что-то неудобно — правится компонент, а не обходится костылём на месте.
- **Понятность важнее эффектности.** Анимация не задерживает контент и не мешает вводу; у каждого движения есть смысл (вход, связь, отклик, фокус).

---

## 3. Технические ограничения

### 3.1 Окружение и структура

```
D:\Projects\ui-kit\
├─ SPEC.md  STATUS.md  PLAN.md  AGENTS.md  CHANGELOG.md  README.md  LICENSE  package.json
├─ llms.txt
├─ docs\           agent-guide.md, a11y-audit.md, audit-1.0.md
├─ src\
│  ├─ styles\      tokens.css, base.css, utilities.css
│  ├─ core\        core.js (namespace, define, mount, observer, ticker, util, theme, events, locale…)
│  │               overlays.js (focus-trap, scroll-lock, inert-фон, click-outside, place)
│  ├─ primitives\  <name>\<name>.css + <name>.js (JS только если нужен)
│  ├─ effects\     <name>\...
│  └─ blocks\      <name>\...
├─ tools\          build.mjs, check.mjs, serve.mjs, qa.mjs, demo-audit.mjs
├─ dist\           ui-kit.css, ui-kit.js
├─ showcase\       index.html + showcase.css + showcase.js + manifest.js + demos\
└─ demo\           index.html + demo.css + demo.js
```

- Сборка `tools/build.mjs` — zero-dependency Node-скрипт: конкатенация в фиксированном порядке (CSS: tokens → base → primitives → effects → blocks → utilities; JS: core → core-модули → primitives → effects → blocks) + баннер `/* ui-kit vX.Y.Z | build: YYYY-MM-DD */`.
- Имена файлов — kebab-case.
- Исходники в `D:\Projects\ui-components\` — НЕ трогать (только чтение).

### 3.2 Неймспейсы (ЗАПРЕЩЕНО нарушать)

| Сущность | Шаблон | Пример |
|---|---|---|
| Класс корня | `.ui-<name>` | `.ui-btn`, `.ui-accordion` |
| Элемент | `.ui-<name>__<part>` | `.ui-card__title` |
| Вариант | `data-variant="<v>"` | `data-variant="glass"` |
| Размер | `data-size="sm\|md\|lg"` | `data-size="md"` |
| Состояние | `data-state="<s>"` + ARIA | `data-state="loading"` |
| JS-маркер | `data-ui-<name>` | `data-ui-tabs` |
| JS API | `UIKit.<camelName>` | `UIKit.toast.show()` |
| Событие | `ui:<name>:<action>` | `ui:tabs:change` |
| CSS-переменные | `--ui-<role>` / `--ui-<component>-<prop>` | `--ui-accent`, `--ui-btn-height` |

- Структурные утилиты: `.ui-container`, `.ui-section`, `.ui-stack`, `.ui-cluster`, `.ui-grid`, `.ui-sr-only`, `.ui-truncate`.
- Статические `id` в разметке компонентов — ЗАПРЕЩЕНЫ (только генерируемые `uid()` для SVG defs и aria-связей).
- Селекторы компонентов не должны влиять на хост-страницу (никаких глобальных `button {}`, `h1 {}`, `* {}` вне скоупа).

### 3.3 CSS-правила

- Слои: `@layer ui.reset, ui.tokens, ui.base, ui.layout, ui.primitives, ui.effects, ui.blocks, ui.utils;` — весь CSS внутри слоёв (кроме `@font-face`/`@property`).
- Reset скоупленный: через `:where(.ui-*)` и потомков; `html`/`body` хоста не трогаем.
- **Raw-цвета (hex/rgb/hsl) в `src/primitives|effects|blocks` ЗАПРЕЩЕНЫ.** Только токены; прозрачности — `color-mix()` или `rgb(var(--ui-…-rgb) / α)`.
- Отступы, радиусы, размеры шрифтов, длительности — только токены (или `calc()` от них). Единичные px допустимы для 1px-рамок, координат в canvas/SVG и микро-геометрии.
- Mobile-first: базовые стили для 390, расширения через `min-width`. Брейкпоинты: `xs <480`, `sm 480`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1440` (в media queries значения пишутся числом — CSS-переменные там не работают).
- Блоки и сложные компоненты — через container queries (`container-type: inline-size`), чтобы работать в любой колонке.
- `!important` — ЗАПРЕЩЕНО, кроме единственного задокументированного исключения: страховка `prefers-reduced-motion` в `src/styles/utilities.css` (слой `ui.utils`) обязана перебивать transition/animation и в слоях кита, и в неприслоённых стилях сайта/демо. Чекер разрешает `!important` только в `utilities.css`.
- Анимируем только `transform`, `opacity`, `filter`, `clip-path` (и цвета). `width/height/top/left` — только там, где неизбежно (SVG-атрибуты, canvas, прогресс-линии по необходимости). `will-change` — точечно и временно.
- Inline-стили в разметке — ЗАПРЕЩЕНЫ, кроме CSS-переменных/геометрии, выставляемых JS (например `--ui-progress`, координаты).
- Обязательно обрабатывать `prefers-reduced-motion` (и базово `forced-colors`).

### 3.4 JS-правила

- ES2020+, без транспиляции и сборщиков. Каждый файл — IIFE, регистрирующий компонент в `UIKit`; `'use strict'`.
- Контракт: `UIKit.define(name, { selector, create(root, ctx) { … return api } })`.
- Монтирование: автоматически по `[data-ui-<name>]` при загрузке и для добавленных в DOM узлов (`MutationObserver`); вручную `UIKit.mount(el)`; идемпотентно.
- Инстанс: `el.__ui[name]` / `UIKit.get(el, name)`; API-методы; `destroy()`.
- `destroy()` выполняется при `UIKit.destroy(el)` и при удалении узла из DOM; освобождает ВСЁ: слушатели (через `AbortController`), observers, rAF, таймеры, WebGL-контекст. Повторный mount после destroy — работает.
- **Единый тикер** `UIKit.ticker.add(fn)/remove(fn)` — один rAF на весь кит. Пауза при `document.hidden`. Компонент тикает только пока виден (IntersectionObserver), кроме коротких анимаций входа.
- Ошибка монтирования одного компонента не ломает остальные: try/catch + `console.error('[ui-kit] …')`.
- В `dist` — никаких `console.log`, `debugger`, `eval`.
- Тема: `UIKit.theme.get() | set('dark'|'light'|'auto', {persist}) | toggle()`; акцент: `UIKit.accent.get() | set('violet'|'mint'|'mono')`. Ключи `localStorage`: `ui-kit:theme`, `ui-kit:accent`. Событие `ui:themechange` на `document` с `{theme, accent, resolved}`.
- Canvas/WebGL-компоненты **читают палитру из `getComputedStyle(root)` (токены)** и перерисовываются при `ui:themechange` / `ui:accentchange`. Хардкод цветов в эффектах — ЗАПРЕЩЁН.
- `UIKit.motion.reduced` — live-флаг `prefers-reduced-motion`. При reduce JS-анимации рисуют финальное состояние, циклы не запускаются.
- **Микротексты и i18n — через `UIKit.locale`.** Генерируемые компонентом строки (aria-label, live-объявления, пустые состояния, подсказки, единицы, подписи кнопок) регистрируются как русские дефолты в `UIKit.locale.define({ 'key': 'текст {name}' })`; приложение переопределяет их до монтирования `UIKit.locale.set({...})`; `get(key, vars)` / `t(key, vars)` подставляют `{name}`; `set(null)` / `reset()` возвращают дефолты. API: `define`, `set`, `get`, `t`, `reset` (`get()` без ключа возвращает объединённый словарь). Хардкод кириллицы в JS-строках/шаблонах вне `UIKit.locale.define` запрещён (исключение — русские дефолтные данные бизнес-блоков `dashboard.js` и `pricing.js`, переопределяемые через API/разметку); правило проверяет `tools/check.mjs`.
- Тексты и данные — из разметки или API (`setPlans`, `setPeriods`), не зашиты в JS компонента; допустимы только дефолты из словаря `UIKit.locale` и переопределяемые атрибутами `aria-label`.
- **Модальные слои и `inert`:** Modal, Drawer, CommandPalette и Sidebar (off-canvas ≤900px) при открытии вызывают `UIKit.overlays.inertBackground(root)` и освобождают фон при закрытии/destroy (до возврата фокуса). `inertBackground(el)` возвращает идемпотентный `release()`, активен только верхний слой (стек слоёв), пропускает SCRIPT/STYLE/LINK/TEMPLATE/NOSCRIPT, `hidden`-узлы (порталы), `.ui-toast-region`, `.ui-sidebar__backdrop`, сохраняет исходный `inert` хоста; `UIKit.overlays.inertLayers` — счётчик активных слоёв.
- Общие модули core (используются повторно): `uid`, `clamp/lerp/easings/spring`, `focus-trap`, `scroll-lock`, `inertBackground`, `click-outside`, `roving-focus`, `fit` (масштабирование design-canvas), `format`, `locale`.

### 3.5 Производительность

- Нет задач > 50 мс при монтировании; canvas перерисовывается только при изменениях/анимации; DPR ≤ 2; пауза вне экрана; батчинг чтений/записей DOM; кэш измерений (ResizeObserver вместо `getBoundingClientRect` в цикле).
- Один WebGL-контекст на экземпляр; освобождается при destroy; при отсутствии WebGL2 — CSS-фолбэк.
- Вес `dist/ui-kit.css` + `dist/ui-kit.js` (без шрифтов) **не ограничивается бюджетом** (v1.5): кит используется автором в собственных проектах и как дизайн-система для агентов, поэтому вес не критичен. Чекер выводит несжатый и gzip-размер сборки информационно, без предупреждений. Никаких base64-шрифтов/картинок.
- Растровые ассеты не используются: только SVG / CSS / canvas.

### 3.6 Браузеры

Последние 2 версии Chrome, Edge, Firefox, Safari (десктоп) + Safari iOS / Chrome Android. Обязательны: CSS custom properties, `@layer`, `:where()`, `color-mix()`, `clamp()`, container queries, `ResizeObserver`, `IntersectionObserver`, `AbortController`, `CustomEvent`. WebGL2 — опционально (фолбэк обязателен).

---

## 4. Дизайн-система: токены

### 4.1 Архитектура

- Три уровня: **primitive** (палитры, шкалы) → **semantic** (роли) → **component** (`--ui-<comp>-*`, при необходимости).
- Компоненты используют только semantic/component-токены. Primitive — ЗАПРЕЩЕНЫ в компонентах.
- Токены объявляются в `tokens.css` на `:root`. Темы и акценты переопределяют semantic-токены на `:root[data-ui-theme="…"]` и на **любом контейнере** `[data-ui-theme="…"]` / `[data-ui-accent="…"]` — можно вложить светлый блок в тёмную страницу.
- Тема по умолчанию — `dark`; если атрибут не задан, следовать `prefers-color-scheme` (явный атрибут всегда побеждает). `color-scheme: dark|light` выставлять для нативных контролов.

### 4.2 Цвет

- Нейтральная шкала (10–12 ступеней) + 3 акцентные палитры:
  - **violet** (Lumora): `#9479FF`, `#6A48F0`, светлый `#B8A6FF`;
  - **mint** (Halo): `#46E0A4`, светлый `#E9FFF5`, тёмный фон `#070808–#111213`;
  - **mono** (Liquid Button): белый/графит, акцент = контрастный монохром.
- Статусы: `success` (рядом с mint), `warning` (amber), `danger` (`#FF453A`-настроение), `info` (blue).
- **Тёмная тема:** база `#030305–#0A0B0C`; поверхности `#111213` / `#0C0D0D`; стекло `rgba(255,255,255,.04–.08)` + blur; границы `rgba(255,255,255,.07–.14)`.
- **Светлая тема — НЕ инверсия:** база `#F6F6F8` / `#FAFAFC`; поверхности `#FFFFFF` с мягкими тенями; стекло `rgba(255,255,255,.65)` + blur + светлая hairline-рамка; текст `#0B0C10`, приглушённый `rgba(11,12,16,.56)`; линии `rgba(11,12,16,.08–.14)`; акценты темнее для контраста (например violet `#5B3FE0`); glow и mist мягче и светлее.

**Обязательные semantic-токены (имена фиксируются):**

- Фон: `--ui-bg`, `--ui-bg-elev-1`, `--ui-bg-elev-2`, `--ui-bg-sunken`
- Поверхности: `--ui-surface`, `--ui-surface-hover`, `--ui-surface-active`, `--ui-surface-glass`, `--ui-surface-glass-strong`, `--ui-overlay`
- Текст: `--ui-text`, `--ui-text-muted`, `--ui-text-dim`, `--ui-text-inverse`
- Линии: `--ui-line`, `--ui-line-strong`, `--ui-line-glass`, `--ui-frame-gradient` (градиент фирменной рамки)
- Акцент: `--ui-accent`, `--ui-accent-hover`, `--ui-accent-active`, `--ui-accent-soft`, `--ui-accent-softer`, `--ui-accent-contrast` (текст на акценте), `--ui-accent-glow`. Числовой `--ui-accent-rgb` не вводится (не дружит с темами через `color-scheme` + `light-dark()`); для произвольной прозрачности используется `color-mix(in srgb, var(--ui-accent) N%, transparent)`
- Статусы: `--ui-success`, `--ui-success-soft`, `--ui-warning`, `--ui-warning-soft`, `--ui-danger`, `--ui-danger-soft`, `--ui-info`, `--ui-info-soft`
- Прочее: `--ui-focus-ring`, `--ui-selection`, `--ui-shadow-1..3`, `--ui-glow`, `--ui-blur-sm/md/lg`, `--ui-mist-1`, `--ui-mist-2`, `--ui-scrim-fade` (для затухания у краёв скролла)
- Материал «стекло»: наследуемые `--ui-glass-bg`, `--ui-glass-line`, `--ui-glass-highlight`, `--ui-glass-blur`, `--ui-glass-saturate`, `--ui-glass-shadow` (см. §4.8); `--ui-line-glass` видна в обеих темах.

- Таблица контрастов ключевых пар (text/bg, muted/bg, accent-contrast/accent, focus-ring/bg, status/bg) для обеих тем × 3 акцентов — в showcase, страница «Токены».

### 4.3 Типографика

- `--ui-font-sans: "Geist", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
- `--ui-font-mono: "Geist Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`
- Других семейств не вводим. Instrument Sans из Halo заменяется на Geist (единство важнее буквального переноса).
- Шкала (fluid `clamp()`): `--ui-text-display-1` (≈64→40), `display-2` (≈48→32), `h1` (≈40→28), `h2` (≈32→24), `h3` (≈24→20), `h4` (≈20→18), `body-lg` (18→16), `body` (16), `body-sm` (14), `caption` (12), `overline` (11–12, uppercase, tracking .08em, mono).
- Веса: 400 / 500 / 600. Заголовки — 600, tracking −0.01…−0.03em. Числа — `font-variant-numeric: tabular-nums`.
- Межстрочные: display 1.05–1.1, заголовки 1.15–1.3, текст 1.5, caption 1.35.

### 4.4 Пространство, форма, слои

- Spacing (база 4px): `--ui-space-0` 0, `1` 4, `2` 8, `3` 12, `4` 16, `5` 20, `6` 24, `7` 28, `8` 32, `10` 40, `12` 48, `14` 56, `16` 64, `20` 80, `24` 96, `32` 128. Секционные отступы — fluid-токен `--ui-section-y`.
- Радиусы: `--ui-radius-xs` 8, `sm` 12, `md` 16, `lg` 20, `xl` 28, `2xl` 36, `full` 999. Контролы — sm/md, карточки — lg/xl, панели и модалки — xl/2xl, пилюли — full. В одном компоненте — не больше двух радиусов.
- Границы: hairline 1px через inset box-shadow/бордер токенами `--ui-line*`. Фирменная градиентная рамка стеклянных карточек — единый приём (`mask-composite`), параметры в токенах.
- Тени: `--ui-shadow-1..3` + `--ui-glow`; в светлой теме мягче.
- Z-index: `--ui-z-base` 0, `dropdown` 1000, `sticky` 1100, `drawer` 1200, `modal` 1250, `popover` 1300, `tooltip` 1400, `toast` 1500.

### 4.5 Движение — signature-язык анимаций (из Lumora, Liquid Button, Halo)

**Суть стиля.** Жидкое, но сдержанное движение дорогих материалов: уверенный быстрый вход с мягким торможением, плавный разгон-торможение при переключениях, лёгкая упругая деформация **только в момент перемещения**, глубина через blur и glow, без «прыгающих» bounce-эффектов и бессмысленного верчения. Источники: Lumora (одометр, жидкий переключатель, дрейф точек, свечение карточек), Liquid Button (пружинные капсулы, волна записи, жидкое стекло), Halo (каскад карточек, прорисовка графика, глобус с инерцией, кольцо-гейдж, поток по маршруту).

**Токены (обязательны, `tokens.css`):**

| Токен | Значение | Где применяется |
|---|---|---|
| `--ui-dur-instant` | 100ms | press, micro-feedback |
| `--ui-dur-fast` | 160ms | hover, смена цвета/иконки, уход оверлеев |
| `--ui-dur-base` | 240ms | появление подсказок, небольших элементов, backdrop |
| `--ui-dur-slow` | 420ms | оверлеи, раскрытия, появление контролов |
| `--ui-dur-liquid` | 520ms | жидкие переключатели и бегунки (в крупных сценах допустимо 600–900ms) |
| `--ui-dur-reveal` | 700ms | вход карточек/секций (translate + blur) |
| `--ui-dur-cinematic` | 800ms | насыщенные эффекты (кольцо, график) |
| `--ui-dur-hero` | 1400ms | только signature-сцены (prompt bar, дашборд-сцена) |
| `--ui-dur-stagger` | 70ms | шаг каскада (60–80ms) |
| `--ui-ease-out` | `cubic-bezier(.16, 1, .3, 1)` | входы, раскрытия, hover-подъёмы (аналог easeOutQuint) |
| `--ui-ease-in-out` | `cubic-bezier(.65, 0, .35, 1)` | обычные двусторонние переходы |
| `--ui-ease-liquid` | `cubic-bezier(.86, 0, .07, 1)` | бегунки, шторки, одометр, смена периода (easeInOutQuint из Lumora) |
| `--ui-ease-in` | `cubic-bezier(.5, 0, .75, 0)` | только уходы (exit всегда короче входа, ≤ `--ui-dur-base`) |

**Пружины (JS, `UIKit.motion.springs`, формулы `spring(x,w,z)` / `kick(x,w,z)` как в Liquid Button):** `soft { w: 11, z: .62 }` (ширина/капсулы), `base { w: 13, z: .55 }` (общий шаг), `snappy { w: 16, z: .5 }` (иконки/маркеры), `tight { w: 18, z: .42 }` (мелкие детали), `wobble { w: 18, z: .3 }` (импульсный кик, амплитуда ≤ 8px / ≤ 6°). Overshoot-кривые в CSS не используем — упругость только через микро-растяжение и кик.

**Сглаживание следования** (указатель, свечение, доводка значения, инерция): в per-frame коде `v += (target - v) * (1 - Math.exp(-dt * k))`, k = 6–16. Зависимость от FPS запрещена (`*.16` без `dt` — нельзя).

**Обязательные паттерны (одинаковые во всех компонентах):**

1. **Вход (reveal).** `opacity 0→1` + `translateY(8–12px → 0)` для контролов/текста, `24–40px → 0` для карточек/секций; `blur(6–8px → 0)` и `scale(.97→1)` — только для крупных карточек/панелей. Длительность `--ui-dur-slow`/`--ui-dur-reveal`, `--ui-ease-out` (в JS — `easeOut`/`easeOutQuint`). Каскад — шаг `--ui-dur-stagger`, не больше 8–10 элементов. Контент обязан быть доступен сразу: без JS и при reduced-motion всё видно без задержек.
2. **Hover.** Цвет/фон — `--ui-dur-fast`; подъём приподнятых кнопок/карточек — `translateY(-1…-2px)` + усиление тени/glow; у стеклянных карточек свечение следует за курсором (radial glow через `--ui-mx/--ui-my` или canvas); градиентная рамка становится ярче. **Press:** `scale(.97–.98)` + `translateY(1px)` за `--ui-dur-instant`, без отскока.
3. **Жидкие переключатели** (Segmented, Tabs, Switch, периоды/тарифы). Бегунок едет `--ui-ease-liquid` за `--ui-dur-liquid` (или пружина `snappy`); во время движения растягивается по оси `scaleX(1 + sin(π·p)·0.10–0.12)` и собирается в конце (как knob Lumora); цвет подписей меняется синхронно.
4. **Числа и цены.** Смена значения — одометр (катушки цифр, `tabular-nums`), цифры всегда чёткие (без motion blur / `filter: blur()`), ведущие нули схлопываются по ширине; либо count-up 500–900ms с easeOut. Никаких случайных прыжков цифр.
5. **Данные.** Линия графика прорисовывается слева направо (500–900ms, `--ui-ease-out`/ease-in-out; в hero-сцене до ~1.4s), зона/свечение проявляются вместе с линией; столбцы растут от базовой линии с каскадом 60–90ms; кольца заполняются по часовой `--ui-ease-out`; при смене данных значения интерполируются 420–700ms с `--ui-ease-liquid`.
6. **Оверлеи.** Появление — fade + `translateY(8–16px)` и/или `scale(.96→1)` за `--ui-dur-base`/`--ui-dur-slow`, `--ui-ease-out`; уход — fade + 4–8px за `--ui-dur-fast`, `--ui-ease-in`. Drawer выезжает с края `--ui-ease-liquid`/пружиной, backdrop — fade. ARIA и фокус-трап применяются сразу, не после анимации.
7. **Материал и свечение.** Смена состояния меняет интенсивность glow и градиентной рамки, а не только заливку; значения следуют плавно (lerp). Короткий блик-sweep (как `.cta:after` в Lumora) — только на hover акцентных/стеклянных кнопок.
8. **Ambient-фон** (mist, dot field, глобус): дрейф 20–60px с периодами 8–20s; вращение глобуса ~0.3–0.5 рад/с с инерцией после отпускания; амплитуда низкая, фон не спорит с контентом, останавливается вне экрана и на скрытой вкладке, при reduced-motion полностью статичен.
9. **Иконки состояний.** Смена (mic→stop, sun↔moon, check) — opacity + scale/rotate через пружину `snappy`/`tight` за 200–300ms, без резкой подмены.
10. **Skeleton / Spinner.** Скелетон — медленный shimmer (1.4–1.8s, `--ui-ease-in-out`, бесконечно); спиннер — вращение 0.8–1s linear. При reduced-motion — статичны/упрощены.

**Запрещено:** bounce/overshoot-кривые (кроме микро-растяжения бегунков и кика ≤ 8px); вращение/качание как декор; анимации дольше 300ms на hover/press; параллакс и scroll-jacking; бесконечные циклы контента; задержка появления контента, пока «доиграет» анимация; разные кривые для одного и того же действия в разных компонентах.

**Код:** CSS-переходы — только `transform`, `opacity`, `filter`, цвета/тени. JS-анимации — через `UIKit.ticker` и `UIKit.motion` (`spring`, `kick`, `easeOut*`, `easeInOut*`) с проверкой `UIKit.motion.reduced`: при reduce JS рисует финальное состояние без цикла, CSS-переходы глушит страховка `utilities.css`.

### 4.6 Сетка и адаптив

- Контейнер: max-width 1200–1280px; gutter `clamp(16px, 4vw, 40px)`. 12-колоночная сетка — утилитой `.ui-grid`.
- Обязательная проверка каждого компонента: **390 / 768 / 1024 / 1440**. На 390: нет горизонтального скролла страницы, тач-таргеты ≥ 44px, поповеры не выходят за экран.
- **Dashboard** сохраняет design-canvas 1440×880 (как в Halo): при ширине контейнера ≥ 1024px масштабируется по ширине; при `< 1024px` рендерится в натуральную величину 1440px внутри **внутреннего горизонтального скролла** (с затуханием у краёв и подсказкой), чтобы текст оставался читаемым. Масштабирование до нечитаемого размера — ЗАПРЕЩЕНО.

### 4.7 Темы и акценты (API)

- `<html data-ui-theme="dark" data-ui-accent="violet">`; допустимо на любом контейнере.
- `UIKit.theme.set('dark'|'light'|'auto', {persist = true})`, `get()`, `toggle()`. При `auto` атрибут снимается, тема следует `prefers-color-scheme` в реальном времени. `UIKit.accent.set('violet'|'mint'|'mono')`.
- Событие `ui:themechange` `{theme, accent, resolved}` на `document`.
- Для demo/showcase: inline-скрипт в `<head>`, читающий `localStorage` и выставляющий атрибуты до первой отрисовки (без FOUC).

### 4.8 Материал «стекло» и `data-variant="glass"`

- Токены материала объявлены в `tokens.css` и наследуются: `--ui-glass-bg` (градиент поверхности), `--ui-glass-line` (кромка), `--ui-glass-highlight` (верхний блик), `--ui-glass-blur`, `--ui-glass-saturate`, `--ui-glass-shadow`. Переопределение на `:root`, секции или контейнере меняет все glass-элементы внутри; `--ui-line-glass` видна в тёмной и светлой темах. На `--ui-glass-*` работают Button, Card и CSS-фолбэк LiquidGlass.
- `data-variant="glass"` поддерживают: **Button, Card, Input, Textarea, Select** (обёртка + триггер + портальный список + нативный фолбэк без JS) и **Stepper**. Слои блика/тени сохраняются в hover / focus / invalid / disabled / readonly.
- Компонентные переменные для точечной настройки: Input, Textarea и триггер Select — `--ui-input-bg`, `--ui-input-bg-disabled`, `--ui-input-bg-readonly`, `--ui-input-line`, `--ui-input-line-hover`, `--ui-input-line-muted`, `--ui-input-gloss`; Stepper — `--ui-stepper-bg`, `--ui-stepper-line`, `--ui-stepper-gloss`.
- `select.js` зеркалирует `data-variant` на обёртку/триггер/попап и при открытии копирует вычисленные `--ui-glass-*` с обёртки на портал в `body` — акцентное стекло контейнера работает и для раскрытого списка. LiquidGlass: WebGL2-шейдер + CSS-фолбэк; без WebGL2 — фолбэк без ошибок.
- Примеры и рецепты: витрина `#/select` (секции «Стекло: data-variant="glass" и токены материала», «Свои токены стекла») и `docs/agent-guide.md` (рецепт «Форма на стекле»).

---

## 5. Архитектура компонентов и API

### 5.1 Контракт

- Разметка задаёт структуру и контент; JS-компонент монтируется по `[data-ui-<name>]` (класс `.ui-<name>` при этом обязателен).
- Варианты/размеры — через `data-variant`, `data-size`, `data-tone`; состояния — через `data-state` + ARIA.
- Инстанс-API: осмысленные методы (`open/close/toggle`, `setValue`, `setPeriod`, `show/hide`, `update(props)`) + `destroy()`.
- События: `ui:<name>:<action>`; before-события — `cancelable: true` (`ui:modal:beforeclose`); `detail` — минимальный объект; `bubbles: true`.
- Микротексты — через `UIKit.locale` (§3.4); модальные слои — с `inert`-фоном (§3.4).
- Иконки: `.ui-icon` (`width/height: 1em`, `currentColor`) или слот с inline-SVG.

### 5.2 Эталонный компонент

**Button** — эталон качества для всех: `variant = primary | secondary | ghost | glass | danger | link`; `size = sm (36) | md (44) | lg (52)`; icon-only (`data-icon-only`, квадрат); `loading` (спиннер + `aria-busy`, блокировка повторного клика); `disabled`; на всю ширину (`data-block`); единый press-эффект; `:focus-visible`; работает как `<button>` и как `<a>`.

---

## 6. Инвентарь компонентов и волны

### Волна 0 — Фундамент
`tokens.css` (все шкалы, темы, акценты), `base.css` (скоупленный reset, шрифты, типографика-база), `utilities.css`, `core.js`, `build.mjs`, `check.mjs`, каркас `showcase` (шапка с переключателями темы/акцента, сайдбар по группам, страница «Токены»), каркас `demo`.

### Волна 1 — Базовые и формы
- **Базовые (P):** Button, IconButton, Link, Badge/Pill, Avatar, Spinner, Skeleton, Divider, Kbd.
- **Формы (F):** Field (label / hint / error), Input, Textarea, Select (нативный + кастомный список — JS-улучшение `select.js`), Checkbox, Radio, Switch, Segmented.

### Волна 2 — Signature-эффекты и три блока
- **Эффекты (E):** DotField (canvas-фон), Odometer (крутящиеся цифры), GlowChart (SVG-график с тултипом), Gauge (кольцо/дуга с перетаскиванием), Globe (canvas-глобус с драгом), LiquidGlass (WebGL2-шейдер + CSS-фолбэк), Reveal (появление при скролле).
- **Блоки (B):** PromptBar + PlanCard, Dashboard (+ внутренние Pillars, FlowRoute, Orbit/Mist; выносить в публичные эффекты только при реальном переиспользовании), Pricing (+ PricingCard внутри).

### Волна 3 — Демо «Halo»
Сборка `demo/` по разделу 7.

### Волна 4 — Полный состав библиотеки
- **Формы (F):** Slider, Stepper (числовое поле), FileUpload (dropzone).
- **Навигация (N):** Header/Navbar (desktop + мобильное меню), Tabs, Breadcrumbs, Pagination, Sidebar, DropdownMenu, CommandPalette (⌘K), Footer.
- **Контент (C):** Card (solid / glass / gradient-border), Accordion, Table, Stat/KPI, Steps/Timeline, EmptyState.
- **Оверлеи и фидбек (O):** Modal/Dialog, Drawer/Sheet, Alert, Toast, Confirm, Tooltip, Popover, Progress (bar + ring).

### Волна 5 — Доводка и упаковка v1
a11y-аудит по чек-листу; Playwright-смоуки (dev-only); проверка контрастов; README, CHANGELOG, версия 1.0.0; `docs/agent-guide.md`, `llms.txt`, `docs/a11y-audit.md`; финальный `dist/`. Статус: 52 компонента (30 JS), 54 страницы showcase — все `ready`.

### Итерация 1 (P0, v1.6) — гигиена и догфудинг
- `UIKit.locale` и i18n всех генерируемых микротекстов (+ машинное правило `check.mjs`).
- `UIKit.overlays.inertBackground` и `inert`-фон для Modal, Drawer, CommandPalette, Sidebar (off-canvas).
- Демо «Halo» на компонентах кита: Header, Footer, Stat, Modal (детали маршрута), Drawer (уведомления), CommandPalette (⌘K).
- QA: 390-overflow по всем 54 страницам, light-тема 1440 по всем страницам + демо, тесты locale, inert и догфудинга; контраст 138 пар.
- `LICENSE` (MIT), `package.json` (`license`, `exports`, `files`, `test`), `AGENTS.md` под v1.6; `docs/audit-1.0.md` — аудит и сравнение с shadcn/ui.
- Отложено в бэклог: авто-скриншот-регрессия, unit-тесты чистых функций, разбиение `qa.mjs` на модули; P1/P2 из `docs/audit-1.0.md`.

### Итерация 2 (P1, v1.7) — 14 новых компонентов (волна 6)
- **Формы и переключатели:** `Toggle` (CSS+JS), `ToggleGroup` (single/multiple, roving tabindex), `Combobox` (фильтрация, strict/free, скрытый input для формы), `Calendar` (дата/диапазон, `role="grid"`, min/max, локаль), `DatePicker` (портальный попап с `Calendar`, single/range, очистка), `InputOTP` (ячейки поверх настоящего input, numeric/text, вставка/autofill).
- **Раскладка и контент:** `Collapsible` (одна секция, `inert` закрытой панели), `AspectRatio` (CSS-only, `--ui-aspect`), `ScrollArea` (CSS-only, кастомный скроллбар), `Resizable` (две панели, pointer capture, клавиатура, `role="separator"`).
- **Оверлеи и навигация:** `ContextMenu` (правый клик / Shift+F10, портал в body), `HoverCard` (hover/focus, задержки, «мост» до панели), `NavigationMenu` (мега-панели, hover/click, мобильный аккордеон), `Menubar` (roving focus, выпадающие меню, горячие клавиши).
- **Итог:** 66 компонентов (42 JS-компонента), 68 страниц витрины; `UIKit.locale` — 67 ключей; QA-блок «Волна 6» + все страницы 390/light; `PLAN.md` — живой чек-лист итераций 2–3.

### Итерация 3 (P1, v1.8) — данные, AI-чат и RTL (волна 7)
- **Данные:** `DataTable` (сортировка с `aria-sort`, выбор строк с select-all/indeterminate, встроенный `Pagination`, `EmptyState`, скелетон загрузки + `aria-busy`) и `Chart` (SVG area/bar/line, оси, сетка, легенда, тултип с клавиатурой, скрытая таблица значений, `ResizeObserver`).
- **AI-чат:** `Message` (CSS-only: роли, аватар, пузырь/plain, группы, стриминг), `MessageScroller` (автопрокрутка к низу, кнопка «К новым сообщениям», `role="log"`, `MutationObserver`/`ResizeObserver`), `Attachment` (CSS-only: ready/uploading/error, прогресс, удаление), `CodeBlock` (шапка, нумерация строк, копирование с фолбэком, live-статус), `Trace` (CSS-only `<details>`: статусы шагов, инструменты, вложенные детали).
- **RTL:** переход физических CSS-свойств на логические (`inset-inline-*`, `margin-inline-*`, `border-inline-*`, `text-align: start|end`, логические углы); `UIKit.overlays.place` выравнивает `align="start|end"` логически и зеркалирует `dir` порталов; `Select`/`ContextMenu` зеркалируют `dir` и inline-start-позиционирование; RTL-акценты для Switch, Sidebar, Toast, Button, Select-шевронов, Trace; `Slider` зеркалит значение и стрелки, `Calendar`/`NavigationMenu`/`Menubar` — стрелки; числа таблиц и код остаются LTR. Осознанные исключения (Dashboard-канва, JS-бегунки Tabs/Segmented, якорь Slider) документированы и выводятся `check.mjs` как warning-счётчик. Секция «RTL / направление» на `#/tokens` + QA-блок «RTL» (1440 и 390).
- **Итог:** 73 компонента (46 JS-компонентов), 75 страниц витрины; `UIKit.locale` — 87 ключей (+20: `data-table.*`, `chart.*`, `message-scroller.*`, `code-block.*`); QA-блоки «Волна 7» и «RTL» + все 75 страниц в 390/light/a11y.

---

## 7. Демо-приложение «Halo»

- Расположение: `demo/`. Подключает `../dist/ui-kit.css` и `../dist/ui-kit.js`; `demo.css` — только раскладка и декор страницы, без новых визуальных паттернов.
- Догфудинг: шапка — `.ui-header[data-ui-header]`, подвал — `.ui-footer`, инсайты — `.ui-stat`, оверлеи — `.ui-modal`, `.ui-drawer`, `.ui-cmd[data-ui-command-palette]`; тосты — `UIKit.toast`.
- Язык — **русский**. По умолчанию тема `auto` (dark при отсутствии предпочтений), акцент `violet`. Переключатели темы и акцента — в шапке, сохраняются, без FOUC.
- Продукт: **Halo** — AI-ассистент для портфеля ликвидности. Валюта — USD (`$`), числа с разделителями разрядов.

### Секции

1. **Header** (`.ui-header[data-ui-header]`, sticky, glass): логотип Halo, якоря «Ассистент · Портфель · Тарифы», кнопка CommandPalette (`[data-cmd-open]`), переключатель акцента (3 свотча с `aria-label`), переключатель темы, кнопка «Попробовать». На ≤ 560px свотчи и CTA скрываются; бургер (`[data-header-toggle]`) собирает и открывает мобильную панель меню.
2. **Hero** (фон DotField + mist): бейдж, H1, подзаголовок, PromptBar, чипы-подсказки, строка ответа ассистента (`aria-live="polite"`).
   - H1 (ориентир): «Портфель под управлением AI».
   - Подзаголовок (ориентир): «Спросите Halo о доходности, рисках и пулах — и получите ответ прямо в цифрах».
3. **Портфель:** `ui-dashboard` + 3 инсайт-карточки `.ui-stat.dm-insight` (`data-insight`), обновляющиеся от периода. Действия в шапке секции: «Маршрут NOVA → USDX» открывает `.ui-modal#dm-route-modal` (`.ui-steps--vertical`, `.ui-card[data-variant="glass"]`), «Уведомления» открывает `.ui-drawer#dm-notifications` (3 `.ui-alert`, «Прочитать все» → `ui-toast`).
4. **Тарифы:** `ui-pricing` с `ui-segmented`, `ui-odometer`, CTA; выбор тарифа → `ui-toast` (через `UIKit.toast.show`).
5. **Footer:** `.ui-footer` — бренд, колонки «Продукт / Демо / ui-kit», нижняя строка с uptime и ссылкой на витрину.
6. **CommandPalette** (`.ui-cmd[data-ui-command-palette]`): `⌘K` / `Ctrl+K` или кнопка в шапке; 9 команд в 3 группах — навигация, действия ассистента и оверлеи, переключение темы; команды задаются в `demo.js` через `setCommands`.

### Тарифы (адаптация Lumora)

| План | Цена/мес | Цена/год | Бейдж |
|---|---|---|---|
| Старт | $19 | $182 | — |
| Про | $39 | $374 | Популярный |
| Масштаб | $149 | $1 430 | — |

- Годовая скидка −20%; 6 фич на тариф в духе домена (кредиты ассистента, проекты, отчёты, экспорт, поддержка, доступ командой); тексты — на русском.

### Промпты и интенты (минимум)

| Запрос (пример) | Интент | Действие |
|---|---|---|
| «Покажи портфель за неделю / месяц / год» | period 7D / 30D / 1Y | `dashboard.setPeriod(i)`, скролл к портфелю, инсайты |
| «Где сейчас лучший APY?» | apy | период 7D, подсветка зоны APY/пулов, ответ с цифрой |
| «Сколько я заработал за год?» | year | период 1Y, подсветка TVL, ответ |
| «Пересчитай стейкинг» / «Что со стейкингом?» | stake | подсветка блока стейкинга |
| «Куда идут потоки?» / «Лучший маршрут» | route | подсветка карточки маршрута |
| «Покажи ликвидность» / «Где деньги?» | pools | подсветка пулов |
| любой другой текст | fallback | 7D + дружелюбный ответ со сводкой за неделю |

### Поведение PromptBar

- Auto-grow поле; Enter — отправить, Shift+Enter — перенос строки.
- Микрофон запускает симуляцию записи (таймер, волна, «Слушаю…»); повторное нажатие или отправка завершает и подставляет текст (из демо-сценария или распознанный по интенту).
- Во время обработки: PlanCard с 3–4 шагами (0.4–0.6 с каждый), кнопка отправки блокируется, затем ответ ассистента и обновление дашборда.
- Инсайт-карточки (3 шт.) зависят от периода: «Доходность периода», «Лучший пул», «APY сейчас»; числа анимируются.

### Обязательно демонстрируется
Обе темы, 3 акцента, мобильная раскладка (390), управление с клавиатуры, `prefers-reduced-motion`, CSS-фолбэк PromptBar без WebGL2, догфудинг хрома (Header/Footer/Stat/Modal/Drawer/CommandPalette), `inert`-фон и возврат фокуса.

---

## 8. Витрина (showcase)

- Отдельное статическое приложение `showcase/index.html`, подключает `dist/`; дизайн витрины — на самом ките (dogfooding).
- 75 страниц: 73 компонента + «Обзор» и «Токены»; все компоненты в статусе `ready`. Манифест `showcase/manifest.js` синхронизирован с `showcase/demos/<id>.js`, подключениями в `index.html`, таблицей inventory в `docs/agent-guide.md` и `llms.txt` (проверяется `tools/check.mjs`).
- Структура: сайдбар (Основы: Цвет, Типографика, Отступы, Тени, Движение; Примитивы; Формы; Навигация; Контент; Оверлеи; Эффекты; Блоки; Подключение) + контентная область.
- Для каждого компонента: описание; все варианты, размеры и состояния; таблица атрибутов / API / событий; заметки по a11y и reduced-motion; сниппет «Скопировать код».
- Страница «Токены»: палитры (primitive + semantic в обеих темах), таблица контрастов, типографическая шкала, spacing/radii, motion-демо, секция «RTL / направление» с интерактивной фикстурой `[data-rtl-fixture]`.
- Страница «Подключение»: HTML, React, Vue, Next; требования к браузерам; как собрать `dist` под себя.
- Роутинг hash-based (`#/button`), работает с `file://` (без `fetch`). Контент — в HTML/JS-данных.

---

## 9. Качество и проверки

### 9.1 Автоматический чекер `tools/check.mjs` (zero-dependency)

- Запрещённые паттерны: raw hex/rgb/hsl в `src/primitives|effects|blocks` (и в прочих `src/styles/*`, кроме `tokens.css`); селекторы без `.ui-`/`[data-ui`/`:root`/`[data-theme`/`[data-accent`/`[class^="ui-"]` в CSS; `!important` в компонентах (единственное исключение — страховка `prefers-reduced-motion` в `utilities.css`); статические `id="…"` в компонентах; `console.log`; `debugger`; `eval`; CSS-переменные без `--ui-`.
- **i18n:** в JS `src/` запрещена кириллица в строковых/шаблонных литералах вне вызова `UIKit.locale.define({...})` (словарь микротекстов); исключения — `src/blocks/dashboard/dashboard.js` и `src/blocks/pricing/pricing.js` (русские дефолтные данные бизнес-блоков). Комментарии и regex-литералы не считаются UI-текстом.
- Полнота: каждый `ui-<name>` из `src/` имеет страницу в showcase (манифест `showcase/manifest.js`, `showcase/demos/<id>.js` с `UIKIT_DEMOS['id']`, подключение в `showcase/index.html`); у JS-компонентов есть `destroy` и регистрация через core. Проверяются `docs/agent-guide.md` (inventory 73 строки, статусы совпадают с манифестом, каждый `ready` описан вне таблицы), `llms.txt` (ссылка на гайд), наличие `docs/a11y-audit.md`, `docs/audit-1.0.md`, `LICENSE`.
- RTL (v1.8): подсчёт физических CSS-свойств (`left/right`, `margin/padding/border-left|right`, `text-align: left|right` и углы) вне документированного списка исключений выводится как warning (не ошибка); логические свойства обязательны для новых компонентов.
- Сборка: `dist/ui-kit.css|js` и `.min.css|.min.js` синтаксически валидны (`node --check`), актуальны (свежесть всех четырёх файлов), `.min` содержат `window.UIKit`; размеры (несжатый, gzip и min) чекер выводит информационно.
- `tools/demo-audit.mjs` проверяет число аргументов вызовов `SC.section` / `SC.example` в демо витрины.
- Вывод: ошибки с файлом и строкой; exit code ≠ 0 при ошибках.

### 9.2 Definition of Done для компонента

- [ ] Только токены; ноль raw-цветов и магических размеров.
- [ ] Все варианты, размеры, состояния реализованы и показаны в showcase.
- [ ] Тёмная и светлая темы; все 3 акцента (где акцент применим).
- [ ] 390 / 768 / 1024 / 1440 — без поломок и горизонтального скролла страницы.
- [ ] Клавиатура, фокус, ARIA-паттерн; тач-таргеты ≥ 44px.
- [ ] `prefers-reduced-motion` — статичный/упрощённый режим.
- [ ] `destroy()` без утечек; повторный mount; несколько экземпляров; динамическое добавление в DOM.
- [ ] События и API задокументированы; пример кода копируется и работает.
- [ ] Консоль чистая; `node tools/build.mjs && node tools/check.mjs` — зелёные.
- [ ] Визуальная сверка с соседними компонентами в showcase — единый язык.
- [ ] Практичность (SPEC 2.6): есть реалистичный пример использования; нет внешних `margin`; длинный текст не ломает; для полей работают нативные `name/value/disabled` и отправка формы; API без лишних ручек.
- [ ] Движение соответствует signature-языку (SPEC 4.5): вход/выход, hover/press, жидкий бегунок, числа, оверлеи — из общих токенов и паттернов, а не «своя анимация на компонент».

### 9.3 Definition of Done для волны

Все компоненты волны проходят DoD; showcase и demo обновлены; `dist/` пересобран; `STATUS.md` и `CHANGELOG.md` обновлены; 1440/390 в обеих темах; в demo нет регрессий.

### 9.4 Ручная проверка (минимум перед сдачей волны)

- Открыть showcase и demo по локальному серверу и с `file://`.
- 1440×900 и 390×844; обе темы; 3 акцента; проход Tab по интерактиву; reduced-motion (DevTools → Rendering); WebGL off для PromptBar; консоль чистая.
- Если доступен Playwright (dev-only) — смоук-спек: все страницы showcase, переключения, темы, 390/1440, без ошибок консоли.

### 9.5 Автоматический QA `tools/qa.mjs` (dev-only)

- Playwright (`playwright-core`) + системный Chrome/Edge, собственный статический сервер на порту 4179; скриншоты складываются во временную папку для глазной проверки; в runtime-зависимости кита не входит.
- Блоки: 1440/390 (тёмная/светлая, 3 акцента); волны 1–7 (волна 6 — 14 компонентов итерации 2; волна 7 — DataTable/Chart/MessageScroller/CodeBlock + CSS-only Message/Attachment/Trace; RTL-фикстура на `#/tokens` для 1440 и 390) и сквозной сценарий демо; «Стекло» (`data-variant="glass"`, токены `--ui-glass-*`, портал Select); i18n (`UIKit.locale.set` до монтирования, интерполяция, `reset`, 87 ключей); контраст 138 пар (2 темы × 3 акцента: 17 базовых пар + 6 пар «текст на стекле»); a11y-смоук по всем 75 страницам и демо; **все 75 страниц на 390 без горизонтального скролла**; **light-тема 1440 по всем страницам витрины и демо** (`colorScheme: 'light'`, тема `auto`); `inert`-фон и вложенные слои (Modal/Drawer/CommandPalette/Sidebar); `file://`; `prefers-reduced-motion`.
- `tools/build.mjs` пересобирает `dist/`, `tools/check.mjs` — конвенции и синхронизацию, `tools/demo-audit.mjs` — аргументы демо витрины.
- Автоматическая скриншот-регрессия (baseline + diff), unit-тесты чистых функций и разбиение `qa.mjs` на модули — в бэклоге (вне объёма v1.0–v1.8).

---

## 10. Справочник данных и исходников

- **Halo Dashboard, периоды (из исходника):** 24H (TVL 4 702 114, +1.8%, routes 112, APY 7.1%); 7D (4 820 316, +12.6%, 128, 7.4%); 30D (5 412 880, +21.4%, 164, 8.1%); 1Y (5 412 880, +148%, 164, 8.4%). Пулы: Aqua, Delta, Lyra, Nova, Orbit, Vela. Маршрут: NOVA → USDX (Aqua 42%, Delta 35%, Lyra 23%). Здоровье сети: 98.2%.
- **Терминология (рус.):** «Доходность», «Ликвидность», «Стейкинг», «Маршрут», «Здоровье сети», «Заблокировано», «Награды», «Разблокировка через 14 дней». Названия пулов и тикеров — латиницей.
- **Исходники:**
  - Lumora: `D:\Projects\ui-components\lumora\template\index.html` (1920×1080 сцена + мобильный режим 520px; PLANS; canvas-поле точек `#dots`; одометр `setNum`; переключатель `#tog`; запись `__REC`/`__seek` — в кит НЕ переносится).
  - Liquid Button: `D:\Projects\ui-components\liquidbtn\template\index.html` (WebGL2-шейдер, сцена 1080×1080, сценарный луп 10.6 с, `?render`/`__frame` — в кит НЕ переносится; шрифты и иконки вшиты — берём только логику шейдера и визуал, без base64).
  - Halo: `D:\Projects\ui-components\dashboard\component\{dashboard.css, dashboard.js, example.html}` (`.bd-dash`, `SGX.dash.mount`, события `dash:nav/period/stake`, 1440×880 canvas, `root.bdDash.setPeriods`).
- В исходниках много хардкод-цветов, глобальных `id` и фиксированных координат — это нормально для референса, но НЕ для кита. При расхождении SPEC важнее исходника.

---

## 11. Протокол работы агента (анти-потеря контекста)

1. **Старт сессии:** прочитать `SPEC.md` и `STATUS.md` целиком. Проверить, что сборка актуальна (`node tools/build.mjs`, `node tools/check.mjs`). Взять задачу из `STATUS.md` → «Следующие шаги».
2. **Перед кодом:** сверить задачу со SPEC. Не хватает токена/модуля — сначала добавить в токены/core, зафиксировать в `STATUS.md`.
3. **Во время:** один компонент — одна законченная итерация: CSS + JS (если нужен) + страница в showcase + запись в манифест + при необходимости интеграция в demo. Не оставлять «полуготовых» компонентов в `dist` без пометки в `STATUS.md`.
4. **После:** `node tools/build.mjs` → `node tools/check.mjs` → проверка (раздел 9.4) → обновить `STATUS.md` и `CHANGELOG.md` (для волн/релизов).
5. **Конец сессии — ответ по шаблону:** сделано / как проверить / следующие шаги / открытые вопросы.
6. **Журнал решений (ADR):** значимые решения (новый/изменённый токен, отказ от подхода, замена шрифта и т.п.) — в `STATUS.md` → «Журнал решений» с датой и причиной.
7. **`STATUS.md` — шаблон:**

```md
# STATUS
Волна: N (название) | Обновлено: YYYY-MM-DD

## Сделано
## Следующие шаги (по приоритету)
## Открытые вопросы / Блокеры
## Журнал решений (дата — решение — причина)
## Известные проблемы
```

8. `SPEC.md` менять только по явному согласованию с пользователем; каждая правка — запись в разделе 14.
9. `AGENTS.md` в корне проекта — короткая инструкция: «Прочитай SPEC.md и STATUS.md целиком, следуй разделу 11 SPEC».

---

## 12. Запрещено (сводно)

- Трогать, удалять или переименовывать что-либо в `D:\Projects\ui-components`.
- Добавлять runtime-зависимости, фреймворки, CDN-скрипты, сборщики в потребительский путь.
- Хардкодить цвета, шрифты, радиусы, тайминги в компонентах; вводить новые шрифтовые семейства.
- Использовать `id` и селекторы, протекающие на хост-страницу; глобальные reset-ы; `!important` (кроме страховки `prefers-reduced-motion` в `utilities.css`).
- Делать кликабельными `div`/`span`; игнорировать клавиатуру, фокус, ARIA, reduced-motion.
- Оставлять после `destroy()` слушатели, rAF, таймеры, observers, WebGL-контексты; крутить rAF вне экрана и на скрытой вкладке.
- Копировать код из `ui-components` как есть (с глобалами, фиксированными id, хардкод-цветами) — только адаптация под конвенции.
- Зашивать русские/английские микротексты в JS компонентов вне словаря `UIKit.locale.define({...})` (дефолты — русские, переопределяются через `UIKit.locale.set`); исключение — данные демо-блоков Dashboard и Pricing. Тексты в разметке/API — можно.
- Открывать Modal/Drawer/CommandPalette/Sidebar (off-canvas) без `inert`-фона или оставлять фон `inert` после закрытия/destroy.
- Оставлять компонент без страницы в showcase, без записи в манифесте и без обновления `STATUS.md`.

---

## 13. Критерии приёмки v1 (v1.0.0 — волны 0–5; v1.6 — итерация 1; v1.7 — итерация 2; v1.8 — итерация 3)

- Реализованы волны 0–4 (полный состав из раздела 6), итерация 2 и итерация 3: 73 компонента (46 JS), 75 страниц showcase, все `ready`; каждый компонент проходит DoD.
- Демо «Halo» проходит сквозной сценарий (раздел 7) в обеих темах и на 390/1440; хром и оверлеи собраны на компонентах кита (Header, Footer, Stat, Modal, Drawer, CommandPalette, PromptBar, Dashboard, Pricing, Toast).
- Showcase и демо открываются с `file://` и по http; все страницы без ошибок консоли; все 75 страниц витрины без горизонтального скролла на 390; light-тема проверена по всем страницам и демо.
- `node tools/build.mjs && node tools/check.mjs && node tools/demo-audit.mjs` — зелёные; `node tools/qa.mjs` — зелёный (включая волны 6 и 7, RTL, контраст 138 пар, a11y-смоук, locale 87 ключей, inert, `file://`, reduced-motion).
- `dist/ui-kit.css` + `dist/ui-kit.js` подключаются в пустой HTML и дают рабочие компоненты (`UIKit.toast.show`, `UIKit.theme.set`, `UIKit.locale.set` и т.д.); ноль runtime-зависимостей.
- Документация: `README.md` (быстрый старт), `SPEC.md`, `STATUS.md`, `CHANGELOG.md`, showcase, `docs/agent-guide.md`, `llms.txt`, `docs/a11y-audit.md`, `docs/audit-1.0.md`, `LICENSE` (MIT), `package.json`.

---

## 14. Журнал изменений SPEC

- **2026-12-25 — v1.10** — по запросу пользователя («мне не нравится этот блюр вообще») из паттерна 4 §4.5 убран motion blur у Odometer: цифры катушек всегда чёткие, `filter: blur()` не применяется ни в движении, ни в покое (движение читается вращением катушек и переносом разрядов). Компонент, демо, манифест, гайд и QA (`wave8`) приведены в соответствие; остальные требования без изменений.
- **2026-12-24 — v1.9** — по согласованию с пользователем («давай зафиксируем план в md и начнем по нему двигаться»), зафиксирована итерация 4 в `PLAN.md` (волны 4A–4D: упаковка/доверие, инженерное качество, DX для агентов, новые возможности) и начата волна 4A: минифицированные `dist/ui-kit.min.css` / `dist/ui-kit.min.js` (dev-only esbuild, `exports` и проверка свежести/синтаксиса в `check.mjs`), CI `.github/workflows/ci.yml` (build + check + demo-audit + QA на push/PR, Chrome через `browser-actions/setup-chrome`), OG-превью 1200×630 (`tools/og.mjs`, `showcase/og-image.png`, `demo/og-image.png`) и метатеги `og:*`/`twitter:*` в витрине, демо и лаунчере, скриншоты для README (`tools/screens.mjs`, `docs/screenshots/`), бейджи и раздел «Скриншоты» в README. Требования к компонентам и QA не изменились (223 проверки `ok`).
- **2026-12-23 — v1.8** — по согласованию с пользователем («давай дальше по плану»), итерация 3 (P1) из `docs/audit-1.0.md`: добавлены 7 компонентов (волна 7) — `DataTable`, `Chart`, `Message`, `MessageScroller`, `Attachment`, `CodeBlock`, `Trace` (новая группа витрины «AI и чат»); итого 73 компонента (46 JS) и 75 страниц витрины; `UIKit.locale` расширен до 87 ключей (`data-table.*`, `chart.*`, `message-scroller.*`, `code-block.*`); выполнена RTL-подготовка: физические CSS-свойства переведены на логические (кроме документированных исключений), `UIKit.overlays.place` и порталы Select/ContextMenu учитывают `dir` и inline-start, Slider/Calendar/NavigationMenu/Menubar — направление; добавлены секция «RTL / направление» на `#/tokens`, QA-блоки «Волна 7» и «RTL», warning-счётчик физических свойств в `check.mjs`. Волны 0–5, итерации 1–2 сохранены без изменений требований.
- **2026-12-23 — v1.7** — по согласованию с пользователем («действуй по плану» + план зафиксирован в `PLAN.md`), итерация 2 (P1) из `docs/audit-1.0.md`: добавлены 14 компонентов (волна 6) — `Toggle`, `ToggleGroup`, `Combobox`, `Calendar`, `DatePicker`, `InputOTP`, `Collapsible`, `AspectRatio`, `ScrollArea`, `Resizable`, `ContextMenu`, `HoverCard`, `NavigationMenu`, `Menubar`; итого 66 компонентов (42 JS) и 68 страниц витрины; `UIKit.locale` расширен до 67 ключей; QA-блок «Волна 6» и прогон всех 68 страниц на 390/light; `PLAN.md` — живой чек-лист итераций 2–3 и техдолга. Волны 0–5 и итерация 1 сохранены без изменений требований.
- **2026-12-23 — v1.6** — по согласованию с пользователем («давай по плану»), итерация 1 (P0) из `docs/audit-1.0.md`: (1) зафиксирован материал «стекло» (§4.8): наследуемые `--ui-glass-*`, `data-variant="glass"` у Button/Card/Input/Textarea/Select/Stepper, компонентные `--ui-input-*`/`--ui-stepper-*`, проброс токенов на портал Select; (2) введён `UIKit.locale` (`define/set/get/t/reset`, плейсхолдеры `{name}`) и правило: микротексты компонентов — только через словарь, кириллица вне `UIKit.locale.define` запрещена (исключение — данные Dashboard/Pricing), проверяется `check.mjs`; (3) модальные слои (Modal, Drawer, CommandPalette, Sidebar off-canvas) помечают фон `inert` через `UIKit.overlays.inertBackground` (верхний слой/стек, вложенные слои, порталы и toast исключены); (4) демо «Halo» переведено на компоненты кита: Header, Footer, Stat, Card, Modal (детали маршрута), Drawer (уведомления), CommandPalette (⌘K); (5) QA расширен: 390-overflow по всем 54 страницам, light-тема 1440 по всем страницам + демо, тесты locale/inert/догфудинга; (6) артефакты и упаковка: `docs/agent-guide.md`, `llms.txt`, `docs/a11y-audit.md`, `docs/audit-1.0.md`, `LICENSE` (MIT), `package.json` (`license`, `exports`, `files`, `test`); версия 1.0.0; (7) отложено в бэклог: скриншот-регрессия, unit-тесты, разбиение `qa.mjs`, P1/P2 из аудита.
- **2026-12-22 — v1.0** — первичная версия по итогам обсуждения: полная библиотека волнами (демо в первой волне), dark + light, 3 акцента (violet / mint / mono), русское демо «Halo», vanilla zero-dependency, единая типографика Geist + Geist Mono, документы SPEC.md + STATUS.md + AGENTS.md как механизм сохранения контекста.
- **2026-12-22 — v1.0 (перенос)** — файл перенесён в `D:\Projects\ui-kit\SPEC.md` (этап 0); шапка «Статус» обновлена. Требования не менялись.
- **2026-12-22 — v1.5** — снят бюджет веса (§3.5): кит используется автором в собственных проектах и скармливается агентам как дизайн-система, вес не критичен. Мягкий бюджет 320 КБ и gzip-ориентир 90 КБ (v1.3) упразднены; `tools/check.mjs` по-прежнему печатает несжатый и gzip-размер сборки, но информационно, без `warn`. Запрет base64-шрифтов/картинок сохранён. Требования к производительности рантайма (§3.5) не менялись.
- **2026-12-22 — v1.4** — по итогам просмотра блоков пользователем: (1) `Select` — теперь нативный `<select>` + JS-улучшение с кастомным listbox в стиле кита (портал в `body`, combobox-триггер, клавиатура, ARIA; без JS — прежний нативный фолбэк); уточнены §2.6 и §6; (2) дисциплина фокус-стилей: CSS витрины/демо скоупит `:focus-visible` только на собственные элементы хрома и **не** использует `.sc :focus-visible` / `.dm :focus-visible` (иначе неприслоённые стили перебивают `outline: none` внутри полей кита); (3) `PromptBar`: все круглые кнопки 44×44 и поле `min-height: 44px` в одном ряду (паддинг 6px → высота бара 56px), без смещения по вертикали.
- **2026-12-22 — v1.3** — (1) мягкий бюджет веса поднят с 180 до 320 КБ несжатыми (+ ориентир gzip ≤ 90 КБ, чекер выводит gzip-размер): после волны 2 в ките 7 эффектов и 3 блока, включая полный порт Halo Dashboard и WebGL-шейдер, при нуле зависимостей; (2) уточнено: интерактивные блоки (Dashboard, Pricing, PromptBar) могут генерировать внутреннюю разметку из данных через API (`setPlans`, `setPeriods`, `showPlan`), тексты заголовков/шапок остаются в разметке; (3) уточнено: генерация динамических SVG `id`/атрибутов через DOM API (`createElementNS`/`setAttribute`) — статические `id="…"` в строках разметки по-прежнему запрещены.
- **2026-12-22 — v1.2** — по запросу пользователя: (1) раздел 4.5 переписан в полноценный **signature-язык анимаций** из Lumora / Liquid Button / Halo — токены длительностей (`--ui-dur-liquid`, `--ui-dur-reveal`, `--ui-dur-stagger`), кривая `--ui-ease-liquid`, пружины `UIKit.motion.springs`, 10 обязательных паттернов и список запрещённого; (2) добавлен раздел 2.6 «Практичность: кит для реальных проектов» и два пункта в Definition of Done (реалистичный сценарий, нативные формы, отсутствие внешних margin; соответствие motion-языку).
- **2026-12-22 — v1.1** — две технические поправки по итогам фундамента: (1) вместо числового `--ui-accent-rgb` вводятся только цветовые токены `--ui-accent-soft/softer/glow`, т.к. числовой triplet несовместим с переключением темы через `color-scheme` + `light-dark()`; (2) `!important` разрешён ровно в одном месте — страховка `prefers-reduced-motion` в `utilities.css`, потому что неприслоённые стили сайта иначе перебивают слой `ui.utils` и оставляют transition в reduce-режиме (поймано QA). Смысл требований не изменился.
