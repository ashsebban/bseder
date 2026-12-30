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
D["bird"] = (shade("bd", "#8FD0F2", "#4A9FD8"),
    '<path d="M-10 6L-22 1L-19.5 9L-22 13Z" fill="#3C86BD"/><path d="M-14 8C-14 -3 -5 -7 0 -8C2 -16 14 -17 16 -7C17 6 9 15 -1 15C-9 15 -14 13 -14 8Z" fill="url(#bd)" stroke="#2F76AB" stroke-width="1.2"/>'
    '<path d="M15 -9L22 -5.6L15.6 -3.4Z" fill="#F6A63C"/><path d="M14 -1C12 9 5 14.4 -1 14.4C4 9 5 3 14 -1Z" fill="#FFE7D2"/><path d="M-10 4C-6 -3 2 -3 5 0C3 8 -5 10 -10 4Z" fill="#2F76AB"/><circle cx="9.6" cy="-8" r="1.9" fill="#173A55"/><path d="M-1 15V20M4 14.4V20" stroke="#E08A2C" stroke-width="1.8" stroke-linecap="round"/>')
# Summer
D["sun"] = ("", around(10, '<path d="M-3.6 -13.4L0 -21L3.6 -13.4Z" fill="#FF9F43"/>') + '<circle r="12.4" fill="#FFC94A" stroke="#F59A2E" stroke-width="1.4"/>')
D["pop"] = (shade("po", "#FF9A5E", "#FF6F61", "#F2537A", x=(0, 0), y=(-20, 9)),
    '<rect x="-2.6" y="8" width="5.2" height="13" rx="2.4" fill="#F0D2A0" stroke="#CFA468" stroke-width="1"/><path d="M-11 9V-9.5A11 11 0 0 1 11 -9.5V9A2.6 2.6 0 0 1 8.4 11.6H-8.4A2.6 2.6 0 0 1 -11 9Z" fill="url(#po)" stroke="#D8455F" stroke-width="1.2"/><path d="M-5 -9V4M4.6 -9V4" stroke="#FFE3D2" stroke-opacity=".75" stroke-width="2.6" stroke-linecap="round"/>')
# Autumn
D["maple"] = (shade("mp", "#F28C38", "#DB4F2A", "#B4301F"),
    '<path d="M0 10V21" stroke="#8E2A1C" stroke-width="2.4" stroke-linecap="round"/><path d="M0 -21L4.4 -12.6L9.6 -15.4L8 -5.4L13 -9.4L14.6 -6L21 -7.4L17.8 0L20.6 2.6L10.4 10L11.6 13.6L0 11.6L-11.6 13.6L-10.4 10L-20.6 2.6L-17.8 0L-21 -7.4L-14.6 -6L-13 -9.4L-8 -5.4L-9.6 -15.4L-4.4 -12.6Z" fill="url(#mp)" stroke="#A62E1D" stroke-width="1" stroke-linejoin="round"/><path d="M0 11V-10M0 7L-12 -1M0 7L12 -1" fill="none" stroke="#FFD7A0" stroke-opacity=".8" stroke-width="1.3" stroke-linecap="round"/>')
D["acorn"] = (shade("ac", "#F6C468", "#DE9235", x=(-8, 8), y=(-4, 18)),
    f'<path d="M0 -14Q0 -19 4 -20.6" fill="none" stroke="#8A4A24" stroke-width="2.8" {line}/><path d="M-11.4 -4C-12 8 -5 15 0 20.6C5 15 12 8 11.4 -4Z" fill="url(#ac)" stroke="#B66A22" stroke-width="1.2"/><path d="M-6.4 0C-6.6 6 -4.6 10 -2.4 13" fill="none" stroke="#FFE9BC" stroke-width="2" stroke-linecap="round"/><path d="M-14 -3.4C-15 -11 -7 -15 0 -15S15 -11 14 -3.4Q0 -.4 -14 -3.4Z" fill="#A8512A" stroke="#7E3719" stroke-width="1.2"/><path d="M-9 -4L-4 -13M-2 -3L3.6 -13.8M6 -3.4L9.4 -10.6" stroke="#D07E4C" stroke-width="1.2"/>')
# The Mishkan
def gem(light, mid, deep):
    return ("", f'<rect x="-17.5" y="-19.5" width="35" height="39" rx="7" fill="#E7B94E" stroke="#A87A1E" stroke-width="1.2"/><rect x="-13.6" y="-15.6" width="27.2" height="31.2" rx="4" fill="{mid}"/><path d="M-13.6 -11.6A4 4 0 0 1 -9.6 -15.6H9.6A4 4 0 0 1 13.6 -11.6L7.6 -8.6H-7.6Z" fill="{light}"/><path d="M-13.6 11.6A4 4 0 0 0 -9.6 15.6H9.6A4 4 0 0 0 13.6 11.6L7.6 8.6H-7.6Z" fill="{deep}"/><rect x="-7.6" y="-8.6" width="15.2" height="17.2" fill="{mid}"/><path d="M-7.6 -8.6H3L-7.6 5Z" fill="#fff" fill-opacity=".32"/>')
STONES = [("#F58A8A", "#D03A48", "#8E1D30"), ("#8FE0A6", "#2F9E5C", "#17663A"), ("#FFE08A", "#EBB02E", "#B27A12"), ("#8AB6FF", "#2E62D6", "#173B94"), ("#D9F1FF", "#9CCFEA", "#5E97BC"),
          ("#D6B2FF", "#8A4FD0", "#582A92"), ("#FFC08A", "#EE7D34", "#AE4C14"), ("#A8F0EA", "#2FAFAE", "#167374"), ("#FFB8D6", "#E0609A", "#9E3266"), ("#C9E89A", "#86B13C", "#557A1C")]
for i, s in enumerate(STONES): D[f"gem{i}"] = gem(*s)
D["bell"] = (shade("be", "#FFEBAE", "#EDBB4C", "#C28A22", x=(-14, 14), y=(0, 0)),
    '<circle cy="16.6" r="3.8" fill="#B47C1C"/><circle cy="-17.4" r="3" fill="none" stroke="#C28A22" stroke-width="2.2"/><path d="M-14.6 14C-10 9 -11 4 -10 -3C-9 -11 -5 -14.6 0 -14.6S9 -11 10 -3C11 4 10 9 14.6 14Z" fill="url(#be)" stroke="#A87418" stroke-width="1.2" stroke-linejoin="round"/><path d="M-9.6 6.6H9.6" stroke="#A87418" stroke-width="1.4"/>')
D["rimon"] = (shade("ri", "#E59AD8", "#A8448F", "#732765"),
    '<path d="M-6 -8L-9.6 -20L-4 -15.4L0 -21.4L4 -15.4L9.6 -20L6 -8Z" fill="#A8448F" stroke="#5F1F54" stroke-width="1.2" stroke-linejoin="round"/><circle cy="4.6" r="15.4" fill="url(#ri)" stroke="#5F1F54" stroke-width="1.2"/><path d="M-9 1C-8 -3.4 -5 -6 -1.6 -6.8" fill="none" stroke="#FFE4FA" stroke-width="2.4" stroke-linecap="round"/>')
D["crown"] = (shade("cr", "#FFE9A8", "#E9B84C", x=(0, 0), y=(-14, 14)),
    '<path d="M-19 -9L-10 0L0 -15L10 0L19 -9L15 14H-15Z" fill="url(#cr)" stroke="#A87418" stroke-width="1.4" stroke-linejoin="round"/><circle cx="-19" cy="-10" r="2.8" fill="#E9B84C" stroke="#A87418"/><circle cx="19" cy="-10" r="2.8" fill="#E9B84C" stroke="#A87418"/><circle cy="-16" r="3" fill="#E9B84C" stroke="#A87418"/><circle cy="7.4" r="2.8" fill="#8C5AD8"/><circle cx="-8.4" cy="8" r="2" fill="#B25AC4"/><circle cx="8.4" cy="8" r="2" fill="#B25AC4"/>')
# Fruit, and the beach
D["melon"] = ("", '<path d="M-20.6 11Q0 23 20.6 11L17.6 5.6Q0 16 -17.6 5.6Z" fill="#2F8F4E" stroke="#1F6E3A" stroke-width="1" stroke-linejoin="round"/><path d="M-18 6.4Q0 17 18 6.4L16.4 3.2Q0 12.6 -16.4 3.2Z" fill="#E9F8D4"/><path d="M-1.6 -20Q0 -21.6 1.6 -20L16.8 3.8Q0 13.6 -16.8 3.8Z" fill="#F0506A" stroke="#D43A56" stroke-width="1" stroke-linejoin="round"/><g fill="#5A1A2A"><ellipse cy="-9" rx="1.4" ry="2.2"/><ellipse cx="-4.6" cy="-1" rx="1.4" ry="2.2"/><ellipse cx="4.6" cy="-1" rx="1.4" ry="2.2"/><ellipse cx="-9.6" cy="3" rx="1.3" ry="1.9"/><ellipse cx="0" cy="5" rx="1.4" ry="2.1"/><ellipse cx="9.6" cy="3" rx="1.3" ry="1.9"/></g>')
D["lemon"] = ("", '<circle r="19.6" fill="#F6CE34" stroke="#D9A91C" stroke-width="1.2"/><circle r="16" fill="#FFF8D8"/>' + around(8, '<path d="M0 -2.4L-4.6 -12.2Q0 -16 4.6 -12.2Z" fill="#FBDF62" stroke="#FBDF62" stroke-width="1.4" stroke-linejoin="round"/>'))
def mintleaf(t): return f'<g transform="{t}"><path d="M0 0C-9 -4 -9.6 -14 0 -21C9.6 -14 9 -4 0 0Z" fill="url(#mi)" stroke="#23804E" stroke-width="1.1"/><path d="M0 -1V-16M0 -6L-4 -9.6M0 -6L4 -9.6M0 -10.6L-3 -13.6M0 -10.6L3 -13.6" stroke="#CFF3D4" stroke-width="1" fill="none" stroke-linecap="round"/></g>'
D["mint"] = (shade("mi", "#8CDC9C", "#3BA768", x=(0, 0), y=(-21, 0)), '<path d="M0 6V20" stroke="#23804E" stroke-width="2.2" stroke-linecap="round"/>' + mintleaf("translate(-1 11) rotate(-68)") + mintleaf("translate(1 11) rotate(68)") + mintleaf("translate(0 6) scale(1.2)"))
D["shell"] = (shade("sh", "#FFE3D3", "#FFB59B", "#F28B78", x=(0, 0), y=(-18, 16)),
    '<path d="M-6.4 12L-9 18.6H9L6.4 12Z" fill="#F28B78" stroke="#CF6656" stroke-width="1.2" stroke-linejoin="round"/><path d="M0 15L-15 6C-21 -1 -19 -7 -15.6 -8.4C-15.6 -14 -10 -16.4 -7 -14.6C-4.6 -19 4.6 -19 7 -14.6C10 -16.4 15.6 -14 15.6 -8.4C19 -7 21 -1 15 6Z" fill="url(#sh)" stroke="#CF6656" stroke-width="1.2" stroke-linejoin="round"/><path d="M0 13V-13M-2 13L-9.6 -9M2 13L9.6 -9M-4 12L-14 -1.6M4 12L14 -1.6" stroke="#CF6656" stroke-opacity=".6" stroke-width="1.2" stroke-linecap="round"/>')
# Flowers, wide enough for a checkmark. The ones in the counters are thin.
D["sprig"] = (shade("la", "#CDA9FF", "#8A57DB", "#6A3DBB", x=(0, 0), y=(-21, 10)),
    '<path d="M0 21V-8M0 19Q-8 17 -10 9M0 19Q8 17 10 9" fill="none" stroke="#6FA06A" stroke-width="2.4" stroke-linecap="round"/><g fill="url(#la)" stroke="#5E36A6" stroke-width=".8"><ellipse cy="-17" rx="4.4" ry="5"/>'
    + "".join(f'<ellipse cx="{t * (5.6 + i * .8):.1f}" cy="{-12 + i * 6.4:.1f}" rx="5.8" ry="4" transform="rotate({t * -28} {t * (5.6 + i * .8):.1f} {-12 + i * 6.4:.1f})"/>' for i in range(4) for t in (-1, 1)) + "</g>")
def tulip(a, b, c, edge, n): return (shade(f"tu{n}", a, b, c, x=(0, 0), y=(-20, 6)),
    f'<path d="M0 6V21" stroke="#5E9E58" stroke-width="2.8" stroke-linecap="round"/><path d="M0 21C-10 20 -15 14 -15 8C-7 9 -1 14 0 21ZM0 21C10 20 15 14 15 8C7 9 1 14 0 21Z" fill="#7DBB6C" stroke="#4C8A48" stroke-width="1"/><path d="M-13.4 -16C-16 -3 -10 8 0 8S16 -3 13.4 -16C9.6 -15 7 -12.6 5.8 -10.4C4.8 -14 2.4 -18 0 -20.6C-2.4 -18 -4.8 -14 -5.8 -10.4C-7 -12.6 -9.6 -15 -13.4 -16Z" fill="url(#tu{n})" stroke="{edge}" stroke-width="1.2" stroke-linejoin="round"/><path d="M-5.8 -10.4C-7.4 -4 -5 2 -2.8 5M5.8 -10.4C7.4 -4 5 2 2.8 5" fill="none" stroke="{edge}" stroke-opacity=".55" stroke-width="1.3" stroke-linecap="round"/>')
D["tulip"] = tulip("#FF9CC4", "#EE4F92", "#C82A70", "#AE2260", 1)
D["tulip2"] = tulip("#FFD27A", "#FFA04A", "#F0743A", "#CC5A22", 2)
D["door"] = (shade("do2", "#5C9BF0", "#2A62C4", x=(0, 0), y=(-18, 18)), '<path d="M-17 20.6V-4A17 17 0 0 1 17 -4V20.6Z" fill="#F4E8CF" stroke="#C7B188" stroke-width="1.2" stroke-linejoin="round"/><path d="M-12.4 20.6V-4A12.4 12.4 0 0 1 12.4 -4V20.6Z" fill="url(#do2)" stroke="#1E4A9A" stroke-width="1.2"/><path d="M0 -16V20.6M-12 -3H12" stroke="#1E4A9A" stroke-width="1.4"/><path d="M-9 -5.6A9 9 0 0 1 -2.4 -12.6V-5.6ZM9 -5.6A9 9 0 0 0 2.4 -12.6V-5.6Z" fill="#FFE6A0"/><g fill="none" stroke="#BFD8FF" stroke-width="1.3"><path d="M-9 .8H-3.4V7H-9ZM3.4 .8H9V7H3.4ZM-9 10.6H-3.4V17H-9ZM3.4 10.6H9V17H3.4Z"/></g>')
D["boat"] = ("", '<path d="M-1.4 8V-21L17 8Z" fill="#FFFFFF" stroke="#0B6F82" stroke-width="1.4" stroke-linejoin="round"/><path d="M-4.6 8V-13L-17 8Z" fill="#8FE0DA" stroke="#0B6F82" stroke-width="1.4" stroke-linejoin="round"/><path d="M-20 11H20C18 17.6 14 20 9 20H-9C-14 20 -18 17.6 -20 11Z" fill="#F0A070" stroke="#B9683C" stroke-width="1.2" stroke-linejoin="round"/>')
D["olive"] = (shade("ol", "#B7C46A", "#77883A", x=(-6, 6), y=(-8, 8)), '<path d="M-17 -17Q-3 -9 6 9" fill="none" stroke="#8A6A44" stroke-width="2.2" stroke-linecap="round"/><g fill="#93A95A" stroke="#66793A" stroke-width=".9">' + "".join(f'<path d="M0 0Q8 -5.4 17 0Q8 5.4 0 0Z" transform="translate({x} {y}) rotate({a})"/>' for x, y, a in ((-9, -13, -34), (-1, -5, -40), (5, 6, -34), (-6, -10, 116), (6, 9, 8))) + '</g><path d="M1 1Q-1 5 -1 8" fill="none" stroke="#8A6A44" stroke-width="1.6"/><ellipse cx="-1.4" cy="13" rx="6" ry="7.8" fill="url(#ol)" stroke="#56642A" stroke-width="1.1"/><ellipse cx="-13" cy="4.6" rx="6" ry="7.8" fill="url(#ol)" stroke="#56642A" stroke-width="1.1"/><path d="M-4.2 11.4Q-3.8 8.8 -2.2 8M-15.8 3Q-15.4 .4 -13.8 -.4" fill="none" stroke="#F3F6CF" stroke-width="1.6" stroke-linecap="round"/>')
# Yomim tovim
D["matza"] = (shade("ma", "#FFF0CC", "#EFCB8A"), '<path d="M-19.6 -2C-20.6 -13 -10 -20.4 1 -19.6C13 -19 20.4 -11 19.8 1C19.4 13 10 20.4 -1 19.8C-13 19.2 -19 11 -19.6 -2Z" fill="url(#ma)" stroke="#C48F42" stroke-width="1.4"/><g fill="#BE8238">' + "".join(f'<circle cx="{x}" cy="{y}" r="1.05"/>' for y in (-12, -6, 0, 6, 12) for x in (-12, -6, 0, 6, 12) if x * x + y * y < 230) + '</g><path d="M-13 -9Q-10 -14 -5 -12.6M5 11Q11 11.6 13 6" fill="none" stroke="#C48F42" stroke-width="3" stroke-opacity=".5" stroke-linecap="round"/>')
D["cup"] = (shade("cu", "#C6CEDC", "#FFFFFF", "#AEB8CA", x=(-12, 12), y=(0, 0)), '<path d="M-1.8 5H1.8V15H-1.8Z" fill="#BFC8D8" stroke="#7F8BA3" stroke-width="1"/><path d="M-9 20C-9 16 -4 14.6 0 14.6S9 16 9 20Z" fill="url(#cu)" stroke="#7F8BA3" stroke-width="1.2"/><path d="M-13 -17C-13 -3 -9 6.6 0 6.6S13 -3 13 -17Z" fill="url(#cu)" stroke="#7F8BA3" stroke-width="1.2"/><ellipse cy="-17" rx="13" ry="3.8" fill="#8E1F4A" stroke="#7F8BA3" stroke-width="1.4"/>')
D["esrog"] = (shade("es", "#FFF08A", "#F4CE2C", "#D9A514"), '<path d="M0 -13V-19.6" stroke="#8A7A2A" stroke-width="3" stroke-linecap="round"/><path d="M0 -15C6 -15 7 -11 9.6 -7C15 1 13 13 5 17.6Q3 21 0 21T-5 17.6C-13 13 -15 1 -9.6 -7C-7 -11 -6 -15 0 -15Z" fill="url(#es)" stroke="#C0920F" stroke-width="1.2"/><g fill="#C99E16" fill-opacity=".75"><circle cx="3" cy="-3" r="1"/><circle cx="7" cy="4" r="1"/><circle cx="1" cy="8" r="1"/><circle cx="-4" cy="13" r="1"/><circle cx="6" cy="12" r="1"/></g><path d="M-7 -2C-9 3 -8.6 7 -7 10" fill="none" stroke="#FFFBD6" stroke-width="2.4" stroke-linecap="round"/>')
def twig(turn, long, wide, color, n):
    return f'<g transform="translate(0 15) rotate({turn})"><path d="M0 0V-{n * 5.4 + 3:g}" stroke="{color}" stroke-width="1.6" stroke-linecap="round"/><g fill="{color}">' + "".join(f'<ellipse cx="{t * long * .72:g}" cy="{-6 - i * 5.4:g}" rx="{long}" ry="{wide}" transform="rotate({t * -38} {t * long * .72:g} {-6 - i * 5.4:g})"/>' for i in range(n) for t in (-1, 1)) + f'<ellipse cy="{-n * 5.4 - 5:g}" rx="{wide}" ry="{long}"/></g></g>'
D["lulav"] = (shade("lu", "#8FD48A", "#3F9A54", "#2C7A42", x=(-5, 5), y=(0, 0)), twig(34, 3.9, 2.1, "#2E8A4B", 4) + twig(-34, 4.4, 1.5, "#8DBA56", 4)
    + '<path d="M-3.6 15C-5.4 0 -3.4 -13 0 -22C3.4 -13 5.4 0 3.6 15Z" fill="url(#lu)" stroke="#256A39" stroke-width="1"/><path d="M0 13V-15" stroke="#D3F2C6" stroke-width="1.2" stroke-linecap="round"/><path d="M-5 12.6H5L5.8 21H-5.8Z" fill="#E9CF82" stroke="#B4923C" stroke-width="1.1" stroke-linejoin="round"/><path d="M-4.6 16.6H5" stroke="#B4923C"/>')
D["dreidel"] = (shade("dr", "#8DB6FF", "#2E62DA", x=(-12, 12), y=(-10, 10)), '<rect x="-2" y="-21" width="4" height="10" rx="2" fill="#E7C274" stroke="#B48A34" stroke-width=".9"/><path d="M-13 -11.4H13V6C10 13 4 17 0 21C-4 17 -10 13 -13 6Z" fill="url(#dr)" stroke="#1C419C" stroke-width="1.3" stroke-linejoin="round"/><path d="M0 -6H1.6Q4.4 -6 4.4 -3.2V5.4H-4.6" fill="none" stroke="#FFF1CC" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>')
D["donut"] = (shade("do", "#F6CD86", "#DB9A46", x=(0, 0), y=(-14, 16)), '<ellipse cy="4" rx="20" ry="13.4" fill="url(#do)" stroke="#B4752C" stroke-width="1.2"/><path d="M-19.4 4.4Q0 10.4 19.4 4.4" fill="none" stroke="#FFEBC0" stroke-width="2.6"/><path d="M-15.6 -4.6C-14 -12 -6 -14 0 -14S14 -12 15.6 -4.6C13 -1 10 -5 7 -2.4S2 0 -1 -2.6S-7 .4 -9.6 -2.4S-13.6 -1.4 -15.6 -4.6Z" fill="#FFFFFF" stroke="#D6DDEE" stroke-width=".9"/><ellipse cy="-11.6" rx="4.6" ry="2.6" fill="#D43B5E" stroke="#A42645" stroke-width=".9"/>')
D["apple"] = (shade("ap", "#FF8A7A", "#DB3648", "#A81F38"), f'<path d="M0 -10Q0 -17 3.6 -20.4" fill="none" stroke="#7A4A2A" stroke-width="2.4" {line}/><path d="M2 -14C5 -20 11 -20.6 14.4 -19.6C13 -14 8 -11.6 2 -14Z" fill="#6DB55A" stroke="#3F8238" stroke-width="1"/><path d="M0 -9.6C5 -13.6 18 -13 18 1C18 12 10 20.6 5 20.6C2.6 20.6 2 19.4 0 19.4S-2.6 20.6 -5 20.6C-10 20.6 -18 12 -18 1C-18 -13 -5 -13.6 0 -9.6Z" fill="url(#ap)" stroke="#8E1A30" stroke-width="1.2"/><path d="M-12.4 1C-12.4 -4 -10 -6.6 -7 -7.4" fill="none" stroke="#FFE1DA" stroke-width="2.6" stroke-linecap="round"/>')
D["honey"] = (shade("ho", "#FFDF8C", "#F2AE34", "#D98A16", x=(-10, 12), y=(-8, 18)), '<path d="M-15 -8C-20 2 -17 19.6 -8 19.6H8C17 19.6 20 2 15 -8Z" fill="url(#ho)" stroke="#B4700E" stroke-width="1.3"/><rect x="-15.6" y="-14.6" width="31.2" height="7.6" rx="3" fill="#FFF3D2" stroke="#B4700E" stroke-width="1.2"/><path d="M-9 -7.4V0A3 3 0 0 0 -3 0V-3A2.6 2.6 0 0 1 2.2 -3V4A3 3 0 0 0 8.2 4V-7.4Z" fill="#FFF3D2" fill-opacity=".85"/><path d="M4 -14.6L10 -21" stroke="#A8662A" stroke-width="2.6" stroke-linecap="round"/>')
# The sky
D["star"] = (shade("st", "#FFFBE0", "#FFDF86", "#F2B64A"), '<path d="' + "M" + "L".join(f"{(20 if k % 2 == 0 else 10.4) * math.sin(k * math.pi / 5):.1f} {-(20 if k % 2 == 0 else 10.4) * math.cos(k * math.pi / 5) + 1:.1f}" for k in range(10)) + 'Z" fill="url(#st)" stroke="#F2B64A" stroke-width="3" stroke-linejoin="round"/>')
D["planet"] = (shade("pl", "#E9C6FF", "#A46BEA", "#6D3FC0"), '<circle r="13" fill="url(#pl)" stroke="#5B32A8" stroke-width="1.2"/><path d="M-12 -3Q0 2 12.4 -3M-10.4 6.4Q0 10.4 10.4 6.4" fill="none" stroke="#F6E4FF" stroke-opacity=".6" stroke-width="2"/><path d="M-12.6 4C-22 9 -23 13 -15 11C-6 8.6 14 -1 20 -7C24 -11.4 19 -12.4 11.4 -8.6" fill="none" stroke="#7FE3EE" stroke-width="3" stroke-linecap="round"/>')
D["moon"] = (shade("mo", "#F2F5FF", "#B9C6F0"), '<path d="M6 -19A19.4 19.4 0 1 0 17.6 11.6A16 16 0 0 1 6 -19Z" fill="url(#mo)" stroke="#8797D2" stroke-width="1.2" stroke-linejoin="round"/>')

D["flame"] = (shade("fl", "#FFF3B8", "#FFC247", "#F2803A", x=(0, 0), y=(16, -20)), '<path d="M1 -21C4 -12 13 -6 13 5C13 14 7 20 0 20S-13 14 -13 5C-13 -1 -9 -4 -7 -9C-5 -7 -4 -5 -3.4 -3C-1 -8 .6 -14 1 -21Z" fill="url(#fl)" stroke="#E07030" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 17C-5 17 -7 13 -7 9.4C-7 5 -2 3 0 -3C2 3 7 5 7 9.4C7 13 5 17 0 17Z" fill="#FFF8DC"/>')

# What takes turns down a list, and in the ten that fill in.
THEMES = {
    "spring": ["blossom", "bird"], "summer": ["sun", "pop"], "autumn": ["maple", "acorn"],
    "choshen": [f"gem{i}" for i in (0, 3, 1, 2, 5, 4, 6, 7, 8, 9)], "bigdei-kehunah": ["bell", "rimon"], "malchus": ["crown"],
    "avatiach": ["melon"], "limonana": ["lemon", "mint"], "sababa": ["shell"], "galaxy": ["planet", "star"], "day-night": ["sun", "moon"],
}
# These keep the counter they have, and only have their own checkmarks.
KEEP = {"lavender-hills": ["sprig"], "tulip-fields": ["tulip", "tulip2"], "tzfat": ["door"], "tiberias": ["boat"], "chevron": ["olive"], "matza": ["matza", "cup"], "sukkos": ["esrog", "lulav"], "chanukah": ["dreidel", "donut"], "apple-honey": ["apple", "honey"]}
TIPS = {"bigdei-kehunah": "bell", "havdalah": "flame"}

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
def waves(c, d): return "".join(f'<path d="M-6 {y}Q0 {y - 4} 6 {y}T18 {y}T30 {y}" transform="translate({x} 0)" fill="none" stroke="{k}" stroke-width="1.8" stroke-linecap="round"/>' for x, y, k in ((0, 5.4, c), (-3, 10.6, d)))
# How wide a piece of the bar is, then the piece by day and by night. Where nothing is drawn, the bar's own color shows.
blossoms = petals(9, 7, 3.3, "#FFD3E2", "#E0648F") + leaf(20.5, 9.4, -24, "#CDEBB4") + petals(30, 6.4, 2.7, "#FFF0F5", "#F6B73C") + leaf(39, 4.8, 22, "#CDEBB4")
leaves = leaf(6, 5, -28, "#C5391F", 1.15) + leaf(17, 9.4, 24, "#FFE1A0", 1.1) + leaf(28, 5, -18, "#8E2A2A", 1.05) + leaf(38, 9.2, 32, "#E8652A", 1.15)
BARS = {"spring": (44, blossoms, blossoms), "autumn": (44, leaves, leaves), "choshen": (60, stones(), stones()), "tiberias": (24, waves("#E2FBF7", "#0E7C92"), waves("#FFFFFF", "#2C93A5")),
        "matza": (46, matza("#F7DBA0", "#B4752F"), matza("#FBE0A6", "#B4752F")), "chanukah": (18, candle("#3A66E0", "#F3F7FF", "#7FA6FF"), candle("#4468DC", "#FFF6E0", "#8FB6FF")),
        "havdalah": (27, braid("#8F68C4", "#FBF6FF", "#C9B0EC"), braid("#9C78DA", "#FFFBF2", "#CDB6F4"))}
# The +, seen from above, so the sign is the middle of the thing: the wine in a cup, the pole of an umbrella. The middle is dark, because the
# sign is white. Never four arms of one color, as an umbrella of eight panels has: that is a cross.
at = lambda r, turn: (r * math.sin(math.radians(turn)), -r * math.cos(math.radians(turn)))
def loop(r, wobble): return "M" + "L".join("%.1f %.1f" % at(r + .45 * math.sin(3 * t * math.pi / 20 + wobble) + .35 * math.sin(5 * t * math.pi / 20 + 2 * wobble), 9 * t) for t in range(40)) + "Z"
def glow(name, *stops): return f'<radialGradient id="{name}" cx=".5" cy=".5" r=".5">' + "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + "</radialGradient>"
def panel(k):
    (x, y), (x2, y2), (bx, by) = at(30.4, k * 36 - 18), at(30.4, k * 36 + 18), at(26, k * 36)
    return f'<path d="M0 0L{x:.1f} {y:.1f}Q{bx:.1f} {by:.1f} {x2:.1f} {y2:.1f}Z" fill="{"#1C6C9C" if k % 2 == 0 else "#FFFFFF"}" stroke="#17587F" stroke-width=".9" stroke-linejoin="round"/>'
PLUS = {
    "kiddush": (shade("rim", "#FFFFFF", "#BCC4D2", "#F6F8FC", "#96A0B4", x=(-22, 22), y=(-22, 22)) + glow("wine", (0, "#93315F"), (.7, "#7A2450"), (1, "#4F1435")),
        '<circle r="30.5" fill="url(#rim)" stroke="#8D97AB"/><circle r="25.4" fill="#7E889D"/><circle r="24.4" fill="url(#wine)"/><path d="M-18 -9A20 20 0 0 1 -7 -18.6" fill="none" stroke="#F3C4DA" stroke-opacity=".75" stroke-width="2.4" stroke-linecap="round"/>'),
    "sababa": ("", "".join(map(panel, range(10))) + '<circle r="13" fill="#1C6C9C"/>'),
    "atzei-shittim": ("", f'<path d="{loop(30, 1)}" fill="#6A3C1D"/><path d="{loop(26.6, 1)}" fill="#E3B67F"/><path d="{loop(17.4, 1.3)}" fill="#A5672F"/><path d="{loop(12.8, 1.5)}" fill="#8A5024"/><g fill="none" stroke="#9C6330">'
        + "".join(f'<path d="{loop(r, 1 + r * .03)}" stroke-opacity="{o}" stroke-width="{w}"/>' for r, o, w in ((24.4, .55, 1), (22, .7, 1.3), (20, .5, .9))) + f'</g><path d="{loop(15, 1.4)}" fill="none" stroke="#5E3414" stroke-opacity=".5"/><path d="M14 -14L21.4 -20.4" stroke="#6A3C1D" stroke-width="1.3" stroke-linecap="round"/>'),
    "malchus": (glow("velvet", (0, "#5A3590"), (.75, "#6B40A6"), (1, "#43276F")) + shade("gold", "#FFEBB0", "#EDBE55", "#C98F2C", x=(-22, 22), y=(-22, 22)),
        around(10, '<path d="M-7.6 -20.6L0 -29.6L7.6 -20.6Z" fill="url(#gold)" stroke="#A87418" stroke-linejoin="round"/><circle cy="-29.4" r="1.9" fill="#FFF3CE" stroke="#A87418" stroke-width=".9"/>') + '<circle r="22.8" fill="url(#gold)" stroke="#A87418"/>' + around(10, '<circle cy="-21.5" r="1.2" fill="#8C5AD8"/>', 18)
        + '<circle r="19.2" fill="url(#velvet)" stroke="#A87418"/>'),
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
        tile = lambda a, b: svg("0 0 96 96", "".join(dict.fromkeys((D[a][0], D[b][0]))), f'<g opacity=".14"><g transform="translate(24 26) rotate(-10) scale(.6)">{D[a][1]}</g><g transform="translate(72 74) rotate(12) scale(.6)">{D[b][1]}</g></g>')
        save("page", tile(two[0], two[0]))
        if len(two) > 1: save("page-2", tile(two[1], two[1])); save("page-both", tile(*two))
    for theme, name in TIPS.items(): open(f"public/themes/{theme}/tip.svg", "w").write(svg("-20 -22.5 40 45", *D[name]))
    for theme, (wide, *both) in BARS.items():
        for mode, body in zip(("light", "dark"), both): open(f"public/themes/{theme}/bar-{mode}.svg", "w").write(svg(f"0 0 {wide} 14", "", body, f' width="{wide}" height="14"'))
    for theme, drawing in PLUS.items(): os.makedirs(f"public/themes/{theme}", exist_ok=True); open(f"public/themes/{theme}/add.svg", "w").write(svg("-32 -32 64 64", *drawing))
