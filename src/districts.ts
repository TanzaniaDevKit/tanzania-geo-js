import { assertString } from "./normalize.js";
import { findByName, search } from "./search.js";
import { districts, districtsIn } from "./store.js";
import type { District, NameOptions, SearchOptions } from "./types.js";

/** All districts, in name order. */
export function getDistricts(): District[] {
  return [...districts().list];
}

/** The district with this identifier, or `null`. */
export function getDistrictById(id: string): District | null {
  assertString(id, "id");
  return districts().byId.get(id) ?? null;
}

/**
 * The district with this name, ignoring case, accents and apostrophes; or `null`.
 *
 * @throws {AmbiguousNameError} if several districts share the name.
 */
export function getDistrictByName(name: string, options?: NameOptions): District | null {
  return findByName(districts(), name, options);
}

/** The districts of a region, in name order. Empty if the region is unknown. */
export function getDistrictsByRegion(regionId: string): District[] {
  assertString(regionId, "regionId");
  return [...districtsIn(regionId)];
}

/** Districts matching the query, best match first. */
export function searchDistricts(query: string, options?: SearchOptions): District[] {
  return search([districts()], query, options);
}
