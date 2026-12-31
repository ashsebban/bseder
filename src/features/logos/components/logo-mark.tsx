"use client";
import { useId, type CSSProperties, type ReactNode } from "react";
import { BE_SEDER, BIG_BE, CHECKS, SUNSET_BET, TABLETS, TILE, TRIANGLES } from "../content/shapes";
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

const CROWN = "M71 63C73 47 67 33 57 23C55 20 57.5 17.5 60.5 18C72 20 81 26 87.5 35C89 26 92.5 17 97.5 9.5C98.7 7.7 101.3 7.7 102.5 9.5C107.5 17 111 26 112.5 35C119 26 128 20 139.5 18C142.5 17.5 145 20 143 23C133 33 127 47 129 63Z";
const FRUIT = "M100 50C132 47 162 60 178 86C194 113 190 150 168 177C150 199 126 208 100 208C74 208 50 199 32 177C10 150 6 113 22 86C38 60 68 47 100 50Z";
/** A big eye that can look around. `lid`: how far its lid hangs down. */
function Eye({ id, x, y, wide, high, pupil, lid = 0 }: { id: string; x: number; y: number; wide: number; high: number; pupil: number; lid?: number }) {
  return <g className="logo-blink">
    <clipPath id={id}><ellipse cx={x} cy={y} rx={wide} ry={high} /></clipPath><ellipse cx={x} cy={y} rx={wide} ry={high} fill="#fff" />
    <g clipPath={`url(#${id})`}>
      <g className="logo-pupil"><circle cx={x + 6} cy={y + 3} r={pupil} fill={INK} /><circle cx={x + 6 + pupil * 0.38} cy={y + 3 - pupil * 0.42} r={pupil * 0.32} fill="#fff" /></g>
      {lid > 0 && <g className="logo-lid"><g transform={`rotate(5 ${x} ${y})`}><rect x={x - 45} y={y - high - 30} width="90" height={30 + lid} fill="#4FAE4E" /><rect x={x - 45} y={y - high + lid - 5} width="90" height="5.5" fill={INK} /></g></g>}
    </g>
  </g>;
}
const INK = "#0D2C1B";
/** Not ripe yet, because the day is not done yet. Only the crown has started to turn. */
function Rimon({ id }: { id: string }) {
  return <>
    <defs>
      <Shade id={`${id}-skin`} colors={["#C3EC78", "#66C455", "#23904A"]} from={50} to={205} /><Shade id={`${id}-crown`} colors={["#FF8A80", "#E2435F"]} from={8} to={62} />
      <radialGradient id={`${id}-shine`} cx=".28" cy=".16" r=".62"><stop stopColor="#fff" stopOpacity=".34" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    </defs>
    {/* It peeks up over the edge, looks left, looks right, and sees you. Blink. It ducks, pops up, and plays it cool. */}
    <g transform="translate(14 7.6) scale(.86)"><g className="logo-peek" style={around(100, 208)}>
      <Shadow d={CROWN + FRUIT} id={id} color="var(--shade)" opacity={0.4} />
      <path className="logo-wiggle" style={around(100, 62)} d={CROWN} fill={`url(#${id}-crown)`} /><path d={FRUIT} fill={`url(#${id}-skin)`} /><path d={FRUIT} fill={`url(#${id}-shine)`} />
      <path d="M36 112C41 95 52 82 68 75" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="7.5" strokeLinecap="round" />
      <Eye id={`${id}-left`} x={73} y={113} wide={22.5} high={26.5} pupil={13.5} lid={18} /><Eye id={`${id}-right`} x={125} y={109} wide={25.5} high={31} pupil={15} />
      <g fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round"><path className="logo-brow" d="M104 69C113 59 133 57 145 66" /><path className="logo-smirk" style={around(112, 160)} d="M84 160C98 172 126 168 140 150" /></g>
    </g></g>
  </>;
}
/** BE, SEDER, and the side that makes them a bet. `light` is the dot inside it. `whole`: the side is the same white as the words. */
const pieces = (id: string, shape: typeof BE_SEDER, light: { x: number; y: number; r: number }, whole: boolean) => {
  const c = (name: string): Two => [`var(--${name}-1)`, `var(--${name}-2)`];
  return {
    defs: <defs>
      <Shade id={`${id}-card`} colors={c("card")} /><Shade id={`${id}-gap`} colors={c("gap")} /><Shade id={`${id}-side`} colors={c(whole ? "card" : "side")} /><Shade id={`${id}-light`} colors={c("light")} from={light.y - light.r} to={light.y + light.r} />
      <radialGradient id={`${id}-glow`}><stop stopColor="var(--light-1)" stopOpacity=".5" /><stop offset="1" stopColor="var(--light-1)" stopOpacity="0" /></radialGradient>
      <clipPath id={`${id}-side-only`}><path d={shape.side} /></clipPath>
    </defs>,
    shadow: <Shadow d={shape.side + shape.top + shape.bottom} id={id} color="var(--shade)" opacity={0.34} />,
    side: <path d={shape.side} fill={`url(#${id}-side)`} />,
    card: (d: string, gaps: string) => <>
      {!whole && <g clipPath={`url(#${id}-side-only)`}><Shadow d={d} id={id} color="var(--shade)" opacity={0.42} down={1.4} /></g>}
      <path d={d} fill={`url(#${id}-card)`} /><path d={gaps} fill={`url(#${id}-gap)`} />
    </>,
    glow: <circle className="logo-glow" cx={light.x} cy={light.y} r={light.r * 2.1} fill={`url(#${id}-glow)`} />,
    dot: <circle cx={light.x} cy={light.y} r={light.r} fill={`url(#${id}-light)`} />,
  };
};
function BeSeder({ id }: { id: string }) {
  const { defs, shadow, side, card, glow, dot } = pieces(id, BE_SEDER, { x: 69.5, y: 100, r: 13.6 }, false);
  return <>
    {defs}
    {/* The name in one line. BE hops like a desk lamp, jumps on top of SEDER and bounces up, and the side slides in under it. Then a ball
        bounces in through the open end of the bet, settles in the middle, and lights up. */}
    <g className="logo-camera" style={around(0, 0)}><g className="logo-nudge">
      <g className="logo-late" style={wait(1700)}>{shadow}</g>
      <g className="logo-from-right" style={wait(1330)}>{side}</g>
      <g className="logo-ball">{glow}{dot}<circle className="logo-ball-off" cx="69.5" cy="100" r="13.7" fill="var(--card-2)" /></g>
      <g className="logo-jump" style={around(51.7, 73.7)}>{card(BE_SEDER.top, BE_SEDER.topGaps)}</g>
      <g className="logo-squash" style={around(100, 179)}>{card(BE_SEDER.bottom, BE_SEDER.bottomGaps)}</g>
    </g></g>
  </>;
}
/** Where each letter of the smaller SEDER starts and ends, and which place it lands in before they are sorted: E S D R E. */
const LETTERS = [21, 55.8, 84.7, 119.3, 148.2, 179], MIXED = [1, 0, 2, 4, 3];
const mixedUp = (letter: number) => 21 + LETTERS.slice(1).reduce((sum, end, i) => MIXED[i] < MIXED[letter] ? sum + end - LETTERS[i] : sum, 0) - LETTERS[letter];
function BigBe({ id }: { id: string }) {
  const { defs, shadow, side, card, glow, dot } = pieces(id, BIG_BE, { x: 77, y: 115, r: 9.6 }, true);
  return <>
    {defs}
    {/* Only BE, as big as it gets. It moves up to make room, and five letters pop up in the wrong order. The first two trade places, then the last
        two, because seder means order. Then BE reaches down and holds on to them, and the dot pops in. */}
    <g className="logo-click" style={around(100, 100)}>
      <g className="logo-late" style={wait(2050)}>{shadow}</g>
      <g className="logo-reach" style={{ ...wait(1960), ...around(146, 99) }}>{side}</g>
      <g className="logo-be" style={around(90, 63)}>{card(BIG_BE.top, BIG_BE.topGaps)}</g>
      <g className="logo-whole">{card(BIG_BE.bottom, BIG_BE.bottomGaps)}</g>
      {LETTERS.slice(1).map((end, i) => <g key={i} className="logo-sort" style={{ "--x": `${mixedUp(i).toFixed(1)}px`, "--over": `${mixedUp(i) > 0 ? -25 : mixedUp(i) < 0 ? 21 : 0}px`, ...wait(i < 2 ? 1180 : 1500) } as CSSProperties}>
        <g className="logo-pop-up" style={{ ...wait(560 + MIXED[i] * 75), ...around((LETTERS[i] + end) / 2, 174) }}>
          <clipPath id={`${id}-letter-${i}`}><rect x={LETTERS[i]} y="120" width={end - LETTERS[i]} height="60" /></clipPath><g clipPath={`url(#${id}-letter-${i})`}>{card(BIG_BE.bottom, BIG_BE.bottomGaps)}</g>
        </g>
      </g>)}
      {glow}<g className="logo-dot" style={wait(2230)}>{dot}</g>
    </g>
  </>;
}
function SixChecks({ id }: { id: string }) {
  const last = 3, order = [0, 1, 2, 4, 5];
  return <>
    <defs><Shade id={`${id}-check`} colors={["var(--check-1)", "var(--check-2)"]} from={15} to={185} /><Shade id={`${id}-green`} colors={["var(--last-1)", "var(--last-2)"]} from={118} to={186} /></defs>
    {/* The five swing into place around the middle. The last one lands like a stamp, and the star feels it. */}
    <g className="logo-thump" style={around(100, 98.5)}>{order.map((n, i) => <g key={n} className="logo-swing" style={{ ...wait(80 + i * 150), ...around(100, 98.5) }}><Shadow d={CHECKS[n]} id={id} color="var(--shade)" opacity={0.26} down={2.4} /><path d={CHECKS[n]} fill={`url(#${id}-check)`} /></g>)}</g>
    <circle className="logo-ring" cx="105" cy="146" r="34" fill="none" stroke="var(--last-1)" strokeWidth="5" />
    <g className="logo-stamp" style={wait(1150)}><Shadow d={CHECKS[last]} id={id} color="var(--last-2)" opacity={0.5} down={3} /><path d={CHECKS[last]} fill={`url(#${id}-green)`} /></g>
  </>;
}
/** Where each triangle lies in the mess it starts from. */
const MESS = [[44, 148], [96, 34], [38, 38], [160, 92], [150, 30], [172, 142], [36, 96], [92, 166], [128, 128], [140, 172], [66, 70], [110, 82]];
function CleanUp({ id }: { id: string }) {
  return <>
    <defs>{TRIANGLES.map((t, i) => <Shade key={i} id={`${id}-${i}`} colors={[`var(--tri-${Math.min(t.color, 4)}-1)`, `var(--tri-${Math.min(t.color, 4)}-2)`]} from={t.y - 13} to={t.y + 13} />)}</defs>
    {/* It starts broken. Piece by piece it gets better, until it is this close, and that is the logo. Then the last three go in and the whole
        star beats once, so you see what it is. The beat lets those three back out. What already works never breaks. */}
    <circle className="logo-ring" cx="100" cy="100" r="46" fill="none" stroke="#fff" strokeWidth="5" />
    <g className="logo-beat" style={around(100, 100)}>{TRIANGLES.map((t, i) => {
      const mess = { "--x": `${Math.round(MESS[i][0] - t.x)}px`, "--y": `${Math.round(MESS[i][1] - t.y)}px`, "--turn": `${((i * 83) % 260) - 130}deg`, ...wait(330 + i * 58), ...around(t.x, t.y) } as CSSProperties;
      const home = t.home && { "--x": `${t.home.x}px`, "--y": `${t.home.y}px`, "--turn": `${t.home.turn}deg`, ...around(t.x, t.y) } as CSSProperties;
      return <g key={i} className={home && "logo-solve"} style={home}><g className="logo-tidy" style={mess}>
        <Shadow d={t.d} id={id} color="var(--shade)" opacity={t.loose ? 0.55 : 0.35} down={t.loose ? 6 : 1.8} /><path d={t.d} fill={`url(#${id}-${i})`} />
      </g></g>;
    })}</g>
    <rect className="logo-gleam" x="-70" y="-40" width="46" height="280" fill="#fff" opacity="0" transform="rotate(20 100 100)" />
  </>;
}
const STARS: [number, number, number][] = [[178, 34, 2.2], [186, 66, 1.5], [173, 92, 1.9], [92, 96, 1.7], [26, 104, 2.1], [44, 88, 1.4], [12, 58, 1.6]];
function Sunset({ id }: { id: string }) {
  return <>
    <defs>
      <Shade id={`${id}-far`} colors={["var(--far-1)", "var(--far-2)"]} from={118} to={163} /><Shade id={`${id}-mid`} colors={["var(--mid-1)", "var(--mid-2)"]} from={140} to={185} /><Shade id={`${id}-near`} colors={["var(--near-1)", "var(--near-2)"]} from={158} to={203} /><Shade id={`${id}-sun`} colors={["var(--light-1)", "var(--light-2)"]} from={85} to={116} />
      {/* The same sky, with the night that comes before it on top. It slides up, so the dawn comes from behind the hills. */}
      <linearGradient id={`${id}-dawn`} x1="0" y1="-260" x2="0" y2="178" gradientUnits="userSpaceOnUse">{[[0.3, "--near-1"], [0.43, "--sky-4"], [0.52, "--sky-3"], [0.58, "--sky-2"], [0.644, "--sky-1"], [0.751, "--sky-2"], [0.84, "--sky-3"], [0.911, "--sky-4"]].map(([at, color]) => <stop key={at} offset={at} stopColor={`var(${color})`} />)}</linearGradient>
      <radialGradient id={`${id}-glow`}><stop stopColor="var(--light-2)" stopOpacity=".55" /><stop offset="1" stopColor="var(--light-2)" stopOpacity="0" /></radialGradient><clipPath id={`${id}-in`}><path d={SUNSET_BET} /></clipPath>
    </defs>
    {/* Night, with stars. The dawn climbs out from behind the hills, the sun comes up red and turns gold, and the hills light up. */}
    <rect className="logo-dark-hills" width="200" height="200" fill="var(--near-2)" />
    <g className="logo-stars" fill="#fff">{STARS.map(([x, y, r], i) => <circle key={i} className="logo-twinkle" style={wait(i * 130)} cx={x} cy={y} r={r} />)}</g>
    <Shadow d={SUNSET_BET} id={id} color="#05021A" opacity={0.5} />
    <g className="logo-rays" stroke="var(--light-1)" strokeWidth="3.4" strokeLinecap="round" style={around(64, 100.5)}>{Array.from({ length: 12 }, (_, i) => <path key={i} d="M64 79V71" transform={`rotate(${i * 30} 64 100.5)`} />)}</g>
    <g className="logo-sunrise" style={around(64, 100.5)}><circle cx="64" cy="100.5" r="15.5" fill={`url(#${id}-sun)`} /><circle className="logo-red-sun" cx="64" cy="100.5" r="15.5" fill="var(--sky-3)" /></g>
    <g clipPath={`url(#${id}-in)`}>
      <rect className="logo-dawn" x="0" y="-260" width="200" height="460" fill={`url(#${id}-dawn)`} />
      <path d="M0 134C36 122 78 124 112 126C142 127 160 108 200 112V240H0Z" fill={`url(#${id}-far)`} />
      <path d="M0 154C34 143 66 143 100 151C136 159 160 143 200 136V240H0Z" fill={`url(#${id}-mid)`} />
      <path d="M0 170C44 163 88 174 128 171C158 168 178 160 200 158V240H0Z" fill={`url(#${id}-near)`} />
      <path className="logo-dark-hills" d="M0 134C36 122 78 124 112 126C142 127 160 108 200 112V240H0Z" fill="var(--near-2)" />
    </g>
    <circle className="logo-glow" cx="64" cy="100.5" r="34" fill={`url(#${id}-glow)`} />
  </>;
}
/** A real B, about as big as the two tablets on their side, and its two holes. */
const B = "M57 31H113A35 35 0 0 1 137.7 90.7C131.5 97 132.5 104 139.5 109.2A35 35 0 0 1 117 171H57A9 9 0 0 1 48 162V40A9 9 0 0 1 57 31Z";
const HOLES = ["M80 57A4 4 0 0 0 76 61V84A4 4 0 0 0 80 88H104.5A15.5 15.5 0 0 0 104.5 57Z", "M80 114A4 4 0 0 0 76 118V141A4 4 0 0 0 80 145H108.5A15.5 15.5 0 0 0 108.5 114Z"];
function Luchos({ id }: { id: string }) {
  return <>
    <defs><Shade id={`${id}-stone`} colors={["var(--stone-1)", "var(--stone-2)"]} from={30} to={172} /><Shade id={`${id}-line`} colors={["var(--line-1)", "var(--line-2)"]} from={76} to={132} /><Shade id={`${id}-tick`} colors={["var(--tick-1)", "var(--tick-2)"]} from={82} to={126} /></defs>
    {/* A B, for Beseder. Its holes fill with stone, and it cracks in two along the middle. The halves lift, grow and turn, slowly, until they
        stand as two tablets and land. Then the list gets written and checked off. */}
    <circle className="logo-ring" cx="100" cy="104" r="62" fill="none" stroke="var(--stone-1)" strokeWidth="4" />
    <g className="logo-land" style={around(100, 172)}><g className="logo-turn" style={around(100, 101)}>
      {TABLETS.map((d, i) => <g key={i} className="logo-split" style={{ "--x": `${i ? -3.6 : 3.6}px`, "--out": `${i ? 5.5 : -5.5}px` } as CSSProperties}><Shadow d={d} id={id} color="var(--shade)" opacity={0.42} /><path d={d} fill={`url(#${id}-stone)`} /></g>)}
      {[80, 104, 128].map((y, i) => <rect key={y} className="logo-write" style={wait(2430 + i * 130)} x="41.5" y={y - 4.6} width={i === 2 ? 30 : 40} height="9.2" rx="4.6" fill={`url(#${id}-line)`} />)}
      <path className="logo-tick" style={wait(2860)} pathLength={1} d="M118.5 107L132.5 121.5L158.5 87" fill="none" stroke={`url(#${id}-tick)`} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
    </g></g>
    <g className="logo-b" style={around(100, 101)}><Shadow d={B} id={id} color="var(--shade)" opacity={0.42} /><path d={B} fill={`url(#${id}-stone)`} />{HOLES.map((d, i) => <path key={i} className="logo-hole" style={wait(500 + i * 90)} d={d} fill={`url(#${id}-tile)`} />)}</g>
  </>;
}

/** These three sit on a tile of their own. */
const TILES: Partial<Record<LogoId, Two>> = { rimon: ["var(--rimon-1)", "var(--rimon-2)"], "six-checks": ["var(--white-tile-1)", "var(--white-tile-2)"], sunset: ["var(--night-1)", "var(--night-2)"] };
const DRAW: Record<LogoId, (props: { id: string }) => ReactNode> = { rimon: Rimon, "be-seder": BeSeder, "six-checks": SixChecks, "clean-up": CleanUp, sunset: Sunset, luchos: Luchos, "big-be": BigBe };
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
      <g clipPath={`url(#${id}-shape)`}><rect width="200" height="200" fill={`url(#${id}-tile)`} /><Drawing id={id} /><path d={TILE} fill="none" stroke="var(--edge)" strokeWidth="4" /></g>
    </svg>
  );
}
