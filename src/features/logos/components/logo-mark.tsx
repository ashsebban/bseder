"use client";
import { useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { BE_SEDER, BIG_BE, CHECKS, PICTURED, SUNSET_BET, TABLETS, TILE, TRIANGLES } from "../content/shapes";
import { CLEAN_UP_MS, DRAWN, starAt, triangleAt } from "../lib/clean-up-story";
import { LOGOS, type LogoId } from "../lib/logo-choice";
import type { LogoPalette } from "../lib/logo-colors";
import { useLogoPalette } from "../lib/use-logo-palette";

type Two = readonly [string, string];
/** Light always comes from above, so every color goes from its lighter shade at the top to its darker one. */
function Shade({ id, colors, from = 0, to = 200 }: { id: string; colors: readonly string[]; from?: number; to?: number }) {
  return <linearGradient id={id} x1="0" y1={from} x2="0" y2={to} gradientUnits="userSpaceOnUse">{colors.map((c, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={c} />)}</linearGradient>;
}
/** The shadow is its own blurred copy, so the logo itself stays sharp when it moves or shrinks. */
const Shadow = ({ d, id, color, opacity, down = 3.4 }: { d: string; id: string; color: string; opacity: number; down?: number }) =>
  <path d={d} fill={color} opacity={opacity} transform={`translate(0 ${down})`} filter={`url(#${id}-blur)`} />;
const wait = (ms: number) => ({ "--wait": `${ms}ms` }) as CSSProperties;
/** Turns and grows around this point, not around its own middle. */
const around = (x: number, y: number) => ({ transformBox: "view-box", transformOrigin: `${x}px ${y}px` }) as CSSProperties;

const CROWN = "M69 66C69 51 63 39 49 29C43 24.5 46 16 53.5 16C67 16.5 78 23 84.5 33C86.5 24 90.5 16 95 10.5C97.5 7 102.5 7 105 10.5C109.5 16 113.5 24 115.5 33C122 23 133 16.5 146.5 16C154 16 157 24.5 151 29C137 39 131 51 131 66Z";
const FRUIT = "M100 50C132 47 162 60 178 86C194 113 190 150 168 177C150 199 126 208 100 208C74 208 50 199 32 177C10 150 6 113 22 86C38 60 68 47 100 50Z";
const INK = "#0E2B1A", SKIN = "#62D36A";
/** Not ripe yet, because the day is not done yet. Flat: one light, one shade, and a crown. He is sure of you, with a little chutzpah. */
function Rimon({ id }: { id: string }) {
  return <>
    <defs><clipPath id={`${id}-fruit`}><path d={FRUIT} /></clipPath><clipPath id={`${id}-crown`}><path d={CROWN} /></clipPath><clipPath id={`${id}-right`}><ellipse cx="127" cy="109" rx="28" ry="33.5" /></clipPath><clipPath id={`${id}-left`}><ellipse cx="77" cy="114" rx="24.5" ry="28.5" /></clipPath></defs>
    {/* He peeks up over the edge, leans left, leans right, and sees you. Blink. He ducks, pops up, and grins. His crown is always a little late. */}
    <g transform="translate(13 5.5) scale(.87)"><g className="logo-peek" style={around(100, 208)}>
      <g className="logo-leaves" style={around(100, 66)}><path d={CROWN} fill="#22843E" /><g clipPath={`url(#${id}-crown)`}><path d={CROWN} transform="translate(-4 -3)" fill="#2C9F4C" /></g></g><path d={FRUIT} fill="#3DB95A" /><g clipPath={`url(#${id}-fruit)`}><path d={FRUIT} transform="translate(-13 -15)" fill={SKIN} /></g>
      <path d="M35 113C39 99 46 89 56 82" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="8" strokeLinecap="round" />
      <ellipse cx="77" cy="114" rx="24" ry="28" fill="#fff" /><g className="logo-pupil"><circle cx="84" cy="117" r="14.5" fill={INK} /><circle cx="89" cy="111" r="4.8" fill="#fff" /></g>
      <g clipPath={`url(#${id}-left)`}><g className="logo-lid"><g transform="rotate(-5 77 114)" fill="#4AC45F"><rect x="40" y="10" width="80" height="91" /><rect x="40" y="98" width="80" height="6.5" fill={INK} /></g></g></g>
      <ellipse cx="127" cy="109" rx="27.5" ry="33" fill="#fff" /><g className="logo-pupil"><circle cx="133" cy="113" r="16.5" fill={INK} /><circle cx="139" cy="106" r="5.5" fill="#fff" /></g>
      <g clipPath={`url(#${id}-right)`}><g className="logo-blink" fill="#4AC45F"><rect x="90" y="-10" width="80" height="80" /><rect x="90" y="66.5" width="80" height="6.5" fill={INK} /></g></g>
      <path className="logo-brow" d="M110 65C119 56.5 135 55.5 146 63" fill="none" stroke={INK} strokeWidth="9.5" strokeLinecap="round" />
      <g className="logo-grin" style={around(114, 158)}><path d="M83 157C102 164 127 160 145 146.5C145.5 168 131 183 111.5 183C95 183 84 172 83 157Z" fill="#B8213F" stroke={INK} strokeWidth="7.5" strokeLinejoin="round" /><path d="M98 179C101 170 120 167 129 175C122 182.5 105 185 98 179Z" fill="#FF8593" /></g>
    </g></g>
  </>;
}
/** Pours out along a line, instead of sliding in from the side. */
const Pour = ({ id, along, at, children }: { id: string; along: string; at: number; children: ReactNode }) => <>
  <mask id={`${id}-pour`} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><path className="logo-pour" style={wait(at)} d={along} pathLength={1} fill="none" stroke="#fff" strokeWidth="112" strokeLinejoin="round" /></mask><g mask={`url(#${id}-pour)`}>{children}</g>
</>;
function BeSeder({ id }: { id: string }) {
  const words = (d: string, gaps: string) => <><path d={d} fill={`url(#${id}-card)`} /><path d={gaps} fill={`url(#${id}-gap)`} /></>;
  return <>
    <defs><Shade id={`${id}-card`} colors={["var(--card-1)", "var(--card-2)"]} /><Shade id={`${id}-gap`} colors={["var(--gap-1)", "var(--gap-2)"]} /><Shade id={`${id}-side`} colors={["var(--side-1)", "var(--side-2)"]} /></defs>
    {/* The name in one line. BE hops like a desk lamp and jumps on top of SEDER, and the side pours out of it, around the corner and down. Now
        it is one bet. An empty to-do bounces in through its open end, lands, and is done: a check, and a crown, because it is also a rimon. */}
    <g className="logo-click" style={{ animationDelay: "1.36s", ...around(100, 100) }}><g className="logo-camera" style={around(0, 0)}>
      <Pour id={id} along="M45 44H106C120 44 125.5 50 125.5 64V140" at={890}><path d={BE_SEDER.side} fill={`url(#${id}-side)`} /></Pour>
      <g className="logo-squash" style={around(100, 179)}>{words(BE_SEDER.bottom, BE_SEDER.bottomGaps)}</g>
      <g className="logo-jump" style={around(51.7, 67.5)}>{words(BE_SEDER.top, BE_SEDER.topGaps)}</g>
      <circle className="logo-todo" cx="61.5" cy="107" r="17.5" fill="var(--tile-2)" fillOpacity=".5" stroke="var(--card-1)" strokeWidth="5.5" />
      <circle className="logo-ripple" cx="61.5" cy="107" r="20" fill="none" stroke="var(--mark)" strokeWidth="4" />
      <g className="logo-done" style={around(61.5, 107)}><g transform="translate(38.08 70.4) scale(1.464)">
        <g className="logo-crown" style={around(16, 14)}><path d={CROWN} transform="translate(16 13.8) scale(.165) translate(-100 -66)" fill="var(--mark)" /></g><circle cx="16" cy="25" r="14" fill="var(--mark)" />
        <path className="logo-tick" style={wait(1430)} pathLength={1} d="M9.6 25.5L14.2 30.1L22.9 20.5" fill="none" stroke="var(--mark-tick)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </g></g>
    </g></g>
  </>;
}
/** Where each letter of the smaller SEDER starts and ends, and which place it lands in before they are sorted: E S D R E. */
const LETTERS = [21, 55.8, 84.7, 119.3, 148.2, 179], MIXED = [1, 0, 2, 4, 3];
const mixedUp = (letter: number) => 21 + LETTERS.slice(1).reduce((sum, end, i) => MIXED[i] < MIXED[letter] ? sum + end - LETTERS[i] : sum, 0) - LETTERS[letter];
function BigBe({ id }: { id: string }) {
  const card = (d: string, gaps: string) => <><path d={d} fill={`url(#${id}-card)`} /><path d={gaps} fill={`url(#${id}-gap)`} /></>;
  return <>
    <defs>
      <Shade id={`${id}-card`} colors={["var(--card-1)", "var(--card-2)"]} /><Shade id={`${id}-gap`} colors={["var(--gap-1)", "var(--gap-2)"]} /><Shade id={`${id}-light`} colors={["var(--light-1)", "var(--light-2)"]} from={98} to={126.4} />
      <radialGradient id={`${id}-glow`}><stop stopColor="var(--light-1)" stopOpacity=".5" /><stop offset="1" stopColor="var(--light-1)" stopOpacity="0" /></radialGradient>
      {/* Until the side comes down out of it, BE has a round corner there too. */}
      <clipPath id={`${id}-be`}><rect x="0" y="-40" width="159" height="131" rx="10" /></clipPath>
    </defs>
    {/* Only BE, as big as it gets. It moves up to make room, and five letters pop up in the wrong order. The first two trade places, then the last
        two, because seder means order. Then BE pours down and holds on to them, and the dot pops in. */}
    <g className="logo-click" style={{ animationDelay: "1.75s", ...around(100, 100) }}>
      <g className="logo-late" style={wait(1640)}><Shadow d={BIG_BE.side + BIG_BE.top + BIG_BE.bottom} id={id} color="var(--shade)" opacity={0.34} /></g>
      <Pour id={id} along="M142 78V140" at={1580}><path d={BIG_BE.side} fill={`url(#${id}-card)`} /></Pour>
      <g className="logo-be" style={around(90, 63)}><g clipPath={`url(#${id}-be)`}>{card(BIG_BE.top, BIG_BE.topGaps)}</g></g>
      <g className="logo-whole">{card(BIG_BE.bottom, BIG_BE.bottomGaps)}</g>
      {LETTERS.slice(1).map((end, i) => <g key={i} className="logo-sort" style={{ "--x": `${mixedUp(i).toFixed(1)}px`, "--over": `${mixedUp(i) > 0 ? -25 : mixedUp(i) < 0 ? 21 : 0}px`, ...wait(i < 2 ? 1010 : 1160) } as CSSProperties}>
        <g className="logo-pop-up" style={{ ...wait(560 + MIXED[i] * 75), ...around((LETTERS[i] + end) / 2, 174) }}>
          <clipPath id={`${id}-letter-${i}`}><rect x={LETTERS[i]} y="120" width={end - LETTERS[i]} height="60" /></clipPath><g clipPath={`url(#${id}-letter-${i})`}>{card(BIG_BE.bottom, BIG_BE.bottomGaps)}</g>
        </g>
      </g>)}
      <circle className="logo-glow" cx="76" cy="112.2" r="29.8" fill={`url(#${id}-glow)`} /><circle className="logo-dot" style={wait(1790)} cx="76" cy="112.2" r="14.2" fill={`url(#${id}-light)`} />
    </g>
  </>;
}
function SixChecks({ id }: { id: string }) {
  const last = 3, order = [4, 5, 0, 1, 2];
  return <>
    <defs><Shade id={`${id}-check`} colors={["var(--check-1)", "var(--check-2)"]} from={15} to={185} /><Shade id={`${id}-green`} colors={["var(--last-1)", "var(--last-2)"]} from={118} to={186} /></defs>
    {/* The five close in around the middle, one after the other, like a shutter. An empty circle is drawn where the last one goes, like a to-do that is waiting. The check
        lands on it like a stamp, the star feels it, and the circle fills and is gone. */}
    <g className="logo-spot" style={around(107, 147)}><circle className="logo-spot-ring" cx="107" cy="147" r="34.5" fill="none" stroke="var(--check-1)" strokeOpacity=".34" strokeWidth="5" pathLength={1} style={{ transform: "rotate(-90deg)" }} /><circle className="logo-spot-fill" cx="107" cy="147" r="37" fill="var(--last-1)" fillOpacity=".44" /></g>
    <g className="logo-thump" style={around(100, 98.5)}>{order.map((n, i) => <g key={n} className="logo-swing" style={{ ...wait([30, 180, 320, 450, 570][i]!), ...around(100, 98.5), "--x": `${Math.round(Math.sin(n * Math.PI / 3) * 112)}px`, "--y": `${Math.round(-Math.cos(n * Math.PI / 3) * 112)}px` } as CSSProperties}><Shadow d={CHECKS[n]} id={id} color="var(--shade)" opacity={0.26} down={2.4} /><path d={CHECKS[n]} fill={`url(#${id}-check)`} /></g>)}
      <g className="logo-stamp" style={wait(1120)}><Shadow d={CHECKS[last]} id={id} color="var(--last-2)" opacity={0.36} down={2.6} /><path d={CHECKS[last]} fill={`url(#${id}-green)`} /></g></g>
  </>;
}
function CleanUp({ id, play }: { id: string; play: boolean }) {
  const star = useRef<SVGGElement>(null);
  // Too much happens at once for a stylesheet, so its story is worked out for every frame ahead of time, and the browser plays that.
  useLayoutEffect(() => {
    if (!play || !star.current) return;
    const times = Array.from({ length: Math.ceil(CLEAN_UP_MS / 16) + 1 }, (_, n) => Math.min(n * 16, CLEAN_UP_MS)), timing = { duration: CLEAN_UP_MS, fill: "both" } as const;
    const started = [star.current.animate(times.map(t => ({ transform: starAt(t), offset: t / CLEAN_UP_MS })), timing)];
    for (const tile of star.current.querySelectorAll<SVGGElement>("[data-triangle]")) {
      const moments = times.map(t => ({ ...triangleAt(Number(tile.dataset.triangle), t), offset: t / CLEAN_UP_MS }));
      started.push(tile.animate(moments.map(({ transform, opacity, offset }) => ({ transform, opacity, offset })), timing), tile.lastElementChild!.animate(moments.map(({ picture, offset }) => ({ transform: picture, offset })), timing));
    }
    return () => started.forEach(a => a.cancel());
  }, [play]);
  return <>
    <defs>{TRIANGLES.map((t, i) => <Shade key={i} id={`${id}-${i}`} colors={[`var(--tri-${Math.min(t.color, 4)}-1)`, `var(--tri-${Math.min(t.color, 4)}-2)`]} from={t.y - 13} to={t.y + 13} />)}</defs>
    <g ref={star} style={{ transform: starAt(CLEAN_UP_MS) }}>{DRAWN.map(i => {
      const t = TRIANGLES[i]!, { transform, picture } = triangleAt(i, CLEAN_UP_MS);
      return <g key={i} data-triangle={i} style={{ transform }}>
        <Shadow d={t.d} id={id} color="var(--shade)" opacity={t.loose ? 0.55 : 0.35} down={t.loose ? 5 : 1.8} /><path d={t.d} fill={`url(#${id}-${i})`} />
        {play && <g style={{ transform: picture, ...around(t.x, t.y) }}><path d={PICTURED[i]} transform={`translate(${t.x} ${t.y}) rotate(${-(t.home?.turn ?? 0)}) scale(.77) translate(-12 -12.5)`} fill="none" stroke="var(--picture)" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" /></g>}
      </g>;
    })}</g>
  </>;
}
const STARS: [number, number, number][] = [[178, 34, 2.2], [186, 66, 1.5], [173, 92, 1.9], [92, 96, 1.7], [26, 104, 2.1], [44, 88, 1.4], [12, 58, 1.6]];
function Sunset({ id }: { id: string }) {
  return <>
    <defs>
      <Shade id={`${id}-far`} colors={["var(--far-1)", "var(--far-2)"]} from={118} to={163} /><Shade id={`${id}-mid`} colors={["var(--mid-1)", "var(--mid-2)"]} from={140} to={185} /><Shade id={`${id}-near`} colors={["var(--near-1)", "var(--near-2)"]} from={158} to={203} /><Shade id={`${id}-sun`} colors={["var(--light-1)", "var(--light-2)"]} from={85} to={116} />
      {/* The same sky, with the night that comes before it on top. It slides up, so the dawn comes from behind the hills. */}
      <linearGradient id={`${id}-dawn`} x1="0" y1="-260" x2="0" y2="178" gradientUnits="userSpaceOnUse">{[[0.3, "--near-1"], [0.43, "--sky-4"], [0.52, "--sky-3"], [0.58, "--sky-2"], [0.644, "--sky-1"], [0.751, "--sky-2"], [0.84, "--sky-3"], [0.911, "--sky-4"]].map(([at, color]) => <stop key={at} offset={at} stopColor={`var(${color})`} />)}</linearGradient>
      <radialGradient id={`${id}-glow`}><stop stopColor="var(--light-2)" stopOpacity=".55" /><stop offset="1" stopColor="var(--light-2)" stopOpacity="0" /></radialGradient><clipPath id={`${id}-in`}><path d={SUNSET_BET} /></clipPath><clipPath id={`${id}-above`}><rect width="200" height="124.2" /></clipPath>
    </defs>
    {/* Night, with stars. The dawn climbs out from behind the hills, the sun comes up red and turns gold, and the hills light up. */}
    <rect className="logo-dark-hills" width="200" height="200" fill="var(--near-2)" />
    <g className="logo-stars" fill="#fff">{STARS.map(([x, y, r], i) => <circle key={i} className="logo-twinkle" style={wait(i * 130)} cx={x} cy={y} r={r} />)}</g>
    <Shadow d={SUNSET_BET} id={id} color="#05021A" opacity={0.5} />
    <g clipPath={`url(#${id}-above)`}><g className="logo-sunrise" style={around(64, 100.5)}><circle cx="64" cy="100.5" r="18.5" fill={`url(#${id}-sun)`} /><circle className="logo-red-sun" cx="64" cy="100.5" r="18.5" fill="var(--sky-3)" /></g></g>
    <g clipPath={`url(#${id}-in)`}>
      <rect className="logo-dawn" x="0" y="-260" width="200" height="460" fill={`url(#${id}-dawn)`} />
      <path d="M0 116C40 118 80 119 108 123.5C140 128.5 162 109 200 112V240H0Z" fill={`url(#${id}-far)`} />
      <path d="M0 154C34 143 66 143 100 151C136 159 160 143 200 136V240H0Z" fill={`url(#${id}-mid)`} />
      <path d="M0 170C44 163 88 174 128 171C158 168 178 160 200 158V240H0Z" fill={`url(#${id}-near)`} />
      <path className="logo-dark-hills" d="M0 116C40 118 80 119 108 123.5C140 128.5 162 109 200 112V240H0Z" fill="var(--near-2)" />
    </g>
    <circle className="logo-glow" cx="64" cy="100.5" r="41" fill={`url(#${id}-glow)`} />
  </>;
}
/** A real B, about as big as the two tablets on their side, and its two holes. */
const B = "M57 31H113A35 35 0 0 1 137.7 90.7C131.5 97 132.5 104 139.5 109.2A35 35 0 0 1 117 171H57A9 9 0 0 1 48 162V40A9 9 0 0 1 57 31Z";
const HOLES = ["M80 57A4 4 0 0 0 76 61V84A4 4 0 0 0 80 88H104.5A15.5 15.5 0 0 0 104.5 57Z", "M80 114A4 4 0 0 0 76 118V141A4 4 0 0 0 80 145H108.5A15.5 15.5 0 0 0 108.5 114Z"];
function Luchos({ id }: { id: string }) {
  return <>
    <defs><Shade id={`${id}-stone`} colors={["var(--stone-1)", "var(--stone-2)"]} from={30} to={172} /><Shade id={`${id}-tick`} colors={["var(--tick-1)", "var(--tick-2)"]} from={82} to={126} /></defs>
    {/* A B, for Beseder. Its holes fill with stone, and it cracks in two along the middle. The halves lift, grow and turn, until they stand as
        two tablets and land. Then the list gets written and checked off: the first to-do
        list there ever was. */}
    <g className="logo-land" style={around(100, 172)}><g className="logo-turn" style={around(100, 101)}>
      {TABLETS.map((d, i) => <g key={i} className="logo-split" style={{ "--x": `${i ? -3.6 : 3.6}px`, "--out": `${i ? 5.5 : -5.5}px` } as CSSProperties}><g className={i ? "logo-nod" : undefined} style={around(138.5, 172)}>
        <Shadow d={d} id={id} color="var(--shade)" opacity={0.42} down={6} /><path d={d} transform="translate(0 4)" fill="var(--stone-3)" /><path d={d} fill={`url(#${id}-stone)`} />
        {i ? <path className="logo-tick" style={wait(2440)} pathLength={1} d="M118.5 107L132.5 121.5L158.5 87" fill="none" stroke={`url(#${id}-tick)`} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
          : [80, 104, 128].map((y, line) => <path key={y} className="logo-tick" style={wait(2060 + line * 110)} pathLength={1} d={`M46.7 ${y}H${line === 2 ? 66.3 : 76.3}`} fill="none" stroke={"var(--line-1)"} strokeWidth="10.4" strokeLinecap="round" />)}
      </g></g>)}
    </g></g>
    <g className="logo-b" style={around(100, 101)}><Shadow d={B} id={id} color="var(--shade)" opacity={0.42} /><path d={B} fill={`url(#${id}-stone)`} />{HOLES.map((d, i) => <path key={i} className="logo-hole" style={wait(440 + i * 30)} d={d} fill={`url(#${id}-tile)`} />)}</g>
  </>;
}

/** These three sit on a tile of their own. */
const TILES: Partial<Record<LogoId, Two>> = { rimon: ["var(--rimon-1)", "var(--rimon-2)"], "six-checks": ["var(--white-tile-1)", "var(--white-tile-2)"], sunset: ["var(--night-1)", "var(--night-2)"] };
const DRAW: Record<LogoId, (props: { id: string; play: boolean }) => ReactNode> = { rimon: Rimon, "be-seder": BeSeder, "six-checks": SixChecks, "clean-up": CleanUp, sunset: Sunset, luchos: Luchos, "big-be": BigBe };
/** One of the logos being tried, in its own colors (logos.css) or the theme's. `play` puts it together piece by piece, once. */
export function LogoMark(props: { logo: LogoId; play?: boolean; className?: string }) {
  return <LogoDrawing {...props} palette={useLogoPalette()} />;
}
export function LogoDrawing({ logo, play = false, className, palette }: { logo: LogoId; play?: boolean; className?: string; palette?: LogoPalette }) {
  const id = `logo${useId().replace(/\W/g, "")}`, Drawing = DRAW[logo];
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={`Beseder logo: ${LOGOS.find(l => l.id === logo)!.name}`} data-logo={logo} data-play={play || undefined} className={className} style={palette as CSSProperties | undefined}>
      <defs>
        <Shade id={`${id}-tile`} colors={TILES[logo] ?? ["var(--tile-1)", "var(--tile-2)"]} /><clipPath id={`${id}-shape`}><path d={TILE} /></clipPath>
        <filter id={`${id}-blur`} x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="3.6" /></filter>
      </defs>
      <g clipPath={`url(#${id}-shape)`}><rect width="200" height="200" fill={`url(#${id}-tile)`} /><Drawing id={id} play={play} /><path d={TILE} fill="none" stroke="var(--edge)" strokeWidth="1.8" /></g>
    </svg>
  );
}
