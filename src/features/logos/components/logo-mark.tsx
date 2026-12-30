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

const CROWN = "M68 66C69 48 62 34 53 25C51 22 53 19 56.5 19.5C69 21 79 27 86 36C88 27 92 18 97 11C98.5 9 101.5 9 103 11C108 18 112 27 114 36C121 27 131 21 143.5 19.5C147 19 149 22 147 25C138 34 131 48 132 66Z";
const FRUIT = "M100 50C126 50 152 58 169 78C184 96 190 116 188 138C185 176 150 212 100 212C50 212 15 176 12 138C10 116 16 96 31 78C48 58 74 50 100 50Z";
function Rimon({ id }: { id: string }) {
  const ink = "#4A0A20";
  return <>
    <defs>
      <Shade id={`${id}-skin`} colors={["#FF6A6E", "#E62F50", "#C5123F"]} from={50} /><Shade id={`${id}-crown`} colors={["#E63A55", "#A30E36"]} from={8} to={60} />
      <radialGradient id={`${id}-shine`} cx=".32" cy=".2" r=".7"><stop stopColor="#fff" stopOpacity=".28" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    </defs>
    {/* It drops in and squashes, looks around, and winks. */}
    <g transform="translate(100 106) scale(.95) translate(-100 -104)"><g className="logo-bounce" style={around(100, 196)}><g className="logo-tilt" style={around(100, 190)}>
      <Shadow d={CROWN + FRUIT} id={id} color="var(--shade)" opacity={0.4} />
      <path className="logo-wiggle" style={around(100, 62)} d={CROWN} fill={`url(#${id}-crown)`} /><path d={FRUIT} fill={`url(#${id}-skin)`} /><path d={FRUIT} fill={`url(#${id}-shine)`} />
      <path d="M33 112C36 94 47 80 63 73" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="8.5" strokeLinecap="round" />
      <circle cx="69" cy="106" r="21" fill="#fff" /><g className="logo-look"><circle cx="73" cy="107" r="12.8" fill={ink} /><circle cx="77.5" cy="102" r="4.4" fill="#fff" /></g>
      <g className="logo-open-eye"><circle cx="131" cy="106" r="21" fill="#fff" /><g className="logo-look"><circle cx="133" cy="107" r="12.8" fill={ink} /><circle cx="137.5" cy="102" r="4.4" fill="#fff" /></g></g>
      <path className="logo-wink" d="M113 111C119 98 141 98 147 111" fill="none" stroke={ink} strokeWidth="8.8" strokeLinecap="round" />
      <path d="M64 142C78 163 122 163 136 142" fill="none" stroke={ink} strokeWidth="8.8" strokeLinecap="round" />
    </g></g></g>
  </>;
}
const BeSeder = ({ id }: { id: string }) => <Pieces id={id} shape={BE_SEDER} light={{ x: 69.5, y: 100, r: 13.6 }} lift={45} />;
const BigBe = ({ id }: { id: string }) => <Pieces id={id} shape={BIG_BE} light={{ x: 77, y: 115, r: 9.6 }} lift={24} whole />;
/** BE, SEDER, and the side that makes them a bet. `whole`: the side is the same white as the words. */
function Pieces({ id, shape, light, lift, whole }: { id: string; shape: typeof BE_SEDER; light: { x: number; y: number; r: number }; lift: number; whole?: boolean }) {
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
    {/* First only the name, one word on the other. Then BE makes room, the side comes in, and the light goes on. `lift`: how far BE goes up. */}
    <g className="logo-settle" style={{ "--far": `${-lift / 2}px` } as CSSProperties}><g className="logo-nudge">
      <g className="logo-late" style={wait(1330)}><Shadow d={all} id={id} color="var(--shade)" opacity={0.34} /></g>
      <g className="logo-from-right" style={wait(1000)}><path d={shape.side} fill={`url(#${id}-side)`} /></g>
      <g className="logo-lift" style={{ "--far": `${lift}px` } as CSSProperties}><g className="logo-from-left" style={wait(60)}>{card(shape.top, shape.topGaps)}</g></g>
      <g className="logo-from-far-right" style={wait(260)}>{card(shape.bottom, shape.bottomGaps)}</g>
      <g className="logo-light" style={wait(1480)}><circle className="logo-glow" cx={light.x} cy={light.y} r={light.r * 2.1} fill={`url(#${id}-glow)`} /><circle cx={light.x} cy={light.y} r={light.r} fill={`url(#${id}-light)`} /></g>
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
function Sunset({ id }: { id: string }) {
  return <>
    <defs>
      <linearGradient id={`${id}-sky`} x1="0" y1="22" x2="0" y2="178" gradientUnits="userSpaceOnUse"><stop stopColor="var(--sky-1)" /><stop offset=".3" stopColor="var(--sky-2)" /><stop offset=".55" stopColor="var(--sky-3)" /><stop offset=".75" stopColor="var(--sky-4)" /></linearGradient>
      <Shade id={`${id}-far`} colors={["var(--far-1)", "var(--far-2)"]} from={118} to={163} /><Shade id={`${id}-mid`} colors={["var(--mid-1)", "var(--mid-2)"]} from={140} to={185} /><Shade id={`${id}-near`} colors={["var(--near-1)", "var(--near-2)"]} from={158} to={203} /><Shade id={`${id}-sun`} colors={["var(--light-1)", "var(--light-2)"]} from={85} to={116} />
      <radialGradient id={`${id}-glow`}><stop stopColor="var(--light-2)" stopOpacity=".55" /><stop offset="1" stopColor="var(--light-2)" stopOpacity="0" /></radialGradient><clipPath id={`${id}-in`}><path d={SUNSET_BET} /></clipPath>
    </defs>
    {/* The hills come first, in the dark. The sun rises from behind them, and the sky lights up with it. */}
    <Shadow d={SUNSET_BET} id={id} color="#05021A" opacity={0.5} />
    <path className="logo-dim" d={SUNSET_BET} fill="var(--near-1)" />
    <circle className="logo-sunrise" cx="64" cy="100.5" r="15.5" fill={`url(#${id}-sun)`} />
    <path className="logo-dawn" d={SUNSET_BET} fill={`url(#${id}-sky)`} />
    <g clipPath={`url(#${id}-in)`}>
      <path className="logo-hill" style={wait(60)} d="M0 134C36 122 78 124 112 126C142 127 160 108 200 112V240H0Z" fill={`url(#${id}-far)`} />
      <path className="logo-hill" style={wait(150)} d="M0 154C34 143 66 143 100 151C136 159 160 143 200 136V240H0Z" fill={`url(#${id}-mid)`} />
      <path className="logo-hill" style={wait(240)} d="M0 170C44 163 88 174 128 171C158 168 178 160 200 158V240H0Z" fill={`url(#${id}-near)`} />
    </g>
    <circle className="logo-glow" cx="64" cy="100.5" r="34" fill={`url(#${id}-glow)`} />
  </>;
}
function Luchos({ id }: { id: string }) {
  return <>
    <defs><Shade id={`${id}-stone`} colors={["var(--stone-1)", "var(--stone-2)"]} from={30} to={172} /><Shade id={`${id}-line`} colors={["var(--line-1)", "var(--line-2)"]} from={76} to={132} /><Shade id={`${id}-tick`} colors={["var(--tick-1)", "var(--tick-2)"]} from={82} to={126} /></defs>
    {/* On their side they are a B, for Beseder. Then they stand up, and the list gets written and checked off. */}
    <g className="logo-stand" style={around(100, 101)}>
      {TABLETS.map((d, i) => <g key={i} className="logo-part" style={{ "--far": i ? "-3.6px" : "3.6px" } as CSSProperties}><Shadow d={d} id={id} color="var(--shade)" opacity={0.42} /><path d={d} fill={`url(#${id}-stone)`} /></g>)}
      {[61.5, 138.5].map((x, i) => <rect key={x} className="logo-hole" style={{ "--far": i ? "-3.6px" : "3.6px" } as CSSProperties} x={x - 12} y="76" width="24" height="64" rx="11" fill={`url(#${id}-tile)`} />)}
      {[80, 104, 128].map((y, i) => <rect key={y} className="logo-write" style={wait(1720 + i * 130)} x="41.5" y={y - 4.6} width={i === 2 ? 30 : 40} height="9.2" rx="4.6" fill={`url(#${id}-line)`} />)}
      <path className="logo-tick" style={wait(2150)} pathLength={1} d="M118.5 107L132.5 121.5L158.5 87" fill="none" stroke={`url(#${id}-tick)`} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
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
