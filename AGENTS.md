# AGENTS.md — инструкция для агента

Проект: **ui-kit** — премиальная zero-dependency UI-библиотека (vanilla HTML/CSS/JS, v1.0.0, лицензия MIT; 76 компонентов, SPEC v1.10) + витрина `showcase/` (78 страниц) + демо-приложение `demo/` («Halo»).

## Прежде чем писать код

1. Прочитай целиком `SPEC.md` (v1.10) — требования, ограничения, конвенции, инвентарь, Definition of Done.
2. Прочитай целиком `STATUS.md` — что сделано, приоритетный бэклог, журнал решений, известные проблемы.
3. Сверься с `PLAN.md` — живой чек-лист итераций 2–4 и техдолга (отметки `[ ]/[~]/[x]`, журнал выполнения; итерации 2–3 закрыты, идёт итерация 4: 4A упаковка → 4B качество → 4C DX → 4D новые возможности). После каждого под-этапа обновляй его.
4. Для задач-потребителей кита (собрать интерфейс, подключить компонент, настроить тему/локаль) используй готовый гайд: `docs/agent-guide.md` (и краткую точку входа `llms.txt`). Аудит и сравнение с shadcn/ui — `docs/audit-1.0.md`, доступность и контраст — `docs/a11y-audit.md`.
5. Работай по протоколу из раздела 11 `SPEC.md`:
   - бери задачу из `STATUS.md` → «Следующие шаги»;
   - один компонент = одна законченная итерация (CSS + JS + страница в `showcase` + запись в `showcase/manifest.js` + при необходимости интеграция в `demo`);
   - после итерации: `node tools/build.mjs` → `node tools/check.mjs` → визуальная проверка → обновить `STATUS.md` (и `CHANGELOG.md` для волн/релизов).

## Коротко о правилах (детали — в SPEC.md)

- **Только токены:** никаких raw-цветов, магических радиусов/отступов/длительностей вне `src/styles/tokens.css`. Материал «стекло» — наследуемые `--ui-glass-*` и `data-variant="glass"`.
- **Неймспейсы:** классы `.ui-*`, переменные `--ui-*`, JS-маркеры `data-ui-*`, события `ui:*`, глобал `UIKit`.
- **Никаких runtime-зависимостей**, сборщиков и фреймворков. `dist/ui-kit.js` — IIFE, работает с `file://`; Node нужен только для `tools/*` (QA — dev-only `playwright-core`).
- **Тексты — через `UIKit.locale`:** генерируемые микротексты (aria-label, live-объявления, пустые состояния, подсказки) регистрируются в `UIKit.locale.define({...})` и переопределяются `UIKit.locale.set({...})`. Кириллица в JS-строках вне словаря запрещена (исключение — данные демо-блоков Dashboard и Pricing); это проверяет `check.mjs`.
- **Модальные слои:** Modal, Drawer, CommandPalette и Sidebar (off-canvas) обязаны помечать фон `inert` через `UIKit.overlays.inertBackground(el)` и освобождать его при закрытии/destroy.
- **Не трогать** `D:\Projects\ui-components\` (референсы только для чтения).
- **A11y обязательна:** реальные `button`/`input`/`a`, клавиатура, `:focus-visible`, ARIA, тач-таргеты ≥ 44px, `prefers-reduced-motion`, контраст AA.
- **RTL:** новые компоненты — только на логических свойствах (`inset-inline-*`, `margin-inline-*`, `border-start-*`, `text-align: start|end`); порталы получают `dir` и inline-start от якоря (`UIKit.overlays.place`); физические свойства вне документированных исключений `check.mjs` выводит как warning.
- **Единый дизайн-язык:** один набор состояний, одна типографика (Geist + Geist Mono), один motion-язык; новый визуальный приём — только как часть системы.
- **SPEC.md** меняется только по согласованию с пользователем, с записью в «Журнал изменений SPEC».

## Проверка

```
node tools/build.mjs        # пересобрать dist/ui-kit.css + dist/ui-kit.js
node tools/check.mjs        # линт конвенций, i18n, манифеста, гайда, свежести сборки
node tools/demo-audit.mjs   # аргументы SC.section / SC.example в демо витрины
node tools/qa.mjs           # полный Playwright-QA (модули tools/qa/*.mjs параллельно; волны 1–7, RTL, 1440/390, темы, контраст, a11y, file://)
npm test                    # = node tools/qa.mjs
npm run unit                # unit-тесты (tests/*.test.mjs, node --test): чистые функции + registry-api/CLI/MCP (12 тестов)
npm run a11y                # axe-core WCAG 2.1/2.2 AA по всем страницам + forced-colors + zoom 200%
npm run visual              # скриншот-регрессия (эталон Windows; обновить: npm run visual:update)
npm run perf                # перф-смоук GitHub Pages (локально: node tools/perf.mjs --local)
node tools/cli.mjs search date   # CLI по dist/registry.json: list|search|show|guide|locale|setup|install|mcp (--json)
node tools/mcp.mjs          # MCP-сервер (stdio JSON-RPC 2.0) поверх реестра и гайда — для MCP-клиентов
```

Песочница витрины (`#/button` → кнопка «Песочница» в топбаре) — редактор разметки с живым превью в iframe; QA-модуль `tools/qa/sandbox.mjs`. Скриншот-регрессия `visual` привязана к Windows-шрифтам (в CI не запускается); после UI-правок витрины обновляй эталон `npm run visual:update` и скриншоты `npm run screens` / `npm run og`.

Сценарии QA лежат в `tools/qa/*.mjs` (`export const name`, `export async function run(t)`), стенд и пул — `tools/qa/harness.mjs`; `QA_JOBS=3` задаёт параллельность. Чистые функции — в `src/core/pure.js` (`UIKit.util.*`, тесты `tests/pure.test.mjs`); новую чистую логику добавляй туда, а не в замыкание компонента.
