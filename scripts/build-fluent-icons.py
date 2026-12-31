"""Build the bundled compatibility font from pinned Microsoft Fluent System Icons.

Usage: python scripts/build-fluent-icons.py /path/to/upstream-fonts
Requires fonttools[woff]. The input contains the official Regular/Filled TTF and
JSON files; see docs/icon-font.md. No Windows font is read by this script.
"""
import json
import math
import re
import sys
from pathlib import Path

from fontTools.misc.transform import Transform
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.svgLib.path import parse_path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(sys.argv[1])
OUT = ROOT / "src/assets/Fonts"
CATALOG = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else ROOT.parent / "WinUIonWebGallery/src/gallery/samples/Iconography"

def outline_transform(kind, x, y, scale=1.0, position=None):
    affine = Transform().translate(*(position or (x, y))).scale(scale)
    if kind == "mirror":
        affine = affine.scale(-1, 1)
    elif kind == "rotate-180":
        affine = affine.scale(-1, -1)
    elif kind == "rotate-cw-90":
        affine = affine.transform((0, -1, 1, 0, 0, 0))
    elif kind == "rotate-cw-45":
        affine = affine.rotate(-math.pi / 4)
    elif kind == "rotate-45":
        # The Fluent location arrow points northeast. WindDirection points north.
        affine = affine.rotate(math.pi / 4)
    elif kind == "rotate-90":
        # Rotate around the glyph ink center, without moving its advance.
        # A left terminal stays below, a right terminal moves above.
        affine = affine.transform((0, 1, -1, 0, 0, 0))
    return affine.translate(-x, -y)

def add_antenna_stem(drawing):
    # The pinned Fluent live icon has the two radio-wave rings already.
    # Replace its final dot contour with a hollow antenna head and a stem.
    ops = drawing.value
    starts = [i for i, (operator, _) in enumerate(ops) if operator == "moveTo"]
    assert len(starts) == 5 and ops[starts[-1]] == ("moveTo", ((250, 281),))
    del ops[starts[-1]:]
    drawing.moveTo((250, 291))
    drawing.qCurveTo((291, 291), (291, 250))
    drawing.qCurveTo((291, 221), (266, 212))
    drawing.lineTo((266, 52))
    drawing.qCurveTo((266, 36), (250, 36))
    drawing.qCurveTo((234, 36), (234, 52))
    drawing.lineTo((234, 212))
    drawing.qCurveTo((209, 221), (209, 250))
    drawing.qCurveTo((209, 291), (250, 291))
    drawing.closePath()
    drawing.moveTo((250, 272))
    drawing.qCurveTo((228, 272), (228, 250))
    drawing.qCurveTo((228, 228), (250, 228))
    drawing.qCurveTo((272, 228), (272, 250))
    drawing.qCurveTo((272, 272), (250, 272))
    drawing.closePath()


def normalized(name):
    return re.sub(r"[^a-z0-9]", "", name.lower())

def load(style):
    prefix = SOURCE / f"FluentSystemIcons-{style.title()}"
    font = TTFont(prefix.with_suffix(".ttf"))
    cmap = font.getBestCmap()
    entries = {}
    for name, code in json.loads(prefix.with_suffix(".json").read_text(encoding="utf-8")).items():
        match = re.fullmatch(rf"ic_fluent_(.+?)_(\d+)_{style}", name)
        if match and code in cmap:
            stem, size = match.groups()
            size = int(size)
            score = (abs(size - 24), -size)
            key = normalized(stem)
            entries[f"{key}@{size}"] = (score, cmap[code], name)
            if key not in entries or score < entries[key][0]:
                entries[key] = (score, cmap[code], name)
    return font, entries

sources = {kind: load(kind) for kind in ("regular", "filled")}
regular = sources["regular"][0]
upm = regular["head"].unitsPerEm
assert sources["filled"][0]["head"].unitsPerEm == upm
catalog = {int(x["Code"], 16): x["Name"] for x in json.loads(
    (CATALOG / "IconsData.json").read_text(encoding="utf-8-sig"))}
aliases = {}
for line in (ROOT / "scripts/fluent-icon-aliases.txt").read_text(encoding="utf-8-sig").splitlines():
    line = line.partition("#")[0].strip()
    if not line:
        continue
    code, value = line.split()
    stem, style, transform = (value.split(":") + ["", ""])[:3]
    if transform not in {"", "mirror", "rotate-cw-90", "rotate-cw-45", "rotate-45", "rotate-90", "rotate-180", "antenna-stem"}:
        raise ValueError(f"Unsupported outline transform {transform!r}")
    if int(code, 16) in aliases:
        raise ValueError(f"Duplicate alias {code}")
    aliases[int(code, 16)] = (stem, style or "regular", transform)

symbols = {}
for symbol, old_code, new_code in re.findall(
        r"(\w+): \[0x([0-9a-f]+), 0x([0-9a-f]+)\]",
        (ROOT / "src/components/symbolGlyphs.ts").read_text(encoding="utf-8-sig"), re.I):
    symbols[int(old_code, 16)] = int(new_code, 16)
    catalog.setdefault(int(new_code, 16), symbol)

# Prefer explicit semantic translations when a Windows name differs from Fluent.
glyphs = {".notdef": TTGlyphPen(None).glyph()}
metrics = {".notdef": (upm, 0)}
cmap, descriptions, copied, assignments = {}, {}, {}, {}
scales = json.loads((ROOT / "scripts/fluent-icon-size-adjustments.json").read_text(encoding="utf-8"))
glyph_sets = {kind: font.getGlyphSet() for kind, (font, _) in sources.items()}

authored = {int(code, 16): data for code, data in json.loads(
    (ROOT / "scripts/fluent-icon-authored.json").read_text(encoding="utf-8")).items()}
# Reviewed missing glyphs remain intentionally unassigned: do not resurrect a
# rejected automatic name match or a legacy Symbol alias when rebuilding.
review = json.loads((ROOT / "scripts/fluent-icon-reviewed-choices.json").read_text(encoding="utf-8"))
missing = {int(code, 16) for code in review["missing"]}
missing.update(old for old, new in symbols.items() if new in missing)
if missing.intersection(authored) or missing.intersection(aliases):
    raise ValueError("Reviewed missing glyphs must not have authored outlines or aliases.")
if upm != 500:
    raise ValueError("Authored outlines use the pinned Fluent font's 500-unit em.")

def lookup(entries, stem):
    name, separator, size = stem.partition("@")
    key = normalized(name) + (f"@{size}" if separator else "")
    return entries.get(key)

def read_outline(style, original, transform):
    source_set = glyph_sets.get(style)
    if style == "authored":
        drawing = DecomposingRecordingPen({})
        parse_path(authored[original]["d"], drawing)
    else:
        drawing = DecomposingRecordingPen(source_set)
        source_set[original].draw(drawing)
        if transform == "antenna-stem":
            add_antenna_stem(drawing)
    return drawing

# Identical names can denote different operations. DeleteLines is a handwriting
# stroke in Segoe, but the Fluent icon depicts a trash bin with text.
# Badge is a shield-shaped emblem in Segoe, a notification dot in Fluent.
# BarcodeScanner in Segoe is a handheld reader. Its Fluent namesake
# is the viewfinder used by GenericScan. A Start menu is distinct from an app folder.
skip_automatic = {0xE8FC, 0xEC1B, 0xEC5A, 0xF7AF, 0xF7B0}
for code in sorted(catalog.keys() | aliases.keys() | authored.keys()):
    if code in missing:
        continue
    if code in authored and code not in aliases:
        display_name = authored[code]["name"]
        assignments[code] = "authored", ((), code, f"wow_{display_name}"), ""
        continue
    if code in skip_automatic and code not in aliases:
        continue
    stem, style, transform = aliases.get(code, (catalog.get(code, ""), "regular", ""))
    font, entries = sources[style]
    entry = lookup(entries, stem)
    if not entry and code in aliases:
        raise ValueError(f"Unresolved override {code:04X}: {stem}:{style}")
    if not entry:
        continue
    assignments[code] = style, entry, transform

for old, new in symbols.items():
    if old not in missing and new in assignments:
        assignments.setdefault(old, assignments[new])

layered_codes = {
    # Mirror fractional fills across the whole em, not within the ink fragment.
    0xE7C6, 0xE7C7, 0xF0CA, 0xF0CB, 0xF0CC, 0xF0CD,
    0xE76D, 0xE829, 0xE88F, 0xE7E6, 0xE82A, 0xE891,
    0xE75C, 0xE82B, 0xE82C, 0xED63, 0xF0C6, 0xEDFB, 0xF0C7,
}

# Standalone layers need an explicit ink center in the 500-unit em (y up).
# Keep a full-em SVG viewBox so export does not recenter these fragments.
layer_centers = {
    0xE7A5: (453, 376), 0xE812: (250, 372), 0xE813: (250, 128),
    0xE83A: (390, 110), 0xE843: (76, 100), 0xE880: (66, 434),
    0xE887: (70, 405), 0xE889: (65, 420), 0xE998: (358, 141),
    0xE9AE: (234, 234), 0xE9B0: (106, 260), 0xEB33: (220, 235),
    0xEB34: (219, 219), 0xEB5B: (358, 141), 0xEB83: (218, 443),
    0xEB85: (218, 255), 0xEBD5: (406, 125), 0xEBE6: (250, 171),
    0xEBFD: (141, 141), 0xEBFE: (141, 141), 0xEBFF: (141, 141),
    0xEC00: (141, 125), 0xEC1E: (96, 404), 0xEC83: (406, 406),
    0xF0B6: (390, 110), 0xF0B7: (400, 110), 0xF0B8: (390, 110),
    0xF12F: (390, 110), 0xF136: (234, 234), 0xF137: (234, 234),
    0xF138: (234, 234), 0xF139: (234, 231), 0xF13A: (234, 231),
    0xF13B: (234, 195), 0xF13C: (234, 227), 0xF13D: (234, 234),
    0xF13E: (234, 234), 0xF140: (234, 234), 0xF141: (234, 234),
    0xF142: (234, 242), 0xF175: (390, 110), 0xF178: (234, 234),
    0xF179: (234, 234), 0xF1D9: (141, 133), 0xF658: (406, 125),
    0xF83F: (358, 141), 0xF8C0: (112, 359), 0xF8C2: (250, 168),
    0xF8C5: (120, 145), 0xF8C6: (162, 177), 0xF8C7: (204, 208),
    0xF8C8: (245, 240),
    # Right-side status badges and the two single-arc Wi-Fi animation frames.
    0xEA81: (359, 141), 0xEA82: (359, 141), 0xEA83: (359, 141),
    0xEA84: (359, 125), 0xEAA5: (250, 215), 0xEAA8: (250, 262),
    0xF1D8: (359, 133),
    # Flick indicators occupy opposite edges. Eraser sizes share the same square.
    0xE935: (250, 127), 0xE936: (250, 373), 0xE937: (127, 250), 0xE938: (373, 250),
    0xF129: (250, 250), 0xF12A: (250, 250), 0xF169: (250, 250),
    0xE871: (359, 141), 0xEB59: (389, 125), 0xED2E: (359, 141), 0xED30: (111, 250),
    0xEDAF: (250, 250), 0xEDB0: (250, 250), 0xF143: (234, 234),
    0xF386: (359, 141), 0xF809: (405, 125),
}
layered_codes.update(layer_centers)
layered_codes.update({0xE881,0xE882,0xE883,0xE884,0xE885,0xE886,0xE888,0xE911,0xE9AD,0xEA21,0xEA50,0xEAA1,0xEAA2,0xEAA3,0xEB57,0xEB58,0xEB82,0xEB84,0xEB86,0xEB87,0xEB88,0xEB89,0xEB8A,0xEB8B,0xEB8C,0xEB8D,0xF3CC,0xF3CD,0xF5AA,0xF8C1,0xF8C3,0xF8C4,0xF8C9,0xF8CA,0xF8CB,0xF8CC})
transforms = {}
# These four Windows scroll-caret symbols are defined on a full 8 DIP icon
# cell. Fit the redistributable Fluent caret outline to the native ink extent
# and center it in the em; do not copy the Windows font itself.
scroll_caret_extents = {
    0xEDD9: (.75, 1), 0xEDDA: (.75, 1),
    0xEDDB: (1, .75), 0xEDDC: (1, .75),
}

for code, (style, (_, original, fluent_name), transform) in sorted(assignments.items()):
    scale = scales.get(f"{code:04X}", 1.0)
    position = None if style == "authored" and authored[original].get("fixedPosition") else layer_centers.get(code)
    caret_extent = scroll_caret_extents.get(code)
    key = style, original, scale, transform, code in layered_codes, position, caret_extent
    if key not in copied:
        name = f"icon{len(copied):04d}"
        source_set = glyph_sets.get(style)
        drawing = read_outline(style, original, transform)
        pen = TTGlyphPen(None)
        if scale != 1 or transform or position or caret_extent:
            bounds = BoundsPen(source_set)
            drawing.replay(bounds)
            left, bottom, right, top = bounds.bounds
            x, y = (upm / 2, upm / 2) if code in layered_codes and not position else ((left + right) / 2, (bottom + top) / 2)
            if caret_extent:
                sx, sy = (upm * caret_extent[0] / (right-left), upm * caret_extent[1] / (top-bottom))
                affine = Transform(sx, 0, 0, sy, upm/2 - sx*(left+right)/2, upm/2 - sy*(bottom+top)/2)
            else:
                affine = outline_transform(transform, x, y, scale, position)
            transforms[key] = affine
            drawing.replay(TransformPen(pen, affine))
        else:
            drawing.replay(pen)
        glyphs[name] = pen.glyph()
        # Decomposition removes the upstream font's empty origin contours.
        # TrueType positions ink relative to hmtx.lsb, so retain the
        # advance but derive the bearing from the actual emitted outline.
        glyphs[name].recalcBounds(None)
        advance = upm if style == "authored" else sources[style][0]["hmtx"].metrics[original][0]
        metrics[name] = (advance, glyphs[name].xMin)
        copied[key] = name
    cmap[code] = copied[key]
    descriptions[f"{code:04X}"] = fluent_name + (f" ({transform})" if transform else "")

builder = FontBuilder(upm, isTTF=True)
builder.setupGlyphOrder(list(glyphs))
builder.setupCharacterMap(cmap)
builder.setupGlyf(glyphs)
builder.setupHorizontalMetrics(metrics)
asc, desc, gap = (regular["hhea"].ascent, regular["hhea"].descent, regular["hhea"].lineGap)
builder.setupHorizontalHeader(ascent=asc, descent=desc, lineGap=gap)
builder.setupNameTable({
    "familyName": "WinUIOnWeb Fluent Icons", "styleName": "Regular",
    "uniqueFontIdentifier": "WinUIOnWebFluentIcons-1", "fullName": "WinUIOnWeb Fluent Icons",
    "psName": "WinUIOnWebFluentIcons", "version": "Version 1.000",
    "copyright": "Copyright (c) Microsoft Corporation. All rights reserved.",
    "licenseDescription": "MIT License. See THIRD_PARTY_NOTICES.md and FluentSystemIcons.LICENSE.txt.",
})
builder.setupOS2(sTypoAscender=asc, sTypoDescender=desc, sTypoLineGap=gap, usWinAscent=asc, usWinDescent=-desc)
builder.setupPost()
builder.setupMaxp()
builder.font.recalcTimestamp = False
builder.font["head"].created = builder.font["head"].modified = 3860000000
builder.font.flavor = "woff2"
builder.save(OUT / "WinUIOnWeb-FluentIcons.woff2")
(CATALOG / "FluentIconCoverage.json").write_text(
    json.dumps(dict(sorted(descriptions.items())), indent=2) + "\n", encoding="utf-8")
print(f"{len(cmap)} compatible code points, {len(copied)} distinct Fluent outlines.")


# Export only the redistributable outlines actually included in the webfont.
outlines = {}
codes_by_glyph = {}
for code, glyph in cmap.items():
    codes_by_glyph.setdefault(glyph, []).append(code)

for key, glyph in copied.items():
    style, original, _, transform, shared_origin, _, _ = key
    glyph_set = glyph_sets.get(style)
    path = SVGPathPen(glyph_set)
    bounds = BoundsPen(glyph_set)
    output_transform = Transform(1, 0, 0, -1, 0, 0)
    drawing = read_outline(style, original, transform)
    if key in transforms:
        output_transform = output_transform.transform(transforms[key])
    for target in (path, bounds):
        drawing.replay(TransformPen(target, output_transform))
    if bounds.bounds:
        left, top, right, bottom = bounds.bounds
        viewbox = f"0 {-asc:g} {metrics[glyph][0]:g} {asc-desc:g}" if shared_origin else (
            f"{left:g} {top:g} {right-left:g} {bottom-top:g}"
        )
        for code in codes_by_glyph[glyph]:
            outlines[f"{code:04X}"] = {"viewBox": viewbox, "d": path.getCommands()}
(CATALOG / "FluentOutlines.json").write_text(
    json.dumps(outlines, separators=(",", ":")) + "\n", encoding="utf-8")
