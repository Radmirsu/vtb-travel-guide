import json,pathlib,subprocess,re,sys
import fitz
from fontTools.ttLib import TTFont
root=pathlib.Path(sys.argv[1]);items=json.loads((root/'manifest.json').read_text()); qr=[];stats=[]
cmap=TTFont(pathlib.Path(__file__).resolve().parents[1]/'assets/guide-font.ttf').getBestCmap()
compact=lambda s:re.sub(r'\s+','',s)
for item in items:
 p=root/(item['key']+'.pdf'); doc=fitz.open(p)
 assert len(doc)<=2,(item['key'],'too many pages')
 if item['kind']!='plan':assert len(doc)==1,(item['key'],'extra page')
 text='\n'.join(page.get_text() for page in doc)
 process=subprocess.run(['pdftotext','-layout',str(p),'-'],capture_output=True,text=True,check=True)
 assert not process.stderr,(item['key'],process.stderr)
 for original in item['texts']:
  assert all(ord(ch) in cmap for ch in original if not ch.isspace()),(item['key'],'missing glyph')
  for actual in [text,process.stdout]:
   assert compact(original) in compact(actual),(item['key'],'text mismatch',original)
 for actual in [text,process.stdout]:
  assert not re.search(r'[\x00-\x08\x0e-\x1f\ufffd]',actual),(item['key'],'control or replacement')
  assert 'https://radmirsu.github.io/vtb-travel-guide/' in actual
  if item.get('address'):assert item['address'] in actual,(item['key'],'address split')
  for phone in item['contacts']:assert phone in actual,(item['key'],'phone split')
  if item['city']=='moscow':assert not re.search('Владивосток|Светланская|符拉迪沃斯托克|230-69-09|224-54-31',actual)
 links=[]
 for index,page in enumerate(doc):
  assert abs(page.rect.width-595.28)<.1 and abs(page.rect.height-841.89)<.1
  links.extend(link.get('uri') for link in page.get_links())
  for block in page.get_text('dict')['blocks']:
   for line in block.get('lines',[]):
    for span in line['spans']:
     x0,y0,x1,y1=span['bbox'];assert x0>=34 and x1<=562 and y0>=0 and y1<839,(item['key'],'out of bounds',span)
  page.get_pixmap(matrix=fitz.Matrix(1,1)).save(str(root/(item['key']+'-'+str(index)+'.png')))
  qrpath=root/(item['key']+'-qr-'+str(index)+'.png')
  page.get_pixmap(matrix=fitz.Matrix(3,3),clip=fitz.Rect(468,730,562,820)).save(str(qrpath))
  qr.append({'path':str(qrpath),'url':item['returnUrl']})
 assert links.count(item['returnUrl'])==3*len(doc),(item['key'],'QR/text link mismatch',links)
 stats.append({'key':item['key'],'pages':len(doc),'bytes':p.stat().st_size})
(root/'qr-checks.json').write_text(json.dumps(qr))
(root/'results.json').write_text(json.dumps(stats,indent=2))
print(len(stats),'PDFs passed text, font, bounds, city and annotation checks;',len(qr),'page renders')
