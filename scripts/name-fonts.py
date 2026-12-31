"""Cuts the script fonts down to the letters used in place names, so a page of names needs a few KB, not 700.
Other text in these scripts still uses the full fonts. Run after changing names: python3 scripts/name-fonts.py (needs fonttools, brotli)."""
import json, glob, os, unicodedata
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
RANGES = {"devanagari": (0x900, 0x97F), "tamil": (0xB80, 0xBFF), "telugu": (0xC00, 0xC7F), "malayalam": (0xD00, 0xD7F), "kannada": (0xC80, 0xCFF), "bangla": (0x980, 0x9FF)}
used = {ord(c) for d in json.load(open("content/destinations.json")) for n in [(d["hindi"] or "") + (d["local_name"] or "")] for c in n + unicodedata.normalize("NFD", n)}
css = "/* Made by scripts/name-fonts.py. The fonts are Anek, SIL Open Font License. */\n"
for name, (lo, hi) in RANGES.items():
    chars = sorted(c for c in used if lo <= c <= hi)
    if not chars: continue
    # Letters join through vowel signs that do not appear in the text itself, so every sign of the script stays.
    signs = [c for c in range(lo, hi + 1) if unicodedata.category(chr(c))[0] == "M"]
    src = [f for f in glob.glob(f"node_modules/@fontsource-variable/anek-{name}/files/*-wght-normal.woff2") if "latin" not in f and f"-{'bengali' if name == 'bangla' else name}-wght" in f][0]
    f = instantiateVariableFont(TTFont(src), {"wght": 450}); o = subset.Options(); o.layout_features = ["*"]; o.flavor = "woff2"
    s = subset.Subsetter(o); s.populate(unicodes=chars + signs + [0x20, 0x200C, 0x200D]); s.subset(f); f.flavor = "woff2"; out = f"public/fonts/names-{name}.woff2"; f.save(out)
    css += f'@font-face {{ font-family: "Place Names"; src: url("/fonts/names-{name}.woff2") format("woff2"); font-display: swap; unicode-range: U+20, {", ".join(f"U+{c:X}" for c in chars)}; }}\n'
    print(name, len(chars), os.path.getsize(out))
open("src/app/names.css", "w").write(css)
