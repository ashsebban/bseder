"use client";
import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import { BE_SEDER, BIG_BE, CHECKS, PICTURED, SUNSET_BET, TABLETS, TILE, TRIANGLES } from "../content/shapes";
import { BET_IDLES_MS, BET_MS, betAgain, betAt, betIdles, SPARKS } from "../lib/bet-story";
import { CLEAN_UP_MS, cleanUpAt, DRAWN } from "../lib/clean-up-story";
import { LOGOS, type LogoId } from "../lib/logo-choice";
import type { LogoPalette } from "../lib/logo-colors";
import { RIMON_OPENS_MS, RIMON_WAITS_MS, rimonOpens, rimonWaits } from "../lib/rimon-story";
import { playStory, type Pose } from "../lib/story";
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

/** Plays a story once, on the parts inside what gets this ref. At rest every part is where the story ends. */
function useStory(play: boolean, at: (t: number) => Pose, ms: number, from?: number) {
  const parts = useRef<SVGGElement>(null);
  useLayoutEffect(() => play && parts.current ? playStory(parts.current, at, ms, from).stop : undefined, [play, at, ms, from]);
  return parts;
}
/** Now and then he does something by himself, in the header. Not often: you should look up and just happen to catch him. */
function useIdle(alive: boolean | undefined, parts: RefObject<SVGGElement | null>, at: (t: number) => Pose, ms: number, first: number) {
  useEffect(() => {
    if (!alive || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0, stop = () => {};
    const again = (ms_: number) => { timer = window.setTimeout(() => {
      if (document.hidden || !parts.current) return again(20_000);
      const story = playStory(parts.current, at, ms); stop = story.stop;
      story.finished.then(() => { story.stop(); again(60_000 + Math.random() * 60_000); }, () => {});
    }, ms_); };
    again(first);
    return () => { clearTimeout(timer); stop(); };
  }, [alive, parts, at, ms, first]);
}
type Drawing = { id: string; play: boolean; from?: number; alive?: boolean; bare?: boolean };

const INK = "#16301A", FRUIT = "M100 55C112 55 121 58 133 64C150 72 163 84 169 99C175 115 174 133 167 149C157 172 137 188 113 190C104 191 96 191 87 190C63 188 43 172 33 149C26 133 25 115 31 99C37 84 50 72 67 64C79 58 88 55 100 55Z";
/** Where the sun has been on it, a pomegranate starts to turn. */
const Blush = ({ id, x, y }: { id: string; x: number; y: number }) => <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={x} cy={y} r="92"><stop offset=".05" stopColor="#EE6A52" stopOpacity=".85" /><stop offset=".4" stopColor="#F08A55" stopOpacity=".5" /><stop offset=".75" stopColor="#EFA556" stopOpacity=".3" /><stop offset="1" stopColor="#EFC256" stopOpacity="0" /></radialGradient>;
const Leaf = ({ x, y, long, turn, color }: { x: number; y: number; long: number; turn: number; color: string }) => <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${long / 100})`}>
  <path d="M0 0C20 -23 62 -24 100 0C62 21 20 20 0 0Z" fill={color} /><path d="M12 0Q50 -2.4 86 0" fill="none" stroke="#7CC772" strokeWidth="3.6" strokeLinecap="round" />
</g>;
const FAR_LEAVES = [[-20, 40, 90, 38], [212, 58, 86, 152], [24, 212, 84, -62], [196, 214, 90, -128]];
const RIMON_AT_REST = rimonOpens(RIMON_OPENS_MS);
/** A pomegranate that isn't ripe yet, so it is still on the tree. They hang with the crown down, and he does too. It is drawn the right way up
 *  and then turned over. What he does all day is in rimon-story.ts. */
function Rimon({ id, play, from, alive, bare }: Drawing) {
  const him = useStory(play, rimonOpens, RIMON_OPENS_MS, from), rest = RIMON_AT_REST;
  useIdle(alive && !play, him, rimonWaits, RIMON_WAITS_MS, 12_000);
  return <>
    <defs>
      <clipPath id={`${id}-fruit`}><path d={FRUIT} /></clipPath>{[74, 120].map((x, i) => <clipPath key={x} id={`${id}-eye-${i}`}><ellipse cx={x} cy="113" rx="17" ry="21.5" /></clipPath>)}
      <Blush id={`${id}-blush`} x={182} y={68} />
    </defs>
    {/* Without a tile the app is his tree: the branch grows in from the corner of the screen. */}
    {bare && <><path d="M-1000 -1073L-150 -96C-96 -34 -20 17 100 17C136 17 160 9 188 -12C168 17 142 30.5 100 30.5C-24 31 -104 -14 -166 -78L-1000 -938Z" fill="#6E4426" /><path d="M-1000 -1073L-150 -96C-96 -34 -20 17 100 17C136 17 160 9 188 -12C162 13 138 22.5 100 22.5C-22 23 -98 -26 -154 -90L-1000 -1055Z" fill="#95633A" /></>}
    <g transform="rotate(180 100 100)">
      {!bare && FAR_LEAVES.map(([x, y, long, turn]) => <path key={x} d="M0 0C20 -28 62 -29 100 0C62 25 20 24 0 0Z" transform={`translate(${x} ${y}) rotate(${turn}) scale(${long! / 100})`} fill="#fff" fillOpacity=".12" />)}
      {!bare && <g fill="none" strokeLinecap="round"><path d="M-90 184C-20 170 50 178 100 174S210 160 290 176" stroke="#6E4426" strokeWidth="14" /><path d="M-90 187.5C-20 173.5 50 181.5 100 177.5S210 163.5 290 179.5" stroke="#95633A" strokeWidth="5" /></g>}
      <Leaf x={52} y={175} long={62} turn={196} color="#3E9A48" /><Leaf x={150} y={168} long={64} turn={-18} color="#3E9A48" /><Leaf x={176} y={164} long={44} turn={-74} color="#57AE58" />
      <path d="M92.5 172.5C95 170 95.3 166 95.3 160H104.7C104.7 166 105 170 107.5 172.5Z" fill="#6E4426" />
      <g ref={him} transform="translate(14 3.1) scale(.86)">
        <path d="M80 47C75 39 73 30 74 21.5C74.5 17.5 79 16.5 81.5 19.5C88 26.5 94 34 100 42C106 34 112 26.5 118.5 19.5C121 16.5 125.5 17.5 126 21.5C127 30 125 39 120 47Z" fill="#4F8C2F" />
        <path d="M89 42L86.5 33M111 42L113.5 33" stroke="#FFD45E" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M81 66C82 58 78 51 69 45C63 41 58 38.5 53.5 36.5C49.5 34.5 50.5 29.5 55 29.5C66 29.5 77 33.5 85 40.5C88 32 92.5 25 97.5 19.5C99 18 101 18 102.5 19.5C107.5 25 112 32 115 40.5C123 33.5 134 29.5 145 29.5C149.5 29.5 150.5 34.5 146.5 36.5C142 38.5 137 41 131 45C122 51 118 58 119 66C113 70.5 87 70.5 81 66Z" fill="#74B03C" />
        <path d="M115 40.5C123 33.5 134 29.5 145 29.5C149.5 29.5 150.5 34.5 146.5 36.5C142 38.5 137 41 131 45C122 51 118 58 119 66C116 68 112 69 108 69.5C113 60 115 50 115 40.5Z" fill="#5F9C33" />
        <path d={FRUIT} fill="#7DB93F" /><g clipPath={`url(#${id}-fruit)`}><path d="M84 40C60 66 20 80 18 126C17 158 60 180 92 178C128 176 150 152 150 118C150 88 128 72 120 40Z" transform="rotate(180 100 122)" fill="#A5D45A" /><rect width="200" height="244" fill={`url(#${id}-blush)`} /></g>
        <path d="M158 137C154 149 147 158 138 165" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="7.5" strokeLinecap="round" />
        {[74, 120].map((x, i) => <g key={x}><ellipse cx={x} cy="113" rx="17" ry="21.5" fill="#fff" /><g clipPath={`url(#${id}-eye-${i})`}>
          <g data-part="look" style={rest.look}><circle cx={x} cy="114" r="11.5" fill={INK} /><circle cx={x + 4} cy="109" r="3.8" fill="#fff" /></g>
          <g data-part="lid" style={rest.lid}><rect x={x - 24} y="40" width="48" height="58" fill="#86C24A" /><rect x={x - 24} y="96" width="48" height="5" fill={INK} /></g>
        </g></g>)}
        <g fill="none" stroke={INK} strokeWidth="7.5" strokeLinecap="round"><path data-part="rest" style={rest.rest} d="M78 147.5C84 159.5 110 159.5 116 147.5" /><path data-part="smile" style={rest.smile} d="M62 148C67 153.5 78 155 97 155S127 153.5 132 148" /></g>
        <g data-part="cheeks" style={rest.cheeks} fill="#F27E62" fillOpacity=".6"><ellipse cx="53" cy="142" rx="10" ry="6.5" /><ellipse cx="141" cy="142" rx="10" ry="6.5" /></g>
      </g>
      <Leaf x={112} y={174} long={44} turn={24} color="#57AE58" />
    </g>
  </>;
}
/** Pours out along a line, instead of sliding in from the side. */
const Pour = ({ id, along, at, children }: { id: string; along: string; at: number; children: ReactNode }) => <>
  <mask id={`${id}-pour`} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><path className="logo-pour" style={wait(at)} d={along} pathLength={1} fill="none" stroke="#fff" strokeWidth="112" strokeLinejoin="round" /></mask><g mask={`url(#${id}-pour)`}>{children}</g>
</>;
/** Where each letter of SEDER starts and ends. */
const LETTERS = [21, 55.8, 84.7, 119.3, 148.2, 179];
/** The crown of the to-do in the bet, leaf by leaf. */
const CROWN = [["leaf-left", "M69 66C69 51 63 39 49 29C43 24.5 46 16 53.5 16C67 16.5 78 23 84.5 33L97 66Z"], ["leaf-middle", "M84.5 33C86.5 24 90.5 16 95 10.5C97.5 7 102.5 7 105 10.5C109.5 16 113.5 24 115.5 33L112 66H88Z"], ["leaf-right", "M115.5 33C122 23 133 16.5 146.5 16C154 16 157 24.5 151 29C137 39 131 51 131 66H103Z"]] as const;
const BET_AT_REST = betAt(BET_MS);
function BeSeder({ id, play, from, alive }: Drawing) {
  const parts = useStory(play, from ? betAgain : betAt, BET_MS, from), is = (name: string) => ({ "data-part": name, style: BET_AT_REST[name] });
  // The first time is right after he lands there, so you see that it is still him.
  useIdle(alive && !play, parts, betIdles, BET_IDLES_MS, 500);
  // Every letter moves by itself. They overlap a hair, so that no line shows between them when they are still.
  const words = (name: string, d: string, gaps: string, ends: readonly number[], y: number) => ends.slice(1).map((end, n) => <g key={n} {...is(`${name}-${n}`)}>
    <clipPath id={`${id}-${name}-${n}`}><rect x={ends[n] - 0.3} y={y} width={end - ends[n] + 0.6} height="48" /></clipPath>
    <g clipPath={`url(#${id}-${name}-${n})`}><path d={d} fill={`url(#${id}-card)`} /><path d={gaps} fill={`url(#${id}-gap)`} /></g>
  </g>);
  return <>
    <defs><Shade id={`${id}-card`} colors={["var(--card-1)", "var(--card-2)"]} /><Shade id={`${id}-gap`} colors={["var(--gap-1)", "var(--gap-2)"]} /><Shade id={`${id}-side`} colors={["var(--side-1)", "var(--side-2)"]} />
      <clipPath id={`${id}-fruit`}><path d={FRUIT} /></clipPath>
      {/* He is so small that the blush has to go through gold, or it looks brown. */}
      <radialGradient id={`${id}-blush`} gradientUnits="userSpaceOnUse" cx="172" cy="168" r="72"><stop stopColor="#FF8F5E" /><stop offset=".4" stopColor="#FBB74F" stopOpacity=".85" /><stop offset="1" stopColor="#E6D04E" stopOpacity="0" /></radialGradient></defs>
    <g ref={parts}>
      <g {...is("all")}><g {...is("camera")}>
        <mask id={`${id}-pour`} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><path {...is("pour")} d="M56 44.2H111A14.5 14 0 0 1 125.5 58.2V128" pathLength={1} strokeDasharray="1 1.1" fill="none" stroke="#fff" strokeLinecap="round" /><circle {...is("corner")} cx="103" cy="68" r="14" fill="#fff" /></mask>
        <path {...is("joint")} d="M1 132.6H45V179H1Z" fill={`url(#${id}-gap)`} />
        <g {...is("arm")}><g mask={`url(#${id}-pour)`}><path d={BE_SEDER.side} fill={`url(#${id}-side)`} /></g></g><g {...is("seder")}>{words("seder", BE_SEDER.bottom, BE_SEDER.bottomGaps, LETTERS, 132)}</g><g {...is("top")}><g {...is("be")}>{words("be", BE_SEDER.top, BE_SEDER.topGaps, [20.7, 55, 82.6], 20)}</g></g>
        <circle {...is("todo")} cx="61.5" cy="107" r="17.75" fill="var(--tile-2)" fillOpacity=".5" stroke="var(--card-1)" strokeWidth="5.5" />
        {SPARKS.map((_, n) => <circle key={n} {...is(`spark-${n}`)} r="3.4" fill={n % 2 ? "var(--card-1)" : "var(--mark)"} />)}
        <g {...is("done")}><g transform="translate(38.08 70.4) scale(1.464)">
          <g transform="translate(16 13.8) scale(.165) translate(-100 -66)" fill="var(--mark)">{CROWN.map(([name, d]) => <path key={name} {...is(name)} d={d} />)}<g {...is("skin")} fill="var(--crown)">{CROWN.map(([name, d]) => <path key={name} {...is(name)} d={d} />)}</g></g><circle {...is("fill")} cx="16" cy="25" r="14" fill="var(--mark)" />
          <g {...is("skin")}><g transform="translate(16 39) scale(.2) translate(-100 -191)">
            <path d={FRUIT} fill="var(--skin-2)" /><g clipPath={`url(#${id}-fruit)`}><path d={FRUIT} fill="var(--skin-1)" transform="translate(-17 -13) translate(100 123) scale(.93) translate(-100 -123)" /><path d={FRUIT} fill={`url(#${id}-blush)`} /></g>
            <path d="M46 93C50 85 57 78.5 66 75" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="7" strokeLinecap="round" />
          </g></g>
          <path {...is("check")} pathLength={1} strokeDasharray="1 1.1" d="M9.6 25.5L14.2 30.1L22.9 20.5" fill="none" stroke="var(--mark-tick)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path {...is("smile")} d="M10.8 30.6C12.6 34.4 19.4 34.4 21.2 30.6" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
          <path {...is("lids")} d="M7.2 22.4Q10.2 25.6 13.2 22.4M18.8 22.4Q21.8 25.6 24.8 22.4" fill="none" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
          <g {...is("eyes")}>{[10.7, 21.3].map(x => <ellipse key={x} cx={x} cy="22.6" rx="4.5" ry="5.3" fill="#fff" />)}<g {...is("look")}>{[10.7, 21.3].map(x => <g key={x}><circle cx={x} cy="22.9" r="2.9" fill={INK} /><circle cx={x + 1} cy="21.7" r="1" fill="#fff" /></g>)}</g></g>
        </g></g>
      </g></g>
      <g {...is("finger")}><circle r="19" fill="#fff" fillOpacity=".5" stroke="#fff" strokeWidth="2.5" /></g><circle {...is("ripple")} cx="61.5" cy="107" r="20" fill="none" stroke="#fff" />
    </g>
  </>;
}
/** Which place each letter of the smaller SEDER lands in before they are sorted: E S D R E. */
const MIXED = [1, 0, 2, 4, 3];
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
const CLEAN_UP_AT_REST = cleanUpAt(CLEAN_UP_MS);
function CleanUp({ id, play }: Drawing) {
  const parts = useStory(play, cleanUpAt, CLEAN_UP_MS), is = (name: string) => ({ "data-part": name, style: CLEAN_UP_AT_REST[name] });
  return <>
    <defs>{TRIANGLES.map((t, i) => <Shade key={i} id={`${id}-${i}`} colors={[`var(--tri-${Math.min(t.color, 4)}-1)`, `var(--tri-${Math.min(t.color, 4)}-2)`]} from={t.y - 13} to={t.y + 13} />)}</defs>
    <g ref={parts}><g {...is("star")}>{DRAWN.map(i => {
      const t = TRIANGLES[i]!, picture = is(`on${i}`);
      return <g key={i} {...is(`${i}`)}>
        <Shadow d={t.d} id={id} color="var(--shade)" opacity={t.loose ? 0.55 : 0.35} down={t.loose ? 5 : 1.8} /><path d={t.d} fill={`url(#${id}-${i})`} />
        {play && <g {...picture} style={{ ...picture.style, ...around(t.x, t.y) }}><path d={PICTURED[i]} transform={`translate(${t.x} ${t.y}) rotate(${-(t.home?.turn ?? 0)}) scale(.77) translate(-12 -12.5)`} fill="none" stroke="var(--picture)" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" /></g>}
      </g>;
    })}</g></g>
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
const DRAW: Record<LogoId, (props: Drawing) => ReactNode> = { rimon: Rimon, "be-seder": BeSeder, "six-checks": SixChecks, "clean-up": CleanUp, sunset: Sunset, luchos: Luchos, "big-be": BigBe };
/** One of the logos being tried, in its own colors (logos.css) or the theme's. `play` puts it together piece by piece, once, starting `from`
 *  that many milliseconds in. `alive`: it may do something by itself now and then.
 *  `bare`: without its tile, for the ones that can (isBare in logo-choice.ts). */
type Mark = { logo: LogoId; play?: boolean; from?: number; alive?: boolean; bare?: boolean; className?: string };
export function LogoMark(props: Mark) {
  return <LogoDrawing {...props} palette={useLogoPalette()} />;
}
export function LogoDrawing({ logo, play = false, from, alive, bare, className, palette }: Mark & { palette?: LogoPalette }) {
  const id = `logo${useId().replace(/\W/g, "")}`, Draw = DRAW[logo];
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={`Beseder logo: ${LOGOS.find(l => l.id === logo)!.name}`} data-logo={logo} data-play={play || undefined} className={className} style={palette as CSSProperties | undefined}>
      <defs>
        <Shade id={`${id}-tile`} colors={TILES[logo] ?? ["var(--tile-1)", "var(--tile-2)"]} /><clipPath id={`${id}-shape`}><path d={TILE} /></clipPath>
        <filter id={`${id}-blur`} x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="3.6" /></filter>
      </defs>
      {bare ? <Draw id={id} play={play} from={from} alive={alive} bare />
        : <g clipPath={`url(#${id}-shape)`}><rect width="200" height="200" fill={`url(#${id}-tile)`} /><Draw id={id} play={play} from={from} alive={alive} /><path d={TILE} fill="none" stroke="var(--edge)" strokeWidth="1.8" /></g>}
    </svg>
  );
}
