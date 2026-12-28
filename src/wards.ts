import { assertString } from "./normalize.js";
import { findByName, search } from "./search.js";
import { wards, wardsInDistrict, wardsInRegion } from "./store.js";
import type { NameOptions, SearchOptions, Ward } from "./types.js";

/** All wards, in name order. */
export function getWards(): Ward[] {
  return [...wards().list];
}

/** The ward with this identifier, or `null`. */
export function getWardById(id: string): Ward | null {
  assertString(id, "id");
  return wards().byId.get(id) ?? null;
}

/**
 * The ward with this name, ignoring case, accents and apostrophes; or `null`.
 *
 * Many ward names are shared between districts, so pass `{ within }` with a
 * district or region identifier.
 *
 * @throws {AmbiguousNameError} if several wards share the name.
 */
export function getWardByName(name: string, options?: NameOptions): Ward | null {
  return findByName(wards(), name, options);
}

/** The wards of a district, in name order. Empty if the district is unknown. */
export function getWardsByDistrict(districtId: string): Ward[] {
  assertString(districtId, "districtId");
  return [...wardsInDistrict(districtId)];
}

/** The wards of every district of a region, in name order. Empty if the region is unknown. */
export function getWardsByRegion(regionId: string): Ward[] {
  assertString(regionId, "regionId");
  return [...wardsInRegion(regionId)];
}

/** Wards matching the query, best match first. */
export function searchWards(query: string, options?: SearchOptions): Ward[] {
  return search([wards()], query, options);
}
