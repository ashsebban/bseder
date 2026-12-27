"""Hangs the curtains in the four Shabbos rooms, and paints the walls of two of them.

The rooms (Kiddush, Havdalah, Shabbos Candles, Challah) share one window, so they share one pair of curtains: full length, on a rod,
swept to the side and tied. Each room has them in its own color. This edits the finished drawings in place, and running it again
changes nothing. Run from any directory: python3 scripts/themes/shabbos-curtains.py
"""
from pathlib import Path
import re

THEMES = Path(__file__).resolve().parents[2] / "public/themes"
BOTTOM = 107  # the window sill

# drawing: (how high the rod hangs, cloth, its folds, its light edge, the tie and the rod, a stripe near the hem or nothing)
ROOMS = {
    "kiddush/day": (-58, "#DDA9C0", "#C98BA8", "#EFC9D9", "#8E3A63", ""),
    "kiddush/night": (-58, "#8A3A62", "#6B2A4D", "#A9527C", "#E4C483", ""),
    "havdalah/day": (-8, "#C3ACE3", "#A98FD0", "#DDCDF2", "#79549D", ""),
    "havdalah/night": (-8, "#5A3F94", "#432C76", "#7558B4", "#F6D28C", ""),
    "shabbos-candles/day": (-58, "#FFFFFF", "#F1E7D4", "#FFFFFF", "#D9B25F", ""),
    "shabbos-candles/night": (-58, "#7A4C74", "#623A5F", "#97678F", "#FFD28B", ""),
    "challah/day": (-12, "#FFFFFF", "#DCE6F0", "#FFFFFF", "#5F8DB8", "#5F8DB8"),
    "challah/night": (-12, "#4A6A95", "#38557D", "#6685AF", "#E3B26E", "#9DBBDA"),
}


def f(v): return f"{v:.1f}".rstrip("0").rstrip(".")


def drape(top, cloth, fold, light, tie, stripe):
    """One side, drawn for the left: straight down the wall, and swept back from the window to a tie."""
    knot = 68
    edge = lambda x0, x1, x2: f"C{f(x0)} {f(top + (knot - top) * .5)} {f(x1 + (x0 - x1) * .42)} {f(knot - 15)} {f(x1)} {knot}C{f(x1 + 1)} {knot + 12} {f(x2)} {knot + 24} {f(x2)} {BOTTOM}"
    out = f'<path d="M-33 {top}H41{edge(41, -7, 5)}Q-4 {BOTTOM + 2.5} -11 {BOTTOM}T-22 {BOTTOM}T-33 {BOTTOM}Z" fill="{cloth}"/>'
    # Folds: each starts wide at the rod and narrows into the tie.
    for x, w, k, h in ((-24, 5, -30, -28), (-9, 6, -25, -19), (7, 6.5, -19.5, -11), (23, 6.5, -14, -3.5)):
        back = f"L{f(h + 3.2)} {BOTTOM}C{f(h + 3.2)} {knot + 24} {f(k + 2.6)} {knot + 12} {f(k + 2)} {knot}C{f(k + 2 + (x + w - k - 2) * .42)} {knot - 15} {f(x + w)} {f(top + (knot - top) * .5)} {f(x + w)} {top}Z"
        out += f'<path d="M{x} {top}{edge(x, k, h)}{back}" fill="{fold}"/>'
    out += f'<path d="M39.6 {top}{edge(39.6, -8, 4)}" fill="none" stroke="{light}" stroke-width="1.6"/>'
    if stripe: out += f'<path d="M-33 {BOTTOM - 9}H4.4M-33 {BOTTOM - 5}H4.8" stroke="{stripe}" stroke-width="1.8"/>'
    return out + f'<path d="M-34 {knot - 5}Q-20 {knot + 4} -5 {knot - 2}L-4.4 {knot + 3.4}Q-20 {knot + 9} -34 {knot + 1}Z" fill="{tie}"/>'


def rod(top, color):
    """Across both curtains. The window's middle is 86 from where the left curtain is drawn."""
    return f'<rect x="-42" y="{top - 3}" width="256" height="4.4" rx="2.2" fill="{color}"/><circle cx="-43" cy="{f(top - .8)}" r="4.2" fill="{color}"/><circle cx="215" cy="{f(top - .8)}" r="4.2" fill="{color}"/>'


def hang(name, svg):
    top, cloth, fold, light, tie, stripe = ROOMS[name]
    sides = {"translate(60 0) scale(1 1)": True, "translate(232 0) scale(-1 1)": False}
    for place, first in sides.items():
        start = svg.index(">", svg.index(f'<g transform="{place}"')) + 1
        body = drape(top, cloth, fold, light, tie, stripe) + (rod(top, tie) if first else "")
        svg = svg[:start] + body + svg[svg.index("</g>", start):]
    return svg


# The Kiddush room by day: rose walls like the page under them, instead of cream. Old color: new color.
ROSE = {
    "#ead9ce": "#EBC6D6", "#fff9f0": "#F9E6EE", "#f4e6de": "#F0D2DF",  # the wall
    "#fffaf6": "#E6BDCE", "#f7ebe6": "#D9A6BB", "#ebd7d4": "#C98FA8", "#f9eeea": "#D09AB1",  # the tablecloth
    "#DECFB9": "#D9A9BE", "#DBCCB7": "#D3A3B9", "#FFFFF6": "#FFF7FA",  # moldings and the window frame
    "#FFF8DF": "#FFFFFF", "#FFE5B3": "#FFE3EC", "#FFFDF0": "#FFFFFF", "#FFE4AD": "#FFE3EC", "#FFF3CA": "#FFFFFF", "#FFF5D6": "#FFFFFF",  # the light from the window
}

# The candlelit room at night: plum walls and a lilac cloth, like the page under them, instead of gray. The candles use none of these colors.
PLUM = {
    "#342D3C": "#462B5C", "#2A2434": "#38224B", "#211F2C": "#2A1938",  # the wall
    "#A59B92": "#B79CC0", "#786E72": "#87689A", "#524A57": "#573C6E", "#49424F": "#46305A",  # the tablecloth
    "#534953": "#5A3D70", "#81737A": "#8E6EA3",  # moldings and trim
}

# Small repairs, in whichever drawing has them.
FIXES = {
    "translate(206 71) scale(.54)": "translate(228 70) scale(.54)",  # Kiddush: the sign on the wall was behind the app's name
    '<circle cx="338" cy="34" r="8.5" fill="#FFF3CF" /><circle cx="342.5" cy="31" r="7.6" fill="#081226" />':  # Challah: a real crescent, not a dark disc
        '<path d="M337.6 25.5A8.5 8.5 0 1 0 346.4 35.2A7.4 7.4 0 0 1 337.6 25.5Z" fill="#FFF3CF" />',
}


def main():
    for name in ROOMS:
        path = THEMES / f"{name}.svg"
        svg = hang(name, path.read_text())
        for old, new in {"kiddush/day": ROSE, "shabbos-candles/night": PLUM}.get(name, {}).items(): svg = svg.replace(old, new)
        for old, new in FIXES.items(): svg = svg.replace(old, new)
        path.write_text(svg)


if __name__ == "__main__":
    main()
