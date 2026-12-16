import fs from 'node:fs/promises';
import {createReferralStore} from '../referral-store.js';
import {referralModel} from '../referral-view.js';
import {makePdf} from '../vendor/pdf-generator.js';
const root=process.argv[2];await fs.mkdir(root,{recursive:true});const font=await fs.readFile(new URL('../assets/guide-font.ttf',import.meta.url));let manifest=[];
for(const city of ['vladivostok','moscow'])for(const kind of ['hotel','operator','direct']){
 const s=new Map();const store=createReferralStore({getItem:k=>s.get(k),setItem:(k,v)=>s.set(k,v)});store.init(kind==='direct'?{}:{partner:kind+'_demo',source:kind});const ref=store.ensure(city);const model=referralModel(ref,store.get(),'https://radmirsu.github.io/vtb-travel-guide/');
 const filename='referral-'+city+'-'+kind+'.pdf';await fs.writeFile(root+'/'+filename,await makePdf(model,font));manifest.push({filename,model,ref,attribution:store.get().attribution});
}
await fs.writeFile(root+'/manifest.json',JSON.stringify(manifest,null,2));console.log(manifest.length+' referral PDFs exported');
