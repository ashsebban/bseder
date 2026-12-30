"""Wood grain, for `button: "grain"`, `fill: "grain"` and `page: "grain"`: see-through lines that go over any color.

    python3 scripts/themes/grain.py

grain.svg is for buttons and bars, and planks.svg for behind the page. Both meet themselves at the edges, so they repeat."""
import math, random

def lines(width, height, count, knots, seed, dark, light, thick):
    rnd, out = random.Random(seed), []
    waves = [(rnd.uniform(.6, 1.6), k, rnd.uniform(0, 6.28)) for k in (1, 2, 3)]
    for i in range(count):
        y0 = (i + .5) * height / count + rnd.uniform(-.8, .8); pts = []
        for s in range(41):
            x = s * width / 40
            y = y0 + sum(a * math.sin(2 * math.pi * k * x / width + p + i * .16) for a, k, p in waves)
            for kx, ky, r in knots:  # the grain bends around a knot
                dx, dy = (x - kx) / (r * 2.6), y0 - ky
                y += math.copysign(r * math.exp(-dx * dx) * math.exp(-abs(dy) / (r * 2.2)), dy or 1)
            pts.append((x, y))
        d = f"M{pts[0][0]:.0f} {pts[0][1]:.1f}" + "".join(f"L{x:.1f} {y:.1f}" for x, y in pts[1:])
        light_line = rnd.random() < .35
        out.append(f'<path d="{d}" stroke="{"#fff" if light_line else "#2A1204"}" stroke-opacity="{(light if light_line else dark) * rnd.uniform(.55, 1.15):.2f}" stroke-width="{rnd.uniform(.5, 1.5) * thick:.2f}"/>')
    for kx, ky, r in knots:
        for q in (1, .62, .28): out.append(f'<ellipse cx="{kx}" cy="{ky}" rx="{r * 1.5 * q:.1f}" ry="{r * .72 * q:.1f}" stroke="#2A1204" stroke-opacity="{dark * 1.2:.2f}" stroke-width="{thick:.2f}"/>')
    return "".join(out)

def save(name, w, h, body): open(f"public/themes/shapes/{name}.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" fill="none">{body}</svg>\n')

save("grain", 260, 64, lines(260, 64, 17, [(196, 40, 6)], 7, .30, .22, 1))
# Four planks, each with its own grain, with a seam between them.
planks = "".join(f'<g transform="translate(0 {i * 90})"><svg width="420" height="90" viewBox="0 0 420 90">{lines(420, 90, 13, k, 20 + i, .085, .075, 1.2)}</svg><path d="M0 .5H420" stroke="#2A1204" stroke-opacity=".13"/><path d="M0 1.7H420M{x} 0V90" stroke="#fff" stroke-opacity=".09"/><path d="M{x - 1} 0V90" stroke="#2A1204" stroke-opacity=".12"/></g>' for i, (k, x) in enumerate((([(120, 48, 8)], 300), ([], 90), ([(330, 40, 9)], 210), ([], 380))))
save("planks", 420, 360, planks)
