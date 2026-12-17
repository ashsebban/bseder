"""Generate app/israeli-summer.css: the Bloom/Seasons treatment for Israeli Summer.

Every colour is sampled from (or tuned against) each theme's own banner art.
Run:  python3 scripts/themes/israeli-summer.py
The script refuses to write the file if any text/background pair used for
reading falls below WCAG AA (4.5:1).
"""
from pathlib import Path
from urllib.parse import quote

THEMES = {
  # name in data-theme          light / dark
  "avatiach": {
    # Watermelon slice: green rind under the banner -> white rind -> red flesh.
    # Reds come from av-d-flesh (#FF8976 -> #F75B59 -> #C82E42), not the pink bougainvillea.
    "light": dict(ground="#55835F", top="#E3EFDD", mid="#FFF9F4", low="#FFECE6", end="#FFE2DA",
      card=("#FFFDFB", "#FFF8F5"), line="#F1D3CB", hero=("#FFE1D9", "#F1F7EC"),
      primary=("#D23A47", "#BC2C3C"), primary_ink="#FFFFFF",
      active=("#FFB9AE", "#FFD6CE"), active_ink="#6E1E26",
      progress="#A9D08E, #FF8976 50%, #C82E42", progress_v=("#3E7A55", "#C82E42", "#FF8976"),
      track="#F6DDD6", ring="#C82E42", complete="#3E7A55",
      success_ink="#2F6B47", check_ink="#FFFFFF", nav="#DCEBD3", nav_ink="#2F5A3E",
      muted="#80524E", brand_ink="#204D3E", pin="#A8303D"),
    "dark": dict(ground="#2B4734", top="#1C392B", mid="#183226", low="#142A21", end="#12241D",
      card=("#244536", "#1E3C2F"), line="#3C6450", hero=("#2C4E3E", "#1E3C2F"),
      primary=("#FF8976", "#F96A63"), primary_ink="#2A1012",
      active=("#F77B6E", "#FF9A8A"), active_ink="#2A1012",
      progress="#78BB91, #F75B59 60%, #FF8976", progress_v=("#4E8A66", "#F75B59", "#FFB2A6"),
      track="#33554A", ring="#F96A63", complete="#78BB91",
      success_ink="#9FD4B2", check_ink="#12382B", nav="#193428", nav_ink="#FFE4DE",
      muted="#C4D6CA", brand_ink="#FFF1EE", pin="#FF8976"),
  },
  "sababa": {
    # Beach: warm sand under the banner -> cream -> a breath of sea foam.
    "light": dict(ground="#DDBA88", top="#F3E1C0", mid="#FBF1DD", low="#FFFBF2", end="#EEF6F5",
      card=("#FFFEF9", "#FFFAF0"), line="#EBDDC2", hero=("#FFF0CC", "#E9F4F5"),
      primary=("#347C9C", "#2A6A87"), primary_ink="#FFFFFF",
      active=("#F7D27A", "#FBE3A6"), active_ink="#4A3510",
      progress="#9CD3E0, #347C9C 60%, #255E78", progress_v=("#E1BD87", "#347C9C", "#9CD3E0"),
      track="#EFE3CC", ring="#347C9C", complete="#E8AD39",
      success_ink="#7A5A12", check_ink="#3B2A08", nav="#FFFCF5", nav_ink="#305568",
      muted="#6B6252", brand_ink="#305568", pin="#2A6A87"),
    "dark": dict(ground="#5E6170", top="#2A3A50", mid="#18304A", low="#102C43", end="#0D2236",
      card=("#1D3D55", "#183650"), line="#345A74", hero=("#24496A", "#183650"),
      primary=("#F7D27A", "#F4C86C"), primary_ink="#1A2A3A",
      active=("#F4C86C", "#F7D27A"), active_ink="#1A2A3A",
      progress="#83B8D0, #F4C86C 65%, #FFE29A", progress_v=("#5F6170", "#F4C86C", "#FFE29A"),
      track="#2A4A62", ring="#F4C86C", complete="#83B8D0",
      success_ink="#A9D5E6", check_ink="#102C43", nav="#0F2639", nav_ink="#FFF2D6",
      muted="#B0C4D4", brand_ink="#FFF2D6", pin="#F4C86C"),
  },
  "limonana": {
    # Cafe: pale terrace tiles -> mint -> lemon cream.
    "light": dict(ground="#E6E6CF", top="#E9F3DE", mid="#DEF4E6", low="#F6FAE8", end="#FFF9DC",
      card=("#FFFFFC", "#F8FCF6"), line="#CFE6D7", hero=("#FFF6C2", "#E3F6EA"),
      primary=("#267D56", "#1F6B49"), primary_ink="#FFFFFF",
      active=("#F9DF6E", "#FFF2A6"), active_ink="#3D3410",
      progress="#F9DF6E, #91CB76 50%, #267D56", progress_v=("#267D56", "#91CB76", "#F9DF6E"),
      track="#DCEDE2", ring="#267D56", complete="#E9B92F",
      success_ink="#1F6B49", check_ink="#2B2A0E", nav="#F8FDF8", nav_ink="#235649",
      muted="#4A685C", brand_ink="#235649", pin="#1F6B49"),
    "dark": dict(ground="#2A4A3B", top="#1E3D33", mid="#15342C", low="#102D28", end="#0D2420",
      card=("#21473C", "#1C4035"), line="#366656", hero=("#2A5244", "#1C4035"),
      primary=("#A8DC94", "#91CB76"), primary_ink="#0F2B25",
      active=("#F3E08A", "#F8ECB0"), active_ink="#2B2A0E",
      progress="#91CB76, #F3E08A", progress_v=("#2E6B58", "#91CB76", "#F3E08A"),
      track="#2C5447", ring="#91CB76", complete="#F3E08A",
      success_ink="#B4E3A2", check_ink="#102D28", nav="#112E28", nav_ink="#D5F4E7",
      muted="#B0D6C6", brand_ink="#D5F4E7", pin="#91CB76"),
  },
  "choco b'sakit": {
    # Makolet street: sidewalk -> chocolate milk -> a touch of the bag's blue.
    "light": dict(ground="#DCD0BC", top="#EFE3D3", mid="#F8EFE5", low="#FFF9F1", end="#EEF5FB",
      card=("#FFFDF9", "#FFF8F0"), line="#EAD7C6", hero=("#F6E3D2", "#E6F1FA"),
      primary=("#8E5F45", "#764B34"), primary_ink="#FFFFFF",
      active=("#A9D8EE", "#CBE8F4"), active_ink="#233B52",
      progress="#58A0C8, #B07A58 55%, #764B34", progress_v=("#58A0C8", "#8E5F45", "#D5A27E"),
      track="#EEDFD2", ring="#84553C", complete="#58A0C8",
      success_ink="#285F89", check_ink="#10263A", nav="#FFFBF6", nav_ink="#5B3D2D",
      muted="#745846", brand_ink="#5B3D2D", pin="#764B34"),
    "dark": dict(ground="#76665A", top="#3B2A22", mid="#33221B", low="#2D1B16", end="#24150F",
      card=("#4A322A", "#3F2A23"), line="#6A4A3C", hero=("#553A2E", "#3F2A23"),
      primary=("#E0B28F", "#D5A27E"), primary_ink="#2D1B16",
      active=("#83C8F3", "#A9DAF7"), active_ink="#10263A",
      progress="#83C8F3, #D5A27E 60%, #F0C8A6", progress_v=("#5A4034", "#D5A27E", "#F0C8A6"),
      track="#5A4034", ring="#D5A27E", complete="#83C8F3",
      success_ink="#A9DAF7", check_ink="#2D1B16", nav="#24150F", nav_ink="#FBE8D7",
      muted="#D6BEAC", brand_ink="#FBE8D7", pin="#D5A27E"),
  },
}

# Small progress-bar tips, one per theme (like Bloom's petals and leaves).
TIPS = {
  "avatiach": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M2 6a8 8 0 0 0 16 0Z" fill="#3E7A55"/><path d="M3.5 6a6.5 6.5 0 0 0 13 0Z" fill="#F4FBEF"/><path d="M4.5 6a5.5 5.5 0 0 0 11 0Z" fill="#F75B59"/><g fill="#2A1A1E"><ellipse cx="7.5" cy="8.5" rx=".6" ry=".9"/><ellipse cx="10" cy="10" rx=".6" ry=".9"/><ellipse cx="12.5" cy="8.5" rx=".6" ry=".9"/></g></svg>',
  "sababa": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><g stroke="#E8AD39" stroke-width="1.4" stroke-linecap="round"><path d="M10 1.5v2.2M10 16.3v2.2M1.5 10h2.2M16.3 10h2.2M4 4l1.5 1.5M14.5 14.5 16 16M4 16l1.5-1.5M14.5 5.5 16 4"/></g><circle cx="10" cy="10" r="4.4" fill="#FFD86B" stroke="#E8AD39" stroke-width=".8"/></svg>',
  "limonana": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="#E9B92F"/><circle cx="10" cy="10" r="6.6" fill="#FFF5A0"/><g fill="#F9DF6E"><path d="M10 10 10 4a6 6 0 0 1 4.2 1.8Z"/><path d="M10 10l5.6 1.9a6 6 0 0 1-2.6 3.4Z"/><path d="M10 10l-3 5.2A6 6 0 0 1 4.1 11Z"/><path d="M10 10 4.3 8A6 6 0 0 1 7.6 4.5Z"/></g><circle cx="10" cy="10" r="1" fill="#FFFBE0"/></svg>',
  "choco b'sakit": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M10 2c3 4 5.5 6.8 5.5 9.6a5.5 5.5 0 0 1-11 0C4.5 8.8 7 6 10 2Z" fill="#7A4E36"/><path d="M8 9.5c-1 1.2-1.5 2.3-1.3 3.4" stroke="#D5A27E" stroke-width="1.1" stroke-linecap="round" fill="none"/></svg>',
}

def lum(h):
    h = h.lstrip("#"); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in c]
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]

def contrast(a, b):
    hi, lo = sorted([lum(a), lum(b)], reverse=True)
    return (hi + .05) / (lo + .05)

def rgb(h):
    h = h.lstrip("#"); return " ".join(str(int(h[i:i+2], 16)) for i in (0, 2, 4))

problems = []
def check(label, fg, bg):
    if contrast(fg, bg) < 4.5: problems.append(f"{label}: {fg} on {bg} = {contrast(fg, bg):.2f}")

S = ':is([data-theme="avatiach"],[data-theme="sababa"],[data-theme="limonana"],[data-theme="choco b\'sakit"])'
out = ["""/* Israeli Summer: the Bloom/Seasons treatment, generated by
   scripts/themes/israeli-summer.py (edit that file, not this one).
   The banner art is untouched. Below it, a short strip dissolves the art's own
   ground colour into the page, and the page, cards, buttons, tabs and progress
   all take their colours from the same picture. */
"""]
for theme, modes in THEMES.items():
    for mode, c in modes.items():
        sel = f'html[data-theme="{theme}"][data-appearance="{mode}"]'
        for part in ("primary",):
            for shade in c[part]: check(f"{theme} {mode} button text", c["primary_ink"], shade)
        for shade in c["active"]: check(f"{theme} {mode} active tab", c["active_ink"], shade)
        for bg in c["card"] + (c["mid"], c["top"]):
            check(f"{theme} {mode} muted text", c["muted"], bg)
            check(f"{theme} {mode} success text", c["success_ink"], bg)
        check(f"{theme} {mode} nav ink", c["nav_ink"], c["nav"])
        pv = c["progress_v"]
        out.append(f"""{sel} {{
  --summer-ground: {c['ground']};
  --summer-page-top: {c['top']};
  --atmo-canvas: linear-gradient(180deg, {c['top']} 0 var(--summer-fade-end), {c['mid']} calc(var(--beseder-nav-height) + 140px), {c['low']} calc(var(--beseder-nav-height) + 380px), {c['end']} calc(var(--beseder-nav-height) + 760px));
  --atmo-card: linear-gradient(155deg, {c['card'][0]}, {c['card'][1]});
  --atmo-card-line: {c['line']};
  --atmo-hero: linear-gradient(125deg, {c['hero'][0]}, {c['hero'][1]});
  --atmo-primary: linear-gradient(125deg, {c['primary'][0]}, {c['primary'][1]});
  --atmo-primary-ink: {c['primary_ink']};
  --atmo-active: linear-gradient(120deg, {c['active'][0]}, {c['active'][1]});
  --atmo-active-ink: {c['active_ink']};
  --atmo-progress: linear-gradient(90deg, {c['progress']});
  --atmo-progress-v: linear-gradient(0deg, {pv[0]} 0 29%, {pv[1]} 30%, {pv[2]} 100%);
  --atmo-track: {c['track']};
  --atmo-ring: {c['ring']};
  --atmo-complete: {c['complete']};
  --summer-success-ink: {c['success_ink']};
  --summer-check-ink: {c['check_ink']};
  --summer-nav: {c['nav']};
  --summer-nav-ink: {c['nav_ink']};
  --summer-brand-ink: {c['brand_ink']};
  --summer-pin-ink: {c['pin']};
  --color-text-muted: {rgb(c['muted'])} !important;
  --color-text-subtle: {rgb(c['muted'])} !important;
  --color-progress-track: {rgb(c['track'])} !important;
}}""")
    out.append(f"""html[data-theme="{theme}"][data-appearance] {{ --atmo-tip: url("data:image/svg+xml,{quote(TIPS[theme], safe='')}"); }}""")

out.append(f"""
html{S}[data-appearance] {{
  --summer-extension-height: 18px;
  --summer-fade-end: calc(var(--beseder-nav-height) + var(--summer-extension-height));
}}

/* No line under the banner: the strip below continues it instead. */
html{S}[data-theme-art="custom"] nav[aria-label="Main navigation"] {{
  border-bottom: 0 !important;
  box-shadow: none !important;
}}
html{S}[data-theme-art="custom"] .beseder-bloom-continuation {{
  display: block;
  position: sticky;
  top: var(--beseder-nav-height);
  z-index: 38;
  height: var(--summer-extension-height);
  margin: 0;
  pointer-events: none;
  background: linear-gradient(180deg, var(--summer-ground) 0%, color-mix(in srgb, var(--summer-ground) 45%, var(--summer-page-top)) 35%, var(--summer-page-top) 100%);
}}
html{S}[data-theme-art="custom"] .beseder-bloom-continuation > span {{ display: none; }}

/* The page itself. Scroll (not fixed) so iOS sizes the gradient to the screen. */
html{S}[data-appearance] body {{ background: var(--atmo-canvas); background-attachment: scroll; }}
html{S}[data-appearance] .min-h-screen.bg-canvas {{ background: transparent; }}

/* The name sits on a soft pill so it stays readable over busy art. */
html{S}[data-theme-art="custom"][data-appearance] .beseder-nav-brand {{
  background: rgb(var(--color-surface) / .9); border-radius: 12px; padding: 4px 8px 4px 5px;
}}
html{S}[data-theme-art="custom"][data-appearance] .beseder-nav-brand > span,
html{S}[data-theme-art="custom"][data-appearance] nav[aria-label="Main navigation"] > div > div:first-child > span {{
  color: var(--summer-brand-ink) !important; text-shadow: none !important;
}}

/* Cards, hero, buttons, tabs. */
html{S}[data-appearance] :is(.rounded-xl.border.bg-white,.rounded-2xl.border.bg-white,.rounded-xl.border.bg-surface,.rounded-2xl.border.bg-surface) {{
  background: var(--atmo-card); border-color: var(--atmo-card-line);
}}
html{S}[data-appearance] :is(.theme-week-card.rounded-xl.border,.theme-progress-hero) {{ background: var(--atmo-hero); }}
html{S}[data-appearance] .theme-progress-hero svg {{ color: var(--atmo-ring); }}
html{S}[data-appearance] .theme-progress-hero svg text {{ fill: rgb(var(--color-text)); }}
html{S}[data-appearance] :is(.theme-active,.theme-date-selected,.shuls-primary[aria-pressed="true"],.shuls-prayer[aria-pressed="true"],button.bg-brand,a.bg-brand):not([aria-current="page"]) {{
  background: var(--atmo-primary); color: var(--atmo-primary-ink);
}}
html{S}[data-appearance] .beseder-mobile-nav {{ background: var(--summer-nav) !important; border-top-color: var(--atmo-card-line); }}
html{S}[data-appearance] .beseder-mobile-nav a:not([aria-current="page"]) {{ color: var(--summer-nav-ink) !important; }}
html{S}[data-appearance] :is(nav[aria-label="Main navigation"],.beseder-mobile-nav) a[aria-current="page"] {{
  background: var(--atmo-active); color: var(--atmo-active-ink);
}}

/* Progress: bars, week columns, completed state and the themed tip. */
html{S}[data-appearance] :is(.theme-progress-fill,.beseder-goal-progress-fill,.flex.h-2.w-full.overflow-hidden > .bg-success) {{ background: var(--atmo-progress); }}
html{S}[data-appearance] :not(.beseder-goal-progress-track) > .beseder-goal-progress-fill,
html{S}[data-appearance] .theme-week-day-column > .bg-success {{ background: var(--atmo-progress-v); }}
html{S}[data-appearance] .theme-week-day-column:not(.border-brand) {{ background: var(--atmo-track); }}
html{S}[data-appearance] .beseder-goal-progress-completed {{ background: var(--atmo-complete); }}
html{S}[data-appearance] .text-success {{ color: var(--summer-success-ink); }}
html{S}[data-appearance] .bg-success.text-white {{ color: var(--summer-check-ink); }}
html{S}[data-appearance] .h-2.beseder-goal-progress-track {{ overflow: visible; }}
html{S}[data-appearance] .h-2.beseder-goal-progress-track > :is(.beseder-goal-progress-fill,.beseder-goal-progress-completed) {{ position: relative; }}
html{S}[data-appearance] .h-2.beseder-goal-progress-track > :is(.beseder-goal-progress-fill,.beseder-goal-progress-completed)::after {{
  content: ""; position: absolute; inset-block-start: 50%; inset-inline-end: -6px; width: 15px; height: 15px;
  transform: translateY(-50%); background: var(--atmo-tip) center / contain no-repeat; pointer-events: none;
}}
html{S}[data-appearance] .beseder-species-progress {{ display: block; position: relative; height: 17px; margin-top: 8px; }}
html{S}[data-appearance] .beseder-species-progress::before {{ inset: 5px 0; background: var(--atmo-track); border-radius: 99px; filter: none; opacity: 1; }}
html{S}[data-appearance] .beseder-species-progress::after {{
  inset: 0 auto 0 0; width: var(--species-percent, 0%); clip-path: none;
  background: var(--atmo-tip) right center / 15px 15px no-repeat, var(--atmo-progress) left center / 100% 7px no-repeat;
  border-radius: 99px; transition: none;
}}

/* Shul map pins use the scene's colours; your GPS dot stays standard blue. */
html{S}[data-appearance] .beseder-shul-pin {{
  background: rgb(var(--color-surface)) !important; color: var(--summer-pin-ink) !important; border-color: var(--summer-pin-ink) !important;
}}
html{S}[data-appearance] .beseder-shul-pin--selected {{
  background: var(--atmo-primary) !important; color: var(--atmo-primary-ink) !important; border-color: var(--summer-pin-ink) !important;
}}

@media (min-width: 768px) {{
  html{S}[data-theme-art="custom"] .beseder-nav-links {{ background: rgb(var(--color-surface) / .9); border-radius: 10px; }}
}}
""")

# ---------------------------------------------------------------------------
# Avatiach extras: make it read as a watermelon, not just red-on-green.
# The base Avatiach palette (appearance-editor.tsx) still carries the old wine
# and pink accents; these override them for this theme only.
AV = {
  "light": dict(brand="#C82E42", brand_text="#B32A3B", brand_soft="#FFDCD5", muted_surface="#EAF3E4",
                rind="#3E7A55", pith="#F4FBEF", seed="#2A1A1E",
                fab=("#E24E52", "#C82E42"), missed_bg="#FFE7E2", missed_line="#F5B9AE", missed_ink="#A8303D"),
  "dark":  dict(brand="#FF8976", brand_text="#FF9A8A", brand_soft="#4A3330", muted_surface="#2A4B3B",
                rind="#78BB91", pith="#F4FBEF", seed="#2A1A1E",
                fab=("#FF9A8A", "#F75B59"), missed_bg="#244536", missed_line="#C0605A", missed_ink="#FFB2A6"),
}
for mode, a in AV.items():
    c = THEMES["avatiach"][mode]
    for bg in c["card"] + (c["mid"], a["muted_surface"]):
        check(f"avatiach {mode} link text", a["brand_text"], bg)
    check(f"avatiach {mode} missed label", a["missed_ink"], a["missed_bg"])
    check(f"avatiach {mode} text on muted rows", "#FFFFFF" if mode == "dark" else "#1F2A24", a["muted_surface"])

def seeds_svg(color):
    # A ring of 8 teardrop seeds around the centre, for the round "+" button.
    import math
    parts = []
    for i in range(8):
        ang = i * 45 + 22.5
        x = 24 + 15.5 * math.sin(math.radians(ang)); y = 24 - 15.5 * math.cos(math.radians(ang))
        parts.append(f'<ellipse cx="{x:.2f}" cy="{y:.2f}" rx="1.25" ry="2.1" transform="rotate({ang:.1f} {x:.2f} {y:.2f})"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><g fill="{color}" fill-opacity=".72">{"".join(parts)}</g></svg>'

for mode, a in AV.items():
    sel = f'html[data-theme="avatiach"][data-appearance="{mode}"]'
    seeds = quote(seeds_svg(a["seed"]), safe="")
    out.append(f"""
/* Avatiach {mode}: watermelon details */
{sel} {{
  --color-brand: {rgb(a['brand'])} !important;
  --color-brand-text: {rgb(a['brand_text'])} !important;
  --color-brand-soft: {rgb(a['brand_soft'])} !important;
  --color-surface-muted: {rgb(a['muted_surface'])} !important;
  --av-rind: inset 0 -3px 0 {a['rind']}, inset 0 -5px 0 {a['pith']};
}}
/* Selected day, the active tab and the active bottom-bar item end in a rind, like a slice. */
{sel} :is(button.bg-brand[aria-pressed="true"],.theme-active,.beseder-mobile-nav a[aria-current="page"]) {{ box-shadow: var(--av-rind); }}
/* The round + button is a watermelon cross-section: seeds, pith and rind. */
{sel} :is(button[aria-label="Add to calendar"].w-12,button[aria-label="Create goal"]) {{
  border-radius: 9999px;
  background: url("data:image/svg+xml,{seeds}") center / 100% 100% no-repeat, radial-gradient(circle, {a['fab'][0]} 0 55%, {a['fab'][1]} 100%) !important;
  color: var(--atmo-primary-ink) !important;
  box-shadow: 0 0 0 2.5px {a['pith']}, 0 0 0 5px {a['rind']}, 0 8px 18px rgb(0 0 0 / .22);
}}
/* Missed: a soft red tint instead of a grey slab. */
{sel} .border-rose-100\\/70.bg-rose-50\\/20 {{ background: {a['missed_bg']}; border-color: {a['missed_line']}; }}
""")

if problems:
    raise SystemExit("Contrast below 4.5:1:\n  " + "\n  ".join(problems))
target = Path(__file__).resolve().parents[2] / "app" / "israeli-summer.css"
target.write_text("\n".join(out))
print(f"wrote {target}")
