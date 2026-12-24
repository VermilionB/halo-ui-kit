# ui-kit — аудит дублирования компонентов (2026-12-24, 74 компонента)

> Цель: убедиться, что в ките нет двух компонентов для одной задачи. Проверены все 74 компонента (инвентарь `docs/agent-guide.md`), их CSS/JS-зависимости и пересечения по семантике/разметке/событиям. Источник данных — `dist/registry.json`, исходники `src/`, демо витрины.

## 1. Итог

- **Точных дублей не осталось.** Единственный найденный дубль — `ButtonGroup` (повторял `ToggleGroup`/`Segmented`) — **удалён** ещё в ходе 4D (коммит `4d0e6cc`).
- **Композиция вместо копирования** (проверено по коду): `Confirm → Modal`, `DataTable → Table + Pagination + EmptyState`, `DatePicker → Calendar`, `SplitButton → Button + DropdownMenu`, `Pricing → Segmented + Odometer + Reveal + DotField`, `Dashboard → Gauge/Chart/Globe/Reveal`, `PromptBar → LiquidGlass + Textarea/Button`, `IconButton → Button` (`.ui-btn.ui-icon-btn`), `ToggleGroup → Toggle`, `MessageScroller → Message`, `Pagination` внутри `DataTable`.
- **Общие интерактивные примитивы** (`UIKit.overlays`: `place`, `inertBackground`, `trapFocus`, `lockScroll`, `focusables`, `onOutside`; `core.js`: `emit/on/ticker/visible`) переиспользуются модальными слоями — логика не копируется.

## 2. Пересекающиеся пары и вердикт

| Пара | Что общего | Различие (почему не дубль) |
| --- | --- | --- |
| `ToggleGroup` / `Segmented` | группа кнопок с выбором, пилюля, `sm/md/lg`, вертикаль | `ToggleGroup` — `aria-pressed`-кнопки, один или несколько (`data-multiple`), roving tabindex; `Segmented` — `radiogroup`/`aria-checked` на один выбор с «жидким» бегунком. Разная семантика формы и ARIA |
| `Toggle` / `Checkbox` / `Switch` | два состояния | `Toggle` — кнопка (`aria-pressed`) для тулбаров и как пункт `ToggleGroup`; `Checkbox` — форма (`checked`/`indeterminate`); `Switch` — настройка вкл/выкл (`role="switch"`). Разные нативные элементы и семантика |
| `Tabs` / `Segmented` | переключение вариантов, бегунок/индикатор | `Tabs` — `tablist`/`tabpanel` (смена контента, варианты pill/underline); `Segmented` — форма-радиогруппа. Не взаимозаменяемы по ARIA |
| `Select` / `Combobox` | список-попап, `role="listbox"`, клавиатура | `Select` — обёртка нативного `<select>` (форма: `name/value/required/reset`, без поиска); `Combobox` — поле с фильтрацией/свободным вводом (`strict/free`), своими значениями. Разные задачи |
| `DropdownMenu` / `ContextMenu` / `Menubar` / `NavigationMenu` / `CommandPalette` | всплывающие меню, roving focus | Разные триггеры и роли: клик-кнопка, правый клик/Shift+F10, `menubar`, мега-меню навигации, командная палитра с поиском (`⌘K`). Объединение в один компонент сломало бы семантику и API |
| `Tooltip` / `Popover` / `HoverCard` | всплывающий слой у якоря (`overlays.place`) | `Tooltip` — текстовая подсказка (hover/focus, `role="tooltip"`); `Popover` — произвольный контент по клику (`dialog`); `HoverCard` — богатая карточка по наведению с задержками и «мостом». Разные триггеры и содержимое |
| `Modal` / `Drawer` / `Sidebar` / `CommandPalette` | модальный слой: focus trap, `inert`, scroll lock, Esc | `Modal` — центр; `Drawer` — панель справа/слева/снизу со свайпом; `Sidebar` — навигационный каркас + off-canvas на мобильных; `CommandPalette` — поиск команд. Общая база — `UIKit.overlays` |
| `Confirm` / `Modal` | диалог | `Confirm` — промис-обёртка и декларативные триггеры поверх `Modal` (собственного слоя нет) |
| `Alert` / `Toast` | уведомление с тоном | `Alert` — статичный inline-блок; `Toast` — временный глобальный стек (`UIKit.toast`) с действием/закрытием. Разные роли (`alert`/`status`) и жизненный цикл |
| `Collapsible` / `Accordion` / `Trace` | раскрытие секции | `Collapsible` — одна секция (disclosure); `Accordion` — группа с `aria-expanded`-заголовками, стрелками между ними, `data-multiple`; `Trace` — CSS-only `<details>` для логов шагов. Разные паттерны APG |
| `Table` / `DataTable` | таблица | `DataTable` — JS-поведение поверх CSS-компонента `Table` (сортировка, выбор, пагинация, скелетон, CSV) |
| `Chart` / `GlowChart` | график | `Chart` — полноценный SVG-график (оси, легенда, тултип, клавиатура, скрытая таблица); `GlowChart` — signature-эффект свечения (спарклайн) |
| `Progress` / `Gauge` | индикатор прогресса/шкала | `Progress` — `role="progressbar"` (полоса/кольцо); `Gauge` — эффект-спидометр с анимацией, делениями и API `setLabel/setCaption` |
| `Stat` / `Odometer` | число-метрика | `Stat` — карточка показателя; `Odometer` — анимированный счётчик (эффект), может использоваться внутри `Stat`/`Pricing` |
| `Link` / `Button` (`data-variant="link"`) | текстовая ссылка | `Link` — `<a class="ui-link">`; `button`-вариант — действие-кнопка. Разные элементы и поведение |
| `IconButton` / `Button` | квадратная кнопка-иконка | `IconButton` — CSS-надстройка `.ui-btn.ui-icon-btn` над `Button` (своей логики нет) |
| `TagInput` / `Combobox` / `Select` / `FileUpload` | чипы/поля с удалением элементов | `TagInput` — свободные теги (ввод, дубликаты, лимит, скрытый input для формы); `Combobox`/`Select` — выбор из готовых опций; `FileUpload` — файлы, не строки |
| `TreeView` / `NavigationMenu` / `Menubar` / `Accordion` | иерархические списки/раскрытие | `TreeView` — вертикальное дерево с `role="tree"`, roving tabindex, стрелками по иерархии, `aria-expanded`/`aria-selected`, single/multiple; остальные — горизонтальные меню или раскрытие секций без вложенного выбора |
| `Message` / `Card` | контейнер контента | `Message` — реплика чата (`data-role`, streaming, группы, вложения); `Card` — универсальная карточка |
| `Sidebar` / `Drawer` | выдвижная панель на мобильных | `Sidebar` — часть навигационного каркаса страницы; `Drawer` — универсальный оверлей. На мобильном `Sidebar` использует те же `overlays`-хелперы |
| `Spinner` / `Progress` / `Skeleton` | ожидание | `Spinner` — компактный индикатор; `Progress` — измеримый прогресс; `Skeleton` — плейсхолдер структуры |

## 3. Код-уровень: что не является дублем компонентов, но стоит знать

1. **Меню (`dropdown-menu`, `context-menu`, `menubar`, `navigation-menu`, `command-palette`)** — у каждого своя навигация (стрелки/typeahead/roving tabindex), т.к. различаются роли и сценарии. Общая у них только база `UIKit.overlays`. Возможный P2-рефакторинг: вынести roving/typeahead в `UIKit.overlays` (не меняя API компонентов).
2. **`Select` и `Combobox`** — оба рисуют listbox-попап; `Combobox` добавляет фильтрацию и free-режим. Общее ядро listbox можно выделить в P2, но публичные API и разметка разные.
3. **`Accordion` и `Collapsible`** — похожая анимация высоты и ARIA-обвязка; `Accordion` управляет группой и клавиатурой между заголовками. Возможен общий helper раскрытия (P2).
4. **`Modal`/`Drawer`/`Sidebar`/`CommandPalette`** — свой open/close и разметка, но focus trap, `inert`, scroll lock и позиционирование уже общие через `UIKit.overlays`.

## 4. Правило для новых компонентов (4D+)

Перед добавлением компонента проверить: (1) нет ли уже компонента с той же ролью/ARIA-паттерном; (2) нельзя ли собрать задачу композицией существующих (как `SplitButton`, `Confirm`, `DataTable`); (3) если визуально похоже, но семантика разная (например, `ToggleGroup` vs `Segmented`) — зафиксировать различие в гайде и не дублировать JS-логику выбора. `ButtonGroup` отклонён по этому правилу.
