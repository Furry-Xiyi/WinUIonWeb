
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
assert all(code in outlines and outlines[code]['d'] for code in coverage)
def glyph_data(font, code):
    name = font.getBestCmap()[code]
    data = font['glyf'][name].getCoordinates(font['glyf'])
    return list(data[0]), list(data[1]), list(data[2]), font['hmtx'][name]

assert coverage["E704"] == "ic_fluent_live_24_regular (antenna-stem)"
assert coverage["E705"] == "ic_fluent_shield_keyhole_24_regular"
assert font["glyf"][cmap[0xE704]].yMin == 36

assert glyph_data(font, 0xE7C6) != glyph_data(font, 0xE7C7)  # left / right half star
assert glyph_data(font, 0xEBA5) != glyph_data(font, 0xF5F7)  # horizontal / vertical battery
assert len({str(glyph_data(font, c)) for c in range(0xF5FD,0xF608)}) == 11
assert len({str(glyph_data(font, c)) for c in range(0xE86C,0xE871)}) == 5


paired_layers = [
    (0xE76D, 0xE88F), (0xE7E6, 0xE891), (0xED63, 0xF0C6), (0xEDFB, 0xF0C7),
]
for outline, fill in paired_layers:
    assert cmap[outline] != cmap[fill]
    a, b = (outlines[f"{c:04X}"] for c in (outline, fill))
    assert a["viewBox"] == b["viewBox"], (f"{outline:X}", f"{fill:X}")
    assert font['hmtx'][cmap[outline]][0] == font['hmtx'][cmap[fill]][0]
assert coverage["E88F"].startswith("ic_fluent_inking_tool_accent_")
assert coverage["E891"].startswith("ic_fluent_highlight_accent_")
assert coverage["F0C6"] == "wow_PencilFill" and coverage["ED63"] == "wow_Pencil"
assert coverage["E829"] == "wow_InkingToolFill2" and coverage["EB3C"] == "wow_Design"
assert glyph_data(font, 0xE929) == glyph_data(font, 0xF742) and cmap[0xE929] != cmap[0xE76D]
assert len({cmap[c] for c in (0xE8C4, 0xE8C5, 0xE715)}) == 3

# The JFLib cross-check is advisory. These corrections preserve distinct roles.
assert coverage["E71E"] == "ic_fluent_search_24_regular"
assert cmap[0xE71E] != cmap[0xE8A3]  # zoom tool vs. zoom in
assert coverage["EB90"].startswith("ic_fluent_dismiss_circle_")
assert cmap[0xEB90] != cmap[0xEC61]  # error X vs. success check
assert coverage["E73B"].startswith("ic_fluent_square_")
assert cmap[0xE73B] != cmap[0xE73D]  # empty fill vs. checked fill
for code in ("E788", "ECCC", "EB91", "F683", "E8E6"):
    assert coverage[code].startswith("wow_"), code

if len(sys.argv) > 1:
    baseline = Path(sys.argv[1])
    old = TTFont(baseline / 'WinUIOnWeb-FluentIcons.woff2')
    old_coverage = json.loads((baseline / 'FluentIconCoverage.json').read_text(encoding='utf-8'))
    corrected = {int(code, 16) for code in sys.argv[2:]}
    assert all(coverage.get(code) == name for code, name in old_coverage.items() if int(code, 16) not in corrected)
    failures = [f'{c:04X}' for c in old.getBestCmap() if c not in corrected and (c not in cmap or glyph_data(old,c) != glyph_data(font,c))]
    assert not failures, f'Changed existing outlines/metrics: {failures}'
    print(f'Existing {len(old_coverage) - len(corrected)} mappings and metrics preserved.')
covered = sum(int(item['Code'],16) in cmap for item in icons)
print(f'{covered}/{len(icons)} Gallery assets render, {len(cmap)} total compatible code points.')

