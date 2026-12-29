"""Cut the site's fonts down to the characters, weights and features it uses.

Run it after a new character or weight, with npm's packages installed (they have the two Geist fonts):

    pip install fonttools==4.61.1 brotli==1.2.1
    python3 scripts/subset-font.py
"""
import re
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root = Path(__file__).resolve().parents[1]
fontsource = root / "node_modules/@fontsource-variable"
revision = "b950a7257470b900078f2bf3223823a8602de7e1"
noto_url = f"https://raw.githubusercontent.com/google/fonts/{revision}/ofl/notosanstc/NotoSansTC%5Bwght%5D.ttf"
noto_digest = "864727d210d54f2537bbe23b3a839436c3992af72de9322af5270897246bd44f"

weights = (400, 700)
# Those of `body` and `tabular-nums`, and what browsers use of themselves to set Latin and Chinese.
features = ["kern", "liga", "calt", "tnum", "ccmp", "locl", "mark", "mkmk", "palt", "halt", "chws"]
sources = "".join(
    path.read_text("utf-8")
    for directory in ("app", "components")
    for pattern in ("*.ts*", "*.css")
    for path in (root / directory).rglob(pattern)
)
written_out = re.sub(
    r"\\u\{([0-9a-fA-F]+)\}|\\u([0-9a-fA-F]{4})",
    lambda escape: chr(int(escape[1] or escape[2], 16)),
    sources,
)
characters = "".join(sorted({c for c in written_out if not c.isascii()}))
latin = "".join(map(chr, range(0x20, 0x7F)))


def reload(font: TTFont) -> tuple[bytes, TTFont]:
    """What is saved, and the font as read back from it: cut twice in memory, some tables would not fit the others."""
    saved = BytesIO()
    font.save(saved)
    return saved.getvalue(), TTFont(BytesIO(saved.getvalue()), recalcTimestamp=False)


def cut(source: bytes, name: str, text: str) -> None:
    font = TTFont(BytesIO(source), recalcTimestamp=False)
    _, font = reload(instantiateVariableFont(font, {"wght": weights}))
    # The tables for vertical text are left out too.
    subsetter = Subsetter(Options(layout_features=features, drop_tables=[*Options().drop_tables, "vhea", "vmtx"], notdef_outline=True, hinting=False))
    subsetter.populate(text=text)
    subsetter.subset(font)
    font.flavor = "woff2"
    saved, _ = reload(font)
    (root / f"app/fonts/{name}.woff2").write_bytes(saved)
    print(f"{name}: {len(saved) / 1024:.1f} KiB")


noto = urlopen(noto_url).read()
if sha256(noto).hexdigest() != noto_digest:
    raise ValueError("Unexpected Noto Sans TC source")
cut(noto, "NotoSansTC", characters)
cut((fontsource / "geist/files/geist-latin-wght-normal.woff2").read_bytes(), "Geist", latin + characters)
cut((fontsource / "geist-mono/files/geist-mono-latin-wght-normal.woff2").read_bytes(), "GeistMono", latin + characters)
(root / "app/fonts/characters.txt").write_text(characters + "\n", "utf-8")
