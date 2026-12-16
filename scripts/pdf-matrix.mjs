import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {makePdf} from '../vendor/pdf-generator.js';
import {buildMemo,memoKinds} from '../memo-model.js';
const root=process.argv[2]; await fs.mkdir(root,{recursive:true});
const font=await fs.readFile(new URL('../assets/guide-font.ttf',import.meta.url));
const manifest=[];
async function save(kind,state,lang='zh',label='base'){
 const paths={plan:'prepare',exchange:'exchange',airport:'airport',problem:'problem',departure:'departure'};
 const input='https://radmirsu.github.io/vtb-travel-guide/#'+paths[kind]+'?city='+state.city+'&lang='+lang+'&partner=hotel_demo&source=hotel';
 const model=buildMemo(kind,state,input);
 const key=kind+'-'+state.city+'-'+lang+'-'+label;
 if(kind==='problem')assert.ok(model.returnUrl.endsWith('&case='+(state.activeCase||'unknown')));
 assert.ok(model.returnUrl.includes('lang=zh&partner=hotel_demo&source=hotel'));
 await fs.writeFile(root+'/'+key+'.pdf',await makePdf(model,font));
 manifest.push({key,kind,city:state.city,case:state.activeCase,returnUrl:model.returnUrl,address:model.address,contacts:model.contacts.map(c=>c.text),texts:[model.product,model.title,model.city,model.subtitle,model.selection,...model.actions,model.address,model.addressNote,model.backup,...model.contacts.map(c=>c.label+'  '+c.text),...model.phrases.flatMap(p=>[p.ru,p.zh]),model.footer].filter(Boolean)});
}
for(const lang of ['ru','zh'])for(const city of ['vladivostok','moscow']){
 const base={city,stage:'airport',funds:['yuan','card'],cardStatus:'unchecked'};
 for(const kind of memoKinds)await save(kind,base,lang);
 for(const activeCase of ['declined','charged','noFunds','unknown'])await save('problem',{...base,activeCase},lang,activeCase);
 for(const activeCase of ['cash','card'])await save('departure',{...base,activeCase},lang,activeCase);
 for(const [label,funds,cardStatus,stage]of [['rub',['rub'],'unchecked','arrival'],['card',['card'],'confirmed','before'],['unavailable',['card'],'unavailable','airport'],['none',[],'unchecked','airport'],['all',['rub','yuan','card'],'confirmed','before']])await save('plan',{...base,funds,cardStatus,stage},lang,label);
}
if(process.argv.includes('--all-plans'))for(const lang of ['ru','zh'])for(const city of ['vladivostok','moscow'])for(const stage of ['before','airport','arrival'])for(const cardStatus of ['unchecked','confirmed','unavailable'])for(let bits=0;bits<8;bits++){const funds=['rub','yuan','card'].filter((_,i)=>bits&(1<<i));await save('plan',{city,stage,cardStatus,funds},lang,[stage,cardStatus,bits].join('-'));}
await fs.writeFile(root+'/manifest.json',JSON.stringify(manifest,null,2));
console.log(manifest.length+' PDFs generated');
