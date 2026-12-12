
import json
from pathlib import Path
import sys
from fontTools.ttLib import TTFont

root = Path.cwd()
catalog = root.parent / 'WinUIonWebGallery/src/gallery/samples/Iconography'
font = TTFont(root / 'src/assets/Fonts/WinUIOnWeb-FluentIcons.woff2')
coverage = json.loads((catalog / 'FluentIconCoverage.json').read_text(encoding='utf-8'))
outlines = json.loads((catalog / 'FluentOutlines.json').read_text(encoding='utf-8'))
icons = json.loads((catalog / 'IconsData.json').read_text(encoding='utf-8-sig'))
cmap = font.getBestCmap()
assert set(cmap) == {int(code, 16) for code in coverage}
assert all(coverage[code] in outlines and outlines[coverage[code]]['d'] for code in coverage)
def glyph_data(font, code):
    name = font.getBestCmap()[code]
    data = font['glyf'][name].getCoordinates(font['glyf'])
    return list(data[0]), list(data[1]), list(data[2]), font['hmtx'][name]

assert glyph_data(font, 0xE7C6) != glyph_data(font, 0xE7C7)  # left / right half star
assert glyph_data(font, 0xEBA5) != glyph_data(font, 0xF5F7)  # horizontal / vertical battery
assert len({str(glyph_data(font, c)) for c in range(0xF5FD,0xF608)}) == 11
assert len({str(glyph_data(font, c)) for c in range(0xE86C,0xE871)}) == 5

if len(sys.argv) > 1:
    baseline = Path(sys.argv[1])
    old = TTFont(baseline / 'WinUIOnWeb-FluentIcons.woff2')
    old_coverage = json.loads((baseline / 'FluentIconCoverage.json').read_text(encoding='utf-8'))
    assert all(coverage.get(code) == name for code,name in old_coverage.items())
    failures = [f'{c:04X}' for c in old.getBestCmap() if c not in cmap or glyph_data(old,c) != glyph_data(font,c)]
    assert not failures, f'Changed existing outlines/metrics: {failures}'
    print(f'Existing {len(old_coverage)} mappings and metrics preserved.')
covered = sum(int(item['Code'],16) in cmap for item in icons)
print(f'{covered}/{len(icons)} Gallery assets render, {len(cmap)} total compatible code points.')

