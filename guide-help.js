const trigger = document.querySelector('#guide-help-trigger');
const triggerText = trigger.querySelector('span');
const dialog = document.querySelector('#guide-help');
const title = dialog.querySelector('#guide-help-title');
const intro = dialog.querySelector('#guide-help-intro');
const close = dialog.querySelector('[data-close-help]');
const topics = dialog.querySelector('#guide-help-topics');
const prototypeLabel = dialog.querySelector('#guide-help-project');

const labels = {
  ru: {
    button: 'Чем помочь?',
    title: 'Привет, я дракончик!',
    intro: 'Подскажу, что делать в вашей ситуации.',
    airport: 'Я в аэропорту с юанями',
    plan: 'Составить план оплаты',
    game: 'Сыграть в «Первую поездку»',
    project: 'Помощник учебного гида',
  },
  zh: {
    button: '需要帮助吗？',
    title: '你好，我是小龙向导！',
    intro: '选一个情境，我带你找到对应的指南。',
    airport: '我在机场，只有人民币',
    plan: '制定付款计划',
    game: '体验「第一次出行」',
    project: '教学指南助手',
  },
};

export function updateGuideHelp(language, words, link) {
  const label = labels[language];
  triggerText.textContent = label.button;
  title.textContent = label.title;
  intro.textContent = label.intro;
  prototypeLabel.textContent = label.project;
  close.setAttribute('aria-label', words.close);
  topics.setAttribute('aria-label', label.button);

  const destinations = [
    [label.airport, link('airport')],
    [words.actions.exchange[0], link('exchange')],
    [words.actions.problem[0], link('problem')],
    [label.plan, link('prepare')],
    [label.game, link('prepare', { view: 'train' })],
  ];
  topics.innerHTML = destinations.map(([name, href]) =>
    `<a href="${href}">${name}</a>`).join('');
  trigger.hidden = false;
}

trigger.addEventListener('click', () => {
  dialog.showModal();
  trigger.setAttribute('aria-expanded', 'true');
});

dialog.addEventListener('close', () => {
  trigger.setAttribute('aria-expanded', 'false');
});

topics.addEventListener('click', event => {
  if (event.target.closest('a')) dialog.close();
});
