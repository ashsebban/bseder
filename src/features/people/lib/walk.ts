/** The way to someone's house, on foot. Opens in Google Maps. */
export const walkTo = (address: string) => "https://www.google.com/maps/dir/?" + new URLSearchParams({ api: "1", destination: address, travelmode: "walking" });
