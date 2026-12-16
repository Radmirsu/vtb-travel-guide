import assert from 'node:assert/strict';
import { copy } from '../localization.js';
import { buildPlan } from '../trip.js';
import { buildMemo, memoKinds } from '../memo-model.js';
import { parseLocation, makeLink } from '../navigation.js';
let count=0;
for(const lang of ['ru','zh'])for(const city of ['moscow','vladivostok'])for(const stage of ['before','airport','arrival'])for(const status of ['unchecked','confirmed','unavailable'])for(let bits=0;bits<8;bits++){
  const funds=['rub','yuan','card'].filter((_,i)=>bits&(1<<i));
  const w=copy[lang]; const plan=buildPlan(w,stage,funds,status);
  assert.ok(plan.primary&&plan.backup&&plan.timing&&plan.confirmation.length);
  if(!funds.includes('rub')&&funds.includes('card')&&status==='unavailable')assert.notEqual(plan.primary,w.cardPlans.confirmed);
  if(funds.includes('rub')&&funds.includes('card')&&status==='unavailable')assert.notEqual(plan.backup,w.cardPlans.backup);
  for(const kind of memoKinds){
    const memo=buildMemo(kind,{city,stage,funds,cardStatus:status},'https://example.test/#home?lang=zh');
    assert.ok(memo.actions.length&&memo.phrases.every(p=>p.ru&&p.zh));
    if(city==='moscow')assert.ok(!/Светланская|Владивосток|符拉迪沃斯托克/.test(JSON.stringify(memo)));
  }
  count++;
}
const state={city:'moscow',lang:'zh',partner:'hotel_demo',source:'hotel'};
for(const path of ['home','airport','prepare','exchange','problem','departure']){
  const parsed=parseLocation('https://example.test/'+makeLink(path,state,{case:'unknown'}));
  assert.equal(parsed.city,'moscow');assert.equal(parsed.partner,'hotel_demo');assert.equal(parsed.lang,'zh');
}
assert.equal(parseLocation('https://example.test/?lang=zh&city=moscow&partner=abc#exchange').lang,'zh');
assert.equal(parseLocation('https://example.test/#exchange?partner=%3Cimg%3E').partner,undefined);
console.log(count+' planner combinations and memo-city checks passed; partner routing passed.');
