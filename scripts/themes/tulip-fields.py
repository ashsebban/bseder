"""Tulip Fields banner: moving sun and moon, and a dreamy orchid twilight.

python3 scripts/themes/tulip-fields.py

Works on the Apricot & Orchid art. Reads the approved scenes in public/themes/bloom/tulip-day.svg and tulip-night.svg and writes
public/themes/bloom/tulip/: day.webp, night.webp, land.webp, sun.svg, moon.svg.

* The sun, moon and their glows are taken out of the painted scenes. As in Rose Garden, CSS draws
  them as gradients that travel along an arc, masked by land.webp (the land with a transparent
  sky), so the sun sets behind the tree line, windmills and cottages. sun.svg and moon.svg are
  only for the static previews in Settings.
* The night is a real blue hour: deep indigo overhead, a soft pink afterglow on the horizon,
  a pearly moon with a gentle halo, and rose-gold window lights.
* The canal is painted as water: it mirrors the sky (bright at the far end, deeper close by),
  with bank shadows, the tree line reflected where it meets the horizon, and a sky sheen.
* It prints the clip-path for app/tulip-fields.css: the horizon over the sprites' window, so the
  sun sinks behind the distant hills, cottages and windmill rather than in front of them.

Scene core is 390 x 68 and the viewBox runs from -780 to 1170 (centre x = 195).
Render at 3x (5850 x 204), WebP quality 86, as for the other Bloom themes.
"""
import colorsys, io, pathlib, re, subprocess
from PIL import Image
from bloom_panorama import tulip_field

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "public/themes/bloom"
OUT = SRC / "tulip"
OUT.mkdir(exist_ok=True)
SCALE = 3
SUN_X, SUN_Y = 147, 17          # where the sun and moon sit in the scene
WIN_X0, WIN_W = SUN_X - 68, 136  # the sprites' window: two banner-heights wide, centred on them

# ---------- night palette: blue hour, pink afterglow, pearl moon, rose-gold windows ----------
NIGHT_SKY = [(0, "#1a2150"), (.5, "#39447f"), (.8, "#8e83b8"), (1, "#eab3c2")]
FIXED = {
    "#eedbc9": "#efe2f2",   # moon glow: pearl
    "#f8d792": "#ffd9a8",   # window lights: rose gold
}

def hx(c):
    return tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))

def warm(c):
    """Turn cold navy into violet and lilac. Tulips, greens and wood are kept."""
    base, alpha = c[:7].lower(), c[7:]
    if base in FIXED:
        return FIXED[base] + alpha
    r, g, b = hx(base)
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    deg = h * 360
    if 196 <= deg < 250:        # grey-navy clouds and shadows -> clean indigo (orchid tulips are kept)
        h, s, l = 236 / 360, min(s * 1.15, .55), l * 1.04
    else:
        return c
    r, g, b = colorsys.hls_to_rgb(h, min(l, 1), min(s, 1))
    return "#%02x%02x%02x" % tuple(round(v * 255) for v in (r, g, b)) + alpha

def stops(id_, pairs):
    return f'<linearGradient id="{id_}" x2="0" y2="1">' + "".join(
        f'<stop offset="{o}" stop-color="{c}"/>' for o, c in pairs) + "</linearGradient>"

def no_sun(svg):
    svg = re.sub(r'<ellipse cx="147.00" cy="19.00" rx="34.00" ry="29.00" fill="url\(#glow\)"[^>]*/>', "", svg, count=1)
    svg = re.sub(r'<ellipse cx="147.00" cy="17.00" rx="(?:4.50|5.10)"[^>]*/>', "", svg, count=1)
    return re.sub(r'<ellipse cx="149.00" cy="15.00" rx="4.50"[^>]*/>', "", svg, count=1)  # crescent shadow

def night(svg):
    svg = no_sun(svg)
    svg = re.sub(r'<linearGradient id="sky".*?</linearGradient>', stops("sky", NIGHT_SKY), svg, count=1, flags=re.S)
    defs_end = svg.index("</defs>")
    head, body = svg[:defs_end], svg[defs_end:]
    body = re.sub(r"#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?", lambda m: warm(m.group(0)), body)
    # In <defs>, only the ground and moon glow are re-coloured; tulips keep their colours.
    head = re.sub(r'(<linearGradient id="ground".*?</linearGradient>|<radialGradient id="glow">.*?</radialGradient>)',
                  lambda m: re.sub(r"#[0-9a-fA-F]{6}", lambda n: warm(n.group(0)), m.group(1)), head, flags=re.S)
    # A soft lamp glow around each lit window, drawn just before the window itself.
    head += ('<radialGradient id="lamp"><stop stop-color="#ffd6b0" stop-opacity=".7"/>'
             '<stop offset=".45" stop-color="#ffa8c4" stop-opacity=".28"/>'
             '<stop offset="1" stop-color="#ff9ac0" stop-opacity="0"/></radialGradient>')
    def lamp(m):
        x, y, w, h = (float(m.group(i)) for i in range(1, 5))
        r = 4.6 if w > 2 else 3.6
        return f'<circle cx="{x + w / 2:.2f}" cy="{y + h / 2:.2f}" r="{r}" fill="url(#lamp)"/>' + m.group(0)
    pat = r'<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="0" fill="(?:#ffd9a8|#F8D792)"/>'
    body = re.sub(pat, lamp, body)
    head = re.sub(pat, lamp, head)  # windmill windows live in <defs> symbols
    return canal(head + body, "night")

# ---------- the canal: (213.25, 38.4)-(215.25, 38.4) at the horizon to (275, 70)-(315, 70) ----------
WATER = {
    # Far water mirrors the bright sky at the horizon; near water mirrors the sky overhead.
    "day": [(0, "#eef6f6"), (.12, "#cfe6ee"), (.45, "#86bfdc"), (.8, "#4f93c1"), (1, "#3c7cab")],
    "night": [(0, "#efc3cc"), (.12, "#b7a3c8"), (.45, "#5d6aa2"), (.8, "#2f3d73"), (1, "#24305f")],
}
BANK = {"day": "#2f6a52", "night": "#101a2e"}
SHEEN = {"day": "#ffffff", "night": "#f3d9ea"}

def canal(svg, mode):
    stops_ = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in WATER[mode])
    svg = re.sub(r'<linearGradient id="water".*?</linearGradient>',
                 f'<linearGradient id="water" gradientUnits="userSpaceOnUse" x1="0" y1="38.4" x2="0" y2="70">{stops_}</linearGradient>'
                 f'<linearGradient id="sheen" gradientUnits="userSpaceOnUse" x1="0" y1="38.4" x2="0" y2="70">'
                 f'<stop offset="0" stop-color="{SHEEN[mode]}" stop-opacity=".0"/><stop offset=".35" stop-color="{SHEEN[mode]}" stop-opacity=".28"/>'
                 f'<stop offset="1" stop-color="{SHEEN[mode]}" stop-opacity=".05"/></linearGradient>',
                 svg, count=1, flags=re.S)
    bank = BANK[mode]
    extra = (
        # Tree line and far bank mirrored where the canal meets the horizon.
        f'<path d="M213.25 38.4L215.25 38.4L216.9 39.4L212.6 39.4Z" fill="{bank}" opacity=".45"/>'
        # Shadow cast by each grassy bank, widening as the canal comes closer.
        f'<path d="M213.25 38.4L213.7 38.4L281.5 70L275 70Z" fill="{bank}" opacity=".32"/>'
        f'<path d="M215.25 38.4L214.85 38.4L307 70L315 70Z" fill="{bank}" opacity=".26"/>'
        # A soft band of sky sheen off-centre, as on still water.
        f'<path d="M214.3 38.6L214.55 38.6L298 70L289 70Z" fill="url(#sheen)"/>'
    )
    return re.sub(r'(<path d="M213.25 38.4L215.25 38.4L315 70L275 70Z" fill="url\(#water\)"/>)', r"\1" + extra, svg, count=1)

def day(svg):
    return canal(no_sun(svg), "day")

def render(svg, scale=SCALE):
    png = subprocess.run(["rsvg-convert", "-z", str(scale)], input=svg.encode(), capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(png)).convert("RGB")

def sky_only(svg):
    """The scene up to the first hill: sky, glow, clouds and stars."""
    return svg[:svg.index('<rect x="-780.00" y="34.00"')] + "</svg>"

def land(svg):
    """Everything from the tree line down, on a transparent sky."""
    d = svg.index("</defs>") + len("</defs>")
    return svg[:d] + svg[svg.index('<rect x="-780.00" y="34.00"'):]

def horizon(svg):
    """Top of the land for each scene x across the window, from y = 20 down."""
    s = 4
    full, sky = render(svg, s), render(sky_only(svg), s)
    xs, ys = [], []
    for k in range(0, WIN_W + 1, 4):
        px = round((WIN_X0 + k + 780) * s)
        px = min(px, full.width - 1)
        top = 68
        for py in range(20 * s, 68 * s):
            a, b = full.getpixel((px, py)), sky.getpixel((px, py))
            if sum(abs(u - v) for u, v in zip(a, b)) > 24:
                top = py / s
                break
        xs.append(k); ys.append(top)
    return xs, ys

def sprites():
    sun = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 136 68"><defs>'
           '<radialGradient id="h"><stop offset=".42" stop-color="#fff6d8" stop-opacity=".9"/>'
           '<stop offset="1" stop-color="#ffe9b8" stop-opacity="0"/></radialGradient></defs>'
           '<circle cx="68" cy="17" r="14" fill="url(#h)"/><circle cx="68" cy="17" r="4.5" fill="#fff8db"/></svg>')
    moon = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 136 68"><defs>'
            '<radialGradient id="h"><stop offset=".38" stop-color="#ffe3f1" stop-opacity=".65"/>'
            '<stop offset="1" stop-color="#f4b8dc" stop-opacity="0"/></radialGradient>'
            '<radialGradient id="f" cx=".38" cy=".36"><stop stop-color="#fffafc"/><stop offset="1" stop-color="#f2dcef"/></radialGradient></defs>'
            '<circle cx="68" cy="17" r="15" fill="url(#h)"/><circle cx="68" cy="17" r="5.1" fill="url(#f)"/>'
            '<circle cx="66.1" cy="15.8" r=".9" fill="#e3c6e2" opacity=".55"/>'
            '<circle cx="69.7" cy="18.7" r="1.2" fill="#e3c6e2" opacity=".45"/>'
            '<circle cx="70" cy="14.8" r=".55" fill="#e3c6e2" opacity=".5"/></svg>')
    (OUT / "sun.svg").write_text(sun)
    (OUT / "moon.svg").write_text(moon)

def main():
    d_src = tulip_field((SRC / "tulip-day.svg").read_text(), "day")
    n_src = tulip_field((SRC / "tulip-night.svg").read_text(), "night")
    d, n = day(d_src), night(n_src)
    (OUT / "day.svg.tmp").write_text(d)
    (OUT / "night.svg.tmp").write_text(n)
    render(d).save(OUT / "day.webp", quality=86, method=6)
    render(n).save(OUT / "night.webp", quality=86, method=6)
    for t in OUT.glob("*.tmp"):
        t.unlink()
    png = subprocess.run(["rsvg-convert", "-z", str(SCALE)], input=land(d).encode(), capture_output=True, check=True).stdout
    alpha = Image.open(io.BytesIO(png)).convert("RGBA").getchannel("A")
    mask = Image.new("RGBA", alpha.size, (0, 0, 0, 0))
    mask.putalpha(alpha)  # only the shape matters to a mask, so keep it flat black: tiny file
    mask.save(OUT / "land.webp", lossless=True, method=6)
    sprites()

if __name__ == "__main__":
    main()
