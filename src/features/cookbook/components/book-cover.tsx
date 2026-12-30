import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { COVERS, labelSize, LETTERINGS, type Cover, type Lettering } from "../content/covers";
import "./lettering.css";

/** Lamplight: pale covers would glow on a dark page. */
export const atNight = "[html[data-appearance=dark]_&]:[filter:brightness(.84)_sepia(.1)]";
export function letteringStyle(lettering: Lettering, size: number) {
  const { family, weight, line } = LETTERINGS[lettering];
  return { fontFamily: family, fontWeight: weight, lineHeight: line, fontSize: size };
}

/** The pattern by itself, for a banner or a swatch. */
export function CoverPattern({ cover, scale = 1, className, children }: { cover: Cover; scale?: number; className?: string; children?: ReactNode }) {
  const size = COVERS[cover].size * scale;
  if (cover !== "theme") return <span className={cn("relative block bg-center", className)} style={{ backgroundImage: `url(/cookbooks/${cover}.svg)`, backgroundSize: size }}>{children}</span>;
  const mask = `url(/cookbooks/theme.svg) center / ${size}px`;
  return <span className={cn("relative block bg-brand-soft", className)}><span aria-hidden="true" className="absolute inset-0 rounded-[inherit] bg-brand-strong opacity-60" style={{ mask, WebkitMask: mask }} />{children}</span>;
}
/** The paper label. The same cream paper in every theme, by day and by night, like the cover it's on. */
export function Label({ className, children }: { className?: string; children: ReactNode }) {
  return <span className={cn("relative block rounded-[3px] bg-[#FFFCF3] p-[3px] text-center text-[#40332B] shadow-[0_1px_3px_rgb(40_30_20/0.25)]", className)}><span className="block rounded-[2px] border border-[#D9C9AE] px-1.5 py-2">{children}</span></span>;
}

/** The cover as a banner, with the name on its label. */
export function CoverBanner({ name, cover, lettering, below }: { name: string; cover: Cover; lettering: Lettering; below: ReactNode }) {
  return (
    <CoverPattern cover={cover} scale={1.25} className={cn("flex min-h-40 items-center justify-center rounded-2xl px-6 py-6", cover !== "theme" && atNight)}>
      <Label className={cn("max-w-full", cover === "theme" && atNight)}>
        <span dir="auto" className="block min-w-40 break-words px-4 pt-1" style={letteringStyle(lettering, LETTERINGS[lettering].sizes[0] * 1.65)}>{name}</span>
        <span className="flex items-center justify-center gap-3 px-4 pb-1 pt-1.5 text-sm text-[#6E5D50]">{below}</span>
      </Label>
    </CoverPattern>
  );
}

/** A little cookbook standing on the shelf. Its cover lifts a bit when it's pointed at or pressed. A phone keeps
 * "pointed at" on the last thing tapped, so there it lifts only while pressed. */
export function BookCover({ name, cover, lettering, below, className }: { name: string; cover: Cover; lettering: Lettering; /** Under the name: how many dishes, or whose it is. */ below?: ReactNode; className?: string }) {
  return (
    <span className={cn("relative block h-40 w-[7.75rem] [perspective:600px]", cover !== "theme" && atNight, className)}>
      {/* The pages, which show when the cover lifts. */}
      <span aria-hidden="true" className="absolute inset-y-[3px] left-1 right-0 rounded-r-md bg-[#FBF6EA] shadow-[inset_-2px_0_0_#E6DCC6,inset_-4px_0_0_#F4EDDC,0_3px_6px_rgb(30_25_20/0.22)]" />
      <CoverPattern cover={cover} className="absolute inset-y-0 left-0 right-[3px] origin-left overflow-hidden rounded-l-[4px] rounded-r-lg shadow-[0_1px_2px_rgb(30_25_20/0.25)] transition-transform duration-300 ease-out [@media(hover:hover)]:motion-safe:group-hover/book:[transform:rotateY(-16deg)] motion-safe:group-active/book:[transform:rotateY(-22deg)]">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/25 via-black/5 to-transparent" />
        <span aria-hidden="true" className="absolute right-3 top-0 h-7 w-2.5 [clip-path:polygon(0_0,100%_0,100%_100%,50%_76%,0_100%)]" style={{ backgroundColor: COVERS[cover].ribbon }} />
        <Label className={cn("absolute inset-x-2 top-9 ml-1.5", cover === "theme" && atNight)}>
          <span dir="auto" className="-mx-0.5 line-clamp-4 break-words py-px" style={letteringStyle(lettering, labelSize(name, lettering))}>{name || "\u00a0"}</span>
          {below && <span className="mt-1 flex items-center justify-center gap-1 text-[11px] leading-4 text-[#6E5D50]">{below}</span>}
        </Label>
      </CoverPattern>
    </span>
  );
}
