// Decodes the embedded data on first use and keeps the indexes the API needs.
// Everything here is lazy and per level, so a bundle that only lists regions
// never contains, decodes or indexes the wards.

import { DISTRICTS } from "./generated/districts.js";
import { REGIONS } from "./generated/regions.js";
import { WARDS } from "./generated/wards.js";
import { searchKey } from "./normalize.js";
import type { District, Location, Region, Ward } from "./types.js";

/** One level, in name order, with the lookups the API needs. */
export interface Index<T extends Location> {
  /** Records in name order. */
  readonly list: readonly T[];
  /** `keys[i]` is the search key of `list[i]`. */
  readonly keys: readonly string[];
  readonly byId: ReadonlyMap<string, T>;
}

/** Splits an encoded group into `[id, name]` pairs. See scripts/generate-data.mjs. */
function decode(group: string, prefix: string): [string, string][] {
  if (group === "") return [];
  return group.split(";").map((entry) => {
    const bar = entry.indexOf("|");
    const tail = entry.slice(0, bar);
    return [tail.startsWith("=") ? tail.slice(1) : prefix + tail, entry.slice(bar + 1)];
  });
}

function buildIndex<T extends Location>(records: readonly T[]): Index<T> {
  const entries = records.map((record) => ({ record, key: searchKey(record.name) }));
  entries.sort((a, b) => {
    if (a.key !== b.key) return a.key < b.key ? -1 : 1;
    return a.record.id < b.record.id ? -1 : a.record.id > b.record.id ? 1 : 0;
  });
  return {
    list: entries.map((entry) => entry.record),
    keys: entries.map((entry) => entry.key),
    byId: new Map(records.map((record) => [record.id, record])),
  };
}

// --- records, in the order they are stored -------------------------------------

let storedRegions: Region[] | undefined;
let storedDistricts: District[] | undefined;
let storedWards: Ward[] | undefined;

function loadRegions(): Region[] {
  storedRegions ??= decode(REGIONS, "TZ-REG-").map(([id, name]) =>
    Object.freeze<Region>({ id, name, level: "region", countryCode: "TZ", parentId: null }),
  );
  return storedRegions;
}

function loadDistricts(): District[] {
  if (!storedDistricts) {
    storedDistricts = [];
    const regions = loadRegions();
    for (let i = 0; i < regions.length; i++) {
      const regionId = (regions[i] as Region).id;
      for (const [id, name] of decode(DISTRICTS[i] ?? "", `TZ-DIS-${regionId.slice(7)}-`)) {
        storedDistricts.push(
          Object.freeze<District>({
            id,
            name,
            level: "district",
            countryCode: "TZ",
            parentId: regionId,
            regionId,
          }),
        );
      }
    }
  }
  return storedDistricts;
}

function loadWards(): Ward[] {
  if (!storedWards) {
    storedWards = [];
    const districts = loadDistricts();
    for (let i = 0; i < districts.length; i++) {
      const district = districts[i] as District;
      for (const [id, name] of decode(WARDS[i] ?? "", `TZ-WRD-${district.id.slice(7)}-`)) {
        storedWards.push(
          Object.freeze<Ward>({
            id,
            name,
            level: "ward",
            countryCode: "TZ",
            parentId: district.id,
            districtId: district.id,
            regionId: district.regionId,
          }),
        );
      }
    }
  }
  return storedWards;
}

// --- indexes ---------------------------------------------------------------------

let regionIndex: Index<Region> | undefined;
let districtIndex: Index<District> | undefined;
let wardIndex: Index<Ward> | undefined;

export function regions(): Index<Region> {
  regionIndex ??= buildIndex(loadRegions());
  return regionIndex;
}

export function districts(): Index<District> {
  districtIndex ??= buildIndex(loadDistricts());
  return districtIndex;
}

export function wards(): Index<Ward> {
  wardIndex ??= buildIndex(loadWards());
  return wardIndex;
}

// --- children, in name order -------------------------------------------------------

function groupBy<T>(list: readonly T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of list) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}

let districtsOfRegion: Map<string, District[]> | undefined;
let wardsOfDistrict: Map<string, Ward[]> | undefined;
let wardsOfRegion: Map<string, Ward[]> | undefined;

export function districtsIn(regionId: string): readonly District[] {
  districtsOfRegion ??= groupBy(districts().list, (district) => district.regionId);
  return districtsOfRegion.get(regionId) ?? [];
}

export function wardsInDistrict(districtId: string): readonly Ward[] {
  wardsOfDistrict ??= groupBy(wards().list, (ward) => ward.districtId);
  return wardsOfDistrict.get(districtId) ?? [];
}

export function wardsInRegion(regionId: string): readonly Ward[] {
  wardsOfRegion ??= groupBy(wards().list, (ward) => ward.regionId);
  return wardsOfRegion.get(regionId) ?? [];
}
