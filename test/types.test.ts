// Type-level tests. They are checked by `npm run typecheck`; running them only
// confirms the file loads.

import { expectTypeOf, it } from "vitest";
import {
  type AmbiguousNameError,
  type DatasetInfo,
  type District,
  getAllLocations,
  getChildren,
  getDatasetInfo,
  getDistrictById,
  getDistrictByName,
  getDistricts,
  getDistrictsByRegion,
  getLocationById,
  getLocationHierarchy,
  getParent,
  getRegionById,
  getRegionByName,
  getRegions,
  getWardById,
  getWardByName,
  getWards,
  getWardsByDistrict,
  getWardsByRegion,
  type Level,
  type Location,
  type Region,
  type SearchOptions,
  searchDistricts,
  searchKey,
  searchLocations,
  searchRegions,
  searchWards,
  type Ward,
} from "../src/index.js";

it("has the documented signatures", () => {
  expectTypeOf(getRegions).toEqualTypeOf<() => Region[]>();
  expectTypeOf(getDistricts).toEqualTypeOf<() => District[]>();
  expectTypeOf(getWards).toEqualTypeOf<() => Ward[]>();
  expectTypeOf(getAllLocations).toEqualTypeOf<() => Location[]>();

  expectTypeOf(getRegionById).toEqualTypeOf<(id: string) => Region | null>();
  expectTypeOf(getDistrictById).toEqualTypeOf<(id: string) => District | null>();
  expectTypeOf(getWardById).toEqualTypeOf<(id: string) => Ward | null>();
  expectTypeOf(getLocationById).toEqualTypeOf<(id: string) => Location | null>();

  expectTypeOf(getRegionByName).returns.toEqualTypeOf<Region | null>();
  expectTypeOf(getDistrictByName).returns.toEqualTypeOf<District | null>();
  expectTypeOf(getWardByName).returns.toEqualTypeOf<Ward | null>();

  expectTypeOf(getDistrictsByRegion).returns.toEqualTypeOf<District[]>();
  expectTypeOf(getWardsByDistrict).returns.toEqualTypeOf<Ward[]>();
  expectTypeOf(getWardsByRegion).returns.toEqualTypeOf<Ward[]>();
  expectTypeOf(getChildren).returns.toEqualTypeOf<Location[]>();
  expectTypeOf(getParent).returns.toEqualTypeOf<Location | null>();
  expectTypeOf(getLocationHierarchy).returns.toEqualTypeOf<Location[] | null>();

  expectTypeOf(searchRegions).returns.toEqualTypeOf<Region[]>();
  expectTypeOf(searchDistricts).returns.toEqualTypeOf<District[]>();
  expectTypeOf(searchWards).returns.toEqualTypeOf<Ward[]>();
  expectTypeOf(searchLocations).returns.toEqualTypeOf<Location[]>();
  expectTypeOf(searchLocations).parameter(1).toEqualTypeOf<SearchOptions | undefined>();

  expectTypeOf(getDatasetInfo).returns.toEqualTypeOf<DatasetInfo>();
  expectTypeOf(searchKey).toEqualTypeOf<(value: string) => string>();
});

it("narrows a Location by level", () => {
  const location = {} as Location;
  expectTypeOf(location.level).toEqualTypeOf<Level>();
  if (location.level === "ward") {
    expectTypeOf(location).toEqualTypeOf<Ward>();
    expectTypeOf(location.districtId).toBeString();
  } else if (location.level === "district") {
    expectTypeOf(location).toEqualTypeOf<District>();
    expectTypeOf(location.parentId).toBeString();
  } else {
    expectTypeOf(location).toEqualTypeOf<Region>();
    expectTypeOf(location.parentId).toBeNull();
  }
});

// Never called: each line below must fail to compile, and must not run.
function misuse(): void {
  const region = {} as Region;
  // @ts-expect-error records are read-only
  region.name = "Changed";
  // @ts-expect-error identifiers are strings
  getRegionById(1);
  // @ts-expect-error a region has no districtId
  region.districtId;
  // @ts-expect-error unknown option
  searchWards("ma", { max: 5 });
  // @ts-expect-error limit is a number
  searchWards("ma", { limit: "5" });
  // @ts-expect-error getRegionByName takes no options
  getRegionByName("Arusha", { within: "x" });
}

it("rejects misuse at compile time", () => {
  expectTypeOf(misuse).toBeFunction();
  const error = {} as AmbiguousNameError;
  expectTypeOf(error.matches).toEqualTypeOf<readonly Location[]>();
});
