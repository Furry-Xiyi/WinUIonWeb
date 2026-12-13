"""Build the bundled compatibility font from pinned Microsoft Fluent System Icons.

Usage: python scripts/build-fluent-icons.py /path/to/upstream-fonts
Requires fonttools[woff]. The input contains the official Regular/Filled TTF and
JSON files; see docs/icon-font.md. No Windows font is read by this script.
"""
import json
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

def outline_transform(kind, x, y, scale=1.0):
    affine = Transform().translate(x, y).scale(scale)
    if kind == "mirror":
        affine = affine.scale(-1, 1)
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
    if transform not in {"", "mirror", "rotate-90", "antenna-stem"}:
        raise ValueError(f"Unsupported outline transform {transform!r}")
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

for code in sorted(catalog.keys() | aliases.keys() | authored.keys()):
    if code in authored:
        display_name = authored[code]["name"]
        assignments[code] = "authored", ((), code, f"wow_{display_name}"), ""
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
    if new in assignments:
        assignments.setdefault(old, assignments[new])

layered_codes = {
    0xE76D, 0xE829, 0xE88F, 0xE7E6, 0xE82A, 0xE891,
    0xE75C, 0xE82B, 0xE82C, 0xED63, 0xF0C6, 0xEDFB, 0xF0C7,
}

for code, (style, (_, original, fluent_name), transform) in sorted(assignments.items()):
    scale = scales.get(f"{code:04X}", 1.0)
    key = style, original, scale, transform, code in layered_codes
    if key not in copied:
        name = f"icon{len(copied):04d}"
        source_set = glyph_sets.get(style)
        drawing = read_outline(style, original, transform)
        pen = TTGlyphPen(None)
        if scale != 1 or transform:
            bounds = BoundsPen(source_set)
            drawing.replay(bounds)
            left, bottom, right, top = bounds.bounds
            x, y = (upm / 2, upm / 2) if code in layered_codes else ((left + right) / 2, (bottom + top) / 2)
            # Match the original footprint while retaining the visual center.
            drawing.replay(TransformPen(pen, outline_transform(transform, x, y, scale)))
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

for (style, original, scale, transform, shared_origin), glyph in copied.items():
    glyph_set = glyph_sets.get(style)
    path = SVGPathPen(glyph_set)
    bounds = BoundsPen(glyph_set)
    output_transform = Transform(1, 0, 0, -1, 0, 0)
    drawing = read_outline(style, original, transform)
    if transform or scale != 1:
        ink = BoundsPen(glyph_set)
        drawing.replay(ink)
        x1, y1, x2, y2 = ink.bounds
        x, y = (upm / 2, upm / 2) if shared_origin else ((x1 + x2) / 2, (y1 + y2) / 2)
        output_transform = output_transform.transform(outline_transform(transform, x, y, scale))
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
