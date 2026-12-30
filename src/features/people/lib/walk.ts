/** The way to someone's house, on foot. Opens in Google Maps. */
export const walkTo = ({ address, city }: { address: string; city: string }) => "https://www.google.com/maps/dir/?" + new URLSearchParams({ api: "1", destination: [address, city].filter(Boolean).join(", "), travelmode: "walking" });
