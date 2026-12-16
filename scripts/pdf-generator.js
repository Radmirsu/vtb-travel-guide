import {PDFDocument,rgb,PDFName,PDFString} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import QRCode from 'qrcode';
import dragonData from '../assets/art/dragon-pdf.png';
const color=h=>rgb(...h.match(/../g).map(v=>parseInt(v,16)/255));
const navy=color('080D3E'),blue=color('0085FF'),gold=color('D9AB58'),red=color('C92135'),ink=color('151C3E'),muted=color('4C566A'),milk=color('F8F5EE'),white=color('FFFFFF');
const PAGE=[595.28,841.89],LEFT=36,WIDTH=PAGE[0]-72,BOTTOM=130,TOP=PAGE[1]-145;
// Content is supplied by the existing memo/referral models. This module controls
// layout only. Native text and vector QR modules remain selectable and scannable.
export async function makePdf(model,fontBytes){
 const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);pdf.setTitle(model.title+' · '+model.product);pdf.setAuthor('Учебный проект ВТБ');pdf.setSubject(model.city);
 const font=await pdf.embedFont(fontBytes,{subset:false}),dragon=await pdf.embedPng(dragonData);
 const measure=(s,size)=>font.widthOfTextAtSize(String(s),size);
 function wrap(value,size,width=WIDTH){const result=[];for(const raw of String(value??'').split('\n')){let row='';for(const token of raw.match(/[\p{Script=Han}]|[^\s\p{Script=Han}]+[ ]?|[ ]/gu)??['']){if(measure(row+token,size)<=width){row+=token;continue;}if(row.trim())result.push(row.trimEnd());row=token.trimStart();if(measure(row,size)>width){let part='';for(const ch of row){if(part&&measure(part+ch,size)>width){result.push(part);part='';}part+=ch;}row=part;}}result.push(row.trimEnd());}return result;}
 function blocks(size){const out=[],text=(value,s=size,kind='text',extra={})=>out.push({kind,text:value,size:s,...extra});
  if(model.subtitle)text(model.subtitle,16,'subtitle');if(model.selection)text(model.selection,12.5,'selection');
  if(model.referenceCode)out.push({kind:'code',label:model.referenceLabel,text:model.referenceCode,size:34});
  model.actions.forEach((v,i)=>text(v,size,'action',{number:model.numberActions===false?null:i+1}));
  if(model.address){text('网点俄文地址 / Адрес',12,'label');text(model.address,size+.5,'address');text(model.addressNote,11.5,'selection');}
  out.push({kind:'note',label:'备用安排',text:model.backup,size});model.contacts.forEach(c=>text(c.label+'  '+c.text,12.5,'contact',{url:c.url}));
  model.phrases.forEach((p,i)=>out.push({kind:'phrase',label:i===0?'向工作人员出示 / Покажите сотруднику':'补充问题 / Дополнительный вопрос',ru:p.ru,zh:p.zh,size}));
  return out.map(b=>{b.width=WIDTH-(b.kind==='action'&&b.number?32:0)-(['note','phrase'].includes(b.kind)?24:0);b.lines=wrap(b.text,b.size,b.width);b.leading=b.size*1.28;b.after=['selection','subtitle','contact','label'].includes(b.kind)?7:10;
   if(b.kind==='code')b.height=93;else if(b.kind==='phrase'){b.ruLines=wrap(b.ru,b.size,WIDTH-24);b.zhLines=wrap(b.zh,b.size-.5,WIDTH-24);b.height=22+b.ruLines.length*b.leading+7+b.zhLines.length*(b.size-.5)*1.28+16;}else if(b.kind==='note')b.height=35+b.lines.length*b.leading+18;else b.height=b.lines.length*b.leading+b.after;return b;});
 }
 let content;for(const size of [15,14.5,14,13.5]){content=blocks(size);if(content.reduce((n,b)=>n+b.height,0)<=TOP-BOTTOM)break;}
 const pages=[];let page,y;
 function link(target,url,x,bottom,width,height){const ann=pdf.context.obj({Type:'Annot',Subtype:'Link',Rect:[x,bottom,x+width,bottom+height],Border:[0,0,0],A:{Type:'Action',S:'URI',URI:PDFString.of(url)}});const ref=pdf.context.register(ann);let a=target.node.lookup(PDFName.of('Annots'));if(!a){a=pdf.context.obj([]);target.node.set(PDFName.of('Annots'),a);}a.push(ref);}
 function text(v,x,top,size,c=ink){page.drawText(String(v),{x,y:top-size,size,font,color:c});}
 function newPage(){page=pdf.addPage(PAGE);pages.push(page);page.drawRectangle({x:0,y:0,width:PAGE[0],height:PAGE[1],color:color('FFFEFC')});page.drawRectangle({x:0,y:PAGE[1]-132,width:PAGE[0],height:132,color:navy});page.drawLine({start:{x:LEFT,y:PAGE[1]-132},end:{x:PAGE[0]-LEFT,y:PAGE[1]-132},thickness:1.5,color:gold});page.drawRectangle({x:LEFT,y:PAGE[1]-45,width:3,height:21,color:gold});text('ВТБ',LEFT+12,PAGE[1]-18,25,white);text(model.product,LEFT+93,PAGE[1]-28,11,milk);wrap(model.title,21,WIDTH-110).forEach((v,i)=>text(v,LEFT,PAGE[1]-57-i*25,21,white));text(model.city,LEFT,PAGE[1]-111,11.5,gold);const scaled=dragon.scaleToFit(92,105);page.drawImage(dragon,{x:PAGE[0]-LEFT-scaled.width,y:PAGE[1]-117,...scaled});page.drawLine({start:{x:PAGE[0]-145,y:PAGE[1]-121},end:{x:PAGE[0]-LEFT,y:PAGE[1]-121},thickness:.5,color:gold});page.drawRectangle({x:PAGE[0]-LEFT-3,y:PAGE[1]-135,width:3,height:13,color:red});y=TOP;}
 function lines(rows,x,size,c,leading=size*1.28){for(const row of rows){if(y-leading<BOTTOM)newPage();text(row,x,y,size,c);y-=leading;}}
 newPage();for(const b of content){if(y-b.height<BOTTOM&&b.height<TOP-BOTTOM)newPage();
  if(b.kind==='code'){page.drawRectangle({x:LEFT,y:y-82,width:WIDTH,height:82,color:milk,borderColor:gold,borderWidth:.7});text(b.label,LEFT+15,y-11,12,muted);text(b.text,LEFT+15,y-36,34,navy);y-=b.height;continue;}
  if(b.kind==='note'||b.kind==='phrase'){page.drawRectangle({x:LEFT,y:y-b.height+10,width:WIDTH,height:b.height-10,color:milk});page.drawRectangle({x:LEFT,y:y-b.height+10,width:2,height:b.height-10,color:b.kind==='note'?red:gold});text(b.label,LEFT+12,y-8,11.5,b.kind==='note'?red:navy);y-=24;if(b.kind==='phrase'){lines(b.ruLines,LEFT+12,b.size,ink);y-=7;lines(b.zhLines,LEFT+12,b.size-.5,muted);y-=14;}else{lines(b.lines,LEFT+12,b.size,ink);y-=21;}continue;}
  const start=y;if(b.kind==='action'&&b.number){page.drawCircle({x:LEFT+11,y:y-11,size:11,color:navy});text(String(b.number),LEFT+11-measure(b.number,11)/2,y-3,11,gold);}lines(b.lines,LEFT+(b.kind==='action'&&b.number?32:0),b.size,b.kind==='subtitle'?red:b.kind==='label'?blue:b.kind==='selection'?muted:ink,b.leading);if(b.url)link(page,b.url,LEFT,start-b.lines.length*b.leading,Math.min(WIDTH,measure(b.text,b.size)),b.lines.length*b.leading);y-=b.after;
 }
 const qr=QRCode.create(model.returnUrl,{errorCorrectionLevel:'M'}),url=new URL(model.returnUrl),visible=url.origin+url.pathname;
 for(let i=0;i<pages.length;i++){const target=pages[i],draw=(s,x,y,size,c)=>target.drawText(s,{x,y,size,font,color:c});target.drawLine({start:{x:LEFT,y:124},end:{x:PAGE[0]-LEFT,y:124},thickness:.7,color:gold});const size=86,quiet=4,cell=size/(qr.modules.size+quiet*2),qx=PAGE[0]-LEFT-size,qy=24;target.drawRectangle({x:qx,y:qy,width:size,height:size,color:white});for(let r=0;r<qr.modules.size;r++)for(let c=0;c<qr.modules.size;c++)if(qr.modules.get(r,c))target.drawRectangle({x:qx+(c+quiet)*cell,y:qy+size-(r+quiet+1)*cell,width:cell+.01,height:cell+.01,color:navy});link(target,model.returnUrl,qx,qy,size,size);draw('打开对应指南 / Открыть инструкцию',LEFT,104,11,navy);link(target,model.returnUrl,LEFT,101,WIDTH-size-10,15);draw(visible,LEFT,85,9,blue);link(target,model.returnUrl,LEFT,82,measure(visible,9),13);model.sources.slice(0,2).forEach((s,j)=>{const x=LEFT+j*185;draw(s.label,x,63,9.5,blue);link(target,s.url,x,60,175,14);});draw('核对日期 '+model.checked+' · '+(i+1)+'/'+pages.length,LEFT,40,9,muted);draw(model.footer,LEFT,17,8.5,muted);}
 return pdf.save();
}
