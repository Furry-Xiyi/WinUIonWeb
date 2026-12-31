
import json
import re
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
review = json.loads((root / 'scripts/fluent-icon-reviewed-choices.json').read_text(encoding='utf-8'))
missing = set(review['missing'])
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

# WinUI codes identify the compatibility glyph, never a raw Fluent PUA value.
assert len({row['Code'] for row in icons}) == len(icons)
assert all(k in missing and k not in coverage for k in ('F594', 'E83D', 'F7AF', 'F7B0'))
assert coverage['E94D'].startswith('ic_fluent_subtract_parentheses_')
assert coverage['EAFC'].startswith('ic_fluent_arrow_trending_')
assert coverage['EB4B'].startswith('ic_fluent_flag_')
assert coverage['E784'].startswith('ic_fluent_re_order_vertical_')
assert coverage['E8F3'].startswith('ic_fluent_news_')
assert len({cmap[k] for k in range(0xED6D, 0xED73)}) == 6
assert all(k not in cmap for k in (0xED73, 0xED74))
assert len({cmap[k] for k in range(0xECB9, 0xECC0)}) == 7
assert all(k not in cmap for k in range(0xE904, 0xE909))
assert all(font['glyf'][glyph].numberOfContours for glyph in cmap.values())
assert set(coverage) == set(outlines)
symbols = re.findall(r'\[0x([A-F0-9]+), 0x([A-F0-9]+)\]', (root/'src/components/symbolGlyphs.ts').read_text(encoding='utf-8'))
assert len(symbols) == 197 and all(coverage.get(old) == coverage.get(new) for old, new in symbols)
missing_aliases = {old for old, new in symbols if new in missing and old not in missing}
assert len(missing_aliases) == 7
missing.update(missing_aliases)

# The Fluent numbering runs from five bars (data_1) to one (data_5).
# Check the actual number of bars in the font, including legacy Symbol values.
for first, last, start in [(0xE86C, 0xE870, 1), (0xEC37, 0xEC3B, 1),
                           (0xF8C5, 0xF8C8, 2)]:
    for bars, code in enumerate(range(first, last + 1), start):
        assert coverage[f'{code:04X}'] == f'ic_fluent_cellular_data_{6 - bars}_24_regular'
        assert font['glyf'][cmap[code]].numberOfContours == bars, hex(code)

for code, alias in [(0xE833, 0xE0B8), (0xEA0D, 0xE7EF), (0xE91C, 0xEC42),
                    (0xED0D, 0xEC42), (0xEE40, 0xE7C4), (0xF156, 0xE81E),
                    (0xF71E, 0xEC4E)]:
    assert cmap[code] == cmap[alias], hex(code)
    assert outlines[f'{code:04X}'] == outlines[f'{alias:04X}']

def layer(code):
    glyph = font['glyf'][cmap[code]]
    assert outlines[f'{code:04X}']['viewBox'] == '0 -500 500 500', hex(code)
    assert 0 <= glyph.xMin < glyph.xMax <= 500 and 0 <= glyph.yMin < glyph.yMax <= 500
    return glyph

assert layer(0xE813).yMax <= 250 <= layer(0xE812).yMin
assert layer(0xEB85).yMax < layer(0xEB83).yMin
assert layer(0xEBFF).xMax < 250 < layer(0xF0B8).xMin
assert layer(0xF175).numberOfContours == 2  # isolated pause bars
assert layer(0xF8C0).xMax < 250 and layer(0xF8C2).yMax <= 255
for outer, inner in [(0xF136, 0xF137), (0xF139, 0xF13A), (0xF178, 0xF179)]:
    a, b = layer(outer), layer(inner)
    assert a.xMin < b.xMin < b.xMax < a.xMax
    assert a.yMin < b.yMin < b.yMax < a.yMax
assert all(k in missing and k not in coverage for k in ('F8C3', 'F8C4'))
assert all(k not in cmap for k in range(0xE904, 0xE909))

# Solid star fractions occupy the original side of a full-em layer.
for left, right in [(0xE7C6, 0xE7C7), (0xF0CA, 0xF0CB), (0xF0CC, 0xF0CD)]:
    a, b = layer(left), layer(right)
    assert a.xMin < b.xMin and a.xMax < b.xMax
    assert a.xMin + b.xMax == a.xMax + b.xMin == 500
    assert '_filled' in coverage[f'{left:04X}']
assert layer(0xE7C6).xMax == layer(0xE7C7).xMin == 250
assert layer(0xF0CA).xMax < 250 < layer(0xF0CB).xMin
assert all('_regular' in coverage[f'{cp:04X}'] for cp in range(0xF0E5, 0xF0EB))
for left, right in [(0xEBFD, 0xEA81), (0xEBFE, 0xEA82), (0xEBFF, 0xEA83),
                    (0xEC00, 0xEA84), (0xF1D9, 0xF1D8)]:
    a, b = layer(left), layer(right)
    assert b.xMin - a.xMin == b.xMax - a.xMax == 218
    assert (a.yMin, a.yMax) == (b.yMin, b.yMax)
assert layer(0xEAA5).xMin > layer(0xEAA8).xMin
for code, stem in {'E728': 'star_line_horizontal_3', 'E77C': 'voicemail',
                   'E780': 'book_contacts', 'E81D': 'radio_button', 'EC43': 'radio_button',
                   'E8BA': 'image_alt_text', 'E910': 'mention', 'ED5A': 'clock',
                   'EC87': 'edit', 'EE6F': 'barcode_scanner', 'F7EC': 'clipboard_task'}.items():
    assert coverage[code].startswith('ic_fluent_' + stem + '_'), code
assert cmap[0xE81D] != cmap[0xE707] and cmap[0xE8BA] != cmap[0xE7F0]
assert cmap[0xEBB6] != cmap[0xEBC0] and cmap[0xEC87] != cmap[0xEC88]
assert all(k in missing and k not in coverage for k in ('E826', 'E839', 'E914', 'E967', 'EAD8', 'EBC3',
                                       'EDE4', 'F0F7', 'F0F8', 'F3CC', 'F3CD'))

if len(sys.argv) > 1:
    baseline = Path(sys.argv[1])
    old = TTFont(baseline / 'WinUIOnWeb-FluentIcons.woff2')
    old_coverage = json.loads((baseline / 'FluentIconCoverage.json').read_text(encoding='utf-8'))
    corrected = {int(code, 16) for code in sys.argv[2:]} | {int(code,16) for code in missing}
    assert all(coverage.get(code) == name for code, name in old_coverage.items() if int(code, 16) not in corrected)
    failures = [f'{c:04X}' for c in old.getBestCmap() if c not in corrected and (c not in cmap or glyph_data(old,c) != glyph_data(font,c))]
    assert not failures, f'Changed existing outlines/metrics: {failures}'
    print(f'Existing {len(old_coverage) - len(corrected)} mappings and metrics preserved.')
covered = sum(int(item['Code'],16) in cmap for item in icons)
print(f'{covered}/{len(icons)} Gallery assets render, {len(cmap)} total compatible code points.')


# User-confirmed matches remain, and deliberately missing Windows glyphs must
# not be reintroduced by an authored outline, automatic match or legacy alias.
assert len(review['chosen']) == 86 and len(review['missing']) == 464
for code, name in review['chosen'].items():
    assert coverage[code] == name, (code, coverage[code], name)
assert len(missing) == 471
for code in missing:
    assert code not in coverage and code not in outlines and int(code, 16) not in cmap, code
authored = json.loads((root / 'scripts/fluent-icon-authored.json').read_text(encoding='utf-8'))
assert len(authored) == 31 and not set(authored).intersection(missing)
assert all(coverage[code] == 'wow_' + data['name'] for code, data in authored.items() if code not in {'E93A','EA83','EA84'})
# These earlier source drawings were already superseded by upstream aliases.
assert coverage['E93A'] == 'ic_fluent_expand_up_right_24_regular'
assert coverage['EA83'] == 'ic_fluent_dismiss_24_filled'
assert coverage['EA84'] == 'ic_fluent_important_24_filled'
assert covered == 1110 and len(icons) == 1574 and len(cmap) == 1303
assert coverage['E8FC'] == coverage['E1E4'] == 'wow_GoToStart'
print('86 user decisions preserved; 464 intentionally missing codes and 7 legacy aliases remain unassigned; 31 authored glyphs.')
