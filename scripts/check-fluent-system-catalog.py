"""Verify the whole shipped Fluent catalog, font character maps, and source hashes."""
import hashlib
import json
from collections import Counter
from pathlib import Path
from fontTools.ttLib import TTFont

folder = Path(__file__).resolve().parents[1] / 'src/assets/FluentSystem'
catalog = json.loads((folder / 'catalog.json').read_text('utf-8'))
vectors = json.loads((folder / 'vectors.json').read_text('utf-8'))
provenance = json.loads((folder / 'provenance.json').read_text('utf-8'))
fonts = {}
for file, sha in provenance['hashes'].items():
    path = folder / file
    assert hashlib.sha256(path.read_bytes()).hexdigest() == sha
    fonts[file.removeprefix('FluentSystemIcons-').removesuffix('.woff2')] = TTFont(path).getBestCmap()

counts = Counter()
vector_keys = set()
for name, styles in catalog.items():
    for style, variants in styles.items():
        font = fonts.get(style.title())
        for size, value, locale, opt in variants:
            assert size > 0, (name, style, size)
            if isinstance(value, int):
                assert font is not None and value in font, (name, style, size, value)
                counts[style.title()] += 1
            else:
                assert isinstance(value, str) and value in vectors, (name, style, size, value)
                assert vectors[value].startswith('<svg'), value
                vector_keys.add(value)
assert len(catalog) == provenance['names'] == 3043
assert dict(counts) == provenance['fontGlyphs']
assert len(vector_keys) == len(vectors) == provenance['vectorVariants']
assert all(set(x) <= {'regular','filled','light','resizable','color'} for x in catalog.values())
print(f"{len(catalog)} complete names, {sum(counts.values())} verified font mappings, {len(vector_keys)} verified vector variants.")
