"""Audit the shipped Fluent-to-WinUI codepoint table, including unresolved names."""
import argparse
import json
import re
from pathlib import Path
from fontTools.ttLib import TTFont

p = argparse.ArgumentParser()
p.add_argument("--baseline", type=Path, help="previous FluentIconCoverage.json")
p.add_argument("--output", required=True, type=Path)
args = p.parse_args()

root = Path(__file__).resolve().parents[1]
gallery = root.parent / "WinUIonWebGallery"
catalog = gallery / "src/gallery/samples/Iconography"
font_path = root / "src/assets/Fonts/WinUIOnWeb-FluentIcons.woff2"

def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))

reference = read(catalog / "IconsData.json")
coverage = read(catalog / "FluentIconCoverage.json")
font = TTFont(font_path)
cmap = {f"{n:04X}": glyph for n, glyph in font.getBestCmap().items()}
if set(cmap) != set(coverage):
    raise ValueError("Font cmap and Gallery coverage JSON do not match.")

baseline = read(args.baseline) if args.baseline else coverage
reference_codes = {entry["Code"].upper(): entry["Name"] for entry in reference}
missing = {code: name for code, name in reference_codes.items() if code not in cmap}
added = {k: v for k, v in coverage.items() if k not in baseline}
corrected = {k: (baseline[k], v) for k, v in coverage.items() if k in baseline and baseline[k] != v}
catalog_covered = len(reference_codes) - len(missing)

used = set()
literal = re.compile(r"(?:&#x|\\u\{?|\b0x)([ef][a-f0-9]{3})(?![a-z0-9])", re.I)
for src in (root / "src/components", gallery / "src/gallery"):
    for path in src.rglob("*"):
        if path.suffix.lower() not in {".vue", ".xaml", ".ts", ".tsx", ".css"}:
            continue
        if {"assets", "Strings", "Iconography"} & set(path.relative_to(src).parts):
            continue
        for value in literal.findall(path.read_text(encoding="utf-8-sig")):
            if int(value, 16) <= 0xF8FF:
                used.add(value.upper())

rows = [
    "# WinUI on Web Fluent 图标码位核对",
    "",
    f"- WinUI Gallery 官方目录：{len(reference_codes)} 个不同码位，实测字体覆盖 {catalog_covered}，未映射 {len(missing)}。",
    f"- 整个随包 WOFF2：{len(cmap)} 个码位，{len(set(cmap.values()))} 个不同字形；包含目录之外的 MDL2 兼容码。",
    f"- 组件和 Gallery 源码中扫描到 {len(used)} 个直接引用的私用区码位，其中 {len(used - cmap.keys())} 个不在随包字体中。此项不包括运行时拼接。",
    f"- 相对基线补入 {len(added)} 个码位。没有用 Windows 专有字体补图。",
    "- 上游 Fluent 名称列表示兼容替代，不保证与 Segoe 原字形逐像素相同。未映射不等于上游必然不存在同义图标，只表示当前没有经核对的对应。",
    "",
    "来源：[WinUI Gallery 官方 Iconography](https://github.com/microsoft/WinUI-Gallery/tree/07ff476140efb9ed8de5e4778160b34d8bbf358f/WinUIGallery/Samples/Iconography) · [Fluent System Icons 上游字体](https://github.com/microsoft/fluentui-system-icons/tree/e4d15eae757a9b04c9b22186c0b1806f7a7134cc/fonts)",
    "",
    "## 本轮新增",
    "",
    "| WinUI 码位 | 官方名 | Fluent 字形 |",
    "|---|---|---|",
]
rows.extend(f"| `U+{code}` | {reference_codes.get(code, '—')} | `{name}` |" for code, name in sorted(added.items()))
if corrected:
    rows += ["", "## 已修正的旧映射", "", "| WinUI 码位 | 官方名 | 原 Fluent 字形 | 新 Fluent 字形 |", "|---|---|---|---|"]
    rows.extend(
        f"| `U+{code}` | {reference_codes.get(code, '-')} | `{old}` | `{new}` |"
        for code, (old, new) in sorted(corrected.items())
    )
rows += ["", "## 仍未映射的 WinUI 码位", "", "| WinUI 码位 | 官方名 |", "|---|---|"]
rows.extend(f"| `U+{code}` | {name} |" for code, name in sorted(missing.items()))
rows += ["", "## 随包字体的完整码位表", "", "| WinUI 码位 | 官方名 | Fluent 字形 |", "|---|---|---|"]
rows.extend(f"| `U+{code}` | {reference_codes.get(code, '兼容别名')} | `{name}` |" for code, name in sorted(coverage.items()))
args.output.write_text("\n".join(rows).replace("\\`", "`") + "\n", encoding="utf-8")
