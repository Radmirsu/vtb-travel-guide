import { copy } from './localization.js';
import { branch, cities, phones, phrases, resources } from './content.js';
import { cityData, verifiedOn } from './city-data.js';
import { buildPlan } from './trip.js';
import { makeLink, parseLocation } from './navigation.js';

export const memoKinds = ['exchange', 'airport', 'plan', 'problem', 'departure'];
export function buildMemo(kind, state, returnUrl) {
  const w = copy.zh;
  const local = cityData[state.city];
  const titles = { exchange: '人民币现金换卢布', airport: '抵达机场后的首次付款', plan: '我的旅行付款计划', problem: '付款遇到问题', departure: '离境前的余额与退款' };
  const problem = w.problems[state.activeCase] ?? w.problems.unknown;
  const departure = w.departureCases[state.activeCase];
  const plan = buildPlan(w, state.stage, state.funds, state.cardStatus);
  const city = cities[state.city];
  const bankContacts = [
    { label: '俄罗斯境内 VTB', text: phones.vtbRussia.display, url: 'tel:' + phones.vtbRussia.dial },
    { label: '境外拨打 VTB', text: phones.vtbAbroad.display, url: 'tel:' + phones.vtbAbroad.dial },
  ];
  const cases = {
    exchange: {
      actions: w.exchangeSteps,
      backup: w.reserveOffice,
      phraseKeys: ['exchange', 'documents'],
      contacts: bankContacts,
      sources: [{ label: 'VTB 网点', url: local.branchKey ? resources[local.branchKey] : resources.offices }],
    },
    airport: {
      actions: local.airportInfoKey
        ? [w.airportFirst, w.airportTrain, w.airportConfirm]
        : [w.generalAirport],
      backup: local.airportInfoKey ? w.airportLate : w.generalLate,
      phraseKeys: [local.airportInfoKey ? 'airportFunds' : 'transport', 'host'],
      contacts: local.airportPhoneKey
        ? [{ label: '机场问讯台', text: phones[local.airportPhoneKey].display, url: 'tel:' + phones[local.airportPhoneKey].dial },
          { label: '铁路运营方', text: phones.trainOperator.display, url: 'tel:' + phones.trainOperator.dial }]
        : bankContacts,
      sources: local.transport.map(key => ({ label: w.dailyLinks[key], url: resources[key] })).slice(0, 2),
    },
    plan: {
      actions: [plan.timing, '首选步骤：' + plan.primary, '备用步骤：' + plan.backup, ...plan.confirmation],
      backup: '在确认付款方式后，再购买车票或预订接送。把这份提示卡保存到手机。',
      phraseKeys: ['transport'],
      contacts: bankContacts,
      sources: [{ label: 'VTB 网点地图', url: resources.offices }],
    },
    problem: {
      subtitle: problem.title,
      actions: [problem.first, ...problem.steps.slice(0, state.activeCase === 'unknown' || !w.problems[state.activeCase] ? -1 : undefined)],
      backup: (state.activeCase === 'declined' ? '如无法确认是否扣款，请先让商家和发卡银行核实，再决定是否重新付款。' : '') + '仅涉及 VTB 发行的卡或 VTB 服务时，请使用以下银行联系方式。其他银行卡请联系发卡银行。',
      phraseKeys: [problem.phrase],
      contacts: bankContacts,
      sources: [{ label: 'VTB 联系方式', url: resources.support }],
    },
    departure: {
      subtitle: departure?.title,
      actions: departure ? [departure.first, ...departure.steps]
        : [w.departureCases.cash.first, ...w.departureCases.cash.steps, w.departureCases.card.first, ...w.departureCases.card.steps],
      backup: '现钞兑换请提前确认库存和柜台条件。银行卡退款请向商家和发卡银行查询进度。',
      phraseKeys: departure ? [departure.phrase] : ['reverse', 'refund'],
      contacts: bankContacts,
      sources: [{ label: 'VTB 人民币兑换', url: resources.exchange }],
    },
  };
  const content = cases[kind];
  if (!content) throw new Error('Unsupported memo kind');
  const keys = state.phraseKey ? [state.phraseKey] : content.phraseKeys;
  const incoming = parseLocation(returnUrl);
  const paths = { plan: 'prepare', exchange: 'exchange', airport: 'airport', problem: 'problem', departure: 'departure' };
  const caseKey = kind === 'problem' ? (Object.hasOwn(w.problems, state.activeCase) ? state.activeCase : 'unknown') : kind === 'departure' && departure ? state.activeCase : undefined;
  returnUrl = new URL(makeLink(paths[kind], { city: state.city, lang: 'zh', partner: incoming.partner, source: incoming.source }, { case: caseKey, view: kind === 'airport' && incoming.view === 'late' ? 'late' : undefined }), returnUrl).href;
  return {
    kind, product: w.product, title: titles[kind], city: city.zh + ' / ' + city.ru,
    subtitle: content.subtitle,
    actions: content.actions,
    address: (kind === 'exchange' || kind === 'plan') && local.branchKey ? branch.address : undefined,
    addressNote: (kind === 'exchange' || kind === 'plan') && local.branchKey ? w.branchStatus : undefined,
    phrases: keys.map(key => phrases[key]),
    backup: content.backup, contacts: content.contacts, sources: content.sources,
    checked: verifiedOn, returnUrl, footer: '教学演示项目 · 柜台条件与现钞请在到店前确认',
    selection: kind === 'plan' ? [w.stages[state.stage], ...state.funds.map(key => w.funds[key]), state.funds.includes('card') ? w.cardStatuses[state.cardStatus] : ''].filter(Boolean).join(' · ') : undefined,
  };
}
