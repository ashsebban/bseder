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
function Rimon({ id }: { id: string }) {
  const ink = "#3A0618", eye = (x: number) => <><ellipse cx={x} cy="116" rx="10" ry="14.5" fill={ink} /><circle cx={x + 4} cy="110" r="3.8" fill="#fff" /></>;
  return <>
    <defs>
      <Shade id={`${id}-skin`} colors={["#FF5C66", "#D81E4A", "#9E0F3B"]} from={50} to={205} /><Shade id={`${id}-crown`} colors={["#D92B4E", "#8E0C33"]} from={8} to={62} />
      <radialGradient id={`${id}-shine`} cx=".28" cy=".16" r=".62"><stop stopColor="#fff" stopOpacity=".34" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    </defs>
    {/* It lands in sunglasses. They slide off, it looks over at you, and winks. */}
    <g transform="translate(14 7.6) scale(.86)"><g className="logo-bounce" style={around(100, 200)}><g className="logo-tilt" style={around(100, 195)}>
      <Shadow d={CROWN + FRUIT} id={id} color="var(--shade)" opacity={0.4} />
      <path className="logo-wiggle" style={around(100, 62)} d={CROWN} fill={`url(#${id}-crown)`} /><path d={FRUIT} fill={`url(#${id}-skin)`} /><path d={FRUIT} fill={`url(#${id}-shine)`} />
      <path d="M36 112C41 95 52 82 68 75" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="7.5" strokeLinecap="round" />
      <g className="logo-look">
        {eye(80)}<g className="logo-open-eye">{eye(134)}</g>
        <path className="logo-wink" d="M119 120C125 109 142 109 148 120" fill="none" stroke={ink} strokeWidth="9.5" strokeLinecap="round" />
        <path d="M93 149C103 160 124 158 135 141" fill="none" stroke={ink} strokeWidth="9.5" strokeLinecap="round" />
      </g>
      <g className="logo-sunglasses" fill={ink}>
        <path d="M50 102H101C101 122 92 135 75.5 135S50 122 50 102ZM107 102H158C158 122 149 135 132.5 135S107 122 107 102Z" /><rect x="42" y="95" width="124" height="11" rx="5.5" />
        <path d="M61 111H72L64 124ZM118 111H129L121 124Z" fill="#fff" opacity=".45" />
      </g>
    </g></g></g>
  </>;
}
const BeSeder = ({ id }: { id: string }) => <Pieces id={id} shape={BE_SEDER} light={{ x: 69.5, y: 100, r: 13.6 }} jump={{ feet: [51.7, 73.7], left: -64.4, down: 105.3, small: 1, land: 50.6, top: 12, camera: "translate(52.5px, -6.9px) scale(.7)", middle: -25 }} />;
const BigBe = ({ id }: { id: string }) => <Pieces id={id} shape={BIG_BE} light={{ x: 77, y: 115, r: 9.6 }} jump={{ feet: [90, 100], left: -113, down: 74, small: 0.6, land: 28, top: 2, camera: "translate(63.2px, 2.7px) scale(.64)", middle: -14 }} whole />;
/** From one line, BESEDER, to BE on top. `feet`: the middle of the bottom of BE. `left` and `down`: from its place to its place in the line,
 *  where it is `small`. `top`: the highest point of the jump. `land`: how far down it lands on SEDER. `camera` shows the line, and `middle` shows BE standing on SEDER. */
type Jump = { feet: [number, number]; left: number; down: number; small: number; land: number; top: number; camera: string; middle: number };
/** BE, SEDER, and the side that makes them a bet. `whole`: the side is the same white as the words. */
function Pieces({ id, shape, light, jump, whole }: { id: string; shape: typeof BE_SEDER; light: { x: number; y: number; r: number }; jump: Jump; whole?: boolean }) {
  const c = (name: string): Two => [`var(--${name}-1)`, `var(--${name}-2)`];
  const all = shape.side + shape.top + shape.bottom;
  const card = (d: string, gaps: string) => <>
    {!whole && <g clipPath={`url(#${id}-side-only)`}><Shadow d={d} id={id} color="var(--shade)" opacity={0.42} down={1.4} /></g>}
    <path d={d} fill={`url(#${id}-card)`} /><path d={gaps} fill={`url(#${id}-gap)`} />
  </>;
  return <>
    <defs>
      <Shade id={`${id}-card`} colors={c("card")} /><Shade id={`${id}-gap`} colors={c("gap")} /><Shade id={`${id}-side`} colors={c(whole ? "card" : "side")} /><Shade id={`${id}-light`} colors={c("light")} from={light.y - light.r} to={light.y + light.r} />
      <radialGradient id={`${id}-glow`}><stop stopColor="var(--light-1)" stopOpacity=".5" /><stop offset="1" stopColor="var(--light-1)" stopOpacity="0" /></radialGradient>
      <clipPath id={`${id}-side-only`}><path d={shape.side} /></clipPath>
    </defs>
    {/* The name in one line. Then BE hops like a desk lamp, jumps on top of SEDER, bounces up, and the side slides in under it. The light goes on. */}
    <g className="logo-camera" style={{ "--line": jump.camera, "--middle": `${jump.middle}px`, ...around(0, 0) } as CSSProperties}><g className="logo-nudge">
      <g className="logo-late" style={wait(1700)}><Shadow d={all} id={id} color="var(--shade)" opacity={0.34} /></g>
      <g className="logo-from-right" style={wait(1330)}><path d={shape.side} fill={`url(#${id}-side)`} /></g>
      <g className="logo-jump" style={{ "--left": `${jump.left}px`, "--down": `${jump.down}px`, "--small": jump.small, "--land": `${jump.land}px`, "--top": `${jump.top}px`, ...around(...jump.feet) } as CSSProperties}>{card(shape.top, shape.topGaps)}</g>
      <g className="logo-squash" style={around(100, 179)}>{card(shape.bottom, shape.bottomGaps)}</g>
      <g className="logo-light" style={wait(1800)}><circle className="logo-glow" cx={light.x} cy={light.y} r={light.r * 2.1} fill={`url(#${id}-glow)`} /><circle cx={light.x} cy={light.y} r={light.r} fill={`url(#${id}-light)`} /></g>
    </g></g>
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
function CleanUp({ id }: { id: string }) {
  return <>
    <defs>{TRIANGLES.map((t, i) => <Shade key={i} id={`${id}-${i}`} colors={[`var(--tri-${Math.min(t.color, 4)}-1)`, `var(--tri-${Math.min(t.color, 4)}-2)`]} from={t.y - 13} to={t.y + 13} />)}</defs>
    {/* A mess, put in order piece by piece. For a moment the star is perfect. Then three pop out again, because there is always something. */}
    <g className="logo-perfect" style={around(100, 100)}>{TRIANGLES.map((t, i) => {
      const mess = { "--x": `${Math.round((t.x - 100) * 1.1 + ((i * 37) % 40) - 20)}px`, "--y": `${Math.round((t.y - 100) * 1.1 + ((i * 53) % 44) - 22)}px`, "--turn": `${((i * 83) % 260) - 130}deg`, ...wait(60 + i * 50), ...around(t.x, t.y) } as CSSProperties;
      const home = t.home && { "--x": `${t.home.x}px`, "--y": `${t.home.y}px`, "--turn": `${t.home.turn}deg`, ...wait(1900 + [1, 4, 3].indexOf(i) * 90), ...around(t.x, t.y) } as CSSProperties;
      return <g key={i} className={home && "logo-break"} style={home}><g className="logo-tidy" style={mess}>
        <g className={home && "logo-late"} style={home && wait(1950)}><Shadow d={t.d} id={id} color="var(--shade)" opacity={t.loose ? 0.55 : 0.35} down={t.loose ? 6 : 1.8} /></g>
        <path d={t.d} fill={`url(#${id}-${i})`} />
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
/** A real B, about as big as the two tablets on their side. */
const B = "M57 31H113A35 35 0 0 1 137.7 90.7C131.5 97 132.5 104 139.5 109.2A35 35 0 0 1 117 171H57A9 9 0 0 1 48 162V40A9 9 0 0 1 57 31ZM80 57A4 4 0 0 0 76 61V84A4 4 0 0 0 80 88H104.5A15.5 15.5 0 0 0 104.5 57ZM80 114A4 4 0 0 0 76 118V141A4 4 0 0 0 80 145H108.5A15.5 15.5 0 0 0 108.5 114Z";
function Luchos({ id }: { id: string }) {
  return <>
    <defs><Shade id={`${id}-stone`} colors={["var(--stone-1)", "var(--stone-2)"]} from={30} to={172} /><Shade id={`${id}-line`} colors={["var(--line-1)", "var(--line-2)"]} from={76} to={132} /><Shade id={`${id}-tick`} colors={["var(--tick-1)", "var(--tick-2)"]} from={82} to={126} /></defs>
    {/* A B, for Beseder. It tips over, and halfway round it is two tablets. The list gets written and checked off. */}
    <g className="logo-b" style={around(100, 101)}><Shadow d={B} id={id} color="var(--shade)" opacity={0.42} /><path d={B} fill={`url(#${id}-stone)`} /></g>
    <g className="logo-stand" style={around(100, 101)}>
      {TABLETS.map((d, i) => <g key={i}><Shadow d={d} id={id} color="var(--shade)" opacity={0.42} /><path d={d} fill={`url(#${id}-stone)`} /></g>)}
      {[80, 104, 128].map((y, i) => <rect key={y} className="logo-write" style={wait(1680 + i * 130)} x="41.5" y={y - 4.6} width={i === 2 ? 30 : 40} height="9.2" rx="4.6" fill={`url(#${id}-line)`} />)}
      <path className="logo-tick" style={wait(2100)} pathLength={1} d="M118.5 107L132.5 121.5L158.5 87" fill="none" stroke={`url(#${id}-tick)`} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
    </g>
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
      <g clipPath={`url(#${id}-shape)`}><rect width="200" height="200" fill={`url(#${id}-tile)`} /><Drawing id={id} /></g>
    </svg>
  );
}
