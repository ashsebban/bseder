"""Tulip Fields banner: moving sun and moon, and a cosy "Grandma's porch" night.

python3 scripts/themes/tulip-fields.py

Reads the approved scenes in public/themes/bloom/tulip-day.svg and tulip-night.svg and writes
public/themes/bloom/tulip/: day.webp, night.webp, sun.svg, moon.svg.

* The sun and moon are taken out of the painted scenes and shipped as small sprites, so CSS can
  set the sun and raise the moon when the appearance changes, as in Cherry Blossom Lake.
* The night is re-coloured from cold navy to warm plum and honey: a lamp-lit farmhouse evening.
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
SUN_X, SUN_Y = 184, 24          # where the sun and moon sit in the scene
WIN_X0, WIN_W = SUN_X - 68, 136  # the sprites' window: two banner-heights wide, centred on them

# ---------- night palette: plum dusk, honey moon, lamp-lit windows ----------
NIGHT_SKY = [(0, "#24172e"), (.42, "#5a3858"), (.62, "#b8727a"), (1, "#f0ad88")]
NIGHT_FIELD = [(0, "#3d3330"), (1, "#1c1517")]
FIXED = {
    "#f5f3ea": "#fbe6c4",   # stars: warm cream
    "#c4d1e2": "#f2c2b4",   # thin clouds: rose
    "#eee5d8": "#f7d9ad",   # moon glow
    "#d5dce9": "#f2c79b",
    "#ffcf80": "#ffd58a",   # window lights
    "#ffcf82": "#ffd58a",
}

def hx(c):
    return tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))

def warm(c):
    """Turn cool night colours warm. Tulip reds, pinks and wood browns are kept."""
    base, alpha = c[:7].lower(), c[7:]
    if base in FIXED:
        return FIXED[base] + alpha
    r, g, b = hx(base)
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    deg = h * 360
    if 150 <= deg < 196:        # teal leaves and stems -> mossy olive
        h, s, l = 78 / 360, s * .75, l * 1.02
    elif 196 <= deg < 280:      # navy hills, ground and shadows -> plum and cocoa
        h, s, l = 335 / 360, s * .55, l * 1.08
    else:
        return c
    r, g, b = colorsys.hls_to_rgb(h, min(l, 1), min(s, 1))
    return "#%02x%02x%02x" % tuple(round(v * 255) for v in (r, g, b)) + alpha

def stops(id_, pairs):
    return f'<linearGradient id="{id_}" x2="0" y2="1">' + "".join(
        f'<stop offset="{o}" stop-color="{c}"/>' for o, c in pairs) + "</linearGradient>"

def no_sun(svg):
    return re.sub(r'<circle cx="184" cy="24" r="6.4"[^>]*/>', "", svg, count=1)

def night(svg):
    svg = no_sun(svg)
    svg = re.sub(r'<path fill="#ccd6df" d="M179 22[^"]*"/>', "", svg, count=1)  # moon crescent
    svg = re.sub(r'<linearGradient id="sky".*?</linearGradient>', stops("sky", NIGHT_SKY), svg, count=1, flags=re.S)
    svg = re.sub(r'<linearGradient id="field".*?</linearGradient>', stops("field", NIGHT_FIELD), svg, count=1, flags=re.S)
    defs_end = svg.index("</defs>")
    head, body = svg[:defs_end], svg[defs_end:]
    body = re.sub(r"#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?", lambda m: warm(m.group(0)), body)
    # The real tulip gradients sit in <defs>; only re-colour the cool ones there too.
    head = re.sub(r'(<g id="b\d".*)', lambda m: re.sub(r"#[0-9a-fA-F]{6}", lambda n: warm(n.group(0)), m.group(1)), head, flags=re.S)
    # A soft lamp glow around each lit window, drawn just before the window itself.
    head += ('<radialGradient id="lamp"><stop stop-color="#ffd27e" stop-opacity=".7"/>'
             '<stop offset=".45" stop-color="#ffb35c" stop-opacity=".28"/>'
             '<stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/></radialGradient>')
    def lamp(m):
        x, y, w, h = (float(m.group(i)) for i in range(1, 5))
        r = 5.2 if h > 2 else 4
        return f'<circle cx="{x + w / 2:.2f}" cy="{y + h / 2:.2f}" r="{r}" fill="url(#lamp)"/>' + m.group(0)
    body = re.sub(r'<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" fill="#ffd58a"/>', lamp, body)
    return head + body

def day(svg):
    return no_sun(svg)

def render(svg, scale=SCALE):
    png = subprocess.run(["rsvg-convert", "-z", str(scale)], input=svg.encode(), capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(png)).convert("RGB")

def sky_only(svg):
    """The scene up to the first hill: sky, glow, clouds and stars."""
    i = svg.index('<path fill="#96a193"') if '#96a193' in svg else svg.index("<path fill=\"" + warm("#465164"))
    return svg[:i] + "</svg>"

def horizon(svg):
    """Top of the land for each scene x across the window, from y = 26 down."""
    s = 4
    full, sky = render(svg, s), render(sky_only(svg), s)
    xs, ys = [], []
    for k in range(0, WIN_W + 1, 4):
        px = round((WIN_X0 + k + 780) * s)
        px = min(px, full.width - 1)
        top = 68
        for py in range(26 * s, 68 * s):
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
           '<circle cx="68" cy="24" r="16" fill="url(#h)"/><circle cx="68" cy="24" r="6.4" fill="#fff8df"/></svg>')
    moon = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 136 68"><defs>'
            '<radialGradient id="h"><stop offset=".38" stop-color="#ffe2b0" stop-opacity=".6"/>'
            '<stop offset="1" stop-color="#f6c48e" stop-opacity="0"/></radialGradient>'
            '<radialGradient id="f" cx=".38" cy=".36"><stop stop-color="#fff3d6"/><stop offset="1" stop-color="#f3d49c"/></radialGradient></defs>'
            '<circle cx="68" cy="24" r="17" fill="url(#h)"/><circle cx="68" cy="24" r="6.4" fill="url(#f)"/>'
            '<circle cx="65.6" cy="22.4" r="1.1" fill="#e6c48d" opacity=".55"/>'
            '<circle cx="70.2" cy="26.1" r="1.5" fill="#e6c48d" opacity=".45"/>'
            '<circle cx="70.6" cy="21.3" r=".7" fill="#e6c48d" opacity=".5"/></svg>')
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
