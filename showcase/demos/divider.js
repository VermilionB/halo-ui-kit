/* showcase · демо «Divider» */
UIKIT_DEMOS['divider'] = function (root) {
  var basic =
    '<div class="sc-stack" style="max-width:480px">' +
      '<p class="ui-text-body-sm ui-text-muted">Доходность портфеля за 30 дней</p>' +
      '<hr class="ui-divider">' +
      '<p class="ui-text-body-sm ui-text-muted">Комиссия сервиса</p>' +
    '</div>';

  var labeled =
    '<div class="sc-stack" style="max-width:360px">' +
      '<button type="button" class="ui-btn" data-variant="secondary" data-block>Войти по паролю</button>' +
      '<div class="ui-divider ui-divider--label" role="separator"><span>или</span></div>' +
      '<button type="button" class="ui-btn" data-variant="ghost" data-block>Продолжить с кошельком</button>' +
    '</div>';

  var vertical =
    '<div style="display:flex;align-items:center;gap:14px;height:36px;font-size:13.5px" class="ui-text-muted">' +
      '<span>Ассистент</span>' +
      '<span class="ui-divider ui-divider--vertical" role="separator" aria-orientation="vertical"></span>' +
      '<span>Портфель</span>' +
      '<span class="ui-divider ui-divider--vertical" role="separator" aria-orientation="vertical"></span>' +
      '<span>Тарифы</span>' +
    '</div>';

  root.innerHTML =
    SC.section('Горизонтальный', 'Это настоящий <code>&lt;hr class="ui-divider"&gt;</code> — семантика разделителя и никаких отступов; интервалы задаёт контейнер (<code>gap</code>).',
      SC.example(basic, basic)) +

    SC.section('С подписью', '<code>.ui-divider--label</code> с <code>role="separator"</code> — линии по краям рисуются псевдоэлементами.',
      SC.example(labeled, labeled)) +

    SC.section('Вертикальный', 'В flex-строке: <code>.ui-divider--vertical</code> тянется по высоте соседей (высота — от контейнера).',
      SC.example(vertical, vertical)) +

    SC.section('Разметка', '',
      SC.example('', '<hr class="ui-divider">\n\n<div class="ui-divider ui-divider--label" role="separator"><span>или</span></div>\n\n<div class="ui-divider ui-divider--vertical" role="separator" aria-orientation="vertical"></div>'));
};
