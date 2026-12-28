import { readFileSync } from "node:fs";
import type { District, Location, Region, Ward } from "../src/index.js";

export function readData<T>(name: string): T {
  return JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), "utf8")) as T;
}

/** A record as stored in the canonical dataset (snake_case). */
export interface CanonicalRecord {
  id: string;
  name: string;
  level: "region" | "district" | "ward";
  country_code: "TZ";
  parent_id: string | null;
  region_id?: string;
  district_id?: string;
}

/** The canonical record rewritten with this package's property names. */
export function toSdkShape(record: CanonicalRecord): Location {
  const base = { id: record.id, name: record.name, countryCode: record.country_code };
  if (record.level === "region") {
    return { ...base, level: "region", parentId: null } satisfies Region;
  }
  if (record.level === "district") {
    return {
      ...base,
      level: "district",
      parentId: record.parent_id as string,
      regionId: record.region_id as string,
    } satisfies District;
  }
  return {
    ...base,
    level: "ward",
    parentId: record.parent_id as string,
    districtId: record.district_id as string,
    regionId: record.region_id as string,
  } satisfies Ward;
}

export const byId = (a: { id: string }, b: { id: string }): number =>
  a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
