"""Install the complete pinned upstream icon catalog without changing WinUI PUA mappings.

Usage: python scripts/build-fluent-system-catalog.py official-upstream.tar.gz
The archive must be GitHub's archive for the commit below. It is read, never extracted.
"""
import hashlib
import json
import re
import sys
import tarfile
from pathlib import Path
from xml.etree import ElementTree

PIN = "e4d15eae757a9b04c9b22186c0b1806f7a7134cc"
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src/assets/FluentSystem"
FACES = ("Regular", "Filled", "Light", "Resizable")
KINDS = ("regular", "filled", "light", "color", "resizable")
GLYPH = re.compile(r"ic_fluent_(.+?)_(\d+)_(regular|filled|light|color)(?:_([a-z_]+))?")
SVG_NS = "{http://www.w3.org/2000/svg}"

def glyph_key(name):
    m = GLYPH.fullmatch(name)
    return m.groups() if m else None

def validated_svg(raw):
    if len(raw) > 100_000 or re.search(rb"<\s*!(DOCTYPE|ENTITY)\b", raw, re.I):
        raise ValueError("Unexpected SVG document")
    root = ElementTree.fromstring(raw)
    if root.tag != SVG_NS + "svg":
        raise ValueError("Unexpected SVG root")
    for node in root.iter():
        if not node.tag.startswith(SVG_NS) or not re.fullmatch(
            r"svg|g|path|rect|circle|ellipse|line|polygon|polyline|defs|clipPath|mask|linearGradient|radialGradient|stop|filter|fe[A-Za-z]+|title|desc|use",
            node.tag.removeprefix(SVG_NS),
        ):
            raise ValueError(f"Unsupported SVG element: {node.tag}")
        for attr, value in node.attrib.items():
            name = attr.rsplit("}", 1)[-1].lower()
            if name.startswith("on") or re.search(r"javascript:|@import", value, re.I):
                raise ValueError("Active SVG content is not allowed")
            if name in {"href", "src"} and not value.startswith("#"):
                raise ValueError("External SVG resource is not allowed")
            for ref in re.findall(r"url\([^)]*\)", value, re.I):
                if not re.fullmatch(r"url\(\s*#[\w-]+\s*\)", ref, re.I):
                    raise ValueError("Nonlocal SVG resource is not allowed")
    return raw.decode("utf-8").strip()

def write_json(name, data):
    (OUT / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

def main(source):
    icons, vectors, assets = {}, {}, {}
    with tarfile.open(source, "r:gz") as arc:
        by_name = {m.name: m for m in arc.getmembers() if m.isfile()}
        prefix = f"fluentui-system-icons-{PIN}/"
        def read(path):
            item = by_name[prefix + path]
            with arc.extractfile(item) as f:
                return f.read()

        font_payloads, manifest, advances = {}, {}, {}
        for face in FACES:
            stem = f"FluentSystemIcons-{face}"
            binary = read(f"fonts/{stem}.woff2")
            assert binary[:4] == b"wOF2"
            font_payloads[f"{stem}.woff2"] = binary
            manifest[f"{stem}.woff2"] = hashlib.sha256(binary).hexdigest()
            mapping = json.loads(read(f"fonts/{stem}.json"))
            advances[face] = len(mapping)
            for key, cp in mapping.items():
                variant = glyph_key(key)
                if variant is None:
                    raise ValueError(f"Unrecognized upstream font mapping: {key}")
                name, size, style, lang = variant
                assert isinstance(cp, int) and 0 <= cp <= 0x10FFFF
                atlas = "resizable" if face == "Resizable" else style
                assert atlas in KINDS
                icons.setdefault(name, {}).setdefault(atlas, []).append([int(size), cp, lang or "", style if face == "Resizable" else ""])
                if face != "Resizable":
                    assets[key] = True

        seen = set()
        for stored in by_name:
            if not stored.startswith(prefix + "assets/") or not stored.endswith(".svg") or "/SVG/" not in stored:
                continue
            file = stored.rsplit("/", 1)[-1].removesuffix(".svg")
            variant = glyph_key(file)
            if variant is None:
                raise ValueError(f"Unrecognized upstream SVG mapping: {stored}")
            name, size, style, lang = variant
            relative = stored.removeprefix(prefix)
            folders = relative.split("/")
            directory_locale = "/".join(folders[2:-2])
            key = file + ("@" + directory_locale if directory_locale else "")
            if key in seen:
                raise ValueError(f"Duplicate vector name: {stored}")
            seen.add(key)
            if not directory_locale and file in assets:
                continue
            try:
                vectors[key] = validated_svg(read(relative))
            except ValueError as ex:
                raise ValueError(f"{stored}: {ex}") from ex
            icons.setdefault(name, {}).setdefault(style, []).append([int(size), key, lang or directory_locale or "", ""])

    for variants in icons.values():
        for items in variants.values():
            items.sort(key=lambda x: (x[0], x[2], x[3], isinstance(x[1], str)))
    OUT.mkdir(parents=True, exist_ok=True)
    for file, binary in font_payloads.items():
        (OUT / file).write_bytes(binary)
    write_json("catalog.json", {name: icons[name] for name in sorted(icons)})
    write_json("vectors.json", vectors)
    write_json("provenance.json", dict(source=PIN, names=len(icons), fontGlyphs=advances, vectorVariants=len(vectors), hashes=manifest))
    print(f"{len(icons)} names, {sum(advances.values())} font entries, {len(vectors)} SVG variants.")

if __name__ == "__main__":
    main(Path(sys.argv[1]))
