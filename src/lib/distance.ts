/** How every distance is written: "0.3 mi", "12 mi". */
export const milesText = (miles: number) => `${miles < 0.1 ? "< 0.1" : miles.toFixed(miles < 10 ? 1 : 0)} mi`;
