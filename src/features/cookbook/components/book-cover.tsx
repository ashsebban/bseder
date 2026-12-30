import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { COVERS, type Cover } from "../content/covers";

/** The pattern by itself, for a banner or a swatch. */
export function CoverPattern({ cover, scale = 1, className, children }: { cover: Cover; scale?: number; className?: string; children?: ReactNode }) {
  return <span className={cn("block bg-center", className)} style={{ backgroundImage: `url(/cookbooks/${cover}.svg)`, backgroundSize: COVERS[cover].size * scale }}>{children}</span>;
}
/** The paper label. The same cream paper in every theme, by day and by night, like the cover it's on. */
export function Label({ className, children }: { className?: string; children: ReactNode }) {
  return <span className={cn("block rounded-[3px] bg-[#FFFCF3] p-[3px] text-center text-[#40332B] shadow-[0_1px_3px_rgb(40_30_20/0.25)]", className)}><span className="block rounded-[2px] border border-[#D9C9AE] px-1.5 py-2">{children}</span></span>;
}

/** A little cookbook standing on the shelf. Its cover lifts a bit when it's pointed at or pressed. */
export function BookCover({ name, cover, below, className }: { name: string; cover: Cover; /** Under the name: how many dishes, or whose it is. */ below?: ReactNode; className?: string }) {
  // A long word, such as "Experimental", gets smaller letters so it fits on one line.
  const longest = Math.max(...name.split(/\s+/).map(w => w.length));
  return (
    <span className={cn("relative block h-40 w-[7.75rem] [perspective:600px]", className)}>
      {/* The pages, which show when the cover lifts. */}
      <span aria-hidden="true" className="absolute inset-y-[3px] left-1 right-0 rounded-r-md bg-[#FBF6EA] shadow-[inset_-2px_0_0_#E6DCC6,inset_-4px_0_0_#F4EDDC,0_3px_6px_rgb(30_25_20/0.22)]" />
      <CoverPattern cover={cover} className="absolute inset-y-0 left-0 right-[3px] origin-left overflow-hidden rounded-l-[4px] rounded-r-lg shadow-[0_1px_2px_rgb(30_25_20/0.25)] transition-transform duration-300 ease-out motion-safe:group-hover/book:[transform:rotateY(-16deg)] motion-safe:group-active/book:[transform:rotateY(-22deg)]">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/25 via-black/5 to-transparent" />
        <span aria-hidden="true" className="absolute right-3 top-0 h-7 w-2.5 [clip-path:polygon(0_0,100%_0,100%_100%,50%_76%,0_100%)]" style={{ backgroundColor: COVERS[cover].ribbon }} />
        <Label className="absolute inset-x-2 top-9 ml-1.5">
          <span className={cn("-mx-1 line-clamp-3 break-words font-serif font-semibold leading-[1.15]", longest > 9 ? "text-[12.5px]" : "text-[15px]")}>{name || "\u00a0"}</span>
          {below && <span className="mt-1 flex items-center justify-center gap-1 text-[11px] leading-4 text-[#6E5D50]">{below}</span>}
        </Label>
      </CoverPattern>
    </span>
  );
}
