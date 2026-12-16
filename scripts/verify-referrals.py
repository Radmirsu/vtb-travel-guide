import json,pathlib,subprocess,re,sys
import fitz
from fontTools.ttLib import TTFont
root=pathlib.Path(sys.argv[1]);items=json.loads((root/'manifest.json').read_text());qrs=[]
cmap=TTFont(pathlib.Path(__file__).resolve().parents[1]/'assets/guide-font.ttf').getBestCmap()
compact=lambda s:re.sub(r'\s+','',s)
for i in items:
 p=root/i['filename'];d=fitz.open(p);m=i['model'];assert len(d)==1
 t=d[0].get_text();pt=subprocess.run(['pdftotext','-layout',str(p),'-'],capture_output=True,text=True,check=True);assert not pt.stderr
 expected=[m['title'],m['referenceLabel'],m['referenceCode'],m['city'],m['selection'],*m['actions'],m['backup'],m['footer']]
 if m.get('address'):expected.extend([m['address'],m['addressNote']])
 for s in expected:
  assert all(ord(c) in cmap for c in s if not c.isspace())
  for actual in [t,pt.stdout]:assert compact(s) in compact(actual),(i['filename'],s)
 if i['ref']['city']=='moscow':assert 'Светланская' not in t and 'Владивосток' not in t
 spans=[s for b in d[0].get_text('dict')['blocks'] for l in b.get('lines',[]) for s in l['spans']]
 for s in spans:
  x0,y0,x1,y1=s['bbox'];assert x0>=34 and x1<=562 and y0>=0 and y1<839,(i['filename'],s)
 code=next(s for s in spans if compact(s['text'])==compact(m['referenceCode']))
 label=next(s for s in spans if s['text']==m['referenceLabel'])
 assert label['bbox'][3]<code['bbox'][1],(i['filename'],'code-label overlap')
 links=[l.get('uri') for l in d[0].get_links()];assert links.count(m['returnUrl'])==3
 qrp=root/(i['filename']+'.qr.png');d[0].get_pixmap(matrix=fitz.Matrix(3,3),clip=fitz.Rect(468,730,562,820)).save(str(qrp));qrs.append({'path':str(qrp),'url':m['returnUrl']})
 d[0].get_pixmap(matrix=fitz.Matrix(1,1)).save(str(root/(i['filename']+'.png')))
(root/'qr-checks.json').write_text(json.dumps(qrs))
print(f'{len(items)} referral PDFs: one page, both extraction engines, all glyphs, code spacing, text bounds, city and link annotations passed')
