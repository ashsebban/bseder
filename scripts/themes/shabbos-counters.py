"""Makes the ten little pictures for the Shabbos themes (public/themes/<name>/counter.svg) out of their own drawings: the Kiddush cup,
the Havdalah candle, a Shabbos candle and a challah, copied exactly. Run from any directory: python3 scripts/themes/shabbos-counters.py
"""
from pathlib import Path
import re

THEMES = Path(__file__).resolve().parents[2] / "public/themes"
STRETCH = 1.42  # The page draws the row lower than it is here, so each picture is stretched taller to come out right.

# theme: (its drawing, the group to copy, that picture's left, top, width and height there, and how tall it should be in the row)
PICTURES = {
    "kiddush": ("day", '<g class="kd-cup">', (-28, -62.8, 56, 65.8), 25),
    "havdalah": ("night", '<g class="hv-place" style="--hv-place:2">', (356.8, 28, 30.4, 89.2), 34),
    "shabbos-candles": ("night", 'id="g447">', (315.5, 5.8, 29.3, 123.2), 34),
    "challah": ("night", '<g class="cs-baked">', (249.2, 74.8, 104.8, 31.2), 8.6),
}


def group(svg, mark):
    """The whole group that starts with this mark."""
    start = depth = svg.rindex("<g", 0, svg.index(mark) + 3)
    depth = 0
    for tag in re.finditer(r"<g\b[^>]*>|</g>", svg[start:]):
        depth += -1 if tag.group(0) == "</g>" else 1
        if not depth: return svg[start:start + tag.end()]


def needed(svg, body):
    """The gradients and patterns the picture uses, and the ones those use."""
    found, look = {}, [body]
    while look:
        for name in re.findall(r'(?:url\(#|href="#)([^")]+)', look.pop()):
            if name in found: continue
            tag = re.search(r'<(\w+)\b[^>]*\bid="%s"[^>]*?(?:/>|>.*?</\1>)' % re.escape(name), svg, re.S)
            found[name] = tag.group(0)
            look.append(tag.group(0))
    return "".join(reversed(found.values()))


def main():
    for theme, (mode, mark, (x, y, w, h), tall) in PICTURES.items():
        svg = (THEMES / theme / f"{mode}.svg").read_text()
        body = re.sub(r'<[^>]*class="[^"]*glow[^>]*/>', "", group(svg, mark))  # the glow is for a dark room, not a row of ten
        body = re.sub(r'\s(?:class|style)="[^"]*"', "", body)
        k = tall / h
        row = "".join(f'<use href="#one" transform="translate({16 + 32 * i} {24.5 if i % 2 else 29.5}) scale({k:.4f} {k * STRETCH:.4f}) translate({-(x + w / 2):.2f} {-(y + h / 2):.2f})"/>' for i in range(10))
        (THEMES / theme / "counter.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 54" preserveAspectRatio="none"><defs>{needed(svg, body)}<g id="one">{body}</g></defs>{row}</svg>\n')


if __name__ == "__main__":
    main()
