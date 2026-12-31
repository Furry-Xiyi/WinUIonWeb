"""Regression for the four 8-DIP scroll control caret glyphs."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen

font = TTFont(Path(__file__).resolve().parents[1] / 'src/assets/Fonts/WinUIOnWeb-FluentIcons.woff2')
glyphs, cmap, em = font.getGlyphSet(), font.getBestCmap(), font['head'].unitsPerEm
for cp in range(0xEDD9, 0xEDDD):
    name = cmap[cp]
    pen = BoundsPen(glyphs)
    glyphs[name].draw(pen)
    x0, y0, x1, y1 = pen.bounds
    expected = (0.75, 1) if cp < 0xEDDB else (1, 0.75)
    actual = ((x1-x0)/em, (y1-y0)/em)
    assert all(abs(a-b) < .005 for a,b in zip(actual, expected)), (hex(cp), actual)
    assert abs((x0+x1)/2/em - .5) < .003 and abs((y0+y1)/2/em - .5) < .003, (hex(cp), pen.bounds)
    assert glyphs[name].width == em
    print(f'U+{cp:04X}: {actual[0]*8:.3f} x {actual[1]*8:.3f} DIP, centered')
