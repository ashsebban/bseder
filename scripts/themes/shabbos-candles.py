#!/usr/bin/env python3
"""Shabbos Candles (Lichter) theme header: a dining room on Friday, drawn as
two SVG panoramas at the same scale as the Challah, Kiddush and Havdalah scenes.

Day:   Friday afternoon. Two silver candlesticks with unlit candles stand on a
       tray on the sideboard, with the matches, a closed siddur and white roses,
       under an arched window onto Jerusalem and a framed שבת שלום.
Dusk:  on the switch to dark the sky turns to sunset and, before the sun is
       down, the candles are lit one after the other.
Night: Shabbos. Stars and lit windows outside, the candles burning, their
       light warming the room, and the siddur open.

The component (src/components/layout/lichter-scene.tsx) cross-fades the two
layers and app/lichter-scene.css animates the pieces tagged with lc-* classes.
The Hebrew words are outlines from Frank Ruhl Libre Bold (SIL Open Font
License), so they look the same on every device.

Run:  python3 scripts/themes/shabbos-candles.py
Writes public/themes/shabbos/lichter/day.svg and night.svg (also used by the
theme gallery).

The art is drawn on a 720 x 150 canvas; the header widens the viewBox, so the
wall and sideboard run far past both edges. On a phone roughly x 175-561 is
clear of the logo and buttons, so the scene lives there.
"""
from __future__ import annotations

import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "themes" / "shabbos" / "lichter"

WORDS = {
    "שבת": (1704, "M1192 0Q1173 -75 1161.0 -125.5Q1149 -176 1143.0 -212.0Q1137 -248 1137 -279Q1137 -325 1147.0 -356.0Q1157 -387 1169 -421L1207 -407Q1204 -401 1200.0 -388.5Q1196 -376 1192.5 -356.5Q1189 -337 1189 -309Q1189 -270 1196.0 -241.0Q1203 -212 1212.0 -192.0Q1221 -172 1227 -159H1477Q1492 -195 1505.5 -223.0Q1519 -251 1532.0 -273.0Q1545 -295 1557 -313L1581 -350Q1591 -366 1592.0 -374.5Q1593 -383 1581 -385L1546 -391Q1521 -395 1512.5 -411.5Q1504 -428 1504 -452Q1504 -479 1511.0 -508.0Q1518 -537 1526.0 -561.5Q1534 -586 1539 -597H1558V-583Q1558 -567 1563.5 -560.0Q1569 -553 1583 -551L1623 -545Q1647 -541 1659.5 -530.5Q1672 -520 1672 -494V-450Q1672 -431 1670.0 -416.0Q1668 -401 1663.5 -389.5Q1659 -378 1652 -368L1616 -314Q1591 -276 1571.5 -233.5Q1552 -191 1538.0 -147.5Q1524 -104 1515 -59L1502 0ZM1256 -113 1383 -424 1430 -416 1307 -113ZM1238 -361Q1235 -369 1230.0 -372.0Q1225 -375 1210 -377L1145 -387Q1109 -393 1097.0 -413.0Q1085 -433 1085 -463Q1085 -506 1097.5 -540.0Q1110 -574 1120 -597H1139V-582Q1139 -569 1145.0 -561.5Q1151 -554 1167 -551L1213 -544Q1247 -540 1257.0 -514.0Q1267 -488 1267 -459Q1267 -440 1263.0 -415.5Q1259 -391 1247 -361ZM1449 -361Q1446 -369 1437.5 -372.5Q1429 -376 1411 -379L1355 -387Q1318 -392 1306.0 -412.5Q1294 -433 1294 -463Q1294 -506 1306.5 -540.0Q1319 -574 1329 -597H1348V-583Q1348 -570 1354.0 -562.0Q1360 -554 1376 -551L1423 -544Q1457 -540 1467.5 -514.0Q1478 -488 1478 -459Q1478 -440 1474.0 -415.5Q1470 -391 1458 -361ZM602 0 632 -161H912Q924 -188 930.5 -207.0Q937 -226 940.0 -244.5Q943 -263 943 -287Q943 -326 936.0 -347.0Q929 -368 912.5 -376.0Q896 -384 866 -384H692Q657 -384 642.5 -403.5Q628 -423 628 -459Q628 -493 635.0 -522.0Q642 -551 649.5 -571.0Q657 -591 660 -597H679V-575Q679 -562 686.0 -556.0Q693 -550 702 -550H896Q924 -550 945.5 -538.5Q967 -527 980.0 -503.5Q993 -480 993 -443V-300Q993 -251 981.0 -216.5Q969 -182 959 -161H1026L995 0ZM452 4Q446 4 440.0 3.5Q434 3 429 2V-6Q434 -13 436.0 -25.0Q438 -37 438 -75V-311Q438 -354 427.5 -369.0Q417 -384 384 -384H147Q109 -384 92.5 -401.0Q76 -418 76 -462Q76 -495 82.5 -523.0Q89 -551 96.5 -571.0Q104 -591 107 -597H126V-583Q126 -567 132.5 -558.5Q139 -550 154 -550H386Q447 -550 468.5 -523.5Q490 -497 493 -441L508 -89Q510 -44 497.0 -20.0Q484 4 452 4ZM17 0 48 -161H128Q127 -177 126.0 -194.0Q125 -211 124.0 -227.5Q123 -244 123.0 -260.5Q123 -277 125 -291Q128 -316 138.0 -339.5Q148 -363 160 -383V-401H212V-384Q209 -381 201.0 -366.5Q193 -352 186.5 -330.0Q180 -308 180 -280Q180 -250 186.5 -214.0Q193 -178 199.5 -144.0Q206 -110 206 -84Q206 -62 199.0 -40.0Q192 -18 180 0Z"),
    "שלום": (2024, "M1512 0Q1493 -75 1481.0 -125.5Q1469 -176 1463.0 -212.0Q1457 -248 1457 -279Q1457 -325 1467.0 -356.0Q1477 -387 1489 -421L1527 -407Q1524 -401 1520.0 -388.5Q1516 -376 1512.5 -356.5Q1509 -337 1509 -309Q1509 -270 1516.0 -241.0Q1523 -212 1532.0 -192.0Q1541 -172 1547 -159H1797Q1812 -195 1825.5 -223.0Q1839 -251 1852.0 -273.0Q1865 -295 1877 -313L1901 -350Q1911 -366 1912.0 -374.5Q1913 -383 1901 -385L1866 -391Q1841 -395 1832.5 -411.5Q1824 -428 1824 -452Q1824 -479 1831.0 -508.0Q1838 -537 1846.0 -561.5Q1854 -586 1859 -597H1878V-583Q1878 -567 1883.5 -560.0Q1889 -553 1903 -551L1943 -545Q1967 -541 1979.5 -530.5Q1992 -520 1992 -494V-450Q1992 -431 1990.0 -416.0Q1988 -401 1983.5 -389.5Q1979 -378 1972 -368L1936 -314Q1911 -276 1891.5 -233.5Q1872 -191 1858.0 -147.5Q1844 -104 1835 -59L1822 0ZM1576 -113 1703 -424 1750 -416 1627 -113ZM1558 -361Q1555 -369 1550.0 -372.0Q1545 -375 1530 -377L1465 -387Q1429 -393 1417.0 -413.0Q1405 -433 1405 -463Q1405 -506 1417.5 -540.0Q1430 -574 1440 -597H1459V-582Q1459 -569 1465.0 -561.5Q1471 -554 1487 -551L1533 -544Q1567 -540 1577.0 -514.0Q1587 -488 1587 -459Q1587 -440 1583.0 -415.5Q1579 -391 1567 -361ZM1769 -361Q1766 -369 1757.5 -372.5Q1749 -376 1731 -379L1675 -387Q1638 -392 1626.0 -412.5Q1614 -433 1614 -463Q1614 -506 1626.5 -540.0Q1639 -574 1649 -597H1668V-583Q1668 -570 1674.0 -562.0Q1680 -554 1696 -551L1743 -544Q1777 -540 1787.5 -514.0Q1798 -488 1798 -459Q1798 -440 1794.0 -415.5Q1790 -391 1778 -361ZM1098 10Q1074 10 1059.0 -6.0Q1044 -22 1044 -51Q1044 -93 1071.0 -127.5Q1098 -162 1133 -189L1231 -263Q1248 -277 1255.5 -294.5Q1263 -312 1263 -333Q1263 -357 1253.0 -370.5Q1243 -384 1209 -384H975Q947 -384 936.5 -408.5Q926 -433 926 -471Q926 -501 930.0 -530.0Q934 -559 940.0 -584.0Q946 -609 950.0 -627.5Q954 -646 954 -656Q954 -664 951.0 -666.5Q948 -669 942 -670L917 -675Q905 -677 897.0 -687.5Q889 -698 889 -720Q889 -746 897.0 -768.0Q905 -790 909 -800H928V-788Q928 -777 941 -774L990 -763Q1010 -759 1014.0 -745.0Q1018 -731 1018 -724Q1018 -697 1007.5 -671.5Q997 -646 986.5 -623.5Q976 -601 976 -582Q976 -562 991.5 -556.0Q1007 -550 1032 -550H1275Q1293 -550 1302.0 -543.0Q1311 -536 1315 -526Q1320 -515 1328.0 -483.0Q1336 -451 1336 -404Q1336 -379 1331.0 -346.5Q1326 -314 1312.0 -283.0Q1298 -252 1270 -230L1168 -152Q1150 -139 1144.5 -127.0Q1139 -115 1139 -106Q1139 -92 1143.0 -76.5Q1147 -61 1147 -44Q1147 -22 1135.5 -6.0Q1124 10 1098 10ZM751 4Q745 4 739.0 3.5Q733 3 728 2V-6Q733 -13 735.0 -25.0Q737 -37 737 -75V-307Q737 -350 729.5 -363.0Q722 -376 694 -380L614 -391Q591 -395 583.0 -411.5Q575 -428 575 -453Q575 -482 582.0 -512.0Q589 -542 598.0 -565.0Q607 -588 610 -598H629V-586Q629 -570 634.0 -562.0Q639 -554 654 -552L722 -541Q764 -535 774.5 -512.5Q785 -490 787 -443L807 -89Q809 -42 796.0 -19.0Q783 4 751 4ZM69 0 70 -245Q70 -289 84.0 -320.0Q98 -351 127 -382V-384H107Q79 -384 63.0 -402.5Q47 -421 47 -456Q47 -488 53.5 -517.0Q60 -546 67.5 -567.5Q75 -589 79 -597H98V-579Q98 -565 104.0 -557.5Q110 -550 121 -550H381Q409 -550 431.5 -538.0Q454 -526 467.0 -501.5Q480 -477 480 -437V0ZM150 -161H422V-308Q422 -350 405.5 -367.0Q389 -384 346 -384H161Q149 -360 141.5 -341.5Q134 -323 131.0 -303.0Q128 -283 128 -253V-188Q128 -170 133.5 -165.5Q139 -161 150 -161Z"),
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

    def lin(self, name, stops, x1=0, y1=0, x2=0, y2=1):
        st = "".join(f'<stop offset="{fmt(o)}" stop-color="{c}"{f" stop-opacity={chr(34)}{fmt(a)}{chr(34)}" if a is not None else ""}/>'
                     for o, c, a in [(s + (None,))[:3] for s in stops])
        self.defs.append(f'<linearGradient id="{self.id(name)}" x1="{fmt(x1)}" y1="{fmt(y1)}" x2="{fmt(x2)}" y2="{fmt(y2)}">{st}</linearGradient>')

    def rad(self, name, stops, cx=.5, cy=.5, r=.5, fx=None, fy=None):
        st = "".join(f'<stop offset="{fmt(o)}" stop-color="{c}"{f" stop-opacity={chr(34)}{fmt(a)}{chr(34)}" if a is not None else ""}/>'
                     for o, c, a in [(s + (None,))[:3] for s in stops])
        f = f' fx="{fmt(fx)}" fy="{fmt(fy)}"' if fx is not None else ""
        self.defs.append(f'<radialGradient id="{self.id(name)}" cx="{fmt(cx)}" cy="{fmt(cy)}" r="{fmt(r)}"{f}>{st}</radialGradient>')

    def add(self, s: str):
        self.body.append(s)

    def render(self, view="0 0 720 150") -> str:
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" preserveAspectRatio="xMidYMid slice">'
                f'<defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>\n')



PALETTES = {
    # Day: the light Candles colours: warm ivory, honey wood, silver and gold.
    "day": dict(
        wall_top="#F4E6CB", wall_bot="#EBD8B6", panel="#EFDFC2", panel_line="#D9C29C", panel_hi="#FBF3E2",
        rail="#C9AC7E", rail_hi="#F8EEDB",
        top="#C99560", top_back="#B58251", edge="#8E6238", front="#B07C4A", front_dark="#946437", front_line="#7A522E", knob="#E7CD8E",
        runner="#FFFBF2", runner_shade="#EFE3CC", runner_line="#D9C7A6",
        frame="#FFFDF7", frame_shadow="#D7C3A2", sill="#F4E9D5",
        sky_top="#A6CDEA", sky_bot="#FCEBCB", hills="#B7C99A", house="#F1DFC0", house_dark="#DCC6A0", roof="#C98E62",
        tree="#7E9F69", tree_dark="#5F8250", lit_window=None,
        curtain="#FBF4E6", curtain_shade="#E4D2B2", curtain_line="#CDB690", tie="#C9A267",
        silver_hi="#FFFFFF", silver="#DDE1E7", silver_mid="#B9BFC9", silver_dark="#858C99",
        candle="#FFFBF1", candle_shade="#E9DFCB",
        book="#2F4A6E", book_dark="#22374F", pages="#FBF5E6", gilt="#D7B66E",
        match="#B4523A", match_side="#E9D9B5",
        vase="#F5F0E6", vase_shade="#D8CDB9", rose="#FFF8EE", rose_shade="#EED9C8", leaf="#8AA57A", leaf_dark="#66845A",
        plaque="#FFFBF2", plaque_line="#C8A96E", plaque_ink="#6B5536",
        shadow="#6E4E2C",
    ),
    # Night: the dark Candles colours: plum-charcoal walls, dark walnut and candle gold.
    "night": dict(
        wall_top="#27212F", wall_bot="#2F2836", panel="#2C2533", panel_line="#3D3445", panel_hi="#463C4D",
        rail="#4B3F4D", rail_hi="#5D5060",
        top="#6A4A3A", top_back="#563C30", edge="#3A2822", front="#4A342C", front_dark="#3B2923", front_line="#2B1E1A", knob="#C9A867",
        runner="#E9D7B2", runner_shade="#CDB78F", runner_line="#B19A74",
        frame="#5A4E60", frame_shadow="#221C28", sill="#4E4354",
        sky_top="#0B1126", sky_bot="#243058", hills="#1B2238", house="#2A3049", house_dark="#20253A", roof="#3A3046",
        tree="#1E3A33", tree_dark="#16302A", lit_window="#F6C46A",
        curtain="#6F6170", curtain_shade="#4E4252", curtain_line="#3E3442", tie="#A88B5E",
        silver_hi="#FFF4DC", silver="#D9CDB8", silver_mid="#A89B8E", silver_dark="#6A5F68",
        candle="#FFF3DA", candle_shade="#E3CDA6",
        book="#2C4466", book_dark="#1E3048", pages="#F4E6C8", gilt="#E3C27A",
        match="#9A4A36", match_side="#BFAE8E",
        vase="#D9CFC0", vase_shade="#A99C8B", rose="#F4E6D6", rose_shade="#CDB8A6", leaf="#55705A", leaf_dark="#3F5746",
        plaque="#3A3140", plaque_line="#C9A867", plaque_ink="#F0D9A6",
        shadow="#0E0A14",
    ),
}

FAR_L, FAR_R = -2200, 2920   # wall and sideboard extent for very wide headers
RAIL_Y = 58                  # chair rail
TOP_Y, EDGE_Y = 100, 110     # back and front edge of the sideboard top
WIN_L, WIN_R, WIN_TOP, WIN_SILL = 198, 288, 10, 92
CANDLES = (370, 412)         # candlestick centres; the tray sits between
BASE_Y = 105                 # where the tray rests
WICK_Y = 50                  # top of the candles


def wall(s: Svg, c):
    s.lin("wall", [(0, c["wall_top"]), (1, c["wall_bot"])])
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="150" fill="{s.ref("wall")}"/>')
    # Raised wainscot panels below the chair rail, and tall ones above it.
    for (y0, y1, w, gap) in ((RAIL_Y + 6, TOP_Y - 5, 42, 8), (6, RAIL_Y - 6, 60, 10)):
        pat = s.id(f"pan{y0}")
        s.defs.append(
            f'<pattern id="{pat}" x="2" y="{y0}" width="{w + gap}" height="{y1 - y0}" patternUnits="userSpaceOnUse">'
            f'<rect x="0" y="0" width="{w}" height="{y1 - y0}" rx="1.5" fill="{c["panel"]}" stroke="{c["panel_line"]}" stroke-width=".9"/>'
            f'<path d="M1 {y1 - y0 - 1} V1 H{w - 1}" fill="none" stroke="{c["panel_hi"]}" stroke-width=".8" opacity=".9"/>'
            '</pattern>')
        s.add(f'<rect x="{FAR_L}" y="{y0}" width="{FAR_R - FAR_L}" height="{y1 - y0}" fill="url(#{pat})" opacity=".85"/>')
    s.add(f'<rect x="{FAR_L}" y="{RAIL_Y - 2}" width="{FAR_R - FAR_L}" height="4.4" fill="{c["rail"]}"/>')
    s.add(f'<rect x="{FAR_L}" y="{RAIL_Y - 2}" width="{FAR_R - FAR_L}" height="1.1" fill="{c["rail_hi"]}" opacity=".8"/>')
    s.lin("ceil", [(0, c["shadow"], .18), (1, c["shadow"], 0)])
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="14" fill="{s.ref("ceil")}"/>')


def window(s: Svg, c, night: bool, rng: random.Random):
    x0, x1, top, bot = WIN_L, WIN_R, WIN_TOP, WIN_SILL
    r = (x1 - x0) / 2
    arch_y = top + r * .7
    path = f"M{x0} {bot} V{fmt(arch_y)} A{fmt(r)} {fmt(r * .7)} 0 0 1 {x1} {fmt(arch_y)} V{bot} Z"
    clip = s.id("winclip")
    s.defs.append(f'<clipPath id="{clip}"><path d="{path}"/></clipPath>')
    s.lin("sky", [(0, c["sky_top"]), (1, c["sky_bot"])])
    s.add(f'<path d="{path}" transform="translate(2.5 2.5)" fill="#000" opacity=".1"/>')
    s.add(f'<path d="{path}" fill="none" stroke="{c["frame"]}" stroke-width="8" stroke-linejoin="round"/>')
    s.add(f'<g clip-path="url(#{clip})">')
    s.add(f'<rect x="{x0}" y="{top}" width="{x1 - x0}" height="{bot - top}" fill="{s.ref("sky")}"/>')
    if night:
        for _ in range(14):
            sx, sy = rng.uniform(x0 + 4, x1 - 4), rng.uniform(top + 6, 56)
            s.add(f'<circle class="lc-twinkle" style="animation-delay:{fmt(rng.uniform(0, 4))}s" cx="{fmt(sx)}" cy="{fmt(sy)}" r="{fmt(rng.uniform(.45, 1))}" fill="#FFF6DA"/>')
        s.rad("moonglow", [(0, "#FFF4D2", .5), (1, "#FFF4D2", 0)])
        s.add('<g class="lc-celestial" data-lc-body="moon">'
              f'<circle cx="266" cy="34" r="15" fill="{s.ref("moonglow")}"/>'
              '<circle cx="266" cy="34" r="7.5" fill="#FFF3CF"/>'
              f'<circle cx="270" cy="31.5" r="6.6" fill="{c["sky_top"]}"/>'
              '</g>')
    else:
        for (ex, ey, w) in ((218, 30, 12), (230, 27, 8), (276, 22, 7)):
            s.add(f'<ellipse cx="{ex}" cy="{ey}" rx="{w}" ry="{fmt(w * .38)}" fill="#FFFFFF" opacity=".75"/>')
        # Friday afternoon turning to sunset (shown on the switch to dark).
        s.lin("dusksky", [(0, "#6F8FC4"), (.5, "#F2A777"), (1, "#FFD08A")])
        s.add(f'<rect class="lc-dusk" opacity="0" x="{x0}" y="{top}" width="{x1 - x0}" height="{bot - top}" fill="{s.ref("dusksky")}"/>')
        s.rad("sunglow", [(0, "#FFF7D6", .95), (.45, "#FFE9A6", .5), (1, "#FFE9A6", 0)])
        s.rad("duskglow", [(0, "#FFD9A0", .95), (.45, "#F7A260", .55), (1, "#F7A260", 0)])
        s.add('<g class="lc-celestial" data-lc-body="sun">'
              f'<circle cx="262" cy="44" r="20" fill="{s.ref("sunglow")}"/>'
              '<circle cx="262" cy="44" r="8" fill="#FFF3C4"/>'
              f'<g class="lc-dusk" opacity="0"><circle cx="262" cy="44" r="22" fill="{s.ref("duskglow")}"/>'
              '<circle cx="262" cy="44" r="8.5" fill="#FFC27A"/></g>'
              '</g>')
    # Jerusalem hills, stone houses and cypresses.
    s.add(f'<path d="M{x0} 70 Q222 60 244 66 T{x1} 62 V{bot} H{x0} Z" fill="{c["hills"]}"/>')
    houses = ((204, 66, 16, 12), (222, 70, 20, 10), (248, 64, 18, 14), (268, 69, 16, 11))
    for (hx, hy, w, h) in houses:
        s.add(f'<rect x="{hx}" y="{hy}" width="{w}" height="{h + 12}" fill="{c["house"]}"/>')
        s.add(f'<rect x="{hx}" y="{hy}" width="{w}" height="1.6" fill="{c["house_dark"]}"/>')
        for k in range(2):
            wx = hx + 3 + k * (w - 9)
            fill = c["lit_window"] or c["house_dark"]
            cls = ' class="lc-lit"' if c["lit_window"] else ""
            s.add(f'<rect{cls} x="{fmt(wx)}" y="{hy + 4}" width="3" height="3.6" rx=".6" fill="{fill}"/>')
    s.add(f'<path d="M244 64 a7 6 0 0 1 14 0 Z" fill="{c["roof"]}"/>')
    for (tx, ty, th) in ((214, 62, 16), (283, 60, 18), (240, 66, 11)):
        s.add(f'<path d="M{tx} {ty} q-3.4 {fmt(th * .55)} -0.5 {th} h1 q2.9 {fmt(-th * .45)} -0.5 {-th} Z" fill="{c["tree"]}"/>')
    s.add('</g>')
    s.add(f'<path d="{path}" fill="none" stroke="{c["frame"]}" stroke-width="3.6"/>')
    cx = (x0 + x1) / 2
    s.add(f'<path d="M{cx} {top + 1} V{bot} M{x0} 54 H{x1}" stroke="{c["frame"]}" stroke-width="2.4"/>')
    s.add(f'<rect x="{x0 - 8}" y="{bot}" width="{x1 - x0 + 16}" height="4.5" rx="1.4" fill="{c["sill"]}"/>')
    s.add(f'<rect x="{x0 - 8}" y="{bot + 4.5}" width="{x1 - x0 + 16}" height="1.4" fill="{c["frame_shadow"]}"/>')
    # Curtains, gathered with tie-backs.
    for side in (-1, 1):
        ox = x0 - 2 if side < 0 else x1 + 2
        out = ox + side * 12
        d = (f"M{ox - side * 4} 6 H{out} V{bot + 2} Q{fmt(out - side * 2)} {bot - 14} {fmt(ox + side * 3)} 64 "
             f"Q{fmt(ox - side * 2)} 40 {ox - side * 4} 6 Z")
        s.lin(f"cur{side}", [(0, c["curtain_shade"]), (.5, c["curtain"]), (1, c["curtain_shade"])], x2=1, y2=0)
        s.add(f'<path d="{d}" fill="{s.ref(f"cur{side}")}" stroke="{c["curtain_line"]}" stroke-width=".6"/>')
        for k in (3.5, 7.5):
            s.add(f'<path d="M{fmt(ox + side * k)} 7 Q{fmt(ox + side * (k + 1))} 40 {fmt(ox + side * (k + 2.5))} 64" stroke="{c["curtain_line"]}" stroke-width=".5" fill="none" opacity=".7"/>')
        s.add(f'<rect x="{fmt(min(ox, out) - 1)}" y="62" width="{fmt(abs(out - ox) + 2)}" height="3" rx="1.2" fill="{c["tie"]}"/>')
    s.add(f'<rect x="{x0 - 20}" y="3.5" width="{x1 - x0 + 40}" height="2.6" rx="1.3" fill="{c["tie"]}"/>')


def sideboard(s: Svg, c):
    s.lin("top", [(0, c["top_back"]), (1, c["top"])])
    s.add(f'<rect x="{FAR_L}" y="{TOP_Y}" width="{FAR_R - FAR_L}" height="{EDGE_Y - TOP_Y}" fill="{s.ref("top")}"/>')
    s.add(f'<rect x="{FAR_L}" y="{EDGE_Y}" width="{FAR_R - FAR_L}" height="3" fill="{c["edge"]}"/>')
    s.lin("front", [(0, c["front"]), (1, c["front_dark"])])
    s.add(f'<rect x="{FAR_L}" y="{EDGE_Y + 3}" width="{FAR_R - FAR_L}" height="{150 - EDGE_Y - 3}" fill="{s.ref("front")}"/>')
    # Door and drawer panels with brass knobs.
    pat = s.id("doors")
    s.defs.append(
        f'<pattern id="{pat}" x="-14" y="{EDGE_Y + 3}" width="72" height="{150 - EDGE_Y - 3}" patternUnits="userSpaceOnUse">'
        f'<rect x="4" y="4" width="64" height="10" rx="1.2" fill="none" stroke="{c["front_line"]}" stroke-width=".9"/>'
        f'<circle cx="36" cy="9" r="1.3" fill="{c["knob"]}"/>'
        f'<rect x="4" y="18" width="64" height="30" rx="1.2" fill="none" stroke="{c["front_line"]}" stroke-width=".9"/>'
        '</pattern>')
    s.add(f'<rect x="{FAR_L}" y="{EDGE_Y + 3}" width="{FAR_R - FAR_L}" height="{150 - EDGE_Y - 3}" fill="url(#{pat})"/>')
    s.lin("ao", [(0, c["shadow"], 0), (1, c["shadow"], .25)])
    s.add(f'<rect x="{FAR_L}" y="{TOP_Y - 8}" width="{FAR_R - FAR_L}" height="8" fill="{s.ref("ao")}"/>')
    # A white lace runner under the candles.
    rl, rr = 300, 470
    s.lin("runner", [(0, c["runner_shade"]), (1, c["runner"])])
    s.add(f'<path d="M{rl + 10} {TOP_Y + 1} H{rr - 10} L{rr} {EDGE_Y} H{rl} Z" fill="{s.ref("runner")}"/>')
    s.add(f'<rect x="{rl}" y="{EDGE_Y}" width="{rr - rl}" height="12" fill="{c["runner"]}"/>')
    s.add(f'<rect x="{rl}" y="{EDGE_Y + 10}" width="{rr - rl}" height="2" fill="{c["runner_shade"]}"/>')
    lace = s.id("lace")
    s.defs.append(f'<pattern id="{lace}" x="{rl}" y="{EDGE_Y + 12}" width="6" height="4" patternUnits="userSpaceOnUse">'
                  f'<path d="M0 0 Q3 5 6 0 Z" fill="{c["runner"]}"/><circle cx="3" cy="1.2" r=".7" fill="{c["runner_line"]}"/></pattern>')
    s.add(f'<rect x="{rl}" y="{EDGE_Y + 12}" width="{rr - rl}" height="4" fill="url(#{lace})"/>')
    s.add(f'<path d="M{rl + 14} {TOP_Y + 3} H{rr - 14} M{rl + 4} {EDGE_Y + 6} H{rr - 4}" stroke="{c["runner_line"]}" stroke-width=".6" stroke-dasharray="1.6 1.6" opacity=".8"/>')


def shadow(s: Svg, c, cx, cy, rx, ry, op):
    s.add(f'<ellipse cx="{fmt(cx)}" cy="{fmt(cy)}" rx="{fmt(rx)}" ry="{fmt(ry)}" fill="{c["shadow"]}" opacity="{fmt(op)}"/>')


def tray(s: Svg, c):
    cx = sum(CANDLES) / 2
    shadow(s, c, cx, BASE_Y + 1.5, 44, 3, .3)
    s.lin("tray", [(0, c["silver_hi"]), (.5, c["silver"]), (1, c["silver_dark"])])
    s.add(f'<ellipse cx="{cx}" cy="{BASE_Y}" rx="42" ry="4.8" fill="{s.ref("tray")}" stroke="{c["silver_dark"]}" stroke-width=".6"/>')
    s.add(f'<ellipse cx="{cx}" cy="{BASE_Y - .6}" rx="37" ry="3.3" fill="none" stroke="{c["silver_mid"]}" stroke-width=".6"/>')


def candlestick(s: Svg, c, x: float, i: int, night: bool):
    b = BASE_Y - 1.5
    s.lin("stick", [(0, c["silver_dark"]), (.32, c["silver_hi"]), (.55, c["silver"]), (1, c["silver_dark"])], x2=1, y2=0)
    g = s.ref("stick")
    # Foot, stem with knops, and the drip cup.
    s.add(f'<path d="M{x - 9} {b} Q{x - 8} {b - 4} {x - 3} {b - 6} L{x - 1.8} {b - 9} H{x + 1.8} L{x + 3} {b - 6} Q{x + 8} {b - 4} {x + 9} {b} Z" fill="{g}" stroke="{c["silver_dark"]}" stroke-width=".5"/>')
    s.add(f'<ellipse cx="{x}" cy="{b}" rx="9" ry="1.6" fill="{c["silver_mid"]}"/>')
    s.add(f'<path d="M{x - 1.9} {b - 9} L{x - 1.4} {b - 26} Q{x - 4.2} {b - 29} {x - 1.6} {b - 32} L{x - 1.3} {b - 40} '
          f'Q{x - 3.6} {b - 42} {x - 5.6} {b - 45} H{x + 5.6} Q{x + 3.6} {b - 42} {x + 1.3} {b - 40} L{x + 1.6} {b - 32} '
          f'Q{x + 4.2} {b - 29} {x + 1.4} {b - 26} L{x + 1.9} {b - 9} Z" fill="{g}" stroke="{c["silver_dark"]}" stroke-width=".5"/>')
    s.add(f'<ellipse cx="{x}" cy="{b - 45}" rx="5.8" ry="1.3" fill="{c["silver_mid"]}" stroke="{c["silver_dark"]}" stroke-width=".4"/>')
    # The candle.
    top = WICK_Y
    s.lin("candle", [(0, c["candle_shade"]), (.4, c["candle"]), (1, c["candle_shade"])], x2=1, y2=0)
    s.add(f'<rect x="{x - 2.6}" y="{top}" width="5.2" height="{fmt(b - 45 - top)}" rx="1" fill="{s.ref("candle")}"/>')
    s.add(f'<path d="M{x - .1} {top} v-2.6" stroke="#3B302A" stroke-width=".7" stroke-linecap="round"/>')
    flame(s, x, top - 2.4, i, night)


def flame(s: Svg, x: float, y: float, i: int, night: bool):
    """A flame with its halo. By day it is unlit (CSS lights it at sunset);
    at night it burns and flickers."""
    s.rad("halo", [(0, "#FFE7A8", .75), (.4, "#FFD27A", .28), (1, "#FFD27A", 0)])
    s.lin("flame", [(0, "#FFFBE6"), (.45, "#FFD36B"), (1, "#F08A2E")])
    cls = "lc-flame" if not night else "lc-flame lc-burning"
    attrs = f' opacity="0"' if not night else ""
    s.add(f'<g class="{cls}" style="--lc-i:{i}"{attrs}>'
          f'<circle class="lc-halo" cx="{x}" cy="{fmt(y - 3)}" r="13" fill="{s.ref("halo")}"/>'
          f'<path class="lc-tongue" d="M{x} {fmt(y - 9.5)} Q{x + 3} {fmt(y - 4)} {x + 2.1} {fmt(y - 1)} Q{x} {fmt(y + 1.4)} {x - 2.1} {fmt(y - 1)} Q{x - 3} {fmt(y - 4)} {x} {fmt(y - 9.5)} Z" fill="{s.ref("flame")}"/>'
          f'<ellipse cx="{x}" cy="{fmt(y - 1.6)}" rx=".9" ry="1.6" fill="#7AA6E8" opacity=".7"/>'
          '</g>')


def siddur(s: Svg, c, x: float, night: bool):
    y = BASE_Y + 4
    shadow(s, c, x, y + 1, 13, 1.8, .3)
    if not night:
        # Closed, lying on the runner.
        s.add(f'<path d="M{x - 12} {y - 4} L{x + 10} {y - 5.5} L{x + 13} {y} L{x - 9} {y + 1.5} Z" fill="{c["book"]}"/>')
        s.add(f'<path d="M{x - 9} {y + 1.5} L{x + 13} {y} V{y + 1.2} L{x - 9} {y + 2.8} Z" fill="{c["pages"]}"/>')
        s.add(f'<path d="M{x - 6} {y - 2.6} L{x + 8} {y - 3.6}" stroke="{c["gilt"]}" stroke-width=".6"/>')
    else:
        # Open to the blessing over the candles.
        s.add(f'<path d="M{x} {y - 1} Q{x - 7} {y - 5} {x - 14} {y - 3} L{x - 13} {y + 2} Q{x - 6} {y} {x} {y + 2.4} Q{x + 6} {y} {x + 13} {y + 2} L{x + 14} {y - 3} Q{x + 7} {y - 5} {x} {y - 1} Z" fill="{c["pages"]}" stroke="{c["book_dark"]}" stroke-width=".6"/>')
        for k in range(3):
            yy = y - 2.4 + k * 1.3
            s.add(f'<path d="M{x - 11} {fmt(yy)} q4 -1 9 .3 M{x + 2} {fmt(yy + .3)} q5 -1.3 9 -.3" stroke="{c["book"]}" stroke-width=".45" opacity=".55" fill="none"/>')
        s.add(f'<path d="M{x - 13} {y + 2} Q{x - 6} {y + .4} {x} {y + 3.2} Q{x + 6} {y + .4} {x + 13} {y + 2} V{y + 3} Q{x + 6} {y + 1.4} {x} {y + 4.2} Q{x - 6} {y + 1.4} {x - 13} {y + 3} Z" fill="{c["book"]}"/>')


def matches(s: Svg, c, x: float):
    y = BASE_Y + 3
    shadow(s, c, x + 1, y + 1.2, 6, 1, .3)
    s.add(f'<path d="M{x - 5} {y - 2.4} L{x + 4} {y - 3} L{x + 6} {y} L{x - 3} {y + .6} Z" fill="{c["match_side"]}"/>')
    s.add(f'<path d="M{x - 3} {y + .6} L{x + 6} {y} V{y + 1.6} L{x - 3} {y + 2.2} Z" fill="{c["match"]}"/>')


def roses(s: Svg, c, x: float, rng: random.Random):
    b = BASE_Y
    shadow(s, c, x, b + 1, 8, 1.6, .3)
    s.lin("vase", [(0, c["vase_shade"]), (.4, c["vase"]), (1, c["vase_shade"])], x2=1, y2=0)
    s.add(f'<path d="M{x - 3.4} {b - 22} Q{x - 3} {b - 18} {x - 6.5} {b - 13} Q{x - 8} {b - 6} {x - 5} {b} H{x + 5} Q{x + 8} {b - 6} {x + 6.5} {b - 13} Q{x + 3} {b - 18} {x + 3.4} {b - 22} Z" fill="{s.ref("vase")}"/>')
    s.add(f'<ellipse cx="{x}" cy="{b - 22}" rx="3.6" ry="1" fill="{c["vase_shade"]}"/>')
    for (lx, ly, a) in ((-9, 30, -40), (8, 28, 35), (-4, 38, -15), (11, 36, 50), (-12, 37, -60)):
        s.add(f'<ellipse cx="{x + lx}" cy="{b - ly}" rx="2" ry="4.4" transform="rotate({a} {x + lx} {b - ly})" fill="{c["leaf"] if a % 2 else c["leaf_dark"]}"/>')
    for (rx, ry, r) in ((-6, 36, 3.6), (5, 40, 3.8), (0, 33, 3.4), (-10, 31, 3), (9, 33, 3.2), (-2, 43, 3.1)):
        px, py = x + rx, b - ry
        s.add(f'<line x1="{x}" y1="{b - 22}" x2="{px}" y2="{py}" stroke="{c["leaf_dark"]}" stroke-width=".7"/>')
        s.add(f'<circle cx="{px}" cy="{py}" r="{r}" fill="{c["rose"]}" stroke="{c["rose_shade"]}" stroke-width=".5"/>')
        s.add(f'<path d="M{fmt(px - r * .5)} {fmt(py)} q{fmt(r * .5)} {fmt(-r * .7)} {fmt(r)} 0 q{fmt(-r * .5)} {fmt(r * .5)} {fmt(-r * .25)} {fmt(r * .4)}" stroke="{c["rose_shade"]}" stroke-width=".55" fill="none"/>')


def plaque(s: Svg, c, cx: float, cy: float):
    w, h = 50, 36
    x, y = cx - w / 2, cy - h / 2
    s.add(f'<rect x="{x + 1.6}" y="{y + 1.8}" width="{w}" height="{h}" rx="1.5" fill="#000" opacity=".1"/>')
    s.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="1.5" fill="{c["plaque_line"]}"/>')
    s.add(f'<rect x="{x + 2.4}" y="{y + 2.4}" width="{w - 4.8}" height="{h - 4.8}" rx="1" fill="{c["plaque"]}"/>')
    s.add(f'<rect x="{x + 4.4}" y="{y + 4.4}" width="{w - 8.8}" height="{h - 8.8}" rx=".8" fill="none" stroke="{c["plaque_line"]}" stroke-width=".5"/>')
    for (word, yy) in (("שבת", cy - 2.2), ("שלום", cy + 10.4)):
        width, d = WORDS[word]
        k = 11.5 / 1000
        s.add(f'<path transform="translate({fmt(cx - width * k / 2)} {fmt(yy)}) scale({fmt(k)})" d="{d}" fill="{c["plaque_ink"]}"/>')


def dusk_and_glow(s: Svg, night: bool):
    if not night:
        # Sunset washes the room on the way to Shabbos; each candle adds its own warmth.
        s.add(f'<rect class="lc-dusk lc-dusk-room" opacity="0" x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="150" fill="#E8894A" style="mix-blend-mode:multiply"/>')
    s.defs.append(f'<radialGradient id="{s.id("pool")}" gradientUnits="userSpaceOnUse" cx="{sum(CANDLES) / 2}" cy="60" r="170" gradientTransform="translate(0 30) scale(1 .5)">'
                  '<stop offset="0" stop-color="#FFD58A" stop-opacity=".38"/><stop offset=".5" stop-color="#FFC56E" stop-opacity=".12"/>'
                  '<stop offset="1" stop-color="#FFC56E" stop-opacity="0"/></radialGradient>')
    for i in range(2):
        cls = "lc-flame lc-pool" + (" lc-burning" if night else "")
        attrs = "" if night else ' opacity="0"'
        s.add(f'<rect class="{cls}" style="--lc-i:{i}"{attrs} x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="150" fill="{s.ref("pool")}"/>')


def vignette(s: Svg, c, strength: float):
    s.defs.append(f'<radialGradient id="{s.id("vig")}" gradientUnits="userSpaceOnUse" cx="380" cy="80" r="470" gradientTransform="translate(0 52) scale(1 .35)">'
                  f'<stop offset=".45" stop-color="{c["shadow"]}" stop-opacity="0"/><stop offset="1" stop-color="{c["shadow"]}" stop-opacity="{fmt(strength)}"/></radialGradient>')
    s.add(f'<rect x="{FAR_L}" y="0" width="{FAR_R - FAR_L}" height="150" fill="{s.ref("vig")}"/>')


def build(mode: str) -> str:
    night = mode == "night"
    c = PALETTES[mode]
    rng = random.Random(11 if night else 5)
    s = Svg("ln" if night else "ld")
    wall(s, c)
    window(s, c, night, rng)
    plaque(s, c, 488, 32)
    sideboard(s, c)
    if night:
        vignette(s, c, .6)
    tray(s, c)
    s.add(f'<g transform="translate(336 {BASE_Y + 3}) scale(1.5) translate(-336 {-(BASE_Y + 3)})">')
    matches(s, c, 336)
    s.add('</g>')
    for i, x in enumerate(CANDLES):
        s.add(f'<g transform="translate({x} {BASE_Y}) scale(1.25) translate({-x} {-BASE_Y})">')
        candlestick(s, c, x, i, night)
        s.add('</g>')
    s.add(f'<g transform="translate(446 {BASE_Y + 4}) scale(1.45) translate(-446 {-(BASE_Y + 4)})">')
    siddur(s, c, 446, night)
    s.add('</g>')
    roses(s, c, 512, rng)
    dusk_and_glow(s, night)
    if not night:
        vignette(s, c, .12)
    return s.render()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for mode in ("day", "night"):
        path = OUT / f"{mode}.svg"
        path.write_text(build(mode))
        print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
