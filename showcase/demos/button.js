/* showcase · демо «Button» — эталонный компонент */
UIKIT_DEMOS['button'] = function (root) {
  var esc = SC.esc;
  var icoArrow = SC.icon('arrow-right');
  var icoPlus = SC.icon('plus');

  var variants = [
    '<button type="button" class="ui-btn" data-variant="primary">Подключить</button>',
    '<button type="button" class="ui-btn" data-variant="secondary">Подробнее</button>',
    '<button type="button" class="ui-btn" data-variant="ghost">Отмена</button>',
    '<button type="button" class="ui-btn" data-variant="glass">Настроить</button>',
    '<button type="button" class="ui-btn" data-variant="danger">Удалить</button>',
    '<button type="button" class="ui-btn" data-variant="link">Что входит?</button>'
  ].join('\n');

  var sizes = [
    '<button type="button" class="ui-btn" data-size="sm">Малый</button>',
    '<button type="button" class="ui-btn">Средний</button>',
    '<button type="button" class="ui-btn" data-size="lg">Большой</button>',
    '<button type="button" class="ui-btn" data-variant="primary">Оплатить ' + icoArrow + '</button>',
    '<button type="button" class="ui-btn" data-variant="secondary">' + icoPlus + ' Добавить</button>',
    '<a class="ui-btn" data-variant="secondary" href="#/button">Ссылка-кнопка</a>'
  ].join('\n');

  var states = [
    '<button type="button" class="ui-btn" data-variant="primary" data-state="loading" aria-busy="true">Сохраняем</button>',
    '<button type="button" class="ui-btn" data-variant="secondary" data-state="loading" aria-busy="true">Загрузка</button>',
    '<button type="button" class="ui-btn" data-variant="primary" disabled>Недоступно</button>',
    '<button type="button" class="ui-btn" data-variant="secondary" aria-disabled="true">Заблокировано</button>'
  ].join('\n');

  var block =
    '<div class="sc-stack" style="max-width:340px">' +
      '<button type="button" class="ui-btn" data-variant="primary" data-block>Войти в аккаунт</button>' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-block>Создать аккаунт</button>' +
    '</div>';

  var panel =
    '<div class="sc-panel" style="max-width:440px">' +
      '<span class="ui-badge" data-variant="accent" style="align-self:flex-start"><i class="ui-badge__dot" aria-hidden="true"></i>Тариф «Про»</span>' +
      '<h3 class="sc-panel__title">Годовой доступ к Halo</h3>' +
      '<p>Неограниченные отчёты, 4K-экспорт и приоритетная поддержка. Оплата раз в год — экономия 20%.</p>' +
      '<div class="sc-actions">' +
        '<button type="button" class="ui-btn" data-variant="primary">Оплатить 374 $</button>' +
        '<button type="button" class="ui-btn" data-variant="ghost">Позже</button>' +
      '</div>' +
    '</div>';

  root.innerHTML =
    SC.section('Варианты',
      'Шесть вариантов на все случаи: <code>primary</code> — главное действие на экране (один-два), <code>secondary</code> — обычное, <code>ghost</code> — второстепенное, <code>glass</code> — поверх изображений и фона, <code>danger</code> — необратимое, <code>link</code> — текстовая кнопка. Без <code>data-variant</code> — <code>secondary</code>.',
      SC.example(variants, variants, { dots: true })) +

    SC.section('Размеры, иконки, ссылки',
      'Три размера — <code>sm</code> 36px, <code>md</code> 44px (по умолчанию), <code>lg</code> 52px. Иконка — обычный <code>&lt;svg class="ui-icon"&gt;</code> с <code>currentColor</code>. На ссылке <code>&lt;a&gt;</code> компонент работает так же.',
      SC.example(sizes, sizes, { dots: true })) +

    SC.section('Состояния и загрузка',
      '<code>data-state="loading"</code> показывает спиннер вместо подписи и блокирует повторный клик (добавьте <code>aria-busy="true"</code>). <code>disabled</code> — нативная недоступность, <code>aria-disabled="true"</code> — для случая, когда кнопка должна оставаться в фокусе.',
      SC.example(states, states)) +

    SC.section('На всю ширину',
      '<code>data-block</code> растягивает кнопку на 100% контейнера — удобно в формах и мобильных сценариях.',
      SC.example(block, block)) +

    SC.section('В реальном интерфейсе',
      'Типовая карточка оплаты: один primary, один ghost и бейдж тарифа. Все элементы — из кита, ничего своего.',
      SC.example(panel, panel)) +

    SC.section('Как это работает',
      '<p class="sc-note">Hover поднимает кнопку на 1px и усиливает тень, нажатие — <code>translateY(1px) scale(.985)</code> за 100ms. У <code>primary</code> и <code>glass</code> на hover проходит короткий блик (как у CTA в Lumora). При <code>prefers-reduced-motion</code> подъём, блик и вращение спиннера отключаются, состояния меняются мгновенно. Внешних <code>margin</code> нет — расстановка через <code>gap</code> или утилиты.</p>',
      SC.example('', '<link rel="stylesheet" href="dist/ui-kit.css">\n\n<button class="ui-btn" data-variant="primary">Главное действие</button>\n<button class="ui-btn" data-variant="secondary" data-size="sm">Малое действие</button>\n<button class="ui-btn" data-variant="primary" data-state="loading" aria-busy="true">Сохраняем</button>'));
};
