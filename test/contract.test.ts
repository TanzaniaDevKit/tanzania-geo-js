// Runs the shared cross-SDK fixtures. Every TanzaniaGeo SDK must pass the same file.

import { describe, expect, it } from "vitest";
import * as geo from "../src/index.js";
import { readData } from "./helpers.js";

type Args = Record<string, unknown>;
interface Case {
  op: string;
  args: Args;
  expect: { id?: string | null; ids?: string[] | null; value?: unknown; error?: string };
}
interface Contract {
  contract_version: string;
  dataset_version: string;
  case_count: number;
  cases: Case[];
}

const str = (value: unknown): string => value as string;
const searchOptions = (a: Args): geo.SearchOptions => ({
  ...(a.within !== undefined && { within: a.within as string }),
  ...(a.limit !== undefined && { limit: a.limit as number }),
  ...(a.fuzzy !== undefined && { fuzzy: a.fuzzy as boolean }),
});
const nameOptions = (a: Args): geo.NameOptions | undefined =>
  a.within === undefined ? undefined : { within: a.within as string };

/** Contract operation name -> this package's function. */
const operations: Record<string, (a: Args) => unknown> = {
  get_regions: () => geo.getRegions(),
  get_districts: () => geo.getDistricts(),
  get_wards: () => geo.getWards(),
  get_all_locations: () => geo.getAllLocations(),
  get_region_by_id: (a) => geo.getRegionById(str(a.id)),
  get_district_by_id: (a) => geo.getDistrictById(str(a.id)),
  get_ward_by_id: (a) => geo.getWardById(str(a.id)),
  get_location_by_id: (a) => geo.getLocationById(str(a.id)),
  get_region_by_name: (a) => geo.getRegionByName(str(a.name)),
  get_district_by_name: (a) => geo.getDistrictByName(str(a.name), nameOptions(a)),
  get_ward_by_name: (a) => geo.getWardByName(str(a.name), nameOptions(a)),
  get_districts_by_region: (a) => geo.getDistrictsByRegion(str(a.region_id)),
  get_wards_by_district: (a) => geo.getWardsByDistrict(str(a.district_id)),
  get_wards_by_region: (a) => geo.getWardsByRegion(str(a.region_id)),
  get_parent: (a) => geo.getParent(str(a.id)),
  get_children: (a) => geo.getChildren(str(a.id)),
  get_location_hierarchy: (a) => geo.getLocationHierarchy(str(a.id)),
  search_regions: (a) => geo.searchRegions(str(a.query), searchOptions(a)),
  search_districts: (a) => geo.searchDistricts(str(a.query), searchOptions(a)),
  search_wards: (a) => geo.searchWards(str(a.query), searchOptions(a)),
  search_locations: (a) => geo.searchLocations(str(a.query), searchOptions(a)),
  search_key: (a) => geo.searchKey(str(a.value)),
  get_dataset_info: () => {
    const info = geo.getDatasetInfo();
    return {
      dataset_version: info.datasetVersion,
      schema_version: info.schemaVersion,
      country_code: info.countryCode,
      record_counts: info.recordCounts,
    };
  },
};

/** Reduces a result to the form the fixtures record. */
function observe(testCase: Case): Case["expect"] {
  let result: unknown;
  try {
    result = (operations[testCase.op] as (a: Args) => unknown)(testCase.args);
  } catch (error) {
    if (error instanceof geo.AmbiguousNameError) {
      return { error: "ambiguous_name", ids: error.matches.map((match) => match.id) };
    }
    if (error instanceof RangeError || error instanceof TypeError) {
      return { error: "invalid_argument" };
    }
    throw error;
  }
  if ("value" in testCase.expect) return { value: result };
  if ("id" in testCase.expect) return { id: (result as geo.Location | null)?.id ?? null };
  return { ids: result === null ? null : (result as geo.Location[]).map((record) => record.id) };
}

const contract = readData<Contract>("contract.json");

describe(`API contract ${contract.contract_version}`, () => {
  it("is the contract and dataset this package declares", () => {
    const info = geo.getDatasetInfo();
    expect(contract.contract_version).toBe(info.contractVersion);
    expect(contract.dataset_version).toBe(info.datasetVersion);
    expect(contract.cases).toHaveLength(contract.case_count);
  });

  it("maps every contract operation, and nothing else", () => {
    const used = new Set(contract.cases.map((testCase) => testCase.op));
    expect([...used].sort()).toEqual(Object.keys(operations).sort());
  });

  it.each(
    contract.cases.map((testCase) => [`${testCase.op} ${JSON.stringify(testCase.args)}`, testCase]),
  )("%s", (_title, testCase) => {
    expect(observe(testCase as Case)).toEqual((testCase as Case).expect);
  });
});
