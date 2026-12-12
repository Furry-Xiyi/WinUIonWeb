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
    if transform not in {"", "mirror", "rotate-90"}:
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

for code in sorted(catalog.keys() | aliases.keys()):
    stem, style, transform = aliases.get(code, (catalog.get(code, ""), "regular", ""))
    font, entries = sources[style]
    entry = entries.get(normalized(stem))
    if not entry and code in aliases:
        raise ValueError(f"Unresolved override {code:04X}: {stem}:{style}")
    if not entry:
        continue
    assignments[code] = style, entry, transform

for old, new in symbols.items():
    if new in assignments:
        assignments.setdefault(old, assignments[new])

for code, (style, (_, original, fluent_name), transform) in sorted(assignments.items()):
    font = sources[style][0]
    scale = scales.get(f"{code:04X}", 1.0)
    key = style, original, scale, transform
    if key not in copied:
        name = f"icon{len(copied):04d}"
        source_set = glyph_sets[style]
        drawing = DecomposingRecordingPen(source_set)
        source_set[original].draw(drawing)
        pen = TTGlyphPen(None)
        if scale != 1 or transform:
            bounds = BoundsPen(source_set)
            drawing.replay(bounds)
            left, bottom, right, top = bounds.bounds
            x, y = (left + right) / 2, (bottom + top) / 2
            # Match the original footprint while retaining the visual center.
            drawing.replay(TransformPen(pen, outline_transform(transform, x, y, scale)))
        else:
            drawing.replay(pen)
        glyphs[name] = pen.glyph()
        # Decomposition removes the upstream font's empty origin contours.
        # TrueType positions ink relative to hmtx.lsb, so retain the
        # advance but derive the bearing from the actual emitted outline.
        glyphs[name].recalcBounds(None)
        advance, _ = font["hmtx"].metrics[original]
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
for (style, original, _scale, transform), glyph in copied.items():
    glyph_set = glyph_sets[style]
    path = SVGPathPen(glyph_set)
    bounds = BoundsPen(glyph_set)
    output_transform = Transform(1, 0, 0, -1, 0, 0)
    if transform:
        original_bounds = BoundsPen(glyph_set)
        glyph_set[original].draw(original_bounds)
        x1, y1, x2, y2 = original_bounds.bounds
        output_transform = output_transform.transform(outline_transform(transform, (x1 + x2) / 2, (y1 + y2) / 2))
    for target in (path, bounds):
        glyph_set[original].draw(TransformPen(target, output_transform))
    if bounds.bounds:
        left, top, right, bottom = bounds.bounds
        outline = {"viewBox": f"{left:g} {top:g} {right-left:g} {bottom-top:g}", "d": path.getCommands()}
        for code, mapped in cmap.items():
            if mapped == glyph:
                outlines[descriptions[f"{code:04X}"]] = outline
(CATALOG / "FluentOutlines.json").write_text(
    json.dumps(outlines, separators=(",", ":")) + "\n", encoding="utf-8")
