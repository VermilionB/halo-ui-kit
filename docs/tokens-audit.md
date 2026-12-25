# ui-kit — аудит токенов (v1.0.0, SPEC v1.10)

> Дата: 2026-12-24 · Источник: `src/styles/tokens.css` · Проверка: статический поиск использований `--ui-*` в `src/**/*.{css,js}` (без самого `tokens.css`).

## Сводка

| Показатель | Значение |
| --- | --- |
| Объявлено токенов | **176** |
| Используется в `src/` | **117** (66%) |
| Не используется в `src/` | **59** |
| — сырые палитры (`--ui-n-*`, `--ui-violet-*`, `--ui-mint-*`, `--ui-amber-*`, `--ui-red-*`, `--ui-blue-*`) | 42 |
| — семантические / публичные резервы | 17 |

## Решение

Токены **не удаляем**: кит — публичная дизайн-система, и потребителям нужны полные шкалы и палитры для собственных поверхностей, кастомных акцентов и графиков. Все 59 неиспользуемых токенов помечены в шапке `tokens.css` как публичный резерв; значения и контракт не менялись.

### Семантические резервы (17)

| Токен | Назначение / почему оставлен |
| --- | --- |
| `--ui-text-inverse` | Текст поверх тёмных/акцентных плашек в потребительских блоках (в ките используется `--ui-accent-contrast`) |
| `--ui-blur-lg` | Шкала blur для крупных стеклянных слоёв (компоненты используют `sm`/`md`, `lg` — резерв) |
| `--ui-scrim-fade` | Градиентный scrim для кастомных hero/обложек (в ките — `--ui-overlay` и mist-слои) |
| `--ui-leading-none`, `--ui-leading-snug` | Полнота шкалы межстрочных интервалов (компоненты используют числа/`relaxed`) |
| `--ui-tracking-normal` | Полнота шкалы трекинга (по умолчанию `0`) |
| `--ui-space-0/14/16/20/24/32` | Полнота шкалы отступов (4→128px); в компонентах задействованы 0–12 |
| `--ui-z-base`, `--ui-z-dropdown` | Полнота шкалы слоёв (компоненты используют sticky/drawer/modal/popover/tooltip/toast) |
| `--ui-dur-cinematic`, `--ui-dur-hero`, `--ui-dur-stagger` | Длительности для крупных сценариев/каскадов (в ките — `instant…reveal`) |
| `--ui-ease-in` | Полнота набора кривых (входы кита — `ease-out`/`ease-liquid`) |

### Сырые палитры (42)

`--ui-n-0…--ui-n-1000`, `--ui-violet-*`, `--ui-mint-*`, `--ui-amber-400`, `--ui-red-400`, `--ui-blue-400` — базовые шкалы, из которых собраны семантические токены тем и акцентов. Компоненты обязаны использовать семантику (`--ui-surface`, `--ui-text`, `--ui-accent`, …), поэтому напрямую палитры в `src/` не встречаются — это ожидаемо и проверяется `check.mjs` (raw-цвета запрещены вне `tokens.css`).

## Как проверять

```bash
node -e "const fs=require('fs'),p=require('path');const t=fs.readFileSync('src/styles/tokens.css','utf8');const d=[...new Set([...t.matchAll(/(--ui-[a-z0-9-]+)\s*:/g)].map(m=>m[1]))];let c='';(function w(x){for(const e of fs.readdirSync(x,{withFileTypes:true})){const f=p.join(x,e.name);if(e.isDirectory())w(f);else if(/\.(css|js)$/.test(f)&&!f.endsWith('tokens.css'))c+=fs.readFileSync(f,'utf8')}})('src');const u=d.filter(x=>!c.includes(x));console.log(d.length,u.length,u.filter(x=>!/^--ui-(n|violet|mint|amber|red|blue)-/.test(x)))"
```
