import {icon,clouds} from './visuals.js';
import { branch, cities, phones, phrases, resources } from './content.js';
import { buildPlan, fundKeys, taskKeys } from './trip.js';
import { copy } from './localization.js';
import { cityData, verifiedOn } from './city-data.js';
import { parseLocation, makeLink } from './navigation.js';
import { buildMemo } from './memo-model.js';
import { updateGuideHelp } from './guide-help.js';
import { restoreJourney, journeyState } from './progress-state.js';
import { createReferralStore } from './referral-store.js';
import { referralCopy } from './referral-content.js';
import { cardMarkup, referralModel } from './referral-view.js';

const main = document.querySelector('#main');
const brand = document.querySelector('#brand');
const language = document.querySelector('#language');
const footer = document.querySelector('#footer');
const notice = document.querySelector('#notice');
const phraseDialog = document.querySelector('#phrase-dialog');
const memoDialog = document.querySelector('#memo-dialog');
const scenarios = ['exchange', 'problem', 'prepare', 'departure'];
const symbols = Object.fromEntries(scenarios.map(key=>[key,icon(key)]));
const referralStore = createReferralStore({ getItem: key => localStorage.getItem(key), setItem: (key,value) => localStorage.setItem(key,value) });
const referralDialog = document.querySelector('#referral-dialog');
let firstLocation = true;
let latestIncoming = {};
const rw = () => referralCopy[lang];
const storageKey = 'vtb-travel-guide-preferences-v2';

function loadPreferences() {
  try { return JSON.parse(localStorage.getItem(storageKey)) ?? {}; }
  catch { return {}; }
}

const stored = loadPreferences();
let lang = stored.lang === 'ru' ? 'ru' : 'zh';
let stage = ['arrival', 'airport'].includes(stored.stage) ? stored.stage : 'before';
let cardStatus = ['confirmed', 'unavailable'].includes(stored.cardStatus) ? stored.cardStatus : 'unchecked';
let funds = fundKeys.filter(key => Array.isArray(stored.funds) && stored.funds.includes(key));
let tasksByPlan = stored.tasksByPlan && typeof stored.tasksByPlan === 'object' ? stored.tasksByPlan : {};
const quizCount = copy.ru.training.length;
const restoredJourney = restoreJourney(stored.journey, copy.ru.training);
let quizIndex = restoredJourney.index;
let answers = restoredJourney.answers;
let selectedCity = Object.hasOwn(cities, stored.city) ? stored.city : 'vladivostok';
let partner;
let partnerSource;
let route = 'home';
let activeCase;
let view;
let phraseKey;
let noticeTimeout;
const t = () => copy[lang];
const htmlLang = code => code === 'zh' ? 'zh-Hans' : 'ru';

function savePreferences() {
  try { localStorage.setItem(storageKey, JSON.stringify({ lang, city: selectedCity, stage, cardStatus, funds, tasksByPlan, journey: { index: quizIndex, answers } })); }
  catch { /* The current session works when browser storage is unavailable. */ }
}

function readLocation() {
  const incoming = parseLocation(location.href);
  route = incoming.route;
  if (Object.hasOwn(cities, incoming.city)) selectedCity = incoming.city;
  if (incoming.lang) lang = incoming.lang;
  if (firstLocation || incoming.partner !== partner || incoming.source !== partnerSource) latestIncoming = incoming;
  const trip = referralStore.init(incoming);
  if (incoming.partner && (firstLocation || incoming.partner !== partner || incoming.source !== partnerSource)) referralStore.track('partner_link_opened',incoming);
  partner = trip.attribution.partnerId ?? undefined;
  partnerSource = ['hotel','operator'].includes(trip.attribution.channel) ? trip.attribution.channel : undefined;
  if (route === 'exchange') referralStore.track('exchange_opened',{city:selectedCity});
  if (route === 'referral' && trip.referral) referralStore.track('card_opened',{city:trip.referral.city});
  firstLocation = false;
  const choices = route === 'problem' ? t().problems : route === 'departure' ? t().departureCases : {};
  activeCase = Object.hasOwn(choices, incoming.activeCase) ? incoming.activeCase : undefined;
  const views = { prepare: ['train', 'airport', 'checklist'], airport: ['late'] };
  view = views[route]?.includes(incoming.view) ? incoming.view : undefined;
  savePreferences();
}

function link(path, extra = {}) {
  return makeLink(path, { city: selectedCity, lang, partner, source: partnerSource }, extra);
}

function currentExtra() {
  return { case: activeCase, view };
}

function memoState() {
  return { city: selectedCity, stage, funds, cardStatus, activeCase };
}

function memoUrl(kind) {
  const paths = { plan: 'prepare', exchange: 'exchange', airport: 'airport', problem: 'problem', departure: 'departure' };
  const path = paths[kind];
  const hash = makeLink(path, { city: selectedCity, lang: 'zh', partner, source: partnerSource },
    kind === 'problem' || kind === 'departure' ? { case: activeCase } : {});
  return new URL(hash, location.origin + location.pathname).href;
}

function external(key, label) {
  return `<a class="control" href="${resources[key]}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}

function phone(key, label) {
  const { dial, display } = phones[key];
  return `<a class="control" href="tel:${dial}">${label} · ${display}</a>`;
}

function button(action, label, { primary = false, value } = {}) {
  const dataValue = value === undefined ? '' : ` data-value="${value}"`;
  return `<button class="control${primary ? ' primary' : ''}" type="button" data-action="${action}"${dataValue}>${label}</button>`;
}

function phraseButton(key, primary = false) {
  return button('phrase', t().showPhrase, { value: key, primary });
}

function ordered(items) {
  return '<ol>' + items.map(item => '<li>' + item + '</li>').join('') + '</ol>';
}

function panel(title, content, className = '', id = '') {
  return `<section class="panel ${className}"${id ? ` id="${id}"` : ''}><h2 tabindex="-1">${title}</h2>${content}</section>`;
}

function home() {
  const cards = scenarios.map(key => {
    const [label, subtitle] = t().actions[key];
    return `<a class="action${key === 'exchange' ? ' primary' : ''}" href="${link(key)}">
      <span class="symbol" aria-hidden="true">${symbols[key]}</span>
      <span><strong>${label}</strong><small>${subtitle}</small></span>
</a>`;
  });
  return `<section class="hero campaign-hero"><div class="hero-visual" aria-hidden="true"><picture><source media="(max-width: 690px)" srcset="./assets/art/travel-hero-small.webp"><img src="./assets/art/travel-hero.webp" width="1536" height="1024" alt="" fetchpriority="high"></picture></div>
    <div class="hero-copy"><p class="hero-eyebrow">${t().product}</p><h1 tabindex="-1">${t().heading}</h1><p>${t().intro}</p><div class="hero-actions"><a class="control primary" href="${link('exchange')}">${t().actions.exchange[0]}</a><a class="control hero-secondary" href="${link('prepare')}">${t().actions.prepare[0]}</a></div></div>${clouds}</section>
    <div class="home-tools">${cityPicker()}<a class="airport-entry" href="${link('airport')}"><span class="symbol" aria-hidden="true">${icon('airport')}</span><span><strong>${t().airportTitle}</strong><small>${cities[selectedCity][lang]}</small></span></a></div>
    <section class="home-navigation" aria-labelledby="actions-title"><h2 class="section-title" id="actions-title">${t().actionsTitle}</h2><div class="action-grid">${cards.join('')}</div></section>`;
}

function cityPicker() {
  const options = Object.entries(cities).map(([key, name]) =>
    `<option value="${key}"${key === selectedCity ? ' selected' : ''}>${name[lang]}</option>`);
  return `<label class="city">${t().city}<select id="city">${options.join('')}</select></label>`;
}

function bankPhones(words = t()) {
  return `<div class="controls">${phone('vtbRussia', words.phoneRussia)}${phone('vtbAbroad', words.phoneAbroad)}</div>
    <p class="muted small">${words.phoneNote}</p>`;
}

function branchDetails(words, code) {
  return `<p class="branch-address" lang="ru">${branch.address}</p>
    <p class="muted small">${words.addressChecked} · ${branch.checked[code]}</p><p class="status">${words.branchStatus}</p>`;
}

function exchange() {
  const officeLinks = external('offices', t().officialOffices) + external('exchange', t().officialExchange);
  const location = selectedCity === 'vladivostok'
    ? panel(branch.name[lang], branchDetails(t(), lang)
      + `<div class="controls">${phraseButton('exchange', true)}${button('copy', t().copyAddress)}
      ${button('phrase', t().addressShow, { value: 'address' })}${external('branch', t().office)}</div>${referralEntry()}`, '', 'office')
    : `<p class="status">${t().otherCity}</p>${referralEntry()}`;
  return cityPicker() + panel(t().exchangeStepsTitle, ordered(t().exchangeSteps)) + location
    + panel(t().contactTitle, `<p>${t().branchQuestion}</p>${bankPhones()}${ordered(t().exchangeChecks)}<p>${t().bankDocNote}</p>
    <div class="controls">${['documents', 'hours'].map(key => button('phrase', t().phraseLabels[key], { value: key })).join('')}</div>
    <div class="controls">${selectedCity === 'vladivostok' ? '' : phraseButton('exchange', true)}${officeLinks}
    ${memoButtons('exchange')}</div>`)
    + (selectedCity === 'vladivostok' ? panel(t().reserveOfficePhrase,
      `<p>${t().reserveOffice}</p><div class="controls">
      ${button('phrase', t().showPhrase, { value: 'alternateBranch' })}${phone('vtbRussia', t().phoneRussia)}
      <a class="control" href="${link('airport')}">${t().airportTitle}</a></div>`) : '') + sourceNotes();
}

function sourceNotes() {
  const local = cityData[selectedCity];
  const labels = {
    branch: t().office, support: t().officialSupport, exchange: t().officialExchange,
    offices: t().officialOffices, airportInfo: t().airportInfoSource,
    train: t().dailyLinks.train, bus: t().dailyLinks.bus,
  };
  return `<details class="sources"><summary>${t().sourcesTitle}</summary><p>${t().checkedLabel}</p>
    <div class="controls">${local.sourceKeys.map(key => external(key, labels[key])).join('')}</div></details>`;
}

function airport() {
  const local = cityData[selectedCity];
  const host = panel(t().hostTitle, `<p>${t().hostText}</p><div class="controls">
    ${button('phrase', t().hostPhrase, { value: 'host' })}</div>`);
  if (!local.airportInfoKey) {
    return cityPicker() + panel(t().citySources, `<p>${t().moscowData}</p>`)
      + panel(t().airportFirstTitle, `<p>${t().generalAirport}</p>${phraseButton('transport', true)}`, 'tint')
      + panel(t().airportLateTitle, `<p>${t().generalLate}</p>`, '', 'late-arrival')
      + host + `<div class="controls">${memoButtons('airport')}</div>` + sourceNotes();
  }
  const trainLinks = external('train', t().dailyLinks.train) + phone('trainOperator', t().airportTrainPhone);
  return cityPicker() + panel(t().airportFirstTitle, `<p class="first-step">${t().airportFirst}</p>
    <div class="controls">${phraseButton('airportFunds', true)}${phone(local.airportPhoneKey, t().airportInfo)}
    ${external(local.airportInfoKey, t().airportInfoSource)}
    <a class="control" href="${link('airport', { view: 'late' })}">${t().airportLateLink}</a></div>`, 'tint')
    + panel(t().airportTrainTitle, `<p>${t().airportTrain}</p><p class="status">${t().airportConfirm}</p><div class="controls">${trainLinks}</div>`)
    + panel(t().airportLateTitle, `<p>${t().airportLate}</p><div class="controls">${external('train', t().dailyLinks.train)}
    ${external('bus', t().dailyLinks.bus)}${phone(local.airportPhoneKey, t().airportInfo)}</div>`, '', 'late-arrival')
    + host + panel(t().airportMemoTitle, `<p>${t().airportMemoNote}</p><div class="controls">${memoButtons('airport')}
    <a class="control" href="${link('exchange')}">${t().actions.exchange[0]}</a></div>`) + sourceNotes();
}

function casePicker(cases) {
  const choices = Object.entries(cases).map(([key, item]) =>
    `<a href="${link(route, { case: key })}"${activeCase === key ? ' aria-current="true"' : ''}>${item.title}</a>`);
  return `<nav class="choice-grid" aria-label="${t().actions[route][0]}">${choices.join('')}</nav>`;
}

function casePanel(item, extra = '') {
  return panel(t().next,
    `<p class="first-step">${item.first}</p>${item.recipient ? `<p class="muted">${item.recipient}</p>` : ''}
    <div class="controls first-controls">${phraseButton(item.phrase, true)}</div>${ordered(item.steps)}${extra}`,
    'tint', 'case-result');
}

function paymentProblem() {
  const cases = t().problems;
  if (!activeCase) return casePicker(cases) + `<div class="controls memo-actions">${memoButtons(route)}</div>`;
  const followUp = activeCase === 'declined' ? `<a class="control" href="${link('problem', { case: 'charged' })}">${cases.charged.title}</a>`
    : activeCase === 'noFunds' ? `<a class="control" href="${link('exchange')}">${t().actions.exchange[0]}</a>` : '';
  return casePicker(cases) + casePanel(cases[activeCase],
    `<p>${t().vtbProblem}</p><div class="controls">${external('disputes', t().officialDisputes)}${followUp}
    ${activeCase === 'declined' ? `<a class="control" href="${link('problem', { case: 'unknown' })}">${t().unknownTitle}</a>` : ''}
    ${memoButtons('problem')}</div>`);
}

function departure() {
  const cases = t().departureCases;
  if (!activeCase) return casePicker(cases) + `<div class="controls memo-actions">${memoButtons(route)}</div>`;
  const followUp = activeCase === 'cash'
    ? bankPhones() + `<div class="controls">${external('exchange', t().officialExchange)}${external('offices', t().officialOffices)}</div>`
    : `<div class="controls">${external('refund', t().dailyLinks.refund)}</div>`;
  return casePicker(cases) + casePanel(cases[activeCase], followUp + `<div class="controls">${memoButtons('departure')}</div>`);
}

function planScope() {
  return [selectedCity, stage, funds.includes('card') ? cardStatus : '', ...fundKeys.filter(key => funds.includes(key))].join('-');
}

function currentTasks() {
  const value = tasksByPlan[planScope()];
  return Array.isArray(value) ? taskKeys.filter(key => value.includes(key)) : [];
}

function progressMeter(label, done, total) {
  return `<div class="meter"><strong class="meter-label">${label}</strong><progress aria-label="${label}" value="${done}" max="${total}"></progress></div>`;
}

function planText(words, code) {
  const plan = buildPlan(words, stage, funds, cardStatus);
  return `<p class="muted">${cities[selectedCity][code]} · ${words.stages[stage]}</p><p>${plan.timing}</p>
    <dl class="plan-facts"><div><dt>${words.primary}</dt><dd>${plan.primary}</dd></div>
    <div><dt>${words.backup}</dt><dd>${plan.backup}</dd></div></dl>
    <h3>${words.confirm}</h3>${ordered(plan.confirmation)}`;
}

function planner() {
  const stages = Object.entries(t().stages).map(([key, label]) =>
    `<option value="${key}"${key === stage ? ' selected' : ''}>${label}</option>`);
  const options = fundKeys.map(key =>
    `<label class="option"><input type="checkbox" data-fund="${key}"${funds.includes(key) ? ' checked' : ''}>${t().funds[key]}</label>`);
  const form = `<div class="plan-selects">${cityPicker()}<label class="city">${t().stage}<select id="stage">${stages.join('')}</select></label></div>
    <fieldset class="funds"><legend>${t().holdings}</legend><div class="option-row">${options.join('')}</div></fieldset>
    ${funds.includes('card') ? `<label class="city card-status">${t().cardStatus}<select id="card-status">${Object.entries(t().cardStatuses).map(([key, text]) => `<option value="${key}"${key === cardStatus ? ' selected' : ''}>${text}</option>`).join('')}</select></label>` : ''}`;
  const exchangeLink = `<a class="control" href="${link('exchange')}">${t().actions.exchange[0]}</a>`;
  return panel(t().planner, form) + panel(t().planFor, planText(t(), lang)
    + `<div class="controls">${memoButtons('plan')}
    ${funds.includes('yuan') ? exchangeLink : ''}<a class="control" href="${link('prepare', { view: 'train' })}">${t().trainerLink}</a></div>${funds.includes('yuan') ? referralEntry() : ''}`, 'tint', 'plan');
}

function nextTask(checked) {
  const key = taskKeys.find(task => !checked.includes(task));
  if (!key) return `<p class="status">${t().allTasks}</p>`;
  const task = t().nextTasks[key];
  const target = selectedCity === 'vladivostok'
    ? link('airport', key === 'reserve' ? { view: 'late' } : {})
    : link('prepare', { view: 'airport' });
  const action = key === 'memo' ? button('save', t().saveNextMemo, { value: 'plan', primary: true })
    : `<a class="control" href="${target}">${task.link}</a>`;
  return `<div class="task-next" aria-label="${t().checklistIdLabel}"><p><strong>${task.text}</strong></p>${action}</div>`;
}

function checklist() {
  const checked = currentTasks();
  const items = taskKeys.map(key =>
    `<label class="option"><input type="checkbox" data-task="${key}"${checked.includes(key) ? ' checked' : ''}>${t().tasks[key]}</label>`);
  return panel(t().checklist, `<p>${t().checklistIntro}</p>${progressMeter(t().progress(checked.length, taskKeys.length), checked.length, taskKeys.length)}
    ${nextTask(checked)}<div class="option-stack">${items.join('')}</div><p class="progress-note">${t().checklistNote}</p>`, 'checklist-panel', 'checklist');
}

function dailyCards() {
  const { daily, dailyLinks } = t();
  const isVladivostok = selectedCity === 'vladivostok';
  const transport = isVladivostok ? external('train', dailyLinks.train) + external('bus', dailyLinks.bus)
    + external('trainOperator', dailyLinks.trainOperator) + phone('bus', t().busPhone) : '';
  return `<section class="daily"><h2 class="section-title">${t().dailyTitle}</h2>
    ${panel(isVladivostok ? daily.airport.title : cities[selectedCity][lang],
      `<p>${isVladivostok ? daily.airport.text : t().moscowAirport}</p><div class="controls">${phraseButton('transport')}${transport}
      ${isVladivostok ? `<a class="control" href="${link('airport')}">${t().airportTitle}</a>` : ''}</div>`, '', 'airport')}
    ${panel(daily.shop.title, `<p>${daily.shop.text}</p><div class="controls">${phraseButton('pay')}${external('unionpay', dailyLinks.unionpay)}</div>`)}
    ${panel(daily.refund.title, `<p>${daily.refund.text}</p><div class="controls"><a class="control" href="${link('departure', { case: 'card' })}">${t().departureCases.card.title}</a></div>`)}</section>`;
}

function training() {
  const stages = t().training;
  const sourceItem = stages[quizIndex];
  const item = { ...sourceItem, question: sourceItem.question.replace('во Владивосток', 'в выбранный город').replace('符拉迪沃斯托克', '所选城市') };
  const answer = answers[quizIndex];
  const progress = journeyState(stages, answers, quizIndex);
  const passed = progress.currentPassed;
  const done = progress.done;
  const stopLabels = { done: t().stepDone, current: t().stepCurrent, ahead: t().stepAhead };
  const stops = stages.map((step, index) => `<li data-state="${progress.states[index]}"${index === quizIndex ? ' aria-current="step"' : ''}>
    <span class="stop-symbol" aria-hidden="true">${progress.states[index] === 'done' ? '✓' : index + 1}</span>
    <span class="stop-title">${step.title}</span><small>${stopLabels[progress.states[index]]}</small></li>`).join('');
  const options = item.options.map((option, index) =>
    `<button type="button" class="quiz-answer" data-action="answer" data-value="${index}" aria-pressed="${answer === index}"${answer === null ? '' : ' disabled'}>${option.label}</button>`);
  const feedback = answer === null ? '' : `<div class="quiz-feedback" data-result="${passed ? 'passed' : 'retry'}" id="quiz-feedback" tabindex="-1">
    <strong>${passed ? t().correct : t().incorrect}</strong><p>${item.options[answer].outcome}</p>
    <div class="controls">${button('retry', passed ? t().repeatStage : t().retry, { primary: !passed })}
    <a class="control" href="${link(item.target, item.query)}">${t().instruction}</a></div></div>`;
  const controls = (quizIndex > 0 ? button('quiz-page', t().previousQuiz, { value: quizIndex - 1 }) : '')
    + (quizIndex < quizCount - 1 && passed ? button('quiz-page', t().nextQuiz, { value: quizIndex + 1, primary: true }) : '');
  const completion = progress.finished ? `<section class="journey-complete" aria-labelledby="journey-complete">
    <h3 id="journey-complete" tabindex="-1">${t().quizEnd}</h3><p>${t().quizSummary}</p>
    <ol class="journey-review">${stages.map((step, index) => `<li><a href="${link(step.target, step.query)}">${step.title}</a><p>${t().takeaways[index]}</p></li>`).join('')}</ol>
    <p class="progress-note">${t().quizEndNote}</p><div class="controls">
    ${button('save', t().saveTrainingMemo, { value: 'plan', primary: true })}${button('restart-quiz', t().quizRestart)}</div></section>` : '';
  return panel(t().quiz, `<p>${t().quizIntro}</p><ol class="journey-stops">${stops}</ol>
    ${progressMeter(t().quizProgress(done, quizCount), done, quizCount)}
    <p class="quiz-number">${t().quizNumber(quizIndex + 1, quizCount)}</p><h3 id="game-question" tabindex="-1">${item.question}</h3>
    <div class="option-stack">${options.join('')}</div>${feedback}
    ${controls ? `<div class="controls quiz-controls">${controls}</div>` : ''}${completion}`, 'training', 'trainer');
}

function prepare() {
  return planner() + checklist() + (referralStore.get().referral && !funds.includes('yuan') ? referralEntry() : '') + dailyCards() + training();
}

function referralEntry() {
  const r=referralStore.get().referral;
  return `<div class="referral-entry"><p>${r?rw().savedCard:rw().entryNote}</p>${button('referral-open',r?rw().openCard:rw().prepareExchange,{primary:true})}</div>`;
}
function referralPage() {
  const trip=referralStore.get(),r=trip.referral;
  const warning=referralStore.isPersistent()?'':`<p class="status" role="status">${rw().storageWarning}</p>`;
  const content=r?cardMarkup(r,trip,lang)+`<div class="controls referral-controls">${button('referral-copy',rw().copyCode)}${button('referral-full',rw().fullCard)}${button('referral-save',rw().saveCard,{primary:true})}</div>
    <p class="status">${rw().statusLabel}</p>${r.city!==selectedCity?`<p>${rw().cityMismatch}</p>${button('referral-city',rw().changeCity)}`:''}`
    :panel(rw().cardTitle,`<p>${rw().noCard}</p>${button('referral-open',rw().prepareExchange,{primary:true})}`);
  return warning+content+`<div class="controls memo-actions"><a class="control" href="${link('exchange')}">${rw().returnExchange}</a></div><details class="new-trip"><summary>${rw().newTrip}</summary><p>${rw().newTripNote}</p>${button('referral-new',rw().newTrip)}</details>`;
}
function fullReferralCard() {
  const trip=referralStore.get();
  referralDialog.innerHTML=`<form method="dialog" class="referral-close"><button class="control" type="submit" autofocus>${rw().backToCard}</button></form>${cardMarkup(trip.referral,trip,lang)}`;
  referralDialog.showModal();
}
async function referralAction(action) {
  const lock=async fn=>navigator.locks?.request? navigator.locks.request('vtb-referral-current',fn):fn();
  switch(action) {
    case 'referral-open': {
      await lock(()=>referralStore.ensure(selectedCity));
      const target=link('referral');
      if(location.hash===target){referralStore.track('card_opened',{city:selectedCity});render();}else location.hash=target;
      break;
    }
    case 'referral-copy': {
      const text=referralStore.get().referral.displayCode;
      try{await navigator.clipboard.writeText(text);notify(rw().copiedCode);}catch{
        memoDialog.querySelector('#memo-title').textContent=rw().copyCode;memoDialog.querySelector('#memo-instructions').textContent=t().copyFallbackHelp;
        memoDialog.querySelector('[data-close-memo]').textContent=t().close;memoDialog.querySelector('textarea').value=text;memoDialog.showModal();
      } break;
    }
    case 'referral-full': fullReferralCard();break;
    case 'referral-save': {
      notify(t().pdfWorking);
      try{
        const trip=referralStore.get(),model=referralModel(trip.referral,trip,location.origin + location.pathname);
        const bytes=await createPdfBytes(model);downloadPdf(bytes,'vtb-referral-'+trip.referral.displayCode.replaceAll(' ','')+'.pdf');
        referralStore.track('card_saved',{city:trip.referral.city});notify(rw().cardSaved);
      }catch(error){console.error('Referral PDF failed',error);notify(t().pdfError);}break;
    }
    case 'referral-city':
      if(window.confirm(rw().updateCityConfirm)){await lock(()=>referralStore.changeCity(selectedCity));render();}break;
    case 'referral-new':
      if(window.confirm(rw().newTripConfirm)){
        const trip=await lock(()=>referralStore.newTrip(latestIncoming));
        partner=trip.attribution.partnerId??undefined;partnerSource=['hotel','operator'].includes(trip.attribution.channel)?trip.attribution.channel:undefined;
        history.replaceState(null,'',link('referral'));render();notify(rw().newTripReady);
      }break;
  }
}
const pageContent = { exchange, problem: paymentProblem, prepare, departure, airport, referral:referralPage };

function render({ navigate = false, focusSelector } = {}) {
  document.documentElement.lang = htmlLang(lang);
  document.body.dataset.route = route;
  document.querySelector('#brand-label').textContent = t().brand;
  brand.href = link('home');
  language.setAttribute('aria-label', t().language);
  for (const control of language.querySelectorAll('button')) {
    control.setAttribute('aria-pressed', String(control.dataset.lang === lang));
  }
  footer.innerHTML = `<span>${t().footer}</span><a href="${resources.support}" target="_blank" rel="noopener noreferrer">${t().officialSupport}</a>`;

  updateGuideHelp(lang, t(), link);

  const title = route === 'referral' ? rw().cardTitle : route === 'home' ? t().heading : route === 'airport' ? t().airportTitle : t().actions[route][0];
  document.title = title + ' · ' + t().product;
  main.innerHTML = route === 'home' ? home()
    : `<div class="page"><a class="back" href="${link('home')}">${t().home}</a>
      <header class="page-heading"><div class="page-heading-copy"><span class="page-emblem">${icon(route)}</span><p class="section-eyebrow">${t().product}</p><h1 class="page-title" tabindex="-1">${title}</h1><p class="lead">${route === 'referral' ? '' : t()[route + 'Lead']}</p></div><img class="page-dragon" src="./dragon-mascot.webp?v=china-20261216" width="180" height="180" alt="" aria-hidden="true"></header>${pageContent[route]()}</div>`;

  if (focusSelector) {
    const target = main.querySelector(focusSelector);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'nearest' });
  }
  if (navigate) {
    const viewAnchors = { train: '#trainer', airport: '#airport', checklist: '#checklist', late: '#late-arrival' };
    const anchor = viewAnchors[view] ?? (activeCase ? '#case-result' : '');
    const heading = anchor ? main.querySelector(anchor + ' h2') : main.querySelector('h1');
    heading?.focus({ preventScroll: true });
    if (anchor) heading?.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
  }
  if (phraseDialog.open && phraseKey) fillPhrase(phraseKey);
}

function fillPhrase(key) {
  phraseDialog.querySelector('#phrase-title').textContent = t().phraseTitle;
  phraseDialog.querySelector('[data-close-phrase]').textContent = t().close;
  phraseDialog.querySelector('#phrase-ru-label').textContent = t().phraseRussian;
  phraseDialog.querySelector('#phrase-zh-label').textContent = t().phraseChinese;
  phraseDialog.querySelector('#phrase-ru').textContent = phrases[key].ru;
  phraseDialog.querySelector('#phrase-zh').textContent = phrases[key].zh;
  phraseDialog.querySelector('[data-copy-phrase]').textContent = t().copyPhrase;
  phraseDialog.querySelector('[data-save-phrase]').textContent = t().phraseSave;
}

function notify(message) {
  window.clearTimeout(noticeTimeout);
  notice.textContent = message;
  noticeTimeout = window.setTimeout(() => { notice.textContent = ''; }, 3200);
}

function memoButtons(kind) {
  return button('save', t().save, { value: kind, primary: true })
    + button('copy-memo', t().copyMemo, { value: kind });
}

function briefMemo(kind) {
  const model = buildMemo(kind, memoState(), memoUrl(kind));
  return [model.product, model.title, model.city, ...model.actions.map((text, index) => (index + 1) + '. ' + text),
    model.address ?? '', model.backup, ...model.contacts.map(contact => contact.label + ' ' + contact.text),
    ...model.phrases.map(phrase => phrase.ru + '\n' + phrase.zh), model.returnUrl].filter(Boolean).join('\n\n');
}

async function copyMemo(kind) {
  const text = briefMemo(kind);
  try {
    await navigator.clipboard.writeText(text);
    notify(t().copiedMemo);
  } catch {
    memoDialog.querySelector('#memo-title').textContent = t().copyFallbackTitle;
    memoDialog.querySelector('#memo-instructions').textContent = t().copyFallbackHelp;
    memoDialog.querySelector('[data-close-memo]').textContent = t().close;
    const input = memoDialog.querySelector('textarea');
    input.value = text;
    memoDialog.showModal();
    input.focus();
    input.select();
  }
}

let pdfResources;
async function createPdfBytes(model) {
  if (!pdfResources) pdfResources=Promise.all([import('./vendor/pdf-generator.js?v=china-20261216'),fetch('./assets/guide-font.ttf?v=china-20261216').then(response=>{if(!response.ok)throw new Error('Font download failed');return response.arrayBuffer();})]).catch(error=>{pdfResources=undefined;throw error;});
  const [generator,font]=await pdfResources;return generator.makePdf(model,font);
}
function downloadPdf(bytes,filename) {
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),60000);
}
async function saveMemo(kind, extra = {}) {
  const model=buildMemo(kind,{...memoState(),...extra},memoUrl(kind));notify(t().pdfWorking);
  try {downloadPdf(await createPdfBytes(model),'vtb-'+kind+'-'+selectedCity+'.pdf');notify(t().saved);}
  catch(error){console.error('PDF generation failed',error);notify(t().pdfError);}
}

function phraseMemoKind() {
  return { prepare: 'plan', home: 'exchange' }[route] ?? route;
}

phraseDialog.querySelector('[data-copy-phrase]').addEventListener('click', async () => {
  const text = phrases[phraseKey].ru + '\n' + phrases[phraseKey].zh;
  try {
    await navigator.clipboard.writeText(text);
    notify(t().copiedPhrase);
  } catch {
    const input = memoDialog.querySelector('textarea');
    memoDialog.querySelector('#memo-title').textContent = t().copyFallbackTitle;
    memoDialog.querySelector('#memo-instructions').textContent = t().copyFallbackHelp;
    memoDialog.querySelector('[data-close-memo]').textContent = t().close;
    input.value = text;
    memoDialog.showModal();
    input.focus();
    input.select();
  }
});

phraseDialog.querySelector('[data-save-phrase]').addEventListener('click', async event => {
  const control = event.currentTarget;
  control.disabled = true;
  try { await saveMemo(phraseMemoKind(), { phraseKey }); }
  finally { control.disabled = false; }
});

language.addEventListener('click', event => {
  const control = event.target.closest('button[data-lang]');
  if (!control || control.dataset.lang === lang) return;
  lang = control.dataset.lang;
  savePreferences();
  history.replaceState(null, '', link(route, currentExtra()));
  notice.textContent = '';
  render();
});

main.addEventListener('change', event => {
  const field = event.target;
  if (field.id === 'city' && Object.hasOwn(cities, field.value)) {
    selectedCity = field.value;
    savePreferences();
    history.replaceState(null, '', link(route, currentExtra()));
    render({ focusSelector: '#city' });
  } else if (field.id === 'card-status' && Object.hasOwn(t().cardStatuses, field.value)) {
    cardStatus = field.value;
    savePreferences();
    render({ focusSelector: '#card-status' });
  } else if (field.id === 'stage' && Object.hasOwn(t().stages, field.value)) {
    stage = field.value;
    savePreferences();
    render({ focusSelector: '#stage' });
  } else if (Object.hasOwn(t().funds, field.dataset.fund)) {
    const key = field.dataset.fund;
    funds = field.checked ? [...funds, key] : funds.filter(value => value !== key);
    savePreferences();
    render({ focusSelector: `[data-fund="${key}"]` });
  } else if (Object.hasOwn(t().tasks, field.dataset.task)) {
    const key = field.dataset.task;
    const checked = currentTasks();
    tasksByPlan[planScope()] = field.checked ? [...checked, key] : checked.filter(value => value !== key);
    savePreferences();
    render({ focusSelector: `[data-task="${key}"]` });
  }
});

main.addEventListener('click', async event => {
  const control = event.target.closest('button[data-action]');
  if (!control) return;
  const { action, value } = control.dataset;
  if(action.startsWith('referral-')){control.disabled=true;try{await referralAction(action);}catch(error){console.error('Referral action failed',error);notify(rw().creationError);}finally{control.disabled=false;}return;}
  switch (action) {
    case 'phrase':
      phraseKey = value;
      fillPhrase(value);
      phraseDialog.showModal();
      break;
    case 'copy':
      try {
        await navigator.clipboard.writeText(branch.address);
        notify(t().copied);
      } catch {
        notify(t().copyFailed);
      }
      break;
    case 'save':
      control.disabled = true;
      try { await saveMemo(value); }
      finally { control.disabled = false; }
      break;
    case 'copy-memo':
      await copyMemo(value);
      break;
    case 'answer':
      if (answers[quizIndex] !== null) break;
      answers[quizIndex] = Number(value);
      savePreferences();
      render({ focusSelector: journeyState(t().training, answers, quizIndex).finished ? '#journey-complete' : '#quiz-feedback' });
      break;
    case 'retry':
      answers[quizIndex] = null;
      savePreferences();
      render({ focusSelector: '[data-action="answer"]' });
      break;
    case 'quiz-page':
      quizIndex = Number(value);
      savePreferences();
      render({ focusSelector: '#game-question' });
      break;
    case 'restart-quiz':
      quizIndex = 0;
      answers.fill(null);
      savePreferences();
      render({ focusSelector: '#game-question' });
      break;
  }
});

window.addEventListener('hashchange', () => {
  notice.textContent = '';
  readLocation();
  render({ navigate: true });
});

window.addEventListener('storage',event=>{if(event.key==='vtb-travel-referral-v1'&&event.newValue){const trip=referralStore.get();partner=trip.attribution.partnerId??undefined;partnerSource=['hotel','operator'].includes(trip.attribution.channel)?trip.attribution.channel:undefined;render();if(referralDialog.open)referralDialog.close();}});

readLocation();
render({ navigate: Boolean(activeCase || view) });
