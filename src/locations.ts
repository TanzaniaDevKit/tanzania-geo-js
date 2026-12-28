import { assertString } from "./normalize.js";
import { search } from "./search.js";
import { districts, districtsIn, type Index, regions, wards, wardsInDistrict } from "./store.js";
import type { Location, SearchOptions } from "./types.js";

/** Every record: regions, then districts, then wards, each in name order. */
export function getAllLocations(): Location[] {
  return [...regions().list, ...districts().list, ...wards().list];
}

/** The record of any level with this identifier, or `null`. */
export function getLocationById(id: string): Location | null {
  assertString(id, "id");
  return regions().byId.get(id) ?? districts().byId.get(id) ?? wards().byId.get(id) ?? null;
}

/** The record one level up. `null` for a region or an unknown identifier. */
export function getParent(locationId: string): Location | null {
  const parentId = getLocationById(locationId)?.parentId;
  return parentId ? getLocationById(parentId) : null;
}

/** The records directly below this one, in name order. Empty for a ward or an unknown identifier. */
export function getChildren(locationId: string): Location[] {
  assertString(locationId, "locationId");
  if (regions().byId.has(locationId)) return [...districtsIn(locationId)];
  if (districts().byId.has(locationId)) return [...wardsInDistrict(locationId)];
  return [];
}

/**
 * The path from the region down to this record, top first, ending with the
 * record itself. `null` for an unknown identifier.
 */
export function getLocationHierarchy(locationId: string): Location[] | null {
  let current = getLocationById(locationId);
  if (!current) return null;
  const path: Location[] = [current];
  while (current.parentId) {
    current = getLocationById(current.parentId);
    if (!current) break;
    path.unshift(current);
  }
  return path;
}

/** Records of every level matching the query, best match first. */
export function searchLocations(query: string, options?: SearchOptions): Location[] {
  const all: readonly Index<Location>[] = [regions(), districts(), wards()];
  return search(all, query, options);
}
