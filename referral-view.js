import {branch,cities,resources} from './content.js';
import {referralCopy} from './referral-content.js';
import {makeLink} from './navigation.js';
export const escapeHtml = value => String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export function referralModel(referral,trip,origin) {
 const w=referralCopy.zh;
 const source=w.channels[trip.attribution.channel]+(trip.attribution.partnerId?' · '+trip.attribution.partnerId:'');
 const address=referral.branchId==='branch1054'?branch.address:undefined;
 return { kind:'referral',brandMark:'ВТБ',product:'ВТБ. Плати в путешествии',title:'Карточка обращения / 兑换服务卡',
  city:cities[referral.city].ru+' / '+cities[referral.city].zh,
  referenceLabel:w.codeLabel,referenceCode:referral.displayCode,numberActions:false,
  selection:w.sourceLabel+': '+source+'\n'+w.dateLabel+': '+referral.createdAt.slice(0,10),
  actions:[w.purposeRu,w.purposeZh],address,addressNote:address?branch.name.ru+' / '+branch.name.zh:w.noOffice,
  backup:w.voluntaryRu+'\n'+w.voluntaryZh+'\n'+(address?'':w.noOffice+'\n')+'Учебный прототип. Код не отправлен в ВТБ. / 教学原型，编号未发送给 VTB。',
  contacts:[],phrases:[],checked:address?'2026-12-07':referral.createdAt.slice(0,10),
  sources:[{label:'VTB · Отделения / 网点',url:resources.offices}],
  returnUrl:new URL(makeLink('referral',{city:referral.city,lang:'zh',partner:trip.attribution.partnerId,source:['hotel','operator'].includes(trip.attribution.channel)?trip.attribution.channel:undefined}),origin).href,
  footer:'ID: '+referral.id,
 };
}
export function cardMarkup(r,trip,lang) {
 const w=referralCopy[lang],e=escapeHtml;
 const source=w.channels[trip.attribution.channel]+(trip.attribution.partnerId?' · '+trip.attribution.partnerId:'');
 const office=r.branchId==='branch1054'?`<strong>${e(branch.name.ru)}</strong><p lang="ru">${e(branch.address)}</p><p lang="zh-Hans">${e(branch.name.zh)}</p>`:`<p>${e(w.noOffice)}</p>`;
 return `<article class="referral-card"><div class="referral-brand"><span class="wordmark" aria-label="ВТБ">ВТБ</span><strong>ВТБ. Плати в путешествии<br><span lang="zh-Hans">俄罗斯旅行支付指南</span></strong></div>
 <div class="referral-number"><p>${e(w.codeLabel)}</p><strong class="referral-code">${e(r.displayCode)}</strong></div>
 <p class="referral-purpose" lang="ru">${e(w.purposeRu)}</p><p lang="zh-Hans">${e(w.purposeZh)}</p>
 <p class="referral-show" lang="ru">${e(w.showRu)}<br><span lang="zh-Hans">${e(w.showZh)}</span></p>
 <section class="referral-office"><h3>${e(w.branchLabel)}</h3><p>${e(cities[r.city].ru)} / ${e(cities[r.city].zh)}</p>${office}</section>
 <dl class="referral-meta"><dt>${e(w.sourceLabel)}</dt><dd>${e(source)}</dd><dt>${e(w.dateLabel)}</dt><dd>${e(r.createdAt.slice(0,10))}</dd></dl>
 <div class="referral-voluntary"><p lang="ru">${e(w.voluntaryRu)}</p><p lang="zh-Hans">${e(w.voluntaryZh)}</p></div>
 <p class="referral-demo">${e(w.localNotice)}</p><p class="referral-id">ID: ${e(r.id)}</p></article>`;
}
