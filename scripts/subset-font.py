"""Refresh the local variable font after adding new characters to the site."""
from hashlib import sha256
from pathlib import Path
from subprocess import run
from sys import executable
from tempfile import TemporaryDirectory
from urllib.request import urlretrieve

root = Path(__file__).resolve().parents[1] / "app"
revision = "b950a7257470b900078f2bf3223823a8602de7e1"
url = f"https://raw.githubusercontent.com/google/fonts/{revision}/ofl/notosanstc/NotoSansTC%5Bwght%5D.ttf"
characters = sorted({c for p in root.rglob("*.ts*") for c in p.read_text() if not c.isascii()})
with TemporaryDirectory() as temp:
    source = Path(temp) / "NotoSansTC.ttf"
    urlretrieve(url, source)
    if sha256(source.read_bytes()).hexdigest() != "864727d210d54f2537bbe23b3a839436c3992af72de9322af5270897246bd44f":
        raise ValueError("Unexpected Noto Sans TC source")
    run([executable, "-m", "fontTools.subset", source, "--flavor=woff2",
         "--text=" + "".join(characters), "--layout-features=*",
         f"--output-file={root}/fonts/NotoSansTC.woff2"], check=True)
    (root / "fonts/characters.txt").write_text("".join(characters) + "\n")
