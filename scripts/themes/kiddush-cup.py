#!/usr/bin/env python3
"""Generate the animated Kiddush header artwork.

Writes public/themes/kiddush-day.svg and public/themes/kiddush-night.svg.
src/components/layout/kiddush-scene.tsx inlines both and
app/kiddush-scene.css animates them.

The idea is one cup and one word. A silver Kiddush cup stands on its tray
beside a small card with the word that opens the Kiddush:
  day   - Shabbos day Kiddush opens with ושמרו (Veshamru).
  night - Friday night Kiddush opens with ויכלו (Vayechulu); the card turns
          over and the cup is lifted for the blessing.
Only the Kiddush theme's colours are used: a blush wall over merlot velvet by
day, deep plum over darker velvet at night, silver for the cup, and champagne gold only as a thin
line on the cup's rim and the card's edge.

The Hebrew words are drawn as outlines from Frank Ruhl Libre Bold (SIL Open
Font License), so they look the same on every device.

The viewBox is 720x150, but the scene component widens it to the header's
shape. On a phone, roughly x 175-561 is clear of the logo and buttons.
"""
from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "themes"
FAR_L, FAR_R = -1600, 2320
TABLE_Y = 118
CARD_X, CARD_W, CARD_TOP = 218, 124, 64   # the Kiddush card
CUP_X, CUP_TOP = 432, 44                   # the cup's centre line and rim

PALETTES = {
    # Kiddush light theme: canvas #F6EEF3, surface #FFF8FB, merlot #7C2F57,
    # silver #C9CFDA, ink #45243F, champagne gold #DDBD81.
    "day": dict(
        wall_top="#F6EEF3", wall_bot="#F1E4EC", cloth="#7C2F57", cloth_lo="#5E2242", cloth_edge="#9A4A74",
        card="#FFF8FB", ink="#45243F", gold="#DDBD81", shade="#45243F",
        silver_hi="#F7F8FB", silver="#C9CFDA", silver_lo="#8E95A6", engrave="#7D8496",
        wine="#7C2F57", wine_hi="#A2507A",
    ),
    # Kiddush dark theme: canvas #1E1223, surface #322036, rose #D08AAF,
    # silver #D4D9E6, ink #F8EBF1, champagne gold #E4C483.
    "night": dict(
        wall_top="#1E1223", wall_bot="#26172B", cloth="#5E2445", cloth_lo="#3E1730", cloth_edge="#7C3A60",
        card="#F8EBF1", ink="#45243F", gold="#E4C483", shade="#000000",
        silver_hi="#F4F6FA", silver="#D4D9E6", silver_lo="#7E8598", engrave="#737A8E",
        wine="#7C2F57", wine_hi="#D08AAF",
    ),
}

WORDS = {
    "ושמרו": (2327, "M2209 4Q2203 4 2197 4Q2191 3 2186 2V-6Q2191 -13 2193 -25Q2195 -37 2195 -75V-307Q2195 -350 2188 -363Q2180 -376 2152 -380L2072 -391Q2049 -395 2041 -412Q2033 -428 2033 -453Q2033 -482 2040 -512Q2047 -542 2056 -565Q2065 -588 2068 -598H2087V-586Q2087 -570 2092 -562Q2097 -554 2112 -552L2180 -541Q2222 -535 2232 -512Q2243 -490 2245 -443L2265 -89Q2267 -42 2254 -19Q2241 4 2209 4ZM1491 0Q1472 -75 1460 -126Q1448 -176 1442 -212Q1436 -248 1436 -279Q1436 -325 1446 -356Q1456 -387 1468 -421L1506 -407Q1503 -401 1499 -388Q1495 -376 1492 -356Q1488 -337 1488 -309Q1488 -270 1495 -241Q1502 -212 1511 -192Q1520 -172 1526 -159H1776Q1791 -195 1804 -223Q1818 -251 1831 -273Q1844 -295 1856 -313L1880 -350Q1890 -366 1891 -374Q1892 -383 1880 -385L1845 -391Q1820 -395 1812 -412Q1803 -428 1803 -452Q1803 -479 1810 -508Q1817 -537 1825 -562Q1833 -586 1838 -597H1857V-583Q1857 -567 1862 -560Q1868 -553 1882 -551L1922 -545Q1946 -541 1958 -530Q1971 -520 1971 -494V-450Q1971 -431 1969 -416Q1967 -401 1962 -390Q1958 -378 1951 -368L1915 -314Q1890 -276 1870 -234Q1851 -191 1837 -148Q1823 -104 1814 -59L1801 0ZM1555 -113 1682 -424 1729 -416 1606 -113ZM1537 -361Q1534 -369 1529 -372Q1524 -375 1509 -377L1444 -387Q1408 -393 1396 -413Q1384 -433 1384 -463Q1384 -506 1396 -540Q1409 -574 1419 -597H1438V-582Q1438 -569 1444 -562Q1450 -554 1466 -551L1512 -544Q1546 -540 1556 -514Q1566 -488 1566 -459Q1566 -440 1562 -416Q1558 -391 1546 -361ZM1748 -361Q1745 -369 1736 -372Q1728 -376 1710 -379L1654 -387Q1617 -392 1605 -412Q1593 -433 1593 -463Q1593 -506 1606 -540Q1618 -574 1628 -597H1647V-583Q1647 -570 1653 -562Q1659 -554 1675 -551L1722 -544Q1756 -540 1766 -514Q1777 -488 1777 -459Q1777 -440 1773 -416Q1769 -391 1757 -361ZM882 0Q882 -74 886 -127Q891 -180 902 -220Q912 -261 930 -298L959 -358Q964 -367 962 -374Q959 -380 949 -381L899 -389Q876 -393 862 -410Q848 -427 848 -465Q848 -494 855 -521Q862 -548 870 -568Q879 -589 883 -597H902V-583Q902 -567 909 -560Q916 -553 927 -551L980 -544Q1002 -541 1013 -528Q1024 -515 1028 -496Q1032 -478 1032 -458Q1032 -444 1030 -432Q1029 -419 1027 -410L1028 -408Q1048 -418 1066 -438Q1085 -458 1099 -488Q1113 -518 1120 -557H1129Q1138 -557 1156 -550Q1174 -544 1194 -532Q1213 -521 1228 -507Q1259 -480 1276 -440Q1294 -401 1302 -356Q1310 -312 1310 -270Q1310 -230 1305 -180Q1300 -130 1293 -82Q1286 -34 1281 0H1008L1037 -161H1264Q1266 -179 1268 -196Q1269 -213 1269 -226Q1269 -272 1255 -308Q1241 -344 1212 -365Q1182 -386 1135 -386Q1096 -386 1068 -374Q1041 -361 1024 -346Q1008 -330 999 -319Q971 -286 954 -240Q938 -193 932 -134Q925 -74 925 0ZM693 4Q687 4 681 4Q675 3 670 2V-6Q675 -13 677 -25Q679 -37 679 -75V-311Q679 -354 668 -369Q657 -384 625 -384H416Q378 -384 361 -401Q344 -418 344 -462Q344 -495 350 -523Q357 -551 364 -571Q372 -591 375 -597H394V-579Q394 -567 400 -558Q407 -550 422 -550H625Q687 -550 708 -524Q730 -497 732 -441L749 -89Q751 -44 738 -20Q725 4 693 4ZM206 4Q200 4 194 4Q188 3 183 2V-6Q188 -13 190 -25Q192 -37 192 -75V-307Q192 -350 184 -363Q177 -376 149 -380L69 -391Q46 -395 38 -412Q30 -428 30 -453Q30 -482 37 -512Q44 -542 53 -565Q62 -588 65 -598H84V-586Q84 -570 89 -562Q94 -554 109 -552L177 -541Q219 -535 230 -512Q240 -490 242 -443L262 -89Q264 -42 251 -19Q238 4 206 4Z"),
    "ויכלו": (1945, "M1827 4Q1821 4 1815 4Q1809 3 1804 2V-6Q1809 -13 1811 -25Q1813 -37 1813 -75V-307Q1813 -350 1806 -363Q1798 -376 1770 -380L1690 -391Q1667 -395 1659 -412Q1651 -428 1651 -453Q1651 -482 1658 -512Q1665 -542 1674 -565Q1683 -588 1686 -598H1705V-586Q1705 -570 1710 -562Q1715 -554 1730 -552L1798 -541Q1840 -535 1850 -512Q1861 -490 1863 -443L1883 -89Q1885 -42 1872 -19Q1859 4 1827 4ZM1466 -204 1453 -230Q1492 -256 1514 -284Q1535 -311 1535 -340Q1535 -363 1524 -374Q1514 -384 1486 -384H1408Q1370 -384 1353 -401Q1336 -418 1336 -462Q1336 -495 1342 -523Q1349 -551 1356 -571Q1364 -591 1367 -597H1386V-579Q1386 -567 1392 -558Q1399 -550 1414 -550H1508Q1543 -550 1558 -534Q1574 -519 1578 -510Q1582 -502 1584 -484Q1587 -467 1589 -446Q1591 -426 1591 -409Q1591 -357 1576 -320Q1562 -284 1541 -261Q1520 -238 1499 -224Q1478 -211 1466 -204ZM860 0 898 -161H1149Q1175 -161 1190 -174Q1204 -186 1211 -209Q1218 -232 1218 -266Q1218 -323 1196 -354Q1175 -384 1119 -384H949Q914 -384 900 -402Q887 -421 887 -460Q887 -492 894 -520Q900 -549 908 -570Q915 -590 918 -597H937V-575Q937 -564 943 -557Q949 -550 961 -550H1137Q1173 -550 1197 -534Q1221 -518 1234 -488Q1237 -482 1246 -455Q1255 -428 1264 -380Q1272 -332 1272 -263Q1272 -174 1256 -124Q1241 -75 1217 -46Q1198 -23 1176 -12Q1154 0 1130 0ZM553 10Q529 10 514 -6Q499 -22 499 -51Q499 -93 526 -128Q553 -162 588 -189L686 -263Q703 -277 710 -294Q718 -312 718 -333Q718 -357 708 -370Q698 -384 664 -384H430Q402 -384 392 -408Q381 -433 381 -471Q381 -501 385 -530Q389 -559 395 -584Q401 -609 405 -628Q409 -646 409 -656Q409 -664 406 -666Q403 -669 397 -670L372 -675Q360 -677 352 -688Q344 -698 344 -720Q344 -746 352 -768Q360 -790 364 -800H383V-788Q383 -777 396 -774L445 -763Q465 -759 469 -745Q473 -731 473 -724Q473 -697 462 -672Q452 -646 442 -624Q431 -601 431 -582Q431 -562 446 -556Q462 -550 487 -550H730Q748 -550 757 -543Q766 -536 770 -526Q775 -515 783 -483Q791 -451 791 -404Q791 -379 786 -346Q781 -314 767 -283Q753 -252 725 -230L623 -152Q605 -139 600 -127Q594 -115 594 -106Q594 -92 598 -76Q602 -61 602 -44Q602 -22 590 -6Q579 10 553 10ZM206 4Q200 4 194 4Q188 3 183 2V-6Q188 -13 190 -25Q192 -37 192 -75V-307Q192 -350 184 -363Q177 -376 149 -380L69 -391Q46 -395 38 -412Q30 -428 30 -453Q30 -482 37 -512Q44 -542 53 -565Q62 -588 65 -598H84V-586Q84 -570 89 -562Q94 -554 109 -552L177 -541Q219 -535 230 -512Q240 -490 242 -443L262 -89Q264 -42 251 -19Q238 4 206 4Z"),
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




def room(s, c):
    s.lin("wall", [(0, c["wall_top"]), (1, c["wall_bot"])])
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="{TABLE_Y}" fill="{s.ref("wall")}"/>')
    # Merlot velvet on the table, darker toward the front edge.
    s.lin("cloth", [(0, c["cloth"]), (1, c["cloth_lo"])])
    s.add(f'<rect x="{FAR_L}" y="{TABLE_Y}" width="{FAR_R - FAR_L}" height="{150 - TABLE_Y}" fill="{s.ref("cloth")}"/>')
    s.add(f'<rect x="{FAR_L}" y="{TABLE_Y}" width="{FAR_R - FAR_L}" height="1" fill="{c["cloth_edge"]}"/>')


def card(s, c):
    """A small standing card. Both words are drawn; CSS shows one and turns it over."""
    x, w, top = CARD_X, CARD_W, CARD_TOP
    h = TABLE_Y - top
    cx = x + w / 2
    s.add(f'<ellipse cx="{fmt(cx)}" cy="{TABLE_Y + 1.5}" rx="{fmt(w / 2 + 4)}" ry="2.6" fill="#000000" opacity=".25"/>')
    for word, cls in (("ושמרו", "kd-face-day"), ("ויכלו", "kd-face-night")):
        width, d = WORDS[word]
        size = 44
        k = size / 1000
        gx = cx - width * k / 2
        gy = top + h / 2 + 9
        s.add(f'<g class="kd-face {cls}">'
              f'<rect x="{x}" y="{top}" width="{w}" height="{h}" rx="3" fill="{c["card"]}"/>'
              f'<rect x="{x + 3}" y="{top + 3}" width="{w - 6}" height="{h - 6}" rx="1.5" fill="none" stroke="{c["gold"]}" stroke-width=".9"/>'
              f'<path transform="translate({fmt(gx)} {fmt(gy)}) scale({fmt(k)})" d="{d}" fill="{c["ink"]}"/>'
              '</g>')


def cup(s, c):
    """An engraved silver becher on a tray. The cup group lifts at night."""
    x = CUP_X
    s.lin("tray", [(0, c["silver_hi"]), (.6, c["silver"]), (1, c["silver_lo"])])
    s.add(f'<ellipse cx="{x}" cy="{TABLE_Y + 1}" rx="50" ry="7" fill="{s.ref("tray")}"/>')
    s.add(f'<ellipse cx="{x}" cy="{TABLE_Y}" rx="46" ry="5" fill="none" stroke="{c["silver_lo"]}" stroke-width=".6" opacity=".7"/>')
    s.add(f'<ellipse class="kd-shadow" cx="{x}" cy="{TABLE_Y}" rx="17" ry="2.6" fill="{c["shade"]}" opacity=".28"/>')

    s.lin("silver", [(0, c["silver_lo"]), (.22, c["silver"]), (.38, c["silver_hi"]), (.55, c["silver"]), (1, c["silver_lo"])], 0, 0, 1, 0)
    t = CUP_TOP
    bowl = (f'M{x - 24} {t}L{x + 24} {t}L{x + 18} {t + 36}'
            f'Q{x + 16} {t + 44} {x + 4} {t + 46}L{x - 4} {t + 46}Q{x - 16} {t + 44} {x - 18} {t + 36}Z')
    stem = f'M{x - 3.5} {t + 46}L{x + 3.5} {t + 46}L{x + 3} {t + 60}L{x - 3} {t + 60}Z'
    foot = (f'M{x - 3} {t + 59}Q{x - 4} {t + 68} {x - 16} {t + 71}L{x - 16} {t + 73.5}'
            f'L{x + 16} {t + 73.5}L{x + 16} {t + 71}Q{x + 4} {t + 68} {x + 3} {t + 59}Z')
    g = [f'<g class="kd-cup">',
         f'<path d="{foot}" fill="{s.ref("silver")}"/>',
         f'<path d="{stem}" fill="{s.ref("silver")}"/>',
         f'<ellipse cx="{x}" cy="{t + 52}" rx="5.5" ry="2.6" fill="{s.ref("silver")}" stroke="{c["silver_lo"]}" stroke-width=".4"/>',
         f'<path d="{bowl}" fill="{s.ref("silver")}"/>',
         # Engraved band: two rules and a grapevine between them.
         f'<path d="M{x - 23} {t + 7}L{x + 23} {t + 7}M{x - 20.5} {t + 26}L{x + 20.5} {t + 26}" stroke="{c["engrave"]}" stroke-width=".7" fill="none"/>',
         f'<path d="M{x - 21} {t + 17}q5 -6 10 0t10 0t10 0t10 0" stroke="{c["engrave"]}" stroke-width=".8" fill="none"/>']
    for i in range(4):
        lx = x - 16 + i * 10
        g.append(f'<path d="M{lx} {t + 14}q2.4 -3 4.6 0q-2.2 2.6 -4.6 0Z" fill="{c["engrave"]}"/>')
        for dx, dy in ((0, 0), (1.8, 0), (.9, 1.6)):
            g.append(f'<circle cx="{fmt(lx + 4 + dx)}" cy="{fmt(t + 20 + dy)}" r=".95" fill="{c["engrave"]}"/>')
    g += [f'<path d="M{x - 14} {t + 31}Q{x - 12} {t + 40} {x - 6} {t + 43}" stroke="{c["silver_hi"]}" stroke-width="1.4" fill="none" opacity=".55" stroke-linecap="round"/>',
          # Wine at the brim, and the thin gold rim.
          f'<ellipse cx="{x}" cy="{t + 1}" rx="22.5" ry="3.4" fill="{c["wine"]}"/>',
          f'<ellipse cx="{x - 6}" cy="{t + .4}" rx="8" ry="1.1" fill="{c["wine_hi"]}" opacity=".55"/>',
          f'<ellipse cx="{x}" cy="{t}" rx="24" ry="3.9" fill="none" stroke="{c["gold"]}" stroke-width="1.1"/>',
          f'<path d="M{x - 16} {t + 73.4}L{x + 16} {t + 73.4}" stroke="{c["gold"]}" stroke-width=".9"/>',
          '</g>']
    s.add("".join(g))


def build(mode: str) -> str:
    c = PALETTES[mode]
    s = Svg("kn" if mode == "night" else "kd")
    room(s, c)
    card(s, c)
    cup(s, c)
    return s.render()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for mode in ("day", "night"):
        path = OUT / f"kiddush-{mode}.svg"
        path.write_text(build(mode))
        print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
