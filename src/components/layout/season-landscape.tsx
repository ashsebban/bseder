// The same two layers serve every season. CSS picks both assets from the
// active theme so a late request cannot insert the previous landscape.
export function SeasonLandscape() {
  return (
    <>
      <span className="season-shore-day" aria-hidden="true" />
      <span className="season-shore-night" aria-hidden="true" />
    </>
  );
}
