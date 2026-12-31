"""Draws the Parochet header into public/themes/parochet/: day.svg and night.svg.

The curtain in the Mishkan (Shemos 26:31-33): techelet, argaman, tola'at shani and white linen woven into one cloth, hung by gold hooks on
pillars covered in gold, in silver sockets. There is no gold in the cloth itself: gold thread is for the efod and the choshen. The three dyes run into each other from the top to the bottom, so it is one curtain and not three. Nothing stands
in front of it. One panel, between two pillars, is in the middle of the page.

The scene is 1950 wide so it fills any screen, and 82 high.

    python3 scripts/themes/parochet.py
"""
from pathlib import Path

OUT = Path(__file__).parents[2] / "public/themes/parochet"
LEFT, WIDE, TALL, TOP, PANEL, MID = -780, 1950, 82, 9.5, 150, 195
FOLDS = (20, 17, 20, 18, 18, 20, 17, 20)  # the folds of one panel, the same from both sides
EDGES = [sum(FOLDS[:i]) for i in range(len(FOLDS) + 1)]
n = lambda v: f"{v:.2f}".rstrip("0").rstrip(".")
stops = lambda *s: "".join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a[0]}"' if a else "") + "/>" for o, c, *a in s)
across = lambda name, *s: f'<linearGradient id="{name}" x2="1" y2="0">{stops(*s)}</linearGradient>'
down = lambda name, *s: f'<linearGradient id="{name}" x2="0" y2="1">{stops(*s)}</linearGradient>'

def scene(night):
    blue, purple, red = ("#2A62CC", "#8040A4", "#C5364D") if not night else ("#1F4FB8", "#6C3492", "#A92C45")
    light, gold, deep = ("#FFF3C8", "#EDC05C", "#A2701F") if not night else ("#FFEBB4", "#E2AF52", "#7C4F1B")
    linen, seam = ("#FFFBF2", "#8E6F8E") if not night else ("#EFE8E4", "#40264E")
    behind, ink = ("#F6EFDF", "#1A0F3A") if not night else ("#0D0A1C", "#060314")
    row = lambda y, sag: f"M0 {y}" + "".join(f"q{n(w / 2)} {sag} {w} 0" for w in FOLDS)  # across the cloth, following its folds
    thread = lambda y, w: f'<path d="{row(y, 3)}" fill="none" stroke="{seam}" stroke-width="{n(w + .8)}" opacity=".55"/><path d="{row(y, 3)}" fill="none" stroke="{linen}" stroke-width="{w}"/>'
    middles = [(a + b) / 2 for a, b in zip(EDGES, EDGES[1:])]
    diamond = lambda x, y, w, h: f"M{n(x)} {n(y - h)}l{w} {h}l{-w} {h}l{-w} {-h}Z"
    fold = "".join(f'<path d="M{a} 0Q{n(a + (1.4 if i % 2 else -1.4))} 36 {a} 73H{b}Q{n(b + (-1.4 if i % 2 else 1.4))} 36 {b} 0Z" fill="url(#fold)"/>' for i, (a, b) in enumerate(zip(EDGES, EDGES[1:])))
    border = "".join(f'<path d="{diamond(x, 64, 2.1, 3)}" fill="{linen}"/><path d="{diamond(x, 64, .8, 1.2)}" fill="{red}"/><circle cx="{n(x - 4.6)}" cy="63.6" r=".75" fill="{linen}"/><circle cx="{n(x + 4.6)}" cy="63.6" r=".75" fill="{linen}"/>' for x in middles)
    woven = "".join(f'<path d="{diamond(x, y, .9, 1.4)}"/>' for y, at in ((19, middles), (33, EDGES[1:-1]), (47, middles)) for x in at)
    hem = f"M0 {-TOP}V0" + "".join(f"q{n(w / 2)} 4 {w} 0" for w in FOLDS) + f"V{-TOP}Z"
    hook = "".join(f'<path d="M{e} -6.4V.6" stroke="{deep}" stroke-width="2.7" stroke-linecap="round"/><path d="M{e} -6.4V.6" stroke="{light}" stroke-width="1.3" stroke-linecap="round"/>' for e in EDGES[1:-1])
    defs = [f'<linearGradient id="dye" gradientUnits="userSpaceOnUse" x1="0" y1="{TOP}" x2="0" y2="{TALL}">{stops((0, blue), (.2, blue), (.5, purple), (.64, purple), (.92, red))}</linearGradient>',
            across("fold", (0, ink, .5), (.16, ink, .16), (.38, "#FFFFFF", .34 if not night else .2), (.56, "#FFFFFF", .08), (.8, ink, .16), (1, ink, .5)),
            across("pillar", (0, deep), (.28, light), (.52, gold), (1, deep)), down("rod", (0, gold), (.35, light), (1, deep)),
            across("socket", (0, "#7F86A0"), (.35, "#FFFFFF" if not night else "#D5DAEA"), (1, "#747B96")),
            across("cast", (0, ink, .5), (1, ink, 0)), down("shade", (0, ink, .5), (.26, ink, 0), (.8, ink, 0), (1, ink, .22)),
            f'<linearGradient id="aside" x2="1" y2="0">{stops((0, ink, .42), (.36, ink, .3), (.455, ink, 0), (.545, ink, 0), (.64, ink, .3), (1, ink, .42))}</linearGradient>',
            f'<radialGradient id="light">{stops((0, "#FFF4DC", .2 if not night else .1), (1, "#FFF4DC", 0))}</radialGradient>',
            f'<g id="panel">{fold}<g fill="{linen}" opacity="{.5 if not night else .4}">{woven}</g>{thread(56.6, .9)}{border}{thread(68.4, .9)}</g>',
            f'<g id="top"><path d="{hem}" fill="{behind}"/>{hook}</g>']
    first = (MID - PANEL / 2 - LEFT) // PANEL + 1
    at = [MID - PANEL / 2 + PANEL * k for k in range(-int(first), 10)]
    every = lambda name: "".join(f'<use href="#{name}" x="{n(x)}" y="{TOP}"/>' for x in at)
    full = lambda y, h, fill: f'<rect x="{LEFT}" y="{y}" width="{WIDE}" height="{n(h)}" fill="{fill}"/>'
    # Two pillars frame the middle panel, and on a wide screen there is one every second panel, so the sides stay quiet.
    posts = [MID + s * PANEL * k for k in (.5, 2.5, 4.5, 6.5) for s in (-1, 1)]
    pillars = "".join(f'<path d="M{n(x + 4)} {TOP}h11V{TALL}h-11Z" fill="url(#cast)"/><path d="M{n(x - 4.4)} 0h8.8V{TALL}h-8.8Z" fill="url(#pillar)"/><path d="M{n(x - 6)} 1.8h12v4.4h-12Z" fill="url(#pillar)" stroke="{deep}" stroke-width=".5"/><path d="M{n(x - 6.6)} 74.4h13.2V{TALL}h-13.2Z" fill="url(#socket)" stroke="#666D88" stroke-width=".5"/>' for x in posts)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDE}" height="{TALL}" viewBox="{LEFT} 0 {WIDE} {TALL}"><defs>{"".join(defs)}</defs>{full(0, TALL, behind)}{full(TOP, TALL - TOP, "url(#dye)")}{every("panel")}'
            f'{full(TOP, TALL - TOP, "url(#shade)")}<ellipse cx="{MID}" cy="40" rx="120" ry="52" fill="url(#light)"/>{every("top")}{full(2.6, 3, "url(#rod)")}{pillars}{full(0, TALL, "url(#aside)")}</svg>\n')

if __name__ == "__main__":
    for night in (False, True): (OUT / f"{'night' if night else 'day'}.svg").write_text(scene(night))
