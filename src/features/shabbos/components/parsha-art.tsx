/** Small drawings for the two halves of the parsha page. They take the color of the text around them. */
export type ParshaPart = "story" | "dvar-torah";

export function ParshaArt({ part, className }: { part: ParshaPart; className?: string }) {
  return part === "story" ? (
    // A winding path with stops along it.
    <svg viewBox="0 0 96 56" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round">
      <path d="M8 46C30 46 34 34 24 28S22 10 44 12s12 28 32 26 14-22 10-28" strokeWidth="4" strokeDasharray="1 8" opacity=".55" />
      <g fill="currentColor" stroke="none"><circle cx="8" cy="46" r="6" /><circle cx="24" cy="28" r="5" opacity=".75" /><circle cx="44" cy="12" r="5" opacity=".75" /><circle cx="68" cy="38" r="5" opacity=".75" /><circle cx="86" cy="10" r="8" /></g>
    </svg>
  ) : (
    // Two people talking.
    <svg viewBox="0 0 96 56" className={className} aria-hidden="true" fill="currentColor">
      <path d="M14 4h38a10 10 0 0 1 10 10v10a10 10 0 0 1-10 10H26L14 44V34A10 10 0 0 1 4 24V14A10 10 0 0 1 14 4Z" opacity=".35" />
      <path d="M46 18h36a10 10 0 0 1 10 10v8a10 10 0 0 1-10 10v8l-10-8H46a10 10 0 0 1-10-10v-8a10 10 0 0 1 10-10Z" />
      <g className="text-surface"><circle cx="54" cy="32" r="3" /><circle cx="64" cy="32" r="3" /><circle cx="74" cy="32" r="3" /></g>
    </svg>
  );
}
