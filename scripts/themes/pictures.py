"""tick.svg and page.svg for every theme that has a counter.svg, made from the first of its ten little pictures.

    python3 scripts/themes/pictures.py

tick.svg is the picture by itself. page.svg is a tile that repeats behind the page: two of them, faint and a little turned.
Run it again after changing a counter.svg. A theme can also have its own: list it in DRAWN and this leaves it alone."""
import re
from pathlib import Path

DRAWN = set()  # such as ("fig", "tick")

for counter in sorted(Path("public/themes").glob("*/counter.svg")):
    svg = counter.read_text()
    defs = "".join(re.findall(r"<defs>.*?</defs>", svg, re.S))
    rest = re.sub(r"<defs>.*?</defs>", "", svg[svg.index(">") + 1 : svg.rindex("</svg>")], flags=re.S)
    one = lambda x, y, w, h: f'<svg x="{x}" y="{y}" width="{w}" height="{h}" viewBox="0 0 32 54">{rest.strip()}</svg>'
    first = re.match(r"\s*<use[^>]*/>", rest)
    if first: rest = first.group()
    files = {
        "tick": f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 54 54">{defs}{one(11, 0, 32, 54)}</svg>\n',
        "page": f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">{defs}<g opacity=".13"><g transform="rotate(-10 24 26)">{one(13, 8, 22, 37)}</g><g transform="rotate(12 72 74)">{one(61, 56, 22, 37)}</g></g></svg>\n',
    }
    for name, text in files.items():
        if (counter.parent.name, name) not in DRAWN: (counter.parent / f"{name}.svg").write_text(text)
    print(counter.parent.name, "" if first else "(no <use>, so all ten are inside)")
