"use client";
import { useId, type CSSProperties, type ReactNode } from "react";
import { BE_SEDER, BIG_BE, CHECKS, SUNSET_BET, TABLETS, TILE, TRIANGLES } from "../content/shapes";
import { LOGOS, type LogoId } from "../lib/logo-choice";

type Two = readonly [string, string];
/** Light always comes from above, so every color goes from its lighter shade at the top to its darker one. */
function Shade({ id, colors, from = 0, to = 200 }: { id: string; colors: readonly string[]; from?: number; to?: number }) {
  return <linearGradient id={id} x1="0" y1={from} x2="0" y2={to} gradientUnits="userSpaceOnUse">{colors.map((c, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={c} />)}</linearGradient>;
}
/** The shadow is its own blurred copy, so the logo itself stays sharp when it moves or shrinks. */
const Shadow = ({ d, id, color, opacity, down = 3.4 }: { d: string; id: string; color: string; opacity: number; down?: number }) =>
  <path d={d} fill={color} opacity={opacity} transform={`translate(0 ${down})`} filter={`url(#${id}-blur)`} />;
const wait = (ms: number) => ({ "--wait": `${ms}ms` }) as CSSProperties;

const CROWN = "M68 66C69 48 62 34 53 25C51 22 53 19 56.5 19.5C69 21 79 27 86 36C88 27 92 18 97 11C98.5 9 101.5 9 103 11C108 18 112 27 114 36C121 27 131 21 143.5 19.5C147 19 149 22 147 25C138 34 131 48 132 66Z";
const FRUIT = "M100 50C126 50 152 58 169 78C184 96 190 116 188 138C185 176 150 212 100 212C50 212 15 176 12 138C10 116 16 96 31 78C48 58 74 50 100 50Z";
function Rimon({ id }: { id: string }) {
  const ink = "#4A0A20";
  return <>
    <defs>
      <Shade id={`${id}-skin`} colors={["#FF6A6E", "#E62F50", "#C5123F"]} from={50} /><Shade id={`${id}-crown`} colors={["#E63A55", "#A30E36"]} from={8} to={60} />
      <radialGradient id={`${id}-shine`} cx=".32" cy=".2" r=".7"><stop stopColor="#fff" stopOpacity=".28" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    </defs>
    <g transform="translate(100 106) scale(.95) translate(-100 -104)"><g className="logo-rise">
      <Shadow d={CROWN + FRUIT} id={id} color="#8A2A00" opacity={0.4} />
      <path d={CROWN} fill={`url(#${id}-crown)`} /><path d={FRUIT} fill={`url(#${id}-skin)`} /><path d={FRUIT} fill={`url(#${id}-shine)`} />
      <path d="M33 112C36 94 47 80 63 73" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="8.5" strokeLinecap="round" />
      <circle cx="69" cy="106" r="21" fill="#fff" /><circle cx="73" cy="107" r="12.8" fill={ink} /><circle cx="77.5" cy="102" r="4.4" fill="#fff" />
      <g className="logo-open-eye"><circle cx="131" cy="106" r="21" fill="#fff" /><circle cx="127" cy="107" r="12.8" fill={ink} /><circle cx="131.5" cy="102" r="4.4" fill="#fff" /></g>
      <path className="logo-wink" d="M113 111C119 98 141 98 147 111" fill="none" stroke={ink} strokeWidth="8.8" strokeLinecap="round" />
      <path d="M64 142C78 163 122 163 136 142" fill="none" stroke={ink} strokeWidth="8.8" strokeLinecap="round" />
    </g></g>
  </>;
}
const BeSeder = ({ id }: { id: string }) => <Pieces id={id} shape={BE_SEDER} light={{ x: 69.5, y: 100, r: 13.6 }} />;
const BigBe = ({ id }: { id: string }) => <Pieces id={id} shape={BIG_BE} light={{ x: 77, y: 115, r: 9.6 }} whole />;
/** BE, SEDER, and the side that makes them a bet. `whole`: the side is the same white as the words. */
function Pieces({ id, shape, light, whole }: { id: string; shape: typeof BE_SEDER; light: { x: number; y: number; r: number }; whole?: boolean }) {
  // These colors have a night version, in logos.css.
  const c = (name: string): Two => [`var(--${name}-1)`, `var(--${name}-2)`];
  const all = shape.side + shape.top + shape.bottom;
  const card = (d: string, gaps: string) => <>
    {!whole && <g clipPath={`url(#${id}-side-only)`}><Shadow d={d} id={id} color="#0A1670" opacity={0.42} down={1.4} /></g>}
    <path d={d} fill={`url(#${id}-card)`} /><path d={gaps} fill={`url(#${id}-gap)`} />
  </>;
  return <>
    <defs>
      <Shade id={`${id}-card`} colors={c("card")} /><Shade id={`${id}-gap`} colors={c("gap")} /><Shade id={`${id}-side`} colors={c(whole ? "card" : "side")} /><Shade id={`${id}-light`} colors={["#FFD06A", "#FFB02E"]} from={light.y - light.r} to={light.y + light.r} />
      <radialGradient id={`${id}-glow`}><stop stopColor="#FFD06A" stopOpacity=".5" /><stop offset="1" stopColor="#FFD06A" stopOpacity="0" /></radialGradient>
      <clipPath id={`${id}-side-only`}><path d={shape.side} /></clipPath>
    </defs>
    <g className="logo-late" style={wait(900)}><Shadow d={all} id={id} color="#070F5C" opacity={0.34} /></g>
    <g className="logo-from-right" style={wait(620)}><path d={shape.side} fill={`url(#${id}-side)`} /></g>
    <g className="logo-from-left" style={wait(120)}>{card(shape.top, shape.topGaps)}</g>
    <g className="logo-from-left" style={wait(300)}>{card(shape.bottom, shape.bottomGaps)}</g>
    <g className="logo-light" style={wait(1080)}><circle cx={light.x} cy={light.y} r={light.r * 2.1} fill={`url(#${id}-glow)`} /><circle cx={light.x} cy={light.y} r={light.r} fill={`url(#${id}-light)`} /></g>
  </>;
}
function SixChecks({ id }: { id: string }) {
  const last = 3, order = [0, 1, 2, 4, 5];
  return <>
    <defs><Shade id={`${id}-check`} colors={["var(--check-1)", "var(--check-2)"]} from={15} to={185} /><Shade id={`${id}-green`} colors={["#3BDB7E", "#0FA958"]} from={118} to={186} /></defs>
    {order.map((n, i) => <g key={n} className="logo-pop" style={wait(100 + i * 130)}><Shadow d={CHECKS[n]} id={id} color="#0B1A40" opacity={0.26} down={2.4} /><path d={CHECKS[n]} fill={`url(#${id}-check)`} /></g>)}
    <g className="logo-pop" style={wait(900)}><Shadow d={CHECKS[last]} id={id} color="#0FA958" opacity={0.5} down={3} /><path d={CHECKS[last]} fill={`url(#${id}-green)`} /></g>
  </>;
}
const BRIGHT: Two[] = [["#7FE0FF", "#36B7F5"], ["#FF9C86", "#FF6547"], ["#7FF3CC", "#2BD69D"], ["#FFE27A", "#FFB931"], ["#FFFFFF", "#DCD2FF"], ["#FFFFFF", "#DCD2FF"]];
function CleanUp({ id }: { id: string }) {
  return <>
    <defs>{TRIANGLES.map((t, i) => <Shade key={i} id={`${id}-${i}`} colors={BRIGHT[t.color]} from={t.y - 13} to={t.y + 13} />)}</defs>
    {TRIANGLES.map((t, i) => {
      // They start in a mess, each thrown out from the middle and turned, and are put in their places one by one.
      const far = t.loose ? 0.5 : 1.1, mess = { "--x": `${Math.round((t.x - 100) * far + ((i * 37) % 40) - 20)}px`, "--y": `${Math.round((t.y - 100) * far + ((i * 53) % 44) - 22)}px`, "--turn": `${((i * 83) % 260) - 130}deg`, ...wait(200 + i * 55) } as CSSProperties;
      return <g key={i} className="logo-tidy" style={mess}><Shadow d={t.d} id={id} color="#17045E" opacity={t.loose ? 0.55 : 0.35} down={t.loose ? 6 : 1.8} /><path d={t.d} fill={`url(#${id}-${i})`} /></g>;
    })}
  </>;
}
function Sunset({ id }: { id: string }) {
  return <>
    <defs>
      <linearGradient id={`${id}-sky`} x1="0" y1="22" x2="0" y2="178" gradientUnits="userSpaceOnUse"><stop stopColor="#FFD27A" /><stop offset=".3" stopColor="#FF9A6B" /><stop offset=".55" stopColor="#F4607F" /><stop offset=".75" stopColor="#B8409A" /></linearGradient>
      <Shade id={`${id}-far`} colors={["#9A3F98", "#7A3191"]} from={118} to={163} /><Shade id={`${id}-mid`} colors={["#6A2C8C", "#4C237A"]} from={140} to={185} /><Shade id={`${id}-near`} colors={["#3F1F70", "#2A1656"]} from={158} to={203} /><Shade id={`${id}-sun`} colors={["#FFE7A0", "#FFC04A"]} from={85} to={116} />
      <radialGradient id={`${id}-glow`}><stop stopColor="#FFC04A" stopOpacity=".55" /><stop offset="1" stopColor="#FFC04A" stopOpacity="0" /></radialGradient><clipPath id={`${id}-in`}><path d={SUNSET_BET} /></clipPath>
    </defs>
    <Shadow d={SUNSET_BET} id={id} color="#05021A" opacity={0.5} />
    <path className="logo-fade" style={wait(80)} d={SUNSET_BET} fill={`url(#${id}-sky)`} />
    <g clipPath={`url(#${id}-in)`}>
      <path className="logo-rise" style={wait(120)} d="M0 134C36 122 78 124 112 126C142 127 160 108 200 112V240H0Z" fill={`url(#${id}-far)`} />
      <path className="logo-rise" style={wait(220)} d="M0 154C34 143 66 143 100 151C136 159 160 143 200 136V240H0Z" fill={`url(#${id}-mid)`} />
      <path className="logo-rise" style={wait(320)} d="M0 170C44 163 88 174 128 171C158 168 178 160 200 158V240H0Z" fill={`url(#${id}-near)`} />
    </g>
    <g className="logo-light" style={wait(800)}><circle cx="64" cy="100.5" r="34" fill={`url(#${id}-glow)`} /><circle cx="64" cy="100.5" r="15.5" fill={`url(#${id}-sun)`} /></g>
  </>;
}
function Luchos({ id }: { id: string }) {
  return <>
    <defs><Shade id={`${id}-stone`} colors={["#FFFDF6", "#F1E4C8"]} from={30} to={172} /><Shade id={`${id}-line`} colors={["#D9C9A6", "#C8B58C"]} from={76} to={132} /><Shade id={`${id}-tick`} colors={["#FFB42B", "#EC7508"]} from={82} to={126} /></defs>
    {TABLETS.map((d, i) => <g key={i} className="logo-drop" style={wait(80 + i * 140)}><Shadow d={d} id={id} color="#02382A" opacity={0.42} /><path d={d} fill={`url(#${id}-stone)`} /></g>)}
    {[80, 104, 128].map((y, i) => <rect key={y} className="logo-write" style={wait(560 + i * 130)} x="41.5" y={y - 4.6} width={i === 2 ? 30 : 40} height="9.2" rx="4.6" fill={`url(#${id}-line)`} />)}
    <path className="logo-tick" style={wait(980)} pathLength={1} d="M118.5 107L132.5 121.5L158.5 87" fill="none" stroke={`url(#${id}-tick)`} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
  </>;
}

const DRAW: Record<LogoId, (props: { id: string }) => ReactNode> = { rimon: Rimon, "be-seder": BeSeder, "six-checks": SixChecks, "clean-up": CleanUp, sunset: Sunset, luchos: Luchos, "big-be": BigBe };
/** One of the logos being tried. `play` puts it together piece by piece, once. */
export function LogoMark({ logo, play = false, className }: { logo: LogoId; play?: boolean; className?: string }) {
  const id = `logo${useId().replace(/\W/g, "")}`, Drawing = DRAW[logo];
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={`Beseder logo: ${LOGOS.find(l => l.id === logo)!.name}`} data-logo={logo} data-play={play || undefined} className={className}>
      <defs>
        <Shade id={`${id}-tile`} colors={["var(--tile-1)", "var(--tile-2)"]} /><clipPath id={`${id}-shape`}><path d={TILE} /></clipPath>
        <filter id={`${id}-blur`} x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="3.6" /></filter>
      </defs>
      <g clipPath={`url(#${id}-shape)`}><rect width="200" height="200" fill={`url(#${id}-tile)`} /><Drawing id={id} /></g>
    </svg>
  );
}
