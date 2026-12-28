// The embedded data must be exactly the canonical dataset, nothing added or lost.

import { describe, expect, it } from "vitest";
import {
  getAllLocations,
  getDatasetInfo,
  getDistricts,
  getRegions,
  getWards,
} from "../src/index.js";
import { byId, type CanonicalRecord, readData, toSdkShape } from "./helpers.js";

const canonical = {
  regions: readData<CanonicalRecord[]>("regions.json"),
  districts: readData<CanonicalRecord[]>("districts.json"),
  wards: readData<CanonicalRecord[]>("wards.json"),
};
const dataset = readData<{
  dataset_version: string;
  schema_version: string;
  record_counts: { regions: number; districts: number; wards: number };
}>("dataset.json");

describe("embedded data", () => {
  it.each([
    ["regions", getRegions, canonical.regions],
    ["districts", getDistricts, canonical.districts],
    ["wards", getWards, canonical.wards],
  ] as const)("%s decode to exactly the canonical records", (_name, get, expected) => {
    expect([...get()].sort(byId)).toEqual(expected.map(toSdkShape));
  });

  it("matches the versions and counts in dataset.json", () => {
    const info = getDatasetInfo();
    expect(info.datasetVersion).toBe(dataset.dataset_version);
    expect(info.schemaVersion).toBe(dataset.schema_version);
    expect(info.recordCounts).toEqual({
      regions: dataset.record_counts.regions,
      districts: dataset.record_counts.districts,
      wards: dataset.record_counts.wards,
    });
    expect(getAllLocations()).toHaveLength(31 + 154 + 4080);
  });

  it("has unique identifiers and no dangling parents", () => {
    const all = getAllLocations();
    const ids = new Set(all.map((record) => record.id));
    expect(ids.size).toBe(all.length);
    for (const record of all) {
      if (record.level === "region") expect(record.parentId).toBeNull();
      else expect(ids.has(record.parentId)).toBe(true);
      if (record.level === "ward") expect(ids.has(record.regionId)).toBe(true);
    }
  });
});

describe("immutability", () => {
  it("returns frozen records", () => {
    for (const record of [getRegions()[0], getDistricts()[0], getWards()[0]]) {
      expect(Object.isFrozen(record)).toBe(true);
    }
    expect(() => {
      (getRegions()[0] as { name: string }).name = "Changed";
    }).toThrow(TypeError);
  });

  it("returns a new array each time, sharing the same records", () => {
    const first = getRegions();
    const second = getRegions();
    expect(first).not.toBe(second);
    expect(first[0]).toBe(second[0]);
    first.length = 0;
    first.push(second[5] as (typeof second)[number]);
    expect(getRegions()).toHaveLength(31);
    expect(getRegions()[0]?.name).toBe("Arusha");
  });
});
