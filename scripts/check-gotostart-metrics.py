"""Compare the authored GoToStart shape with the installed Segoe Fluent glyph.
Windows is used only as a visual regression reference and never as build input.
Requires fonttools[woff] and Pillow on Windows.
"""
from io import BytesIO
from pathlib import Path
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
font = TTFont(root / "src/assets/Fonts/WinUIOnWeb-FluentIcons.woff2")
cmap = font.getBestCmap()
assert cmap[0xE8FC] == cmap[0xE1E4]
name = cmap[0xE8FC]
assert font["glyf"][name].numberOfContours == 7
assert font["hmtx"][name][0] == font["head"].unitsPerEm == 500
font.flavor = None
data = BytesIO()
font.save(data)
segoe = Path("C:/Windows/Fonts/SegoeIcons.ttf")
for size in (16, 20, 24, 32, 48, 64, 128):
    masks = []
    for source in (str(segoe), BytesIO(data.getvalue())):
        face = ImageFont.truetype(source, size)
        mask = Image.new("L", (size * 2, size * 2))
        ImageDraw.Draw(mask).text((size // 2, size + size // 2), "\uE8FC",
                                 font=face, fill=255, anchor="ls")
        masks.append(list(mask.getdata()))
    score = sum(min(a,b) for a,b in zip(*masks)) / sum(max(a,b) for a,b in zip(*masks))
    assert score >= .94, (size, score)
    print(f"{size} DIP: native mask overlap {score:.2%}")
