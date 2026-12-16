"""Create a Unicode TrueType subset for the browser PDF generator.

Convert original CJK cubic outlines to quadratic TrueType outlines. Do not retain
OpenType substitutions: PDF text uses exact cmap glyphs so digits/URLs copy back.
"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen

root = Path(__file__).resolve().parents[1]
text = ''.join(path.read_text() for path in root.glob('*.js'))
text += ''.join(p.read_text() for p in (root/'scripts').glob('*.js'))
text += ''.join(p.read_text() for p in (root/'scripts').glob('*.json'))
text += ''.join(chr(i) for i in range(32, 127)) + ''.join(chr(i) for i in range(0x400, 0x500))
source = TTFont('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', fontNumber=2)
options = subset.Options()
options.layout_features = []
subsetter = subset.Subsetter(options=options)
subsetter.populate(text=text)
subsetter.subset(source)
order = source.getGlyphOrder()
glyphset = source.getGlyphSet()
glyphs = {}
for name in order:
    pen = TTGlyphPen(None)
    glyphset[name].draw(Cu2QuPen(pen, max_err=1.0, reverse_direction=True))
    glyphs[name] = pen.glyph()
builder = FontBuilder(source['head'].unitsPerEm, isTTF=True)
builder.setupGlyphOrder(order)
builder.setupCharacterMap(source.getBestCmap())
builder.setupGlyf(glyphs)
builder.setupHorizontalMetrics(dict(source['hmtx'].metrics))
builder.setupHorizontalHeader(ascent=source['hhea'].ascent, descent=source['hhea'].descent)
builder.setupNameTable({'familyName':'VTB Guide Sans', 'styleName':'Regular', 'uniqueFontIdentifier':'VTBGuideSans-Regular-1', 'fullName':'VTB Guide Sans Regular', 'psName':'VTBGuideSans-Regular', 'version':'Version 1.0', 'licenseDescription':'Derived from Noto Sans CJK, SIL Open Font License 1.1'})
builder.setupOS2(sTypoAscender=source['OS/2'].sTypoAscender, sTypoDescender=source['OS/2'].sTypoDescender, usWinAscent=source['OS/2'].usWinAscent, usWinDescent=source['OS/2'].usWinDescent)
builder.setupPost()
builder.setupMaxp()
output=root / 'assets/guide-font.ttf'
builder.save(output)
print('TrueType font:',len(order),'glyphs,',output.stat().st_size,'bytes')
