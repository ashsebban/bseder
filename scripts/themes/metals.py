"""Draws the Precious Metals header into public/themes/mishkan/: three things of the Mishkan, each in its own metal. The menorah is gold, the
trumpets are silver and the kiyor is copper. They stand on white stone, in front of a wall of polished silver by day and of dark steel at night.

    python3 scripts/themes/metals.py
"""
from importlib import import_module
from pathlib import Path
import math, sys

sys.path.insert(0, str(Path(__file__).parent))
chagim = import_module("chagim")
Scene, n, LEFT, RIGHT = chagim.Scene, chagim.n, chagim.LEFT, chagim.RIGHT

def metal(s, kind, night):
    """A band of light across it, from one side to the other."""
    day = {"gold": ("#B9801E", "#F6D06A", "#FFF3C4", "#E2AE3C", "#A66F16"), "silver": ("#7F8BA3", "#DDE3ED", "#FFFFFF", "#B4BECF", "#74809A"), "copper": ("#93492A", "#DD8E65", "#FFD5BA", "#C5714A", "#843E22")}
    dark = {"gold": ("#8F5F14", "#EDBE55", "#FFF0B8", "#CB942E", "#7C500F"), "silver": ("#5D6985", "#C3CCDD", "#F8FBFF", "#8F9BB4", "#525D78"), "copper": ("#73351D", "#CF7D54", "#FFC9A8", "#AE5E3A", "#642C17")}
    a, b, c, d, e = (dark if night else day)[kind]
    return s.grad([(0, a), (.24, b), (.42, c), (.62, d), (1, e)], "h"), a

def menorah(s, x, y, h, night):
    fill, line = metal(s, "gold", night); k = h / 60
    flame = "".join(f'<path d="M{a} -61.4C{a + 1.7} -58.4 {a + 1.5} -56.4 {a} -56.2S{a - 1.7} -58.4 {a} -61.4Z" fill="#FFB347"/><path d="M{a} -59C{a + .8} -57.8 {a + .7} -56.8 {a} -56.7S{a - .8} -57.8 {a} -59Z" fill="#FFF8DC"/>' for a in range(-24, 25, 8))
    # straight arms, going up from the stem to one height, with a cup and a knob on each
    arms = "".join(f'<path d="M0 {-26 + i * 8 - 8}L{-a} -51M0 {-26 + i * 8 - 8}L{a} -51"/>' for i, a in enumerate((8, 16, 24)))
    if night: s.glow(x, y - h * .92, h * 1.1, "#FFDF9A", .7, h * .62)
    s.add(f'<g transform="translate({x} {y}) scale({n(k)})"><g fill="none" stroke="{line}" stroke-width="3.6" stroke-linecap="round">{arms}<path d="M0 -4V-52"/></g><g fill="none" stroke="{"#F2C75C" if not night else "#EDBE55"}" stroke-width="2.4" stroke-linecap="round">{arms}</g><path d="M0 -4V-52" stroke="{"#FFE7A0" if not night else "#FFE3A0"}" stroke-width="2.6"/>'
          + "".join(f'<circle cx="{sx * a * t:.1f}" cy="{(-34 + i * 8) + (-51 - (-34 + i * 8)) * t:.1f}" r="1.7" fill="{fill}" stroke="{line}" stroke-width=".4"/>' for i, a in enumerate((8, 16, 24)) for sx in (-1, 1) for t in (.5,))
          + "".join(f'<circle cy="{-34 + i * 8}" r="2.5" fill="{fill}" stroke="{line}" stroke-width=".5"/>' for i in range(3))
          + "".join(f'<path d="M{a - 3} -54.6H{a + 3}L{a + 1.6} -50.4H{a - 1.6}Z" fill="{fill}" stroke="{line}" stroke-width=".5" stroke-linejoin="round"/>' for a in range(-24, 25, 8)) + flame
          + f'<path d="M-3 -9H3L4.4 -5H-4.4ZM-9 -5H9L10.4 -2H-10.4ZM-13 -2H13L14.4 1.6H-14.4Z" fill="{fill}" stroke="{line}" stroke-width=".5" stroke-linejoin="round"/></g>')

def trumpet(s, x, y, length, turn, night):
    fill, line = metal(s, "silver", night)
    s.add(f'<g transform="translate({x} {y}) rotate({turn})"><path d="M-6.8 0Q-1.9 -8 -1.5 -22L-1 {-length}H1L1.5 -22Q1.9 -8 6.8 0Q0 2.8 -6.8 0Z" fill="{fill}" stroke="{line}" stroke-width=".5" stroke-linejoin="round"/><ellipse rx="6.8" ry="1.9" fill="{line}"/><ellipse rx="5.2" ry="1.2" fill="#3B455C" opacity=".55"/>'
          f'<rect x="-2.2" y="{-length - 2.6}" width="4.4" height="3" rx="1" fill="{fill}" stroke="{line}" stroke-width=".4"/>' + "".join(f'<rect x="{-w}" y="{yy}" width="{2 * w}" height="1.7" rx=".7" fill="{fill}" stroke="{line}" stroke-width=".35"/>' for yy, w in ((-14, 2.5), (-24, 2.3), (-length + 9, 1.9))) + "</g>")

def kiyor(s, x, y, w, night):
    fill, line = metal(s, "copper", night); k = w / 44
    s.add(f'<g transform="translate({x} {y}) scale({n(k)})"><path d="M-5 -14H5L6.6 -4Q11 -2.4 13.4 0Q0 3.6 -13.4 0Q-11 -2.4 -6.6 -4Z" fill="{fill}" stroke="{line}" stroke-width=".5" stroke-linejoin="round"/><ellipse cy="-14" rx="6.4" ry="1.7" fill="{fill}" stroke="{line}" stroke-width=".4"/>'
          f'<path d="M-22 -40C-22 -25 -14 -15.4 0 -15.4S22 -25 22 -40Z" fill="{fill}" stroke="{line}" stroke-width=".6"/><path d="M-21.4 -34Q0 -28 21.4 -34M-20.6 -30.8Q0 -25 20.6 -30.8" fill="none" stroke="{line}" stroke-width=".6" opacity=".6"/>'
          f'<ellipse cy="-40" rx="22" ry="4.6" fill="{fill}" stroke="{line}" stroke-width=".6"/><ellipse cy="-39.6" rx="18.6" ry="3.2" fill="{"#8FCBE4" if not night else "#4E86B5"}"/><path d="M-12 -40Q-6 -41.4 0 -40.2M3 -38.8Q9 -40 13 -39" stroke="#FFFFFF" stroke-width=".7" fill="none" opacity=".8" stroke-linecap="round"/>'
          + "".join(f'<path d="M{a * 19.6} -25.4L{a * 25} -23.6L{a * 25.4} -20" fill="none" stroke="{line}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M{a * 19.6} -25.4L{a * 25} -23.6L{a * 25.4} -20" fill="none" stroke="{"#E29A72" if not night else "#CF7D54"}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' for a in (-1, 1)) + "</g>")

def picture(night):
    s = Scene("metals")
    s.band(0, 82, s.grad([(0, "#D6DCE7"), (.5, "#F1F4F8"), (1, "#FFFFFF")] if not night else [(0, "#151827"), (.55, "#272D42"), (1, "#3C445E")]))
    # polished panels, with light sliding over them
    for i, x in enumerate(range(LEFT, RIGHT, 130)):
        s.add(f'<path d="M{x + 30} 0H{x + 62}L{x + 34} 66H{x + 2}ZM{x + 74} 0H{x + 82}L{x + 54} 66H{x + 46}Z" fill="#FFFFFF" opacity="{.42 if not night else .045}"/>')
    s.band(64, 18, s.grad([(0, "#FFFFFF"), (.4, "#F0F2F6"), (1, "#CFD6E2")] if not night else [(0, "#6E7896"), (.3, "#4A536E"), (1, "#2C3349")]))
    s.add(f'<path d="M{LEFT} 64H{RIGHT}" stroke="#FFFFFF" stroke-width=".8" opacity="{.95 if not night else .4}"/>')
    def group(x, k, main):
        s.shadow(x - 48 * k, 74, 26 * k, 4, night); s.shadow(x, 75, 24 * k, 4, night); s.shadow(x + 50 * k, 74, 24 * k, 4, night)
        kiyor(s, x - 48 * k, 74, 40 * k, night)
        trumpet(s, x + 40 * k, 73, 58 * k, 12, night); trumpet(s, x + 58 * k, 73, 58 * k, 12, night)
        menorah(s, x, 76, 66 * k, night)
    for x in (-600, -300, 510, 810, 1080): group(x, .74, False)
    group(196, 1, True)
    return s.svg()

if __name__ == "__main__":
    for mode in ("day", "night"): (chagim.THEMES / "mishkan" / f"precious-metals-{mode}.svg").write_text(picture(mode == "night"))
