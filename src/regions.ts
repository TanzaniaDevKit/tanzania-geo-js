import { assertString } from "./normalize.js";
import { findByName, search } from "./search.js";
import { regions } from "./store.js";
import type { Region, SearchOptions } from "./types.js";

/** All regions, in name order. */
export function getRegions(): Region[] {
  return [...regions().list];
}

/** The region with this identifier, or `null`. */
export function getRegionById(id: string): Region | null {
  assertString(id, "id");
  return regions().byId.get(id) ?? null;
}

/** The region with this name, ignoring case, accents and apostrophes; or `null`. */
export function getRegionByName(name: string): Region | null {
  return findByName(regions(), name, undefined);
}

/** Regions matching the query, best match first. */
export function searchRegions(query: string, options?: SearchOptions): Region[] {
  return search([regions()], query, options);
}
