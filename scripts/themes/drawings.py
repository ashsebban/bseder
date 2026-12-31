"""The little drawings of the themes that draw their own: checkmarks, the ten that fill in over the week, a faint page, and tips.

    python3 scripts/themes/drawings.py

Each drawing sits around 0,0 and is about 42 wide or high. `THEMES` says who uses what. pictures.mjs leaves these alone, because
they say data-drawn. Keep shapes simple: a checkmark is only as big as a fingernail."""
import math, os

def shade(name, *stops, x=(-14, 14), y=(-20, 20)):
    s = "".join(f'<stop offset="{i / (len(stops) - 1):.2f}" stop-color="{c}"/>' for i, c in enumerate(stops))
    return f'<linearGradient id="{name}" gradientUnits="userSpaceOnUse" x1="{x[0]}" y1="{y[0]}" x2="{x[1]}" y2="{y[1]}">{s}</linearGradient>'
around = lambda n, part, start=0: "".join(f'<g transform="rotate({start + i * 360 / n:g})">{part}</g>' for i in range(n))
line = 'stroke-linecap="round" stroke-linejoin="round"'
D = {}

# Spring
D["blossom"] = (shade("bl", "#FFF4F8", "#FFC3D8", "#F58FB4", x=(0, 0), y=(-21, 0)),
    around(5, '<path d="M0 -1C-11 -7 -11 -19 -3.4 -20.4L0 -17.6L3.4 -20.4C11 -19 11 -7 0 -1Z" fill="url(#bl)" stroke="#E0709A" stroke-width="1"/>')
    + '<circle r="4.6" fill="#D9527F"/>' + around(5, '<path d="M0 -4V-9" stroke="#D9527F" stroke-width="1.2"/><circle cy="-10" r="1.5" fill="#F6B73C"/>', 36))
# Summer
D["sun"] = ("", around(10, '<path d="M-3.6 -13.4L0 -21L3.6 -13.4Z" fill="#FF9F43"/>') + '<circle r="12.4" fill="#FFC94A" stroke="#F59A2E" stroke-width="1.4"/>')
# Autumn
D["maple"] = (shade("mp", "#F28C38", "#DB4F2A", "#B4301F"),
    '<path d="M0 10V21" stroke="#8E2A1C" stroke-width="2.4" stroke-linecap="round"/><path d="M0 -21L4.4 -12.6L9.6 -15.4L8 -5.4L13 -9.4L14.6 -6L21 -7.4L17.8 0L20.6 2.6L10.4 10L11.6 13.6L0 11.6L-11.6 13.6L-10.4 10L-20.6 2.6L-17.8 0L-21 -7.4L-14.6 -6L-13 -9.4L-8 -5.4L-9.6 -15.4L-4.4 -12.6Z" fill="url(#mp)" stroke="#A62E1D" stroke-width="1" stroke-linejoin="round"/><path d="M0 11V-10M0 7L-12 -1M0 7L12 -1" fill="none" stroke="#FFD7A0" stroke-opacity=".8" stroke-width="1.3" stroke-linecap="round"/>')
# The Mishkan
def gem(light, mid, deep):
    return ("", f'<rect x="-17.5" y="-19.5" width="35" height="39" rx="7" fill="#E7B94E" stroke="#A87A1E" stroke-width="1.2"/><rect x="-13.6" y="-15.6" width="27.2" height="31.2" rx="4" fill="{mid}"/><path d="M-13.6 -11.6A4 4 0 0 1 -9.6 -15.6H9.6A4 4 0 0 1 13.6 -11.6L7.6 -8.6H-7.6Z" fill="{light}"/><path d="M-13.6 11.6A4 4 0 0 0 -9.6 15.6H9.6A4 4 0 0 0 13.6 11.6L7.6 8.6H-7.6Z" fill="{deep}"/><rect x="-7.6" y="-8.6" width="15.2" height="17.2" fill="{mid}"/><path d="M-7.6 -8.6H3L-7.6 5Z" fill="#fff" fill-opacity=".32"/>')
STONES = [("#F58A8A", "#D03A48", "#8E1D30"), ("#8FE0A6", "#2F9E5C", "#17663A"), ("#FFE08A", "#EBB02E", "#B27A12"), ("#8AB6FF", "#2E62D6", "#173B94"), ("#D9F1FF", "#9CCFEA", "#5E97BC"),
          ("#D6B2FF", "#8A4FD0", "#582A92"), ("#FFC08A", "#EE7D34", "#AE4C14"), ("#A8F0EA", "#2FAFAE", "#167374"), ("#FFB8D6", "#E0609A", "#9E3266"), ("#C9E89A", "#86B13C", "#557A1C")]
for i, s in enumerate(STONES): D[f"gem{i}"] = gem(*s)
D["turban"] = (shade("tb", "#FFFFFF", "#EEF1F6", "#C9D2E0", x=(-10, 12), y=(-20, 14)) + shade("tz", "#FFEDB4", "#EDBE55", "#C98F2C", x=(-14, 14), y=(0, 0)),
    '<path d="M-19 12C-23 -2 -15 -19 0 -20.6C15 -19 23 -2 19 12Q0 19 -19 12Z" fill="url(#tb)" stroke="#93A2BC" stroke-width="1.3" stroke-linejoin="round"/><path d="M-17.6 -5C-9 -12 6 -16 12.6 -14.6M-20 1C-8 -5 10 -9 17.4 -7M-6 -19C-1 -14 7 -9 17 -8" fill="none" stroke="#B4C0D4" stroke-width="1.5" stroke-linecap="round"/>'
    '<path d="M-19.6 4Q0 10.6 19.6 4L19 13.4Q0 20 -19 13.4Z" fill="#2358A8"/><path d="M-13.4 6.2Q0 10 13.4 6.2L13 14Q0 17.6 -13 14Z" fill="url(#tz)" stroke="#A87418" stroke-width="1.1" stroke-linejoin="round"/><path d="M-8.6 11.2Q0 13.4 8.6 11.2" fill="none" stroke="#8A5C10" stroke-width="1.5" stroke-dasharray="1.6 1.5"/>')
WOOLS = (("#5C8BEA", "#2A5FC8", "#17398A"), ("#B177D2", "#7E3F9F", "#4B2069"), ("#EE7484", "#C5344B", "#821B30"))  # techelet, argaman, tola'at shani
def skein(name, light, mid, deep):
    """A twisted skein of wool, tied with linen."""
    turns = "".join(f'<path d="M{-w} {y + 4.6}C{-w * .3:.1f} {y + 4.4} {w * .3:.1f} {y - 3.4} {w} {y - 3.6}" stroke="{c}"/>' for y, w, c in ((-14.4, 6.4, light), (-9.8, 8.6, deep), (-5.2, 7, light), (10, 8.2, deep), (14.4, 7.6, light)))
    return (shade(name, light, mid, deep, x=(-10, 11), y=(0, 4)) + shade("tie", "#FFFFFF", "#F4ECDD", "#CFC2AC", x=(-9, 9), y=(0, 0)),
        f'<path d="M0 -20.4C8 -20.4 11.6 -14 10.8 -8.4C10.2 -4 7.4 -1.4 7.2 1.6C7 4.6 10.8 6.8 11 11.4C11.2 17 7 20.6 0 20.6S-11.2 17 -11 11.4C-10.8 6.8 -7 4.6 -7.2 1.6C-7.4 -1.4 -10.2 -4 -10.8 -8.4C-11.6 -14 -8 -20.4 0 -20.4Z" fill="url(#{name})" stroke="{deep}" stroke-width="1.3"/><g fill="none" stroke-width="1.7" stroke-linecap="round" opacity=".8">{turns}</g>'
        '<path d="M-8 -.4Q0 2.6 8 -.4V3.8Q0 6.8 -8 3.8Z" fill="url(#tie)" stroke="#9C8E78" stroke-width="1" stroke-linejoin="round"/>')
for i, wool in enumerate(WOOLS): D[f"skein{i}"] = skein(f"sk{i}", *wool)
# The three dyes, and what each one brings to mind. Techelet is like the sea, the sea like the sky, and the sky like sapphire (Menachos 43b).
DYE = ("#8EC0FF", "#2F74E6", "#0F3FA6"), ("#EBA5E9", "#A643AA", "#601A66"), ("#FF9B98", "#D0304A", "#7A0E1F")
disc = lambda name, fill: f'<circle r="20" fill="url(#{name})" stroke="{fill}" stroke-width="1.4"/>'
D["sea"] = (shade("sea", "#D8EBFF", "#7DB6F8", x=(0, 0), y=(-20, 4)), disc("sea", DYE[0][2]) + '<path d="M-19.6 -1.6Q-14 -8 -8.4 -2T3 -2T14.4 -2Q17.4 -5 19.8 -3.4A20 20 0 0 1 -19.6 -1.6Z" fill="#2F74E6"/><path d="M-19 6Q-13 .4 -7.4 6T4 6T15.4 6Q17.6 4 19 4.6A20 20 0 0 1 -19 6Z" fill="#1A55C6"/>'
    '<g fill="none" stroke="#DCEBFF" stroke-width="1.5" stroke-linecap="round" opacity=".85"><path d="M-16 -4.4Q-12.6 -6.4 -9 -3.4M4 -3Q8 -6.4 12 -3.6M-14 12Q-9 8.6 -4 12M4 12.6Q8.6 9.4 13 12"/></g>')
D["sky"] = (shade("sky", "#2F74E6", "#9CCBFF", "#EAF5FF", x=(0, 0), y=(-20, 18)), disc("sky", DYE[0][2]) + '<path d="M-15 9.6C-19 9 -18 2.6 -12.4 3.4C-12 -3.4 -2.4 -5.4 1 .4C5.4 -2.4 11.4 .6 10.6 5C15 5 15.4 9.6 11.6 9.8Z" fill="#FFFFFF" stroke="#8DB6EA" stroke-width="1.1" stroke-linejoin="round"/><circle cx="7" cy="-10" r="3.4" fill="#FFFFFF" opacity=".9"/>')
D["sapphire"] = (shade("sap", "#7FB4FF", "#2562DC", "#0B2F8C"), '<path d="M-10.6 -17.6H10.6L20 -6.6L0 19.6L-20 -6.6Z" fill="url(#sap)" stroke="#0B2F8C" stroke-width="1.6" stroke-linejoin="round"/><path d="M-10.6 -17.6L-7.6 -6.6L0 -17.6L7.6 -6.6L10.6 -17.6M-20 -6.6H20M-7.6 -6.6L0 19.6L7.6 -6.6" fill="none" stroke="#D3E5FF" stroke-width="1.2" stroke-linejoin="round" opacity=".75"/><path d="M-10.6 -17.6L-7.6 -6.6H-20Z" fill="#CFE3FF" opacity=".55"/>')
D["thread"] = (shade("thw", "#FFFFFF", "#C9D8EF", x=(-6, 6), y=(0, 0)), "".join(f'<path d="M{a} 0Q{b} 10 {c} 20.4" fill="none" stroke="{e}" stroke-width="3.6" stroke-linecap="round"/><path d="M{a} 0Q{b} 10 {c} 20.4" fill="none" stroke="{f}" stroke-width="2.2" stroke-linecap="round"/>' for a, b, c, e, f in ((-3, -8, -9.4, "#8AA2C8", "#FFFFFF"), (3, 8, 9.4, "#8AA2C8", "#FFFFFF"), (-1, -2, -3.2, "#0F3FA6", "#2F74E6"), (1, 3, 3.2, "#8AA2C8", "#FFFFFF")))
    + '<rect x="-4.6" y="-19" width="9.2" height="21" rx="2" fill="#0F3FA6"/>' + "".join(f'<path d="M-4.6 {y}L4.6 {y - 1.6}" stroke="{c}" stroke-width="2" stroke-linecap="round"/>' for y, c in ((-15, "#5B9BF3"), (-12, "#2F74E6"), (-9, "#5B9BF3"), (-6, "#2F74E6"), (-3, "#5B9BF3"))) + '<ellipse cy="-19" rx="6.4" ry="3" fill="url(#thw)" stroke="#8AA2C8" stroke-width="1.1"/><ellipse cy="1" rx="6.4" ry="3" fill="url(#thw)" stroke="#8AA2C8" stroke-width="1.1"/>')
D["throne"] = (shade("thr", *DYE[1], x=(-10, 12), y=(-18, 18)) + shade("ths", "#FFFFFF", "#C9D0E0", "#7C86A2", x=(-14, 14), y=(0, 0)), '<path d="M-14 6V-9Q-14 -20 0 -20.6Q14 -20 14 -9V6Z" fill="#EBC46C" stroke="#93631F" stroke-width="1.3"/><path d="M-10.4 6V-8Q-10.4 -16.4 0 -16.8Q10.4 -16.4 10.4 -8V6Z" fill="url(#thr)"/><g fill="#F7DF9E"><circle cy="-12" r="1.2"/><circle cx="-5" cy="-6.6" r="1.2"/><circle cx="5" cy="-6.6" r="1.2"/><circle cy="-1.4" r="1.2"/></g>'
    '<path d="M-17.4 4.6Q0 -.6 17.4 4.6V12H-17.4Z" fill="url(#thr)" stroke="#601A66" stroke-width="1.3" stroke-linejoin="round"/><path d="M-19 11.4H19V15H-19ZM-16.6 15H-12L-12.8 20.4H-15.8ZM16.6 15H12L12.8 20.4H15.8Z" fill="url(#ths)" stroke="#6B7490" stroke-width="1" stroke-linejoin="round"/>')
D["robe"] = (shade("rob", *DYE[1], x=(-12, 14), y=(-16, 18)), '<path d="M-6.4 -17.6Q0 -12.6 6.4 -17.6L15 -12.6Q19.6 4 20 17.4Q0 23 -20 17.4Q-19.6 4 -15 -12.6Z" fill="url(#rob)" stroke="#601A66" stroke-width="1.4" stroke-linejoin="round"/><path d="M-9 -12C-11 0 -11.6 10 -11.4 18.6M9 -12C11 0 11.6 10 11.4 18.6M0 -8V19.6" fill="none" stroke="#601A66" stroke-width="1.6" stroke-linecap="round" opacity=".45"/><path d="M-19.6 13.4Q0 19 19.6 13.4" fill="none" stroke="#DDE2EE" stroke-width="2.4"/>'
    '<path d="M-7.4 -18.4Q0 -12.4 7.4 -18.4L5.4 -11.4Q0 -8.4 -5.4 -11.4Z" fill="#EEF1F8" stroke="#7C86A2" stroke-width="1.1" stroke-linejoin="round"/><circle cy="-10" r="2.2" fill="#C9D0E0" stroke="#6B7490"/>')
D["shell"] = (shade("she", "#FFF6FA", "#E0B4DA", "#8E378E", x=(-4, 4), y=(-14, 14)), '<g transform="rotate(14)" stroke="#6C226F" stroke-linejoin="round"><path d="M-9.4 -9L-9 -15.6L-4.6 -11ZM-1 -11L1.4 -17L4 -9.4ZM-8 10L-7.4 16L-3.4 11.6ZM1 11L4 16L5.4 8.6Z" fill="#E8C4E2" stroke-width="1.1"/>'
    '<path d="M-21.4 -1.6Q-20 -4 -17.4 -3.4V4Q-20 4.4 -21.4 2ZM-17.6 -5Q-14 -7.6 -11.4 -6.4V7Q-14.4 8 -17.6 5.4Z" fill="url(#she)" stroke-width="1.3"/><path d="M-11.8 -9C-7 -13.4 1.6 -12.4 5.4 -7C8 -3.6 12 -2.4 22 -1.6V2.4C13 3.4 9.4 5 6.4 8.4C1.6 13 -7 13.4 -11.8 9.4Z" fill="url(#she)" stroke-width="1.5"/>'
    '<path d="M-1.4 3C0 -2.4 5.4 -2.8 9 -.6L20 .2L9.6 2C7.4 4.6 5.4 8.4 2 8.6C-1 8.6 -2 6 -1.4 3Z" fill="#802982" stroke="#FFF1FB" stroke-width="1.3"/><path d="M-8 -9.6Q-5.4 0 -8.4 9.6M-3 -10.6Q-1.4 -6.6 -1.8 -3" fill="none" stroke="#A643AA" stroke-width="2" stroke-linecap="round" opacity=".6"/></g>')
def yarn(r, *shift):
    """Wool wound into a ball, seen from any side."""
    wind = "".join(f'<path transform="rotate({turn})" d="M{-r * 1.02:.1f} {off:.1f}Q0 {off - r * .5:.1f} {r * 1.02:.1f} {off:.1f}" stroke="{c}" stroke-width="{w}"/>' for turn, offs in ((-32, (-9, -4, 1, 6, 11)), (42, (4, 9, 14)), (84, (8, 13))) for o in offs for off in (o * r / 19,) for c, w in (("#7A0E1F", 2.6), ("#FF8D8B" if o % 2 else "#E0475A", 1.5)))
    return f'<circle r="{r}" fill="url(#yarn)"/><clipPath id="ball"><circle r="{r}"/></clipPath><g clip-path="url(#ball)" fill="none" stroke-linecap="round" opacity=".9">{wind}</g><circle r="{r}" fill="none" stroke="#7A0E1F" stroke-width="1.4"/>'
D["wool"] = (shade("yarn", "#FF9B98", "#D0304A", "#8A1226", x=(-12, 14), y=(-14, 16)), yarn(18.6) + '<path d="M9 16.4Q15 21 20.6 17.4" fill="none" stroke="#A81C32" stroke-width="2.2" stroke-linecap="round"/>')
D["knot"] = (shade("kn", *DYE[2], x=(-10, 10), y=(-10, 10)), "".join(f'<path d="{d}" fill="none" stroke="#7A0E1F" stroke-width="7.4" stroke-linecap="round"/><path d="{d}" fill="none" stroke="#D0304A" stroke-width="5.2" stroke-linecap="round"/><path d="{d}" fill="none" stroke="#FF9B98" stroke-width="1.5" stroke-dasharray="1.6 3" stroke-linecap="round"/>' for d in ("M-4 -4Q-9 6 -6.4 12", "M4 -4Q8 6 6 18", "M-17 -13Q-9 -8 0 -8T17 -13")) + '<path d="M-10 12.4L-11.6 19.6M-6.4 12.6V20.4M-3 12.4L-1.4 19.4" stroke="#A81C32" stroke-width="2" stroke-linecap="round"/><ellipse cy="-7" rx="8" ry="6.4" fill="url(#kn)" stroke="#7A0E1F" stroke-width="1.4"/>')
D["rimon"] = (shade("rim", *DYE[2], x=(-10, 12), y=(-10, 18)), '<path d="M-5.4 -11.4L-8 -20L-2.6 -16.4L0 -21L2.6 -16.4L8 -20L5.4 -11.4Z" fill="#E0475A" stroke="#7A0E1F" stroke-width="1.3" stroke-linejoin="round"/><path d="M0 -12.6C11 -14 18.4 -6 18 3.4C17.6 13 10 19.8 0 19.8S-17.6 13 -18 3.4C-18.4 -6 -11 -14 0 -12.6Z" fill="url(#rim)" stroke="#7A0E1F" stroke-width="1.4"/><path d="M-11.4 -4Q-14.4 2 -11.4 8" fill="none" stroke="#FFD5D2" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>')
# Fruit, and the beach
D["melon"] = ("", '<path d="M-20.6 11Q0 23 20.6 11L17.6 5.6Q0 16 -17.6 5.6Z" fill="#2F8F4E" stroke="#1F6E3A" stroke-width="1" stroke-linejoin="round"/><path d="M-18 6.4Q0 17 18 6.4L16.4 3.2Q0 12.6 -16.4 3.2Z" fill="#E9F8D4"/><path d="M-1.6 -20Q0 -21.6 1.6 -20L16.8 3.8Q0 13.6 -16.8 3.8Z" fill="#F0506A" stroke="#D43A56" stroke-width="1" stroke-linejoin="round"/><g fill="#5A1A2A"><ellipse cy="-9" rx="1.4" ry="2.2"/><ellipse cx="-4.6" cy="-1" rx="1.4" ry="2.2"/><ellipse cx="4.6" cy="-1" rx="1.4" ry="2.2"/><ellipse cx="-9.6" cy="3" rx="1.3" ry="1.9"/><ellipse cx="0" cy="5" rx="1.4" ry="2.1"/><ellipse cx="9.6" cy="3" rx="1.3" ry="1.9"/></g>')
D["lemon"] = ("", '<circle r="19.6" fill="#F6CE34" stroke="#D9A91C" stroke-width="1.2"/><circle r="16" fill="#FFF8D8"/>' + around(8, '<path d="M0 -2.4L-4.6 -12.2Q0 -16 4.6 -12.2Z" fill="#FBDF62" stroke="#FBDF62" stroke-width="1.4" stroke-linejoin="round"/>'))
def ball():
    """A beach ball, with its panels meeting a little to the side."""
    px, py, r, out = -5, -7, 20, []
    rim = lambda a: (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))
    for i, color in enumerate(("#FFD34D", "#FFFFFF", "#4FA3D6") * 2):
        a, b = i * 60 - 20, i * 60 + 40; (x0, y0), (x1, y1) = rim(a), rim(b)
        bend = lambda x, y: f"{(px + x) / 2 - (y - py) * .16:.1f} {(py + y) / 2 + (x - px) * .16:.1f}"
        out.append(f'<path d="M{px} {py}Q{bend(x0, y0)} {x0:.1f} {y0:.1f}A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}Q{bend(x1, y1)} {px} {py}Z" fill="{color}" stroke="#2B6F9E" stroke-width=".7" stroke-linejoin="round"/>')
    return "".join(out) + f'<circle cx="{px}" cy="{py}" r="2.8" fill="#FFFFFF" stroke="#2B6F9E" stroke-width=".8"/><circle r="{r}" fill="url(#ball)" stroke="#2B6F9E" stroke-width="1.3"/>'
D["ball"] = ('<radialGradient id="ball" cx=".36" cy=".3" r=".8"><stop offset=".55" stop-color="#1A4A70" stop-opacity="0"/><stop offset="1" stop-color="#1A4A70" stop-opacity=".34"/></radialGradient>', ball())
# Flowers, wide enough for a checkmark. The ones in the counters are thin.
D["sprig"] = (shade("la", "#CDA9FF", "#8A57DB", "#6A3DBB", x=(0, 0), y=(-21, 10)),
    '<path d="M0 21V-8M0 19Q-8 17 -10 9M0 19Q8 17 10 9" fill="none" stroke="#6FA06A" stroke-width="2.4" stroke-linecap="round"/><g fill="url(#la)" stroke="#5E36A6" stroke-width=".8"><ellipse cy="-17" rx="4.4" ry="5"/>'
    + "".join(f'<ellipse cx="{t * (5.6 + i * .8):.1f}" cy="{-12 + i * 6.4:.1f}" rx="5.8" ry="4" transform="rotate({t * -28} {t * (5.6 + i * .8):.1f} {-12 + i * 6.4:.1f})"/>' for i in range(4) for t in (-1, 1)) + "</g>")
def tulip(a, b, c, edge, n): return (shade(f"tu{n}", a, b, c, x=(0, 0), y=(-20, 6)),
    f'<path d="M0 6V21" stroke="#5E9E58" stroke-width="2.8" stroke-linecap="round"/><path d="M0 21C-10 20 -15 14 -15 8C-7 9 -1 14 0 21ZM0 21C10 20 15 14 15 8C7 9 1 14 0 21Z" fill="#7DBB6C" stroke="#4C8A48" stroke-width="1"/><path d="M-13.4 -16C-16 -3 -10 8 0 8S16 -3 13.4 -16C9.6 -15 7 -12.6 5.8 -10.4C4.8 -14 2.4 -18 0 -20.6C-2.4 -18 -4.8 -14 -5.8 -10.4C-7 -12.6 -9.6 -15 -13.4 -16Z" fill="url(#tu{n})" stroke="{edge}" stroke-width="1.2" stroke-linejoin="round"/><path d="M-5.8 -10.4C-7.4 -4 -5 2 -2.8 5M5.8 -10.4C7.4 -4 5 2 2.8 5" fill="none" stroke="{edge}" stroke-opacity=".55" stroke-width="1.3" stroke-linecap="round"/>')
D["tulip"] = tulip("#FF9CC4", "#EE4F92", "#C82A70", "#AE2260", 1)
D["tulip2"] = tulip("#FFD27A", "#FFA04A", "#F0743A", "#CC5A22", 2)
D["boat"] = ("", '<path d="M-1.4 8V-21L17 8Z" fill="#FFFFFF" stroke="#0B6F82" stroke-width="1.4" stroke-linejoin="round"/><path d="M-4.6 8V-13L-17 8Z" fill="#8FE0DA" stroke="#0B6F82" stroke-width="1.4" stroke-linejoin="round"/><path d="M-20 11H20C18 17.6 14 20 9 20H-9C-14 20 -18 17.6 -20 11Z" fill="#F0A070" stroke="#B9683C" stroke-width="1.2" stroke-linejoin="round"/>')
D["olive"] = (shade("ol", "#B7C46A", "#77883A", x=(-6, 6), y=(-8, 8)), '<path d="M-17 -17Q-3 -9 6 9" fill="none" stroke="#8A6A44" stroke-width="2.2" stroke-linecap="round"/><g fill="#93A95A" stroke="#66793A" stroke-width=".9">' + "".join(f'<path d="M0 0Q8 -5.4 17 0Q8 5.4 0 0Z" transform="translate({x} {y}) rotate({a})"/>' for x, y, a in ((-9, -13, -34), (-1, -5, -40), (5, 6, -34), (-6, -10, 116), (6, 9, 8))) + '</g><path d="M1 1Q-1 5 -1 8" fill="none" stroke="#8A6A44" stroke-width="1.6"/><ellipse cx="-1.4" cy="13" rx="6" ry="7.8" fill="url(#ol)" stroke="#56642A" stroke-width="1.1"/><ellipse cx="-13" cy="4.6" rx="6" ry="7.8" fill="url(#ol)" stroke="#56642A" stroke-width="1.1"/><path d="M-4.2 11.4Q-3.8 8.8 -2.2 8M-15.8 3Q-15.4 .4 -13.8 -.4" fill="none" stroke="#F3F6CF" stroke-width="1.6" stroke-linecap="round"/>')
D["dove"] = ("", '<g fill="#A9CBF7" stroke="#3A70C2" stroke-width="1.5" stroke-linejoin="round"><path d="M-9 8L-19.6 14L-18 7L-21.6 3C-15 3 -10 2.6 -5 0C0 -3 6 -4.4 10.6 -2.6L16 -.8L11.6 1.6C10 8 2 12 -5 11Z"/><path d="M-4 1C-10 -7 -11 -14 -8.4 -20C-1 -15 5 -9 6 -2Z"/><path d="M1 0C3 -8 8 -14 14 -16C14.6 -9 11 -3 7 0Z"/></g><circle cx="9.4" cy="-.6" r="1.1" fill="#24355F"/><path d="M-6 -14Q-3 -8 1 -4.6M-5 5Q0 5.4 4 2.6" fill="none" stroke="#F2F8FF" stroke-width="1.6" stroke-linecap="round"/>')
# Yomim tovim
D["matza"] = (shade("ma", "#FCF1D6", "#F0D6A0"), '<path d="M-20 -3C-20.4 -13 -10 -20.6 1 -20.2C13 -19.8 21 -11 20.2 1.4C19.6 13 10 21 -1 20.3C-13 19.6 -19.8 11 -20 -3Z" fill="url(#ma)" stroke="#C99A55" stroke-width="1.6"/><path d="M-19.4 -5Q-18 -12.6 -11.6 -17M8.6 18.4Q16 15 19 7.4M4 -19.6Q9.4 -19 13.4 -15.6M-15 13.4Q-11 17.4 -6 19" fill="none" stroke="#8A5226" stroke-width="2.6" stroke-opacity=".7" stroke-linecap="round"/><g fill="#A56C30">' + "".join(f'<circle cx="{x}" cy="{y}" r="1.15"/>' for y in (-12.5, -7.5, -2.5, 2.5, 7.5, 12.5) for x in (-12.5, -7.5, -2.5, 2.5, 7.5, 12.5) if x * x + y * y < 235) + '</g><path d="M-9 -9.6Q-5.4 -12.6 -1 -10.4M2.4 5.4Q7 3 11 5.6" fill="none" stroke="#B9783A" stroke-width="2.6" stroke-opacity=".5" stroke-linecap="round"/>')
D["esrog"] = (shade("es", "#FFF08A", "#F4CE2C", "#D9A514"), '<path d="M0 -13V-19.6" stroke="#8A7A2A" stroke-width="3" stroke-linecap="round"/><path d="M0 -15C6 -15 7 -11 9.6 -7C15 1 13 13 5 17.6Q3 21 0 21T-5 17.6C-13 13 -15 1 -9.6 -7C-7 -11 -6 -15 0 -15Z" fill="url(#es)" stroke="#C0920F" stroke-width="1.2"/><g fill="#C99E16" fill-opacity=".75"><circle cx="3" cy="-3" r="1"/><circle cx="7" cy="4" r="1"/><circle cx="1" cy="8" r="1"/><circle cx="-4" cy="13" r="1"/><circle cx="6" cy="12" r="1"/></g><path d="M-7 -2C-9 3 -8.6 7 -7 10" fill="none" stroke="#FFFBD6" stroke-width="2.4" stroke-linecap="round"/>')
def twig(turn, long, wide, color, n):
    return f'<g transform="translate(0 15) rotate({turn})"><path d="M0 0V-{n * 5.4 + 3:g}" stroke="{color}" stroke-width="1.6" stroke-linecap="round"/><g fill="{color}">' + "".join(f'<ellipse cx="{t * long * .72:g}" cy="{-6 - i * 5.4:g}" rx="{long}" ry="{wide}" transform="rotate({t * -38} {t * long * .72:g} {-6 - i * 5.4:g})"/>' for i in range(n) for t in (-1, 1)) + f'<ellipse cy="{-n * 5.4 - 5:g}" rx="{wide}" ry="{long}"/></g></g>'
D["lulav"] = (shade("lu", "#8FD48A", "#3F9A54", "#2C7A42", x=(-5, 5), y=(0, 0)), twig(34, 3.9, 2.1, "#2E8A4B", 4) + twig(-34, 4.4, 1.5, "#8DBA56", 4)
    + '<path d="M-3.6 15C-5.4 0 -3.4 -13 0 -22C3.4 -13 5.4 0 3.6 15Z" fill="url(#lu)" stroke="#256A39" stroke-width="1"/><path d="M0 13V-15" stroke="#D3F2C6" stroke-width="1.2" stroke-linecap="round"/><path d="M-5 12.6H5L5.8 21H-5.8Z" fill="#E9CF82" stroke="#B4923C" stroke-width="1.1" stroke-linejoin="round"/><path d="M-4.6 16.6H5" stroke="#B4923C"/>')
D["dreidel"] = (shade("dr", "#8DB6FF", "#2E62DA", x=(-12, 12), y=(-10, 10)), '<rect x="-2" y="-21" width="4" height="10" rx="2" fill="#E7C274" stroke="#B48A34" stroke-width=".9"/><path d="M-13 -11.4H13V6C10 13 4 17 0 21C-4 17 -10 13 -13 6Z" fill="url(#dr)" stroke="#1C419C" stroke-width="1.3" stroke-linejoin="round"/><path d="M0 -6H1.6Q4.4 -6 4.4 -3.2V5.4H-4.6" fill="none" stroke="#FFF1CC" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>')
D["apple"] = (shade("ap", "#FF8A7A", "#DB3648", "#A81F38"), f'<path d="M0 -10Q0 -17 3.6 -20.4" fill="none" stroke="#7A4A2A" stroke-width="2.4" {line}/><path d="M2 -14C5 -20 11 -20.6 14.4 -19.6C13 -14 8 -11.6 2 -14Z" fill="#6DB55A" stroke="#3F8238" stroke-width="1"/><path d="M0 -9.6C5 -13.6 18 -13 18 1C18 12 10 20.6 5 20.6C2.6 20.6 2 19.4 0 19.4S-2.6 20.6 -5 20.6C-10 20.6 -18 12 -18 1C-18 -13 -5 -13.6 0 -9.6Z" fill="url(#ap)" stroke="#8E1A30" stroke-width="1.2"/><path d="M-12.4 1C-12.4 -4 -10 -6.6 -7 -7.4" fill="none" stroke="#FFE1DA" stroke-width="2.6" stroke-linecap="round"/>')
D["honey"] = (shade("ho", "#FFDF8C", "#F2AE34", "#D98A16", x=(-10, 12), y=(-8, 18)), '<path d="M-15 -8C-20 2 -17 19.6 -8 19.6H8C17 19.6 20 2 15 -8Z" fill="url(#ho)" stroke="#B4700E" stroke-width="1.3"/><rect x="-15.6" y="-14.6" width="31.2" height="7.6" rx="3" fill="#FFF3D2" stroke="#B4700E" stroke-width="1.2"/><path d="M-9 -7.4V0A3 3 0 0 0 -3 0V-3A2.6 2.6 0 0 1 2.2 -3V4A3 3 0 0 0 8.2 4V-7.4Z" fill="#FFF3D2" fill-opacity=".85"/><path d="M4 -14.6L10 -21" stroke="#A8662A" stroke-width="2.6" stroke-linecap="round"/>')
# The sky
D["planet"] = (shade("pl", "#E9C6FF", "#A46BEA", "#6D3FC0"), '<circle r="13" fill="url(#pl)" stroke="#5B32A8" stroke-width="1.2"/><path d="M-12 -3Q0 2 12.4 -3M-10.4 6.4Q0 10.4 10.4 6.4" fill="none" stroke="#F6E4FF" stroke-opacity=".6" stroke-width="2"/><path d="M-12.6 4C-22 9 -23 13 -15 11C-6 8.6 14 -1 20 -7C24 -11.4 19 -12.4 11.4 -8.6" fill="none" stroke="#7FE3EE" stroke-width="3" stroke-linecap="round"/>')
D["moon"] = (shade("mo", "#F2F5FF", "#B9C6F0"), '<path d="M6 -19A19.4 19.4 0 1 0 17.6 11.6A16 16 0 0 1 6 -19Z" fill="url(#mo)" stroke="#8797D2" stroke-width="1.2" stroke-linejoin="round"/>')

D["flame"] = (shade("fl", "#FFF3B8", "#FFC247", "#F2803A", x=(0, 0), y=(16, -20)), '<path d="M1 -21C4 -12 13 -6 13 5C13 14 7 20 0 20S-13 14 -13 5C-13 -1 -9 -4 -7 -9C-5 -7 -4 -5 -3.4 -3C-1 -8 .6 -14 1 -21Z" fill="url(#fl)" stroke="#E07030" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 17C-5 17 -7 13 -7 9.4C-7 5 -2 3 0 -3C2 3 7 5 7 9.4C7 13 5 17 0 17Z" fill="#FFF8DC"/>')

D["light"] = (shade("li", "#FFF3B8", "#FFC247", "#F2803A", x=(0, 0), y=(-6, -23)) + shade("wa", "#E3D3B4", "#FFFFFB", "#D9C9AA", x=(-6, 6), y=(0, 0)) + shade("si", "#8E99AE", "#FFFFFF", "#8E99AE", x=(-11, 11), y=(0, 0)),
    '<path d="M.6 -23C3 -17 7.4 -14 7.4 -9.4C7.4 -5.6 4 -3.6 0 -3.6S-7.4 -5.6 -7.4 -9.4C-7.4 -13 -4 -15 -2.6 -17.6Q-1 -15 .6 -23Z" fill="url(#li)" stroke="#E07030" stroke-width="1"/><path d="M0 -4.6C-3 -4.6 -3.8 -7 -3.4 -9C-2.8 -11.4 -.4 -12 0 -15C.6 -12 2.8 -11.4 3.4 -9C3.8 -7 3 -4.6 0 -4.6Z" fill="#FFF8DC"/>'
    '<path d="M-5.6 -2H5.6V12H-5.6Z" fill="url(#wa)" stroke="#C9B48E" stroke-width="1"/><path d="M-9 9.6H9L6.6 15.4H3L5 19H11V22.4H-11V19H-5L-3 15.4H-6.6Z" fill="url(#si)" stroke="#6F7B92" stroke-width="1.1" stroke-linejoin="round"/>')

# What takes turns down a list, and in the ten that fill in.
THEMES = {
    "shabbos-candles": ["light"],
    "spring": ["blossom"], "summer": ["sun"], "autumn": ["maple"],
    "choshen": [f"gem{i}" for i in (0, 3, 1, 2, 5, 4, 6, 7, 8, 9)], "bigdei-kehunah": ["turban"], "parochet": ["skein0", "skein1", "skein2"],
    "techelet": ["thread", "sea", "sky", "sapphire"], "argaman": ["throne", "robe", "shell"], "tolaat-shani": ["wool", "knot", "rimon"],
    "avatiach": ["melon"], "limonana": ["lemon"], "sababa": ["ball"], "galaxy": ["planet"], "day-night": ["sun", "moon"],
}
# These keep the counter they have, and only have their own checkmarks.
KEEP = {"lavender-hills": ["sprig"], "tulip-fields": ["tulip", "tulip2"], "tzfat": ["dove"], "tiberias": ["boat"], "chevron": ["olive"], "matza": ["matza"], "arba-minim": ["esrog", "lulav"], "chanukah": ["dreidel"], "apple-honey": ["apple", "honey"]}
TIPS = {"havdalah": "flame"}

petals = lambda x, y, r, c, eye: "".join(f'<circle cx="{x + r * math.sin(k * 2 * math.pi / 5):.1f}" cy="{y - r * math.cos(k * 2 * math.pi / 5):.1f}" r="{r * .72:.1f}" fill="{c}"/>' for k in range(5)) + f'<circle cx="{x}" cy="{y}" r="{r * .45:.1f}" fill="{eye}"/>'
leaf = lambda x, y, turn, c, s=1: f'<path d="M-5 0Q0 -4.4 5 0Q0 4.4 -5 0Z" transform="translate({x} {y}) rotate({turn}) scale({s})" fill="{c}"/>'
def stones():
    out = '<rect width="60" height="14" fill="#E7B94E"/>'
    for i, (light, mid, deep) in enumerate(STONES[k] for k in (0, 3, 1, 5)):
        x = i * 15 + 1.5; out += f'<rect x="{x}" y="2" width="12" height="10" rx="2.4" fill="{mid}"/><path d="M{x} 4.4A2.4 2.4 0 0 1 {x + 2.4} 2H{x + 9.6}A2.4 2.4 0 0 1 {x + 12} 4.4L{x + 9} 5.4H{x + 3}Z" fill="{light}"/><path d="M{x} 9.6A2.4 2.4 0 0 0 {x + 2.4} 12H{x + 9.6}A2.4 2.4 0 0 0 {x + 12} 9.6L{x + 9} 8.8H{x + 3}Z" fill="{deep}"/>'
    return out
candle = lambda back, wax, line: f'<rect width="18" height="14" fill="{back}"/><rect x="6.4" y="6.2" width="5.2" height="8.4" rx="1" fill="{wax}"/><path d="M6.4 10.6L11.6 8M6.4 13.8L11.6 11.2" stroke="{line}" stroke-width="1.1"/><path d="M9 .4C11.8 3 11.4 5.8 9 5.8S6.2 3 9 .4Z" fill="#FFC84A"/><path d="M9 2.8C10 4 9.8 5.2 9 5.2S8 4 9 2.8Z" fill="#FFF6D0"/>'
matza = lambda base, brown: f'<rect width="46" height="14" fill="{base}"/><g fill="{brown}"><g fill-opacity=".5"><ellipse cx="7" cy="4.6" rx="4" ry="2.2"/><ellipse cx="24" cy="10" rx="5" ry="2.3"/><ellipse cx="37" cy="4" rx="3.4" ry="1.8"/></g><g fill-opacity=".75"><ellipse cx="8" cy="4.8" rx="1.8" ry="1"/><ellipse cx="25" cy="10.2" rx="2.4" ry="1.1"/></g>' + "".join(f'<circle cx="{x}" cy="{y}" r=".75"/>' for x, y in ((3, 10.4), (13, 9), (16, 4), (22, 5), (29, 5.6), (33, 9.6), (40, 9.4), (43, 5.4))) + '</g>'
def braid(*strands):  # a candle: three strands over each other
    step = 9; wide = step * len(strands)
    return f'<rect width="{wide}" height="14" fill="{strands[0]}"/>' + "".join(f'<path d="M{x - 4} 15C{x + 1} 13 {x + 1} 1 {x + 9} -1H{x + 18}C{x + 10} 1 {x + 10} 13 {x + 5} 15Z" fill="{strands[i % len(strands)]}" stroke="#5B3C86" stroke-opacity=".35" stroke-width=".9"/>' for i, x in ((i, i * step) for i in range(-2, len(strands) + 1)))
def cord():  # the three wools twisted together, with a thread of linen between them
    out = ""
    for i in range(-2, 5):
        x, (light, mid, deep) = i * 19, WOOLS[i % 3]
        out += f'<path d="M{x - 6} 15C{x + 2} 12 {x + 5} 2 {x + 14} -1H{x + 34}C{x + 25} 2 {x + 22} 12 {x + 14} 15Z" fill="{mid}"/><path d="M{x + 3} 12.4C{x + 8} 9 {x + 10} 4 {x + 17} 1.4" fill="none" stroke="{light}" stroke-width="3" stroke-linecap="round" opacity=".7"/><path d="M{x + 11} 15C{x + 19} 12 {x + 22} 2 {x + 31} -1" fill="none" stroke="{deep}" stroke-width="3" opacity=".5"/><path d="M{x - 6} 15C{x + 2} 12 {x + 5} 2 {x + 14} -1" fill="none" stroke="#FFFAF0" stroke-width="1.6"/>'
    return out
def windings():  # tzitzis: turns of techelet, a white turn on each side, and a knot
    out = '<rect width="78" height="14" fill="#0F3FA6"/>'
    for i in range(20):
        x, white = 9 + i * 3.4, i in (0, 19); a, b = ("#8AA2C8", "#FFFFFF") if white else ("#0F3FA6", "#2F74E6" if i % 2 else "#5B9BF3")
        out += f'<path d="M{x:.1f} 15L{x + 2.4:.1f} -1" stroke="{a}" stroke-width="3.4"/><path d="M{x:.1f} 15L{x + 2.4:.1f} -1" stroke="{b}" stroke-width="2.3"/>'
    return out + '<rect x="0" width="8" height="14" rx="3.4" fill="#FFFFFF" stroke="#8AA2C8"/><path d="M2.4 3.4V10.6" fill="none" stroke="#C9D8EF" stroke-width="1.4" stroke-linecap="round"/>'
def tufts():  # a cushion of argaman, sewn down with silver
    return ('<rect width="28" height="14" fill="#A643AA"/><path d="M0 7Q7 5 14 -7M14 -7Q21 5 28 7M0 7Q7 9 14 21M14 21Q21 9 28 7" fill="none" stroke="#6D2374" stroke-width="1.6"/><path d="M3 5.4Q8.6 3 13 -3M17 0Q21 5 25.6 5.6M3 9.6Q8 11.4 12 16" fill="none" stroke="#E59EE5" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>'
            + "".join(f'<circle cx="{x}" cy="{y}" r="1.9" fill="#EEF1F8" stroke="#6B7490" stroke-width=".7"/>' for x, y in ((0, 7), (28, 7), (14, 0), (14, 14))))
def crimson():  # the cord in the window
    return "".join(f'<path d="M{x - 6} 15C{x} 12 {x + 3} 2 {x + 9} -1H{x + 21}C{x + 15} 2 {x + 12} 12 {x + 6} 15Z" fill="{mid}"/><path d="M{x + 1.4} 12.2C{x + 5} 9 {x + 6.4} 4 {x + 11} 1.4" fill="none" stroke="{light}" stroke-width="2" stroke-linecap="round" opacity=".8"/><path d="M{x - 6} 15C{x} 12 {x + 3} 2 {x + 9} -1" fill="none" stroke="#7A0E1F" stroke-width="1.5"/>' for i in range(-2, 4) for x, mid, light in ((i * 12, *(("#C4283F", "#FF9B98") if i % 2 else ("#DB4256", "#FFC2BE"))),))
def waves(c, d): return "".join(f'<path d="M-6 {y}Q0 {y - 4} 6 {y}T18 {y}T30 {y}" transform="translate({x} 0)" fill="none" stroke="{k}" stroke-width="1.8" stroke-linecap="round"/>' for x, y, k in ((0, 5.4, c), (-3, 10.6, d)))
def pottery(clay, dark, slip): return f'<rect width="24" height="14" fill="{clay}"/><path d="M0 1.3H24M0 12.7H24" stroke="{slip}" stroke-width="1.1"/><path d="M0 10.4L6 3.6L12 10.4L18 3.6L24 10.4" fill="none" stroke="{slip}" stroke-width="1.5" stroke-linejoin="round"/><g fill="{dark}"><circle cx="6" cy="9" r="1.3"/><circle cx="18" cy="9" r="1.3"/><circle cx="0" cy="5" r="1.3"/><circle cx="12" cy="5" r="1.3"/><circle cx="24" cy="5" r="1.3"/></g>'
def clouds(sky, white): return f'<rect width="46" height="14" fill="{sky}"/><g fill="{white}"><path d="M3 11.4A3 3 0 0 1 5.6 7.2A4.4 4.4 0 0 1 13.6 6A3.4 3.4 0 0 1 19 9.4A1.6 1.6 0 0 1 18.4 11.4Z"/><path d="M27 7.4A2 2 0 0 1 29.4 4.4A3 3 0 0 1 35 4.2A2.4 2.4 0 0 1 38.4 7.4Z" fill-opacity=".85"/></g><path d="M23 11.6h9q3 0 3 -1.4M39 11h5" fill="none" stroke="{white}" stroke-width="1" stroke-linecap="round" stroke-opacity=".8"/>'
# How wide a piece of the bar is, then the piece by day and by night. Where nothing is drawn, the bar's own color shows.
blossoms = petals(9, 7, 3.3, "#FFD3E2", "#E0648F") + leaf(20.5, 9.4, -24, "#CDEBB4") + petals(30, 6.4, 2.7, "#FFF0F5", "#F6B73C") + leaf(39, 4.8, 22, "#CDEBB4")
leaves = leaf(6, 5, -28, "#C5391F", 1.15) + leaf(17, 9.4, 24, "#FFE1A0", 1.1) + leaf(28, 5, -18, "#8E2A2A", 1.05) + leaf(38, 9.2, 32, "#E8652A", 1.15)
BARS = {"spring": (44, blossoms, blossoms), "autumn": (44, leaves, leaves), "choshen": (60, stones(), stones()), "tiberias": (24, waves("#E2FBF7", "#0E7C92"), waves("#FFFFFF", "#2C93A5")),
        "chevron": (24, pottery("#C4633E", "#7E3520", "#FBE3BE"), pottery("#D98560", "#8E4630", "#FFEBCB")), "tzfat": (46, clouds("#6FA8EC", "#FFFFFF"), clouds("#7FA2EE", "#F4F6FF")),
        "matza": (46, matza("#F7DBA0", "#B4752F"), matza("#FBE0A6", "#B4752F")), "chanukah": (18, candle("#3A66E0", "#F3F7FF", "#7FA6FF"), candle("#4468DC", "#FFF6E0", "#8FB6FF")),
        "havdalah": (27, braid("#8F68C4", "#FBF6FF", "#C9B0EC"), braid("#9C78DA", "#FFFBF2", "#CDB6F4")), "parochet": (57, cord(), cord()),
        "techelet": (78, windings(), windings()), "argaman": (28, tufts(), tufts()), "tolaat-shani": (24, crimson(), crimson())}
# The +, seen from above, so the sign is the middle of the thing: the wine in a cup, the pole of an umbrella. The middle is dark, because the
# sign is white. Never four arms of one color, as an umbrella of eight panels has: that is a cross.
at = lambda r, turn: (r * math.sin(math.radians(turn)), -r * math.cos(math.radians(turn)))
def loop(r, wobble): return "M" + "L".join("%.1f %.1f" % at(r + .45 * math.sin(3 * t * math.pi / 20 + wobble) + .35 * math.sin(5 * t * math.pi / 20 + 2 * wobble), 9 * t) for t in range(40)) + "Z"
def glow(name, *stops): return f'<radialGradient id="{name}" cx=".5" cy=".5" r=".5">' + "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + "</radialGradient>"
def panel(k):
    (x, y), (x2, y2), (bx, by) = at(30.4, k * 36 - 18), at(30.4, k * 36 + 18), at(26, k * 36)
    return f'<path d="M0 0L{x:.1f} {y:.1f}Q{bx:.1f} {by:.1f} {x2:.1f} {y2:.1f}Z" fill="{"#F9CB55" if k % 2 == 0 else "#FFFDF6"}" stroke="#C48E1E" stroke-width=".9" stroke-linejoin="round"/>'
def strand(k):
    """One turn of one wool in a ring of cord, lying over the next one."""
    (light, mid, deep), p = WOOLS[k], lambda r, turn: "%.1f %.1f" % at(r, k * 30 + turn)
    return (f'<path d="M{p(19.4, -4)}C{p(22, 6)} {p(28, 8)} {p(30.6, 22)}Q{p(31, 38)} {p(30.6, 52)}C{p(28, 38)} {p(22, 36)} {p(19.4, 26)}Q{p(19, 11)} {p(19.4, -4)}Z" fill="{mid}"/>'
            f'<path d="M{p(22.4, 14)}Q{p(26.4, 22)} {p(28.4, 34)}" fill="none" stroke="{light}" stroke-width="2.6" stroke-linecap="round" opacity=".75"/><path d="M{p(19.4, -4)}C{p(22, 6)} {p(28, 8)} {p(30.6, 22)}" fill="none" stroke="#FFFAF0" stroke-width="1.4"/>')
turn_of_thread = lambda white: f'<path d="M0 -18.6L3 -28.4" stroke="{"#8AA2C8" if white else "#0F3FA6"}" stroke-width="5.4" stroke-linecap="round"/><path d="M0 -18.8L3 -28.2" stroke="{"#FFFFFF" if white else "#3F83EE"}" stroke-width="3.6" stroke-linecap="round"/>'
PLUS = {
    # Thread wound around, as on tzitzis; a royal cushion; and a ball of wool. All from above.
    "techelet": (glow("deep", (0, "#1B55C6"), (1, "#0B3490")), '<circle r="28" fill="#0F3FA6"/>' + around(35, turn_of_thread(False)) + around(5, turn_of_thread(True), 5) + '<circle r="19.4" fill="url(#deep)" stroke="#0B2F8C" stroke-width="1.2"/>'),
    "argaman": (glow("velvet", (0, "#903394"), (.62, "#A643AA"), (1, "#6D2374")) + shade("silver", "#FFFFFF", "#AEB6CA", "#F4F6FB", "#7C86A2", x=(-22, 22), y=(-22, 22)),
        '<circle r="30.4" fill="url(#silver)" stroke="#6B7490"/><circle r="26.4" fill="url(#velvet)" stroke="#601A66"/>' + around(12, '<path d="M0 -14Q2 -20 0 -25.6" fill="none" stroke="#601A66" stroke-width="1.6" stroke-linecap="round" opacity=".7"/><path d="M4.4 -15.4Q6.4 -20 6 -24" fill="none" stroke="#EEB4EC" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>') + '<circle r="13.6" fill="#73277C" stroke="#EEF1F8" stroke-width="1.3"/>'),
    "tolaat-shani": (shade("yarn", "#FF9B98", "#D0304A", "#8A1226", x=(-20, 22), y=(-22, 24)) + glow("in", (0, "#A81C32"), (1, "#7A0E1F")), yarn(29.6) + '<circle r="14" fill="url(#in)" stroke="#5E0817" stroke-width="1"/>'),
    "kiddush": (shade("rim", "#FFFFFF", "#BCC4D2", "#F6F8FC", "#96A0B4", x=(-22, 22), y=(-22, 22)) + glow("wine", (0, "#93315F"), (.7, "#7A2450"), (1, "#4F1435")),
        '<circle r="30.5" fill="url(#rim)" stroke="#8D97AB"/><circle r="25.4" fill="#7E889D"/><circle r="24.4" fill="url(#wine)"/><path d="M-18 -9A20 20 0 0 1 -7 -18.6" fill="none" stroke="#F3C4DA" stroke-opacity=".75" stroke-width="2.4" stroke-linecap="round"/>'),
    "sababa": ("", "".join(map(panel, range(10))) + '<circle r="13" fill="#1C6C9C"/>'),
    "atzei-shittim": ("", f'<path d="{loop(30, 1)}" fill="#6A3C1D"/><path d="{loop(26.6, 1)}" fill="#E3B67F"/><path d="{loop(17.4, 1.3)}" fill="#A5672F"/><path d="{loop(12.8, 1.5)}" fill="#8A5024"/><g fill="none" stroke="#9C6330">'
        + "".join(f'<path d="{loop(r, 1 + r * .03)}" stroke-opacity="{o}" stroke-width="{w}"/>' for r, o, w in ((24.4, .55, 1), (22, .7, 1.3), (20, .5, .9))) + f'</g><path d="{loop(15, 1.4)}" fill="none" stroke="#5E3414" stroke-opacity=".5"/><path d="M14 -14L21.4 -20.4" stroke="#6A3C1D" stroke-width="1.3" stroke-linecap="round"/>'),
    "parochet": (glow("inside", (0, "#4A2272"), (.8, "#3B1A60"), (1, "#25103F")), '<circle r="20.6" fill="url(#inside)"/><clipPath id="round"><circle r="30.2"/></clipPath><g clip-path="url(#round)">' + around(4, "".join(strand(k) for k in range(3))) + '</g>' '<circle r="19.6" fill="none" stroke="#1C0B33" stroke-opacity=".45" stroke-width="1.4"/>'),
    "chevron": ("", '<circle r="30.4" fill="#C8653F" stroke="#8E3F24"/><circle r="27.4" fill="#DD8A60"/><circle r="24.4" fill="#6B2F1E"/>' + around(6, '<g transform="translate(0 -18.4)"><ellipse rx="4.6" ry="5.6" transform="rotate(38)" fill="#96A84C" stroke="#5E6E2C"/><path d="M-1.8 -2.4Q-1 -3.6 .4 -3.6" stroke="#E8F0BE" stroke-width="1.3" fill="none" stroke-linecap="round"/></g>') + '<circle r="12" fill="#6B2F1E"/>'),
    "tiberias": (glow("lake", (0, "#0A6A80"), (.4, "#0E7C92"), (1, "#2FA7B8")), '<circle r="30.4" fill="url(#lake)"/><g fill="none" stroke="#E4FBF8" stroke-linecap="round"><circle r="16" stroke-width="2.4" stroke-opacity=".85" stroke-dasharray="34 9 22 7"/><circle r="21.6" stroke-width="1.9" stroke-opacity=".6" stroke-dasharray="26 12 40 9"/><circle r="26.6" stroke-width="1.4" stroke-opacity=".42" stroke-dasharray="48 14 30 16"/></g>'),
    "chanukah": (glow("dough", (.6, "#F0BE6E"), (1, "#D48E38")), '<circle r="30" fill="url(#dough)" stroke="#B4752C"/><path d="M' + "L".join("%.1f %.1f" % at(24 + 1.7 * math.sin(7 * t * math.pi / 30), t * 6) for t in range(60)) + 'Z" fill="#FFFFFF" stroke="#DCE2F0"/><circle r="13.4" fill="#C52C4E" stroke="#9C1F3C"/>'
        '<path d="M-9 -5A10.4 10.4 0 0 1 -4 -9.6" fill="none" stroke="#FFC4D0" stroke-width="1.8" stroke-linecap="round"/><g fill="#C9D6EE"><circle cx="-18" cy="6" r="1"/><circle cx="16" cy="12" r="1"/><circle cx="6" cy="-19" r="1"/><circle cx="-7" cy="19" r="1"/><circle cx="19" cy="-8" r="1"/></g>'),
    "limonana": ("", '<circle r="30.4" fill="#DDF3E4" stroke="#7FBF9C" stroke-width="1.2"/><circle r="26.4" fill="#F4E36A" stroke="#D8C23A"/><g fill="#FFFBE0" fill-opacity=".85"><rect x="-22" y="-7" width="8" height="8" rx="2" transform="rotate(-20 -18 -3)"/><rect x="11" y="10" width="8" height="8" rx="2" transform="rotate(25 15 14)"/><rect x="8" y="-22" width="7" height="7" rx="2" transform="rotate(12 11 -18)"/></g>'
        + around(5, '<path d="M0 -4C-9 -9 -8 -19 0 -24C8 -19 9 -9 0 -4Z" fill="#2E9A62" stroke="#1B6B42"/><path d="M0 -8V-20" stroke="#A9E5BE"/>', 10) + '<circle r="12" fill="#1B7852"/>'),
}
svg = lambda box, defs, body, more="": f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}"{more} data-drawn="">{f"<defs>{defs}</defs>" if defs else ""}{body}</svg>\n'
if __name__ == "__main__":
    for theme, names in {**THEMES, **KEEP}.items():
        folder = f"public/themes/{theme}"; os.makedirs(folder, exist_ok=True)
        save = lambda name, text: open(f"{folder}/{name}.svg", "w").write(text)
        two = names[:2]; defs = "".join(dict.fromkeys(D[n][0] for n in names))
        for n, end in zip(two, ("", "-2")): save(f"tick{end}", svg("-23 -23 46 46", *D[n]))
        if theme in THEMES: save("counter", svg("0 0 320 54", defs, "".join(f'<g transform="translate({16 + 32 * i} 27.5) scale(.68 .96)">{D[names[i % len(names)]][1]}</g>' for i in range(10)), ' preserveAspectRatio="none"'))
        tile = lambda a, b: svg("0 0 60 60", "".join(dict.fromkeys((D[a][0], D[b][0]))), f'<g opacity=".13"><g transform="translate(15 15) rotate(-12) scale(.54)">{D[a][1]}</g><g transform="translate(45 45) rotate(12) scale(.54)">{D[b][1]}</g></g>')  # close together, as on wrapping paper
        save("page", tile(two[0], two[0]))
        if len(two) > 1: save("page-2", tile(two[1], two[1])); save("page-both", tile(*two))
    for theme, name in TIPS.items(): open(f"public/themes/{theme}/tip.svg", "w").write(svg("-20 -22.5 40 45", *D[name]))
    for theme, (wide, *both) in BARS.items():
        for mode, body in zip(("light", "dark"), both): open(f"public/themes/{theme}/bar-{mode}.svg", "w").write(svg(f"0 0 {wide} 14", "", body, f' width="{wide}" height="14"'))
    for theme, drawing in PLUS.items(): os.makedirs(f"public/themes/{theme}", exist_ok=True); open(f"public/themes/{theme}/add.svg", "w").write(svg("-32 -32 64 64", *drawing))
    # Matza over any color: rows of holes, bubbles and what the fire caught. It meets itself at the edges.
    dots = "".join(f'<circle cx="{x + (5 if (y // 8) % 2 else 0)}" cy="{y + 4}" r=".95"/>' for y in range(0, 64, 8) for x in range(3, 150, 10))
    spots = ((24, 17, 7, 4.4, -18), (70, 44, 8.4, 5, 14), (112, 14, 6, 3.8, 24), (132, 47, 6.6, 4.2, -26), (45, 53, 4.6, 3, 10), (92, 25, 4, 2.6, -30))
    marks = "".join(f'<g transform="translate({x} {y}) rotate({t})"><ellipse cx="-1" cy="1" rx="{a}" ry="{b}" fill="#FFFFFF" fill-opacity=".26"/><ellipse rx="{a * .94:.1f}" ry="{b * .86:.1f}" fill="#A9642C" fill-opacity=".28"/><path d="M{-a * .7:.1f} 0Q0 {-b * 1.1:.1f} {a * .8:.1f} {-b * .1:.1f}Q0 {-b * .4:.1f} {-a * .7:.1f} 0Z" fill="#5E3315" fill-opacity=".3"/></g>' for x, y, a, b, t in spots)
    open("public/themes/matza/texture.svg", "w").write(svg("0 0 150 64", "", f'<g fill="#9A5F2A" fill-opacity=".42">{dots}</g>{marks}', ' width="150" height="64"'))
