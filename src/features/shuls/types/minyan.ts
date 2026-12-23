import type { Nusach } from "@/features/settings/types/calendar-preferences";

export type Prayer = "shacharit" | "mincha" | "maariv";

export interface MinyanOccurrence {
  key: string;
  shulId: string;
  shulName: string;
  address: string;
  lat: number;
  lng: number;
  nusach: Nusach;
  phone?: string;
  rabbi?: string;
  prayer: Prayer;
  time: string;
  distanceMiles: number;
  minutesUntil: number;
}

export interface ShulGroup {
  shulId: string;
  /** Provider listing IDs representing this congregation. */
  sourceShulIds?: string[];
  /** The shul's page on ShulGo, when the listing came from there. */
  sourceUrl?: string;
  shulName: string;
  address: string;
  lat: number;
  lng: number;
  nusach: Nusach;
  phone?: string;
  rabbi?: string;
  distanceMiles: number;
  occurrences: MinyanOccurrence[];
}

export interface StoredFavorite {
  id: string;
  shulName: string;
  address: string;
  nusach: string;
}
