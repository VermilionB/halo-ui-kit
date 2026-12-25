/* ui-kit · showcase/manifest.js
   Карта витрины: группы, компоненты, статусы. Чекер tools/check.mjs сверяет
   манифест с реально зарегистрированными компонентами и файлами демо.
   Статусы: 'ready' — есть демо showcase/demos/<id>.js; 'planned' — запланирован. */
window.UIKIT_DEMOS = window.UIKIT_DEMOS || {};
window.UIKIT_MANIFEST = {
  version: '1.0.0',
  groups: [
    {
      id: 'start',
      title: 'Начало',
      items: [
        { id: 'intro', title: 'Обзор', status: 'ready', summary: 'Что такое ui-kit, из чего состоит и как подключить.' },
        { id: 'tokens', title: 'Токены', status: 'ready', summary: 'Цвета, темы, акценты, типографика, пространство, движение и контраст.' }
      ]
    },
    {
      id: 'primitives',
      title: 'Примитивы',
      items: [
        { id: 'button', title: 'Button', status: 'ready', summary: 'Кнопка: 6 вариантов, 3 размера, иконки, loading, block.' },
        { id: 'icon-button', title: 'IconButton', status: 'ready', summary: 'Квадратная кнопка-иконка на базе Button.' },
        { id: 'split-button', title: 'SplitButton', status: 'ready', summary: 'Основное действие + кнопка-шеврон с меню DropdownMenu.' },
        { id: 'link', title: 'Link', status: 'ready', summary: 'Текстовые ссылки: тоны, подчёркивание, иконка.' },
        { id: 'badge', title: 'Badge', status: 'ready', summary: 'Пилюли-бейджи: тона, размеры, точка-индикатор, иконка.' },
        { id: 'avatar', title: 'Avatar', status: 'ready', summary: 'Аватар: инициалы, фото, статус, группа.' },
        { id: 'spinner', title: 'Spinner', status: 'ready', summary: 'Индикатор загрузки: размеры и тоны.' },
        { id: 'skeleton', title: 'Skeleton', status: 'ready', summary: 'Плейсхолдер загрузки: формы, shimmer, скелетон карточки.' },
        { id: 'divider', title: 'Divider', status: 'ready', summary: 'Разделитель: горизонтальный, вертикальный, с подписью.' },
        { id: 'kbd', title: 'Kbd', status: 'ready', summary: 'Клавиши и сочетания клавиш.' }
      ]
    },
    {
      id: 'forms',
      title: 'Формы',
      items: [
        { id: 'field', title: 'Field', status: 'ready', summary: 'Обёртка поля: label, hint, error, invalid, реальная форма.' },
        { id: 'input', title: 'Input', status: 'ready', summary: 'Текстовое поле: размеры, иконка, типы, состояния, autofill.' },
        { id: 'textarea', title: 'Textarea', status: 'ready', summary: 'Многострочное поле: размеры, авто-рост (JS-улучшение), состояния.' },
        { id: 'select', title: 'Select', status: 'ready', summary: 'Нативный select + кастомный список: combobox/listbox, клавиатура, поиск, портал, API.' },
        { id: 'checkbox', title: 'Checkbox', status: 'ready', summary: 'Чекбокс: checked, indeterminate, disabled, группа в fieldset.' },
        { id: 'radio', title: 'Radio', status: 'ready', summary: 'Радиокнопки: группа, нативные стрелки, disabled.' },
        { id: 'switch', title: 'Switch', status: 'ready', summary: 'Переключатель с жидким бегунком и растяжением при нажатии.' },
        { id: 'segmented', title: 'Segmented', status: 'ready', wave: 1, summary: 'Сегментный переключатель с жидким бегунком, клавиатурой, событиями и API.' },
        { id: 'slider', title: 'Slider', status: 'ready', wave: 4, summary: 'Ползунок значения и диапазона: drag, клавиатура, ARIA, события input/change.' },
        { id: 'stepper', title: 'Stepper', status: 'ready', wave: 4, summary: 'Числовое поле со счётчиком: −/+, ввод, границы, клавиатура, ARIA spinbutton.' },
        { id: 'file-upload', title: 'FileUpload', status: 'ready', wave: 4, summary: 'Dropzone: выбор и drag-and-drop, валидация, список файлов, удаление, API.' },
        { id: 'toggle', title: 'Toggle', status: 'ready', wave: 6, summary: 'Кнопка с двумя состояниями: aria-pressed, варианты default/outline/ghost, размеры, событие и API.' },
        { id: 'toggle-group', title: 'ToggleGroup', status: 'ready', wave: 6, summary: 'Группа двухсостоянийных кнопок: один или несколько выбранных, roving tabindex, стрелки, API.' },
        { id: 'combobox', title: 'Combobox', status: 'ready', wave: 6, summary: 'Поле с фильтруемым списком: strict/free, клавиатура, скрытый input для формы, setOptions/API.' },
        { id: 'calendar', title: 'Calendar', status: 'ready', wave: 6, summary: 'Календарь даты и диапазона: сетка role=grid, min/max, локаль, клавиатура, API.' },
        { id: 'date-picker', title: 'DatePicker', status: 'ready', wave: 6, summary: 'Поле даты/периода с портальным попапом Calendar: single/range, очистка, локализация, API.' },
        { id: 'input-otp', title: 'InputOTP', status: 'ready', wave: 6, summary: 'Поле одноразового кода с ячейками: numeric/text, вставка, autofill, события change/complete.' },
        { id: 'tag-input', title: 'TagInput', status: 'ready', wave: 8, summary: 'Поле тегов-чипов: Enter/запятая, Backspace, лимит, дубли, скрытый input для формы, API.' }
      ]
    },
    {
      id: 'navigation',
      title: 'Навигация',
      items: [
        { id: 'header', title: 'Header', status: 'ready', wave: 4, summary: 'Sticky-шапка: навигация, действия, мобильное меню с бургером, API.' },
        { id: 'tabs', title: 'Tabs', status: 'ready', wave: 4, summary: 'Вкладки: line и pill, жидкий бегунок, клавиатура ←/→/Home/End, события.' },
        { id: 'breadcrumbs', title: 'Breadcrumbs', status: 'ready', wave: 4, summary: 'Хлебные крошки: перенос, data-compact на мобильных, aria-current.' },
        { id: 'pagination', title: 'Pagination', status: 'ready', wave: 4, summary: 'Постраничная навигация: рендер кнопок, многоточия, компактный режим, API.' },
        { id: 'sidebar', title: 'Sidebar', status: 'ready', wave: 4, summary: 'Боковая панель приложения: группы, off-canvas на ≤900px, focus trap.' },
        { id: 'dropdown-menu', title: 'DropdownMenu', status: 'ready', wave: 4, summary: 'Меню действий: roving focus, клавиатура, typeahead, портал в body, события.' },
        { id: 'command-palette', title: 'CommandPalette', status: 'ready', wave: 4, summary: 'Командная палитра ⌘K: поиск, группы, клавиатура, focus trap, API команд.' },
        { id: 'footer', title: 'Footer', status: 'ready', wave: 4, summary: 'Подвал сайта: бренд, колонки ссылок, нижняя полоса, адаптив.' },
        { id: 'navigation-menu', title: 'NavigationMenu', status: 'ready', wave: 6, summary: 'Навигация сайта с выпадающими мега-панелями: hover/click, клавиатура, мобильный аккордеон.' },
        { id: 'menubar', title: 'Menubar', status: 'ready', wave: 6, summary: 'Панель меню приложения (Файл · Правка · Вид): roving focus, выпадающие меню, горячие клавиши.' },
        { id: 'tree-view', title: 'TreeView', status: 'ready', wave: 8, summary: 'Дерево файлов/навигации: roving tabindex, стрелки, Home/End, сворачивание, single/multiple, API.' }
      ]
    },
    {
      id: 'content',
      title: 'Контент',
      items: [
        { id: 'card', title: 'Card', status: 'ready', wave: 4, summary: 'Карточка-контейнер: solid, glass, градиентная рамка, медиа, интерактивность.' },
        { id: 'accordion', title: 'Accordion', status: 'ready', wave: 4, summary: 'Аккордеон: один/несколько разделов, клавиатура, плавное раскрытие, API.' },
        { id: 'table', title: 'Table', status: 'ready', wave: 4, summary: 'Таблица данных: scroll и stack (карточки на мобильном), числа, подпись.' },
        { id: 'stat', title: 'Stat', status: 'ready', wave: 4, summary: 'Карточка показателя: значение (Odometer), дельта, спарклайн, компактный размер.' },
        { id: 'steps', title: 'Steps', status: 'ready', wave: 4, summary: 'Шаги и таймлайн: состояния done/active/error, адаптив в вертикаль.' },
        { id: 'empty-state', title: 'EmptyState', status: 'ready', wave: 4, summary: 'Пустое состояние: иконка, заголовок, текст, действия, компактный размер.' },
        { id: 'collapsible', title: 'Collapsible', status: 'ready', wave: 6, summary: 'Одна раскрывающаяся секция: плавная высота, inert закрытой панели, plain-вариант, API.' },
        { id: 'aspect-ratio', title: 'AspectRatio', status: 'ready', wave: 6, summary: 'CSS-only контейнер с соотношением сторон через --ui-aspect: медиа и контент без сдвигов.' },
        { id: 'scroll-area', title: 'ScrollArea', status: 'ready', wave: 6, summary: 'CSS-only область прокрутки с кастомным скроллбаром: вертикаль, горизонталь, обе оси.' },
        { id: 'resizable', title: 'Resizable', status: 'ready', wave: 6, summary: 'Две панели с перетаскиваемым разделителем: pointer capture, клавиатура, ARIA separator.' },
        { id: 'data-table', title: 'DataTable', status: 'ready', wave: 7, summary: 'Таблица данных: сортировка, выбор строк, пагинация, загрузка и пустое состояние поверх реальной table.' },
        { id: 'chart', title: 'Chart', status: 'ready', wave: 7, summary: 'SVG-график area / bar / line: оси, сетка, легенда, тултип, клавиатура, скрытая таблица значений.' }
      ]
    },
    {
      id: 'ai',
      title: 'AI и чат',
      items: [
        { id: 'message', title: 'Message', status: 'ready', wave: 7, summary: 'Сообщение AI-чата: роли assistant/user/system, аватар, пузырь или plain, группы, стриминг.' },
        { id: 'message-scroller', title: 'MessageScroller', status: 'ready', wave: 7, summary: 'Лента сообщений: автопрокрутка к низу, кнопка «К новым сообщениям», live-лог, композиция AI-чата.' },
        { id: 'attachment', title: 'Attachment', status: 'ready', wave: 7, summary: 'Карточка вложения: ready / uploading / error, прогресс, компактный размер, удаление.' },
        { id: 'code-block', title: 'CodeBlock', status: 'ready', wave: 7, summary: 'Блок кода: шапка с языком и заголовком, нумерация строк, копирование с фолбэком, live-статус.' },
        { id: 'trace', title: 'Trace', status: 'ready', wave: 7, summary: 'Трейс шагов агента: статусы pending/running/done/error, инструменты, время, вложенные детали.' }
      ]
    },
    {
      id: 'overlays',
      title: 'Оверлеи и фидбек',
      items: [
        { id: 'modal', title: 'Modal', status: 'ready', wave: 4, summary: 'Модальное окно: focus trap, Escape, возврат фокуса, beforeclose, размеры, форма внутри.' },
        { id: 'drawer', title: 'Drawer', status: 'ready', wave: 4, summary: 'Выдвижная панель справа/слева/снизу: focus trap, Escape, свайп, декларативное открытие.' },
        { id: 'alert', title: 'Alert', status: 'ready', wave: 4, summary: 'Встроенное уведомление: 4 тона, действия, закрытие.' },
        { id: 'toast', title: 'Toast', status: 'ready', wave: 4, summary: 'Всплывающие уведомления: UIKit.toast.show, тоны, действия, стек, таймер с паузой.' },
        { id: 'confirm', title: 'Confirm', status: 'ready', wave: 4, summary: 'Диалог подтверждения: UIKit.confirm → Promise, декларативный триггер, danger-тон.' },
        { id: 'tooltip', title: 'Tooltip', status: 'ready', wave: 4, summary: 'Всплывающая подсказка: 4 стороны, задержка, фокус, Escape, автопереворот.' },
        { id: 'popover', title: 'Popover', status: 'ready', wave: 4, summary: 'Поповер с произвольным контентом: click-outside, Escape, позиционирование, фокус.' },
        { id: 'progress', title: 'Progress', status: 'ready', wave: 4, summary: 'Прогресс: полоса (в т.ч. indeterminate) и кольцо, API set().' },
        { id: 'context-menu', title: 'ContextMenu', status: 'ready', wave: 6, summary: 'Контекстное меню по правому клику и Shift+F10: портал в body, позиция у курсора, roving focus.' },
        { id: 'hover-card', title: 'HoverCard', status: 'ready', wave: 6, summary: 'Карточка-предпросмотр по наведению и фокусу: портал, задержки, «мост» до панели, клавиатура.' }
      ]
    },
    {
      id: 'effects',
      title: 'Эффекты',
      items: [
        { id: 'reveal', title: 'Reveal', status: 'ready', summary: 'Появление при скролле: translateY + blur + opacity, каскад, reduced-motion.' },
        { id: 'odometer', title: 'Odometer', status: 'ready', summary: 'Катушки цифр для цен и счётчиков: механический перенос, чёткие цифры без размытия, API set().' },
        { id: 'dot-field', title: 'DotField', status: 'ready', summary: 'Canvas-поле точек: купол, свечение карточек, подсветка курсора, зоны через API.' },
        { id: 'glow-chart', title: 'GlowChart', status: 'ready', summary: 'SVG-график: прорисовка, свечение, тултип, интерполяция данных, свой formatter.' },
        { id: 'gauge', title: 'Gauge', status: 'ready', summary: 'Кольцевой слайдер: drag, клавиатура, ARIA slider, событие ui:gauge:change.' },
        { id: 'globe', title: 'Globe', status: 'ready', summary: 'Точечный глобус на canvas: инерция, тема/акцент, пауза вне экрана.' },
        { id: 'liquid-glass', title: 'LiquidGlass', status: 'ready', summary: 'WebGL2-шейдер жидкого стекла из Liquid Button + CSS-фолбэк.' }
      ]
    },
    {
      id: 'blocks',
      title: 'Блоки',
      items: [
        { id: 'prompt-bar', title: 'PromptBar + PlanCard', status: 'ready', summary: 'AI-промпт-бар: LiquidGlass, ввод, симуляция записи, состояния, PlanCard, события.' },
        { id: 'dashboard', title: 'Dashboard', status: 'ready', summary: 'Порт Halo: график, глобус, стейкинг, пулы, маршрут; API, события, адаптив.' },
        { id: 'pricing', title: 'Pricing', status: 'ready', summary: 'Тарифы: план-данные, Segmented, Odometer, Reveal, DotField, выбор тарифа.' }
      ]
    }
  ]
};
