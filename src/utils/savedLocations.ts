import type { SavedLocation } from "../types";

/**
 * Saved locations by name, ignoring case and with numbers in order ("Spot 2"
 * before "Spot 10"), for listing them. The project keeps its saved order.
 */
export function sortLocationsByName(
  locations: SavedLocation[],
): SavedLocation[] {
  return locations.toSorted((a, b) =>
    a.name.localeCompare(b.name, undefined, {
      numeric: true,
      sensitivity: "base",
    }),
  );
}
