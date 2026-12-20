#!/usr/bin/env python3
"""Generate the animated Kiddush header artwork.

Writes public/themes/kiddush-day.svg and public/themes/kiddush-night.svg.
src/components/layout/kiddush-scene.tsx inlines both and
app/kiddush-scene.css animates them.

The story: the Shabbos table, with one idea at its centre. An engraved
silver Kiddush cup stands on its tray beside a small card with the word that
opens the Kiddush.
  day   - Shabbos day Kiddush, after shul. Sunlight drifts across the table and
          the card reads ושמרו (Veshamru).
  night - Friday night Kiddush. The chandelier is lit, the card turns over to
          ויכלו (Vayechulu) and the cup is lifted for the blessing; a soft
          shine slides across the silver now and then.
Only the Kiddush theme's colours are used, with champagne gold kept to thin
lines. The Hebrew words are outlines from Frank Ruhl Libre Bold (SIL Open
Font License), so they look the same on every device.

The viewBox is 720x150, but the scene component widens it to the header's
shape, so the wall and table run far past both edges. On a phone, roughly
x 175-561 is clear of the logo and buttons, so the table lives there.
"""
from __future__ import annotations

import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "themes"
FAR_L, FAR_R = -1600, 2320
TABLE_Y = 116
TOP_Y, EDGE_Y = 103, 122
WIN_L, WIN_R, WIN_TOP, WIN_SILL = 194, 286, 12, 100
DEC_X, CUP_X, CARD_X = 314, 380, 474
CHALLAH_X, ROSES_X = 222, 542

WORDS = {
    "ושמרו": (2327, "M2209 4Q2203 4 2197 4Q2191 3 2186 2V-6Q2191 -13 2193 -25Q2195 -37 2195 -75V-307Q2195 -350 2188 -363Q2180 -376 2152 -380L2072 -391Q2049 -395 2041 -412Q2033 -428 2033 -453Q2033 -482 2040 -512Q2047 -542 2056 -565Q2065 -588 2068 -598H2087V-586Q2087 -570 2092 -562Q2097 -554 2112 -552L2180 -541Q2222 -535 2232 -512Q2243 -490 2245 -443L2265 -89Q2267 -42 2254 -19Q2241 4 2209 4ZM1491 0Q1472 -75 1460 -126Q1448 -176 1442 -212Q1436 -248 1436 -279Q1436 -325 1446 -356Q1456 -387 1468 -421L1506 -407Q1503 -401 1499 -388Q1495 -376 1492 -356Q1488 -337 1488 -309Q1488 -270 1495 -241Q1502 -212 1511 -192Q1520 -172 1526 -159H1776Q1791 -195 1804 -223Q1818 -251 1831 -273Q1844 -295 1856 -313L1880 -350Q1890 -366 1891 -374Q1892 -383 1880 -385L1845 -391Q1820 -395 1812 -412Q1803 -428 1803 -452Q1803 -479 1810 -508Q1817 -537 1825 -562Q1833 -586 1838 -597H1857V-583Q1857 -567 1862 -560Q1868 -553 1882 -551L1922 -545Q1946 -541 1958 -530Q1971 -520 1971 -494V-450Q1971 -431 1969 -416Q1967 -401 1962 -390Q1958 -378 1951 -368L1915 -314Q1890 -276 1870 -234Q1851 -191 1837 -148Q1823 -104 1814 -59L1801 0ZM1555 -113 1682 -424 1729 -416 1606 -113ZM1537 -361Q1534 -369 1529 -372Q1524 -375 1509 -377L1444 -387Q1408 -393 1396 -413Q1384 -433 1384 -463Q1384 -506 1396 -540Q1409 -574 1419 -597H1438V-582Q1438 -569 1444 -562Q1450 -554 1466 -551L1512 -544Q1546 -540 1556 -514Q1566 -488 1566 -459Q1566 -440 1562 -416Q1558 -391 1546 -361ZM1748 -361Q1745 -369 1736 -372Q1728 -376 1710 -379L1654 -387Q1617 -392 1605 -412Q1593 -433 1593 -463Q1593 -506 1606 -540Q1618 -574 1628 -597H1647V-583Q1647 -570 1653 -562Q1659 -554 1675 -551L1722 -544Q1756 -540 1766 -514Q1777 -488 1777 -459Q1777 -440 1773 -416Q1769 -391 1757 -361ZM882 0Q882 -74 886 -127Q891 -180 902 -220Q912 -261 930 -298L959 -358Q964 -367 962 -374Q959 -380 949 -381L899 -389Q876 -393 862 -410Q848 -427 848 -465Q848 -494 855 -521Q862 -548 870 -568Q879 -589 883 -597H902V-583Q902 -567 909 -560Q916 -553 927 -551L980 -544Q1002 -541 1013 -528Q1024 -515 1028 -496Q1032 -478 1032 -458Q1032 -444 1030 -432Q1029 -419 1027 -410L1028 -408Q1048 -418 1066 -438Q1085 -458 1099 -488Q1113 -518 1120 -557H1129Q1138 -557 1156 -550Q1174 -544 1194 -532Q1213 -521 1228 -507Q1259 -480 1276 -440Q1294 -401 1302 -356Q1310 -312 1310 -270Q1310 -230 1305 -180Q1300 -130 1293 -82Q1286 -34 1281 0H1008L1037 -161H1264Q1266 -179 1268 -196Q1269 -213 1269 -226Q1269 -272 1255 -308Q1241 -344 1212 -365Q1182 -386 1135 -386Q1096 -386 1068 -374Q1041 -361 1024 -346Q1008 -330 999 -319Q971 -286 954 -240Q938 -193 932 -134Q925 -74 925 0ZM693 4Q687 4 681 4Q675 3 670 2V-6Q675 -13 677 -25Q679 -37 679 -75V-311Q679 -354 668 -369Q657 -384 625 -384H416Q378 -384 361 -401Q344 -418 344 -462Q344 -495 350 -523Q357 -551 364 -571Q372 -591 375 -597H394V-579Q394 -567 400 -558Q407 -550 422 -550H625Q687 -550 708 -524Q730 -497 732 -441L749 -89Q751 -44 738 -20Q725 4 693 4ZM206 4Q200 4 194 4Q188 3 183 2V-6Q188 -13 190 -25Q192 -37 192 -75V-307Q192 -350 184 -363Q177 -376 149 -380L69 -391Q46 -395 38 -412Q30 -428 30 -453Q30 -482 37 -512Q44 -542 53 -565Q62 -588 65 -598H84V-586Q84 -570 89 -562Q94 -554 109 -552L177 -541Q219 -535 230 -512Q240 -490 242 -443L262 -89Q264 -42 251 -19Q238 4 206 4Z"),
    "ויכלו": (1945, "M1827 4Q1821 4 1815 4Q1809 3 1804 2V-6Q1809 -13 1811 -25Q1813 -37 1813 -75V-307Q1813 -350 1806 -363Q1798 -376 1770 -380L1690 -391Q1667 -395 1659 -412Q1651 -428 1651 -453Q1651 -482 1658 -512Q1665 -542 1674 -565Q1683 -588 1686 -598H1705V-586Q1705 -570 1710 -562Q1715 -554 1730 -552L1798 -541Q1840 -535 1850 -512Q1861 -490 1863 -443L1883 -89Q1885 -42 1872 -19Q1859 4 1827 4ZM1466 -204 1453 -230Q1492 -256 1514 -284Q1535 -311 1535 -340Q1535 -363 1524 -374Q1514 -384 1486 -384H1408Q1370 -384 1353 -401Q1336 -418 1336 -462Q1336 -495 1342 -523Q1349 -551 1356 -571Q1364 -591 1367 -597H1386V-579Q1386 -567 1392 -558Q1399 -550 1414 -550H1508Q1543 -550 1558 -534Q1574 -519 1578 -510Q1582 -502 1584 -484Q1587 -467 1589 -446Q1591 -426 1591 -409Q1591 -357 1576 -320Q1562 -284 1541 -261Q1520 -238 1499 -224Q1478 -211 1466 -204ZM860 0 898 -161H1149Q1175 -161 1190 -174Q1204 -186 1211 -209Q1218 -232 1218 -266Q1218 -323 1196 -354Q1175 -384 1119 -384H949Q914 -384 900 -402Q887 -421 887 -460Q887 -492 894 -520Q900 -549 908 -570Q915 -590 918 -597H937V-575Q937 -564 943 -557Q949 -550 961 -550H1137Q1173 -550 1197 -534Q1221 -518 1234 -488Q1237 -482 1246 -455Q1255 -428 1264 -380Q1272 -332 1272 -263Q1272 -174 1256 -124Q1241 -75 1217 -46Q1198 -23 1176 -12Q1154 0 1130 0ZM553 10Q529 10 514 -6Q499 -22 499 -51Q499 -93 526 -128Q553 -162 588 -189L686 -263Q703 -277 710 -294Q718 -312 718 -333Q718 -357 708 -370Q698 -384 664 -384H430Q402 -384 392 -408Q381 -433 381 -471Q381 -501 385 -530Q389 -559 395 -584Q401 -609 405 -628Q409 -646 409 -656Q409 -664 406 -666Q403 -669 397 -670L372 -675Q360 -677 352 -688Q344 -698 344 -720Q344 -746 352 -768Q360 -790 364 -800H383V-788Q383 -777 396 -774L445 -763Q465 -759 469 -745Q473 -731 473 -724Q473 -697 462 -672Q452 -646 442 -624Q431 -601 431 -582Q431 -562 446 -556Q462 -550 487 -550H730Q748 -550 757 -543Q766 -536 770 -526Q775 -515 783 -483Q791 -451 791 -404Q791 -379 786 -346Q781 -314 767 -283Q753 -252 725 -230L623 -152Q605 -139 600 -127Q594 -115 594 -106Q594 -92 598 -76Q602 -61 602 -44Q602 -22 590 -6Q579 10 553 10ZM206 4Q200 4 194 4Q188 3 183 2V-6Q188 -13 190 -25Q192 -37 192 -75V-307Q192 -350 184 -363Q177 -376 149 -380L69 -391Q46 -395 38 -412Q30 -428 30 -453Q30 -482 37 -512Q44 -542 53 -565Q62 -588 65 -598H84V-586Q84 -570 89 -562Q94 -554 109 -552L177 -541Q219 -535 230 -512Q240 -490 242 -443L262 -89Q264 -42 251 -19Q238 4 206 4Z"),
}

PALETTES = {
    # Kiddush light theme: canvas #F6EEF3, surface #FFF8FB, merlot #7C2F57,
    # silver #C9CFDA, ink #45243F, champagne gold #DDBD81.
    "day": dict(
        wall_top="#F6EEF3", wall_bot="#EEDCE6", stripe="#EAD5E0", stripe_gold="#DDBD81",
        wains="#EAD7E1", wains_line="#D5B8C7", rail="#7C2F57",
        frame="#45243F", frame_hi="#7C2F57", sill="#EAD7E1",
        sky_top="#BFCCDD", sky_mid="#D6DEE9", sky_bot="#EEE8EE",
        hills="#B9BFD0", hills2="#A6ACBF", rows="#8E95AA", house="#F4ECEC", house_shade="#D8CCD3", house_win="#8A8FA3",
        leaf="#7C8F6A", leaf_dark="#5F7352", grape="#7C2F57", grape_hi="#A8577F",
        sun="#F3DCA4", sun_glow="#FFF6DC", moon="#FFF8FB", star="#DDBD81",
        drape="#7C2F57", drape_dark="#5A1E3D", drape_hi="#A04C77",
        card="#FFF8FB", card_ink="#45243F", cloth="#FFF8FB", cloth_shade="#EEDCE6", cloth_line="#C9A9BA", runner="#7C2F57", runner_dark="#5A1E3D", trim="#DDBD81",
        silver_hi="#F7F8FB", silver="#C9CFDA", silver_dark="#7E8498", line="#45243F",
        wood="#5E2443", wood_hi="#7C2F57", wood_dark="#45243F",
        wine="#7C2F57", wine_hi="#B24E80", glass="#FFFFFF",
        candle="#FFF8FB", board="#B08A5A", cover="#7C2F57",
        rose="#7C2F57", rose_dark="#5A1E3D", rose_hi="#C46B95", vase_water="#D6DEE9",
        mirror_top="#FFF8FB", mirror_bot="#D6DEE9",
        clock_face="#FFF8FB", shadow="#45243F", warm="#FFE9B8",
    ),
    # Kiddush dark theme: canvas #1E1223, surface #322036, rose #D08AAF,
    # silver #D4D9E6, ink #F8EBF1, champagne gold #E4C483.
    "night": dict(
        wall_top="#1E1223", wall_bot="#281A2E", stripe="#2C1C31", stripe_gold="#5E4A36",
        wains="#231527", wains_line="#3A2840", rail="#5E2E4C",
        frame="#120A15", frame_hi="#5E2E4C", sill="#322036",
        sky_top="#0E0914", sky_mid="#1C1224", sky_bot="#3A2238",
        hills="#1E1426", hills2="#18101F", rows="#2C1E34", house="#2E2034", house_shade="#22172A", house_win="#140D18",
        leaf="#26332A", leaf_dark="#1A241D", grape="#6A2A4E", grape_hi="#D08AAF",
        sun="#F3DCA4", sun_glow="#FFF6DC", moon="#F8EBF1", star="#E4C483",
        drape="#6A2A4E", drape_dark="#3E1530", drape_hi="#A0527A",
        card="#F8EBF1", card_ink="#45243F", cloth="#322036", cloth_shade="#261829", cloth_line="#4E3854", runner="#6A2A4E", runner_dark="#4A1A36", trim="#E4C483",
        silver_hi="#F4F2F8", silver="#D4D9E6", silver_dark="#6E6A80", line="#120A15",
        wood="#3E1A32", wood_hi="#5E2E4C", wood_dark="#26101F",
        wine="#8E2E5C", wine_hi="#D08AAF", glass="#E6DDEA",
        candle="#FFF3E6", board="#6E4E3A", cover="#6A2A4E",
        rose="#D08AAF", rose_dark="#8E3E68", rose_hi="#E8B2C9", vase_water="#4A3A54",
        mirror_top="#3A2840", mirror_bot="#241A2C",
        clock_face="#E8DEE8", shadow="#08040A", warm="#F58B63",
    ),
}


def fmt(v: float) -> str:
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return s if s not in ("-0", "") else "0"


class Svg:
    def __init__(self, prefix: str):
        self.p = prefix
        self.defs: list[str] = []
        self.body: list[str] = []

    def id(self, name: str) -> str:
        return f"{self.p}-{name}"

    def ref(self, name: str) -> str:
        return f"url(#{self.id(name)})"

    def _stops(self, stops):
        out = []
        for st in stops:
            o, col, a = (tuple(st) + (None,))[:3]
            op = f' stop-opacity="{fmt(a)}"' if a is not None else ""
            out.append(f'<stop offset="{fmt(o)}" stop-color="{col}"{op}/>')
        return "".join(out)

    def _new(self, name) -> bool:
        if not hasattr(self, "_ids"):
            self._ids = set()
        if name in self._ids:
            return False
        self._ids.add(name)
        return True

    def lin(self, name, stops, x1=0, y1=0, x2=0, y2=1):
        if not self._new(name):
            return
        self.defs.append(f'<linearGradient id="{self.id(name)}" x1="{fmt(x1)}" y1="{fmt(y1)}" x2="{fmt(x2)}" y2="{fmt(y2)}">{self._stops(stops)}</linearGradient>')

    def rad(self, name, stops, cx=.5, cy=.5, r=.5):
        if not self._new(name):
            return
        self.defs.append(f'<radialGradient id="{self.id(name)}" cx="{fmt(cx)}" cy="{fmt(cy)}" r="{fmt(r)}">{self._stops(stops)}</radialGradient>')

    def add(self, s: str):
        self.body.append(s)

    def render(self, view="0 0 720 150") -> str:
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" preserveAspectRatio="xMidYMid slice">'
                f'<defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>\n')



def star_path(x, y, rr):
    pts = []
    for k in range(8):
        a = math.pi / 4 * k - math.pi / 2
        rad = rr if k % 2 == 0 else rr * .32
        pts.append(f"{fmt(x + rad * math.cos(a))} {fmt(y + rad * math.sin(a))}")
    return f'M{"L".join(pts)}Z'


def shadow(s: Svg, c, cx, cy, rx, ry, op):
    s.add(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{c["shadow"]}" opacity="{op}"/>')


# ── room ────────────────────────────────────────────────────────────────────

def wall(s: Svg, c):
    s.lin("wall", [(0, c["wall_top"]), (1, c["wall_bot"])])
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="150" fill="{s.ref("wall")}"/>')
    # Regency stripes: a broad blush stripe edged with a hairline of gold.
    pat = s.id("stripes")
    s.defs.append(
        f'<pattern id="{pat}" x="0" y="0" width="22" height="10" patternUnits="userSpaceOnUse">'
        f'<rect x="0" y="0" width="9" height="10" fill="{c["stripe"]}"/>'
        f'<rect x="10.4" y="0" width=".7" height="10" fill="{c["stripe_gold"]}" opacity=".6"/></pattern>')
    rail = 74
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="{rail}" fill="url(#{pat})" opacity=".7"/>')
    s.add(f'<rect x="{FAR_L}" y="{rail}" width="{FAR_R - FAR_L}" height="{TOP_Y - rail}" fill="{c["wains"]}"/>')
    pp = s.id("panel")
    s.defs.append(
        f'<pattern id="{pp}" x="0" y="{rail + 4}" width="34" height="{TOP_Y - rail}" patternUnits="userSpaceOnUse">'
        f'<rect x="4" y="2" width="26" height="40" rx="1.5" fill="none" stroke="{c["wains_line"]}" stroke-width="1.2"/></pattern>')
    s.add(f'<rect x="{FAR_L}" y="{rail + 4}" width="{FAR_R - FAR_L}" height="{TOP_Y - rail - 4}" fill="url(#{pp})"/>')
    s.add(f'<rect x="{FAR_L}" y="{rail}" width="{FAR_R - FAR_L}" height="3.4" fill="{c["rail"]}"/>')
    s.add(f'<rect x="{FAR_L}" y="{rail}" width="{FAR_R - FAR_L}" height=".9" fill="#FFFFFF" opacity=".22"/>')
    s.lin("ceil", [(0, c["shadow"], .22), (1, c["shadow"], 0)])
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="16" fill="{s.ref("ceil")}"/>')
    s.lin("ao", [(0, c["shadow"], 0), (1, c["shadow"], .22)])
    s.add(f'<rect x="{FAR_L}" y="{TOP_Y - 10}" width="{FAR_R - FAR_L}" height="10" fill="{s.ref("ao")}"/>')


def window(s: Svg, c, night: bool):
    """An arched window over the vineyard hills, framed by a grapevine."""
    l, r, top, sill = WIN_L, WIN_R, WIN_TOP, WIN_SILL
    w, mid = r - l, (WIN_L + WIN_R) / 2
    spring = top + 20
    glass = f"M{l} {sill}V{spring}A{w / 2} 20 0 0 1 {r} {spring}V{sill}Z"
    clip = s.id("glass")
    s.defs.append(f'<clipPath id="{clip}"><path d="{glass}"/></clipPath>')
    s.lin("sky", [(0, c["sky_top"]), (.55, c["sky_mid"]), (1, c["sky_bot"])])
    s.add(f'<g clip-path="url(#{clip})">')
    s.add(f'<rect x="{l}" y="{top}" width="{w}" height="{sill - top}" fill="{s.ref("sky")}"/>')
    s.rad("sunglow", [(0, c["sun_glow"], .9), (1, c["sun_glow"], 0)])
    s.add(f'<g class="kd-celestial" data-kd-body="sun"><circle cx="262" cy="30" r="22" fill="{s.ref("sunglow")}"/>'
          f'<circle cx="262" cy="30" r="9" fill="{c["sun"]}"/></g>')
    cres = s.id("crescent")
    s.defs.append(f'<mask id="{cres}"><rect x="200" y="10" width="60" height="50" fill="#fff"/><circle cx="226" cy="31" r="7" fill="#000"/></mask>')
    s.add(f'<g class="kd-celestial" data-kd-body="moon"><circle cx="222" cy="34" r="13" fill="{c["moon"]}" opacity=".14"/>'
          f'<circle cx="222" cy="34" r="8" fill="{c["moon"]}" mask="url(#{cres})"/></g>')
    if night:
        for i, (x, y, rr) in enumerate([(244, 26, 2.2), (270, 40, 1.8), (206, 52, 1.6), (262, 22, 1.4)]):
            s.add(f'<path class="kd-twinkle" style="--kd-tw:{i}" d="{star_path(x, y, rr)}" fill="{c["star"]}"/>')
    # Vineyard hills: rows of vines on the slopes, a village below.
    s.add(f'<path d="M{l} 70C212 62 232 66 246 60S272 58 {r} 64V{sill}H{l}Z" fill="{c["hills"]}"/>')
    for k in range(5):
        y = 68 + k * 3.2
        s.add(f'<path d="M{l + k * 3} {y + 2}Q{mid} {y - 4 + k} {r} {y + 1}" stroke="{c["rows"]}" stroke-width=".9" stroke-dasharray="1.6 1.4" fill="none" opacity=".8"/>')
    s.add(f'<path d="M{l} 84C214 78 236 82 254 78S276 80 {r} 79V{sill}H{l}Z" fill="{c["hills2"]}"/>')
    houses = [(196, 88, 16), (214, 84, 14), (231, 89, 15), (249, 85, 16), (268, 88, 18)]
    for i, (x, y, hw) in enumerate(houses):
        s.add(f'<rect x="{x}" y="{y}" width="{hw}" height="{sill - y}" fill="{c["house"]}"/>'
              f'<rect x="{x + hw - 2.6}" y="{y}" width="2.6" height="{sill - y}" fill="{c["house_shade"]}"/>'
              f'<path d="M{x - 1} {y}L{x + hw / 2} {y - 5}L{x + hw + 1} {y}Z" fill="{c["house_shade"]}"/>')
        wx = x + hw / 2 - 3
        s.add(f'<rect x="{wx}" y="{y + 3}" width="6" height="5" rx=".6" fill="{c["house_win"]}"/>')
        if night:
            # Shabbos candles in the neighbours' windows.
            s.add(f'<g class="kd-neigh" style="--kd-neigh:{i}"><rect x="{wx}" y="{y + 3}" width="6" height="5" rx=".6" fill="#F6C56E" opacity=".55"/>'
                  f'<circle cx="{wx + 2}" cy="{y + 5}" r=".9" fill="#FFF1C4"/><circle cx="{wx + 4}" cy="{y + 5}" r=".9" fill="#FFF1C4"/></g>')
    s.add(f'<ellipse cx="240" cy="82" rx="3" ry="12" fill="{c["leaf_dark"]}"/>')
    s.add('</g>')
    s.add(f'<path d="{glass}" fill="none" stroke="{c["frame"]}" stroke-width="4.5"/>')
    s.add(f'<path d="M{mid} {top}V{sill}M{l} 62H{r}" stroke="{c["frame"]}" stroke-width="2.4"/>')
    s.add(f'<rect x="{l - 6}" y="{sill - 1}" width="{w + 12}" height="4" rx="1.2" fill="{c["sill"]}" stroke="{c["frame"]}" stroke-width=".9"/>')
    # Velvet drapes, tied back with gold.
    s.lin("drape", [(0, c["drape_dark"]), (.45, c["drape_hi"]), (1, c["drape_dark"])], x2=1, y2=0)
    for x0, side in ((l - 4, -1), (r + 4, 1)):
        x1 = x0 + side * 16
        d = f"M{x0} 2H{x1}V{TOP_Y}H{x0 + side * 4}C{x0 + side * 1} 80 {x0 - side * 3} 66 {x0 - side * 2} 58C{x0 + side * 2} 40 {x0} 20 {x0} 2Z"
        s.add(f'<g class="kd-drape"><path d="{d}" fill="{s.ref("drape")}" stroke="{c["frame"]}" stroke-width=".8"/>'
              f'<path d="M{x0 + side * 8} 4V{TOP_Y}" stroke="{c["drape_dark"]}" stroke-width="1.2" opacity=".7"/>'
              f'<path d="M{x0 - side * 3} 58q{side * 6} 3 {side * 12} 0" stroke="{c["trim"]}" stroke-width="2.2" stroke-linecap="round" fill="none"/></g>')
    s.add(f'<rect x="{l - 26}" y="1" width="{w + 52}" height="3" rx="1.5" fill="{c["trim"]}" stroke="{c["frame"]}" stroke-width=".5"/>')
    grapevine(s, c, night)


def grapevine(s: Svg, c, night: bool):
    """A grapevine growing over the top of the window, with two hanging clusters."""
    ln = c["line"]
    s.add(f'<path d="M{WIN_L - 10} 24C210 8 238 4 252 8S278 12 {WIN_R + 6} 20" stroke="{c["wood"]}" stroke-width="1.6" fill="none"/>')
    leaves = [(200, 16, -30), (214, 9, 10), (230, 6, -10), (247, 7, 20), (262, 10, -15), (278, 15, 25)]
    for i, (x, y, rot) in enumerate(leaves):
        s.add(f'<g><path transform="rotate({rot} {x} {y})" '
              f'd="M{x} {y + 5}c-6 -1 -8 -6 -5 -9c1 2 3 2 3 0c1 -3 3 -3 4 0c1 -3 3 -3 4 0c0 2 2 2 3 0c3 3 1 8 -5 9z" '
              f'fill="{c["leaf"] if i % 2 else c["leaf_dark"]}" stroke="{ln}" stroke-width=".4"/></g>')
    for gx, gy in ((222, 12), (270, 14)):
        s.add(f'<path d="M{gx} {gy - 3}v3" stroke="{c["wood"]}" stroke-width=".8"/>')
        rows = [3, 3, 2, 2, 1]
        for ri, n in enumerate(rows):
            for k in range(n):
                cx = gx - (n - 1) * 1.6 + k * 3.2
                cy = gy + 1.5 + ri * 2.6
                s.add(f'<circle cx="{fmt(cx)}" cy="{fmt(cy)}" r="1.7" fill="{c["grape"]}" stroke="{ln}" stroke-width=".3"/>'
                      f'<circle cx="{fmt(cx - .5)}" cy="{fmt(cy - .6)}" r=".5" fill="{c["grape_hi"]}"/>')


def chandelier(s: Svg, c, night: bool):
    """A small crystal chandelier hanging over the table; on its Shabbos timer at night."""
    x = 338
    ln = c["line"]
    s.add(f'<path d="M{x} 0V9" stroke="{c["silver_dark"]}" stroke-width=".9"/>')
    s.add(f'<path d="M{x - 18} 14Q{x} 22 {x + 18} 14" stroke="{c["silver_dark"]}" stroke-width="1.2" fill="none"/>')
    s.add(f'<path d="M{x - 10} 12Q{x} 18 {x + 10} 12" stroke="{c["silver_dark"]}" stroke-width="1" fill="none"/>')
    s.add(f'<ellipse cx="{x}" cy="11" rx="3.2" ry="2.4" fill="{c["silver"]}" stroke="{ln}" stroke-width=".5"/>')
    for k, dx in enumerate((-18, -9, 0, 9, 18)):
        y = 14 if abs(dx) == 18 else 16
        s.add(f'<rect x="{x + dx - 1.4}" y="{y - 5}" width="2.8" height="5" rx=".6" fill="{c["candle"]}" stroke="{ln}" stroke-width=".4"/>')
        bulb_col = "#FFE3A8" if night else "#F4EEF2"
        s.add(f'<ellipse class="{"kd-bulb" if night else ""}" cx="{x + dx}" cy="{y - 6.4}" rx="1.3" ry="1.8" fill="{bulb_col}" stroke="{ln}" stroke-width=".3"/>')
        s.add(f'<path d="M{x + dx} {y + .6}v3.4" stroke="{c["silver_hi"]}" stroke-width=".5"/>'
              f'<path class="kd-crystal" style="--kd-cr:{k}" d="M{x + dx} {y + 3.6}l1 1.8-1 1.8-1-1.8z" fill="{c["glass"]}" stroke="{c["silver_dark"]}" stroke-width=".3"/>')
    if night:
        s.rad("chand", [(0, "#FFD9A0", .35), (1, "#FFD9A0", 0)])
        s.add(f'<ellipse class="kd-glow" cx="{x}" cy="14" rx="34" ry="16" fill="{s.ref("chand")}"/>')




def painting(s: Svg, c, night: bool):
    """A framed painting of Jerusalem, high on the left wall."""
    x, y, w, h = 78, 8, 64, 30
    ln = c["line"]
    s.add(f'<rect x="{x - 1}" y="{y + 1.5}" width="{w + 2}" height="{h + 2}" fill="{c["shadow"]}" opacity=".25"/>')
    s.add(f'<rect x="{x - 3}" y="{y - 3}" width="{w + 6}" height="{h + 6}" rx="1" fill="{c["trim"]}" stroke="{ln}" stroke-width=".8"/>')
    s.lin("paint", [(0, c["sky_top"]), (1, c["sky_bot"])])
    s.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{s.ref("paint")}" stroke="{ln}" stroke-width=".6"/>')
    s.add(f'<path d="M{x} {y + 22}C{x + 16} {y + 16} {x + 34} {y + 20} {x + 46} {y + 17}S{x + 58} {y + 19} {x + w} {y + 18}V{y + h}H{x}Z" fill="{c["hills"]}"/>')
    for k, bx in enumerate((x + 12, x + 20, x + 30, x + 44)):
        s.add(f'<rect x="{bx}" y="{y + 17 - k % 2 * 3}" width="7" height="{10 + k % 2 * 3}" fill="{c["house"]}"/>')
    s.add(f'<path d="M{x + 30} {y + 14}a3.5 3.5 0 0 1 7 0z" fill="{c["trim"]}"/>')


def warm_window_light(s: Svg, c, night: bool):
    col = "#C9A9E0" if night else c["warm"]
    s.rad("winlight", [(0, col, .25 if night else .5), (.5, col, .1 if night else .2), (1, col, 0)])
    s.add(f'<ellipse cx="{(WIN_L + WIN_R) / 2 + (0 if night else 20)}" cy="56" rx="150" ry="85" fill="{s.ref("winlight")}"{" style=\"mix-blend-mode:screen\"" if night else ""}/>')


def table(s: Svg, c):
    s.lin("top", [(0, c["cloth_shade"]), (.3, c["cloth"]), (1, c["cloth"])])
    s.add(f'<rect x="{FAR_L}" y="{TOP_Y}" width="{FAR_R - FAR_L}" height="{EDGE_Y - TOP_Y}" fill="{s.ref("top")}"/>')
    s.add(f'<rect x="{FAR_L}" y="{TOP_Y}" width="{FAR_R - FAR_L}" height="1.2" fill="{c["line"]}" opacity=".35"/>')
    s.lin("fall", [(0, c["cloth_shade"]), (1, c["cloth_line"])])
    s.add(f'<rect x="{FAR_L}" y="{EDGE_Y}" width="{FAR_R - FAR_L}" height="{150 - EDGE_Y}" fill="{s.ref("fall")}"/>')
    s.add(f'<rect x="{FAR_L}" y="{EDGE_Y}" width="{FAR_R - FAR_L}" height="1" fill="{c["line"]}" opacity=".3"/>')
    # Lace scallops along the hem of the cloth.
    pat = s.id("lace")
    s.defs.append(
        f'<pattern id="{pat}" x="0" y="{EDGE_Y + 15}" width="10" height="6" patternUnits="userSpaceOnUse">'
        f'<path d="M0 0q5 6 10 0" fill="none" stroke="{c["cloth_line"]}" stroke-width=".8"/><circle cx="5" cy="2.4" r=".8" fill="{c["cloth_line"]}"/></pattern>')
    s.add(f'<rect x="{FAR_L}" y="{EDGE_Y + 15}" width="{FAR_R - FAR_L}" height="6" fill="url(#{pat})"/>')
    # Velvet runner along the table, with gold edging and tassels at its ends.
    rl, rr, y0, y1 = 186, 566, TOP_Y + 4, EDGE_Y - 4
    s.lin("runner", [(0, c["runner_dark"]), (.4, c["runner"]), (1, c["runner"])])
    s.add(f'<path d="M{rl + 3} {y0}H{rr - 3}L{rr} {y1}H{rl}Z" fill="{s.ref("runner")}" stroke="{c["line"]}" stroke-width=".6"/>')
    s.add(f'<path d="M{rl + 5} {y0 + 1.6}H{rr - 5}M{rl + 2} {y1 - 1.6}H{rr - 2}" stroke="{c["trim"]}" stroke-width=".7" opacity=".9"/>')
    for x, d in ((rl, -1), (rr, 1)):
        s.add(f'<path d="M{x} {y1 - 6}l{d * 5} 3v4" stroke="{c["trim"]}" stroke-width=".9" fill="none"/><circle cx="{x + d * 5}" cy="{y1 + 1.4}" r="1.3" fill="{c["trim"]}"/>')

def challah(s: Svg, c, x: float):
    """Two challahs on their board under an embroidered velvet cover."""
    ln = c["line"]
    y = TABLE_Y
    shadow(s, c, x, y + 3, 32, 2.4, .3)
    s.add(f'<rect x="{x - 30}" y="{y - 1.5}" width="60" height="4" rx="1.5" fill="{c["board"]}" stroke="{ln}" stroke-width=".7"/>')
    d = f"M{x - 29} {y - 1}C{x - 30} {y - 9} {x - 22} {y - 15} {x - 10} {y - 15}C{x - 4} {y - 17} {x + 4} {y - 17} {x + 10} {y - 15}C{x + 22} {y - 15} {x + 30} {y - 9} {x + 29} {y - 1}Z"
    s.add(f'<path d="{d}" fill="{c["cover"]}" stroke="{ln}" stroke-width=".8"/>')
    s.add(f'<path d="M{x - 26} {y - 3}H{x + 26}" stroke="{c["trim"]}" stroke-width="1"/>')
    s.add(f'<path d="M{x - 24} {y - 5.2}h48" stroke="{c["trim"]}" stroke-width=".5" stroke-dasharray="1.4 1"/>')
    # A small gold crown in the centre.
    s.add(f'<path d="M{x - 5} {y - 8}l1 -4 2 2 2 -3 2 3 2 -2 1 4z" fill="{c["trim"]}" stroke="{ln}" stroke-width=".3"/>')
    for k in range(4):
        fx = x - 27 + k * 2.6
        s.add(f'<path d="M{fx} {y - 1}v2.4M{x + 27 - k * 2.6} {y - 1}v2.4" stroke="{c["trim"]}" stroke-width=".7"/>')


def roses(s: Svg, c, x: float, night: bool):
    ln = c["line"]
    b = TABLE_Y + 1
    shadow(s, c, x, b + 1.4, 9, 1.8, .28)
    s.add(f'<path d="M{x - 5} {b}Q{x - 7} {b - 9} {x - 4} {b - 15}H{x + 4}Q{x + 7} {b - 9} {x + 5} {b}Z" fill="{c["glass"]}" fill-opacity=".35" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<path d="M{x - 5.6} {b - 7}Q{x} {b - 6} {x + 5.6} {b - 7}L{x + 5} {b}H{x - 5}Z" fill="{c["vase_water"]}" opacity=".7"/>')
    stems = [(-9, -36), (-3, -42), (4, -40), (10, -33), (0, -32)]
    for dx, dy in stems:
        tx, ty = x + dx, b + dy
        s.add(f'<path d="M{x + dx * .2} {b - 2}Q{x + dx * .5} {(b + ty) / 2} {tx} {ty}" stroke="{c["leaf_dark"]}" stroke-width=".9" fill="none"/>')
    for dx, dy, rot in ((-6, -26, -30), (6, -24, 30)):
        s.add(f'<ellipse cx="{x + dx}" cy="{b + dy}" rx="3" ry="1.4" transform="rotate({rot} {x + dx} {b + dy})" fill="{c["leaf"]}" stroke="{ln}" stroke-width=".3"/>')
    for i, (dx, dy) in enumerate(stems):
        tx, ty = x + dx, b + dy
        col = c["rose"] if i % 2 == 0 else c["rose_hi"]
        s.add(f'<circle cx="{tx}" cy="{ty}" r="3.6" fill="{col}" stroke="{ln}" stroke-width=".5"/>'
              f'<path d="M{tx - 2} {ty}q2 -2.6 4 0q-2 2.2 -4 0z" fill="{c["rose_dark"]}" opacity=".7"/>'
              f'<path d="M{tx - 1.2} {ty - 1.4}q1.4 1 2.6 0" stroke="{c["rose_dark"]}" stroke-width=".5" fill="none"/>')


def decanter(s: Svg, c, night: bool):
    """Crystal decanter; the cup has been filled from it, so its stopper is out."""
    ln = c["line"]
    x, b = DEC_X, TABLE_Y
    body_cy, body_r = b - 12, 11.5
    shadow(s, c, x + 1, b + 1.6, 12, 1.8, .3)
    clip = s.id("decclip")
    s.defs.append(f'<clipPath id="{clip}"><circle cx="{x}" cy="{body_cy}" r="{body_r - .8}"/></clipPath>')
    # Base and wine-filled body.
    s.add(f'<path d="M{x - 7} {b}L{x - 5} {b - 3}H{x + 5}L{x + 7} {b}Z" fill="{c["glass"]}" fill-opacity=".5" stroke="{ln}" stroke-width=".6"/>')
    s.add(f'<circle cx="{x}" cy="{body_cy}" r="{body_r}" fill="{c["glass"]}" fill-opacity=".3" stroke="{ln}" stroke-width=".8"/>')
    s.add(f'<g clip-path="url(#{clip})"><g><rect x="{x - body_r}" y="{body_cy - 1}" width="{body_r * 2}" height="20" fill="{c["wine"]}"/>'
          f'<rect x="{x - body_r}" y="{body_cy - 1}" width="{body_r * 2}" height="1.2" fill="{c["wine_hi"]}" opacity=".7"/></g></g>')
    # Neck and lip.
    s.add(f'<path d="M{x - 3} {body_cy - body_r + 1}V{b - 44}H{x + 3}V{body_cy - body_r + 1}" fill="{c["glass"]}" fill-opacity=".35" stroke="{ln}" stroke-width=".7"/>')
    s.add(f'<ellipse cx="{x}" cy="{b - 44}" rx="4.2" ry="1.2" fill="{c["glass"]}" fill-opacity=".6" stroke="{ln}" stroke-width=".6"/>')
    # Cut-crystal facets and a highlight; at night the facets sparkle.
    for k in (-6, 0, 6):
        s.add(f'<path d="M{x + k} {body_cy - body_r + 2}L{x + k * .6} {body_cy + body_r - 2}" stroke="#FFFFFF" stroke-width=".5" opacity=".55"/>')
    s.add(f'<path d="M{x - 7} {body_cy - 5}q2 -4 6 -5" stroke="#FFFFFF" stroke-width="1.4" opacity=".7" fill="none" stroke-linecap="round"/>')
    # The stopper, set down on the table.
    s.add(f'<circle cx="{x - 16}" cy="{b + 2}" r="3" fill="{c["glass"]}" fill-opacity=".55" stroke="{ln}" stroke-width=".6"/>'
          f'<path d="M{x - 13} {b + 3}h3" stroke="{c["silver_dark"]}" stroke-width="1.4"/>')



def kiddush_card(s: Svg, c, cx: float):
    """A small standing card with the word that opens the Kiddush. Both words
    are drawn; CSS shows one and turns the card over to the other."""
    w, h = 104, 42
    x, top = cx - w / 2, TABLE_Y - h
    shadow(s, c, cx, TABLE_Y + 1.6, w / 2 + 3, 2.2, .35)
    for word, cls in (("ושמרו", "kd-face-day"), ("ויכלו", "kd-face-night")):
        width, d = WORDS[word]
        k = 37 / 1000
        gx, gy = cx - width * k / 2, top + h / 2 + 7.5
        s.add(f'<g class="kd-face {cls}">'
              f'<rect x="{fmt(x)}" y="{fmt(top)}" width="{w}" height="{h}" rx="2.5" fill="{c["card"]}" stroke="{c["line"]}" stroke-width=".6"/>'
              f'<rect x="{fmt(x + 2.6)}" y="{fmt(top + 2.6)}" width="{fmt(w - 5.2)}" height="{fmt(h - 5.2)}" rx="1.4" fill="none" stroke="{c["silver_dark"]}" stroke-width=".8"/>'
              f'<path transform="translate({fmt(gx)} {fmt(gy)}) scale({fmt(k)})" d="{d}" fill="{c["card_ink"]}"/>'
              '</g>')


def becher(s: Svg, c, x: float, night: bool):
    """The hero: an engraved silver Kiddush cup on its tray. Drawn at full size
    around its foot, then scaled into the room. The cup lifts at night."""
    k = .8
    b = TABLE_Y
    s.lin("bc_tray", [(0, c["silver_hi"]), (.6, c["silver"]), (1, c["silver_dark"])])
    s.add(f'<ellipse cx="{x}" cy="{b + 1.2}" rx="{fmt(50 * k)}" ry="4.4" fill="{s.ref("bc_tray")}" stroke="{c["line"]}" stroke-width=".6"/>')
    s.add(f'<ellipse cx="{x}" cy="{b + .6}" rx="{fmt(45 * k)}" ry="3.2" fill="none" stroke="{c["silver_dark"]}" stroke-width=".5" opacity=".7"/>')
    s.add(f'<ellipse class="kd-shadow" cx="{x}" cy="{b + .4}" rx="{fmt(17 * k)}" ry="1.8" fill="{c["shadow"]}" opacity=".35"/>')
    s.lin("bc_silver", [(0, c["silver_dark"]), (.22, c["silver"]), (.38, c["silver_hi"]), (.55, c["silver"]), (1, c["silver_dark"])], 0, 0, 1, 0)
    ln, en, g = c["line"], c["silver_dark"], s.ref("bc_silver")
    t = -73.5
    bowl = f"M-24 {t}L24 {t}L18 {t + 36}Q16 {t + 44} 4 {t + 46}L-4 {t + 46}Q-16 {t + 44} -18 {t + 36}Z"
    stem = f"M-3.5 {t + 46}L3.5 {t + 46}L3 {t + 60}L-3 {t + 60}Z"
    foot = f"M-3 {t + 59}Q-4 {t + 68} -16 {t + 71}L-16 {t + 73.5}L16 {t + 73.5}L16 {t + 71}Q4 {t + 68} 3 {t + 59}Z"
    p = [f'<g class="kd-cup"><g transform="translate({x} {b}) scale({k})">',
         f'<path d="{foot}" fill="{g}" stroke="{ln}" stroke-width="1"/>',
         f'<path d="{stem}" fill="{g}" stroke="{ln}" stroke-width=".9"/>',
         f'<ellipse cx="0" cy="{t + 52}" rx="5.5" ry="2.6" fill="{g}" stroke="{ln}" stroke-width=".8"/>',
         f'<path d="{bowl}" fill="{g}" stroke="{ln}" stroke-width="1.1" stroke-linejoin="round"/>',
         f'<path d="M-23 {t + 7}L23 {t + 7}M-20.5 {t + 26}L20.5 {t + 26}" stroke="{en}" stroke-width=".9" fill="none"/>',
         f'<path d="M-21 {t + 17}q5 -6 10 0t10 0t10 0t10 0" stroke="{en}" stroke-width="1" fill="none"/>']
    for i in range(4):
        lx = -16 + i * 10
        p.append(f'<path d="M{lx} {t + 14}q2.4 -3 4.6 0q-2.2 2.6 -4.6 0Z" fill="{en}"/>')
        for dx, dy in ((0, 0), (1.8, 0), (.9, 1.6)):
            p.append(f'<circle cx="{fmt(lx + 4 + dx)}" cy="{fmt(t + 20 + dy)}" r="1" fill="{en}"/>')
    p += [f'<path d="M-14 {t + 31}Q-12 {t + 40} -6 {t + 43}" stroke="{c["silver_hi"]}" stroke-width="1.8" fill="none" opacity=".6" stroke-linecap="round"/>',
          f'<ellipse cx="0" cy="{t + 1}" rx="22.5" ry="3.4" fill="{c["wine"]}"/>',
          f'<ellipse cx="-6" cy="{t + .4}" rx="8" ry="1.1" fill="{c["wine_hi"]}" opacity=".6"/>',
          f'<ellipse cx="0" cy="{t}" rx="24" ry="3.9" fill="none" stroke="{c["trim"]}" stroke-width="1.4"/>',
          f'<path d="M-16 {t + 73.3}L16 {t + 73.3}" stroke="{c["trim"]}" stroke-width="1.2"/>']
    if night:
        p.append(f'<path class="kd-glint" d="M-15 {t + 8}L-12 {t + 34}" stroke="#FFF3DA" stroke-width="2.6" stroke-linecap="round"/>')
        # A soft shine that slides across the silver now and then.
        clip = s.id("bowlclip")
        s.defs.append(f'<clipPath id="{clip}"><path d="{bowl}"/></clipPath>')
        s.lin("shine", [(0, "#FFFFFF", 0), (.5, "#FFFFFF", .75), (1, "#FFFFFF", 0)], 0, 0, 1, 0)
        p.append(f'<g clip-path="url(#{clip})"><g class="kd-shine"><rect x="-40" y="{t - 4}" width="14" height="54" '
                 f'transform="skewX(-14)" fill="{s.ref("shine")}"/></g></g>')
    p.append('</g></g>')
    s.add("".join(p))


def night_light(s: Svg, c):
    """A dim room: darkness gathers away from the candles and the table."""
    s.rad("dark", [(0, c["shadow"], 0), (.4, c["shadow"], .08), (1, c["shadow"], .65)], cx=.55, cy=.45, r=.6)
    s.add(f'<rect x="-120" y="0" width="960" height="150" fill="{s.ref("dark")}"/>')
    s.rad("table", [(0, "#FFB98A", .3), (1, "#FFB98A", 0)])
    s.add(f'<ellipse class="kd-lit" cx="350" cy="104" rx="170" ry="30" fill="{s.ref("table")}" style="mix-blend-mode:screen"/>')


def sunbeam(s: Svg):
    s.lin("beam", [(0, "#FFF2DC", .5), (1, "#FFF2DC", 0)], x1=0, y1=0, x2=.6, y2=1)
    s.add(f'<path class="kd-beam" d="M{WIN_L + 20} {WIN_TOP + 14}L{WIN_R} {WIN_TOP + 14}L404 {EDGE_Y}L276 {EDGE_Y}Z" fill="{s.ref("beam")}" opacity=".6"/>')


def vignette(s: Svg, c, strength: float):
    # A soft oval of shade that holds its edge colour all the way out, so very
    # wide headers have no seam where the shading would otherwise stop.
    s.defs.append(f'<radialGradient id="{s.id("vig")}" gradientUnits="userSpaceOnUse" cx="360" cy="80" r="470" gradientTransform="translate(0 52) scale(1 .35)">'
                  f'<stop offset=".5" stop-color="{c["shadow"]}" stop-opacity="0"/><stop offset="1" stop-color="{c["shadow"]}" stop-opacity="{fmt(strength)}"/></radialGradient>')
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="150" fill="{s.ref("vig")}"/>')


def build(mode: str) -> str:
    night = mode == "night"
    c = PALETTES[mode]
    s = Svg("kn" if night else "kd")
    wall(s, c)
    painting(s, c, night)
    warm_window_light(s, c, night)
    window(s, c, night)
    chandelier(s, c, night)
    table(s, c)
    challah(s, c, CHALLAH_X)
    # The decanter is drawn small and scaled up from its base, so it stands a
    # little taller than the cup, as a real decanter would.
    n = len(s.body)
    decanter(s, c, night)
    s.body[n:] = [f'<g transform="translate({DEC_X} {TABLE_Y}) scale(1.4) translate({-DEC_X} {-TABLE_Y})">' + "".join(s.body[n:]) + "</g>"]
    becher(s, c, CUP_X, night)
    kiddush_card(s, c, CARD_X)
    roses(s, c, ROSES_X, night)
    if night:
        night_light(s, c)
    else:
        sunbeam(s)
    vignette(s, c, .35 if night else .12)
    return s.render()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for mode in ("day", "night"):
        path = OUT / f"kiddush-{mode}.svg"
        path.write_text(build(mode))
        print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
