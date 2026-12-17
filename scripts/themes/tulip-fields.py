"""Tulip Fields banner: moving sun and moon, and a dreamy orchid twilight.

python3 scripts/themes/tulip-fields.py

Works on the Apricot & Orchid art. Reads the approved scenes in public/themes/bloom/tulip-day.svg and tulip-night.svg and writes
public/themes/bloom/tulip/: day.webp, night.webp, sun.svg, moon.svg.

* The sun and moon are taken out of the painted scenes and shipped as small sprites, so CSS can
  set the sun and raise the moon when the appearance changes, as in Cherry Blossom Lake.
* The night is re-coloured from cold navy to a romantic twilight: violet sky melting into orchid
  and blush pink, a pearly moon with a soft pink halo, and rose-gold window lights.
* It prints the clip-path for app/tulip-fields.css: the horizon over the sprites' window, so the
  sun sinks behind the distant hills, cottages and windmill rather than in front of them.

Scene core is 390 x 68 and the viewBox runs from -780 to 1170 (centre x = 195).
Render at 3x (5850 x 204), WebP quality 86, as for the other Bloom themes.
"""
import colorsys, io, pathlib, re, subprocess
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "public/themes/bloom"
OUT = SRC / "tulip"
OUT.mkdir(exist_ok=True)
SCALE = 3
SUN_X, SUN_Y = 147, 17          # where the sun and moon sit in the scene
WIN_X0, WIN_W = SUN_X - 68, 136  # the sprites' window: two banner-heights wide, centred on them

# ---------- night palette: orchid twilight, pearl moon, rose-gold windows ----------
NIGHT_SKY = [(0, "#241a4a"), (.45, "#5c4190"), (.8, "#c27fbf"), (1, "#f4b6cc")]
FIXED = {
    "#eedbc9": "#f7d3ea",   # moon glow: pearl pink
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
    if 196 <= deg < 250:        # navy clouds, canal and shadows -> violet and lilac (orchid tulips are kept)
        h, s, l = 272 / 360, min(s * 1.1, .6), l * 1.06
    else:
        return c
    r, g, b = colorsys.hls_to_rgb(h, min(l, 1), min(s, 1))
    return "#%02x%02x%02x" % tuple(round(v * 255) for v in (r, g, b)) + alpha

def stops(id_, pairs):
    return f'<linearGradient id="{id_}" x2="0" y2="1">' + "".join(
        f'<stop offset="{o}" stop-color="{c}"/>' for o, c in pairs) + "</linearGradient>"

def no_sun(svg):
    svg = re.sub(r'<ellipse cx="147.00" cy="17.00" rx="(?:4.50|5.10)"[^>]*/>', "", svg, count=1)
    return re.sub(r'<ellipse cx="149.00" cy="15.00" rx="4.50"[^>]*/>', "", svg, count=1)  # crescent shadow

def night(svg):
    svg = no_sun(svg)
    svg = re.sub(r'<linearGradient id="sky".*?</linearGradient>', stops("sky", NIGHT_SKY), svg, count=1, flags=re.S)
    defs_end = svg.index("</defs>")
    head, body = svg[:defs_end], svg[defs_end:]
    body = re.sub(r"#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?", lambda m: warm(m.group(0)), body)
    # In <defs>, only the canal, ground and moon glow are re-coloured; tulips keep their colours.
    head = re.sub(r'(<linearGradient id="(?:water|ground)".*?</linearGradient>|<radialGradient id="glow">.*?</radialGradient>)',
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
    return head + body

def day(svg):
    return no_sun(svg)

def render(svg, scale=SCALE):
    png = subprocess.run(["rsvg-convert", "-z", str(scale)], input=svg.encode(), capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(png)).convert("RGB")

def sky_only(svg):
    """The scene up to the first hill: sky, glow, clouds and stars."""
    return svg[:svg.index('<rect x="-780.00" y="34.00"')] + "</svg>"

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
    d_src = (SRC / "tulip-day.svg").read_text()
    n_src = (SRC / "tulip-night.svg").read_text()
    d, n = day(d_src), night(n_src)
    (OUT / "day.svg.tmp").write_text(d)
    (OUT / "night.svg.tmp").write_text(n)
    render(d).save(OUT / "day.webp", quality=86, method=6)
    render(n).save(OUT / "night.webp", quality=86, method=6)
    for t in OUT.glob("*.tmp"):
        t.unlink()
    sprites()
    # Clip to the highest land seen by day or by night (the scenes share geometry).
    xs, yd = horizon(d)
    _, yn = horizon(n)
    ys = [min(a, b) for a, b in zip(yd, yn)]
    pts = ",".join(f"{x / WIN_W * 100:.1f}% {y / 68 * 100:.1f}%" for x, y in zip(reversed(xs), reversed(ys)))
    print(f"clip-path: polygon(0 0,100% 0,{pts});")

if __name__ == "__main__":
    main()
