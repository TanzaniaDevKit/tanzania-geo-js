// One readable example per public function, plus the behaviour that is specific
// to JavaScript (argument checking, error objects). Exhaustive result checking
// is done by contract.test.ts.

import { describe, expect, it } from "vitest";
import {
  AmbiguousNameError,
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
  searchDistricts,
  searchLocations,
  searchRegions,
  searchWards,
  TanzaniaGeoError,
} from "../src/index.js";

const ARUSHA = "TZ-REG-ARUSHA";
const ARUMERU = "TZ-DIS-ARUSHA-ARUMERU";
const AKHERI = "TZ-WRD-ARUSHA-ARUMERU-AKHERI";
const names = (records: readonly { name: string }[]): string[] => records.map((r) => r.name);

describe("regions", () => {
  it("getRegions lists all 31 in name order", () => {
    const regions = getRegions();
    expect(regions).toHaveLength(31);
    expect(names(regions).slice(0, 3)).toEqual(["Arusha", "Dar es Salaam", "Dodoma"]);
    expect(regions[0]).toEqual({
      id: ARUSHA,
      name: "Arusha",
      level: "region",
      countryCode: "TZ",
      parentId: null,
    });
  });

  it("getRegionById returns the region or null", () => {
    expect(getRegionById(ARUSHA)?.name).toBe("Arusha");
    expect(getRegionById("TZ-REG-NOWHERE")).toBeNull();
    expect(getRegionById(ARUMERU)).toBeNull();
    expect(getRegionById("tz-reg-arusha")).toBeNull();
  });

  it("getRegionByName ignores case, punctuation and accents", () => {
    expect(getRegionByName("dar es salaam")?.id).toBe("TZ-REG-DAR-ES-SALAAM");
    expect(getRegionByName("DAR-ES-SALAAM")?.id).toBe("TZ-REG-DAR-ES-SALAAM");
    expect(getRegionByName("Narnia")).toBeNull();
  });

  it("searchRegions ranks exact, then prefix, then substring", () => {
    expect(names(searchRegions("m"))).toContain("Morogoro");
    expect(names(searchRegions("kusini"))).toEqual(["Kusini Pemba", "Kusini Unguja"]);
    expect(names(searchRegions("pemba"))).toEqual(["Kaskazini Pemba", "Kusini Pemba"]);
    expect(searchRegions("")).toEqual([]);
  });
});

describe("districts", () => {
  it("getDistricts lists all 154", () => {
    expect(getDistricts()).toHaveLength(154);
  });

  it("getDistrictById returns the district or null", () => {
    expect(getDistrictById(ARUMERU)).toEqual({
      id: ARUMERU,
      name: "Arumeru",
      level: "district",
      countryCode: "TZ",
      parentId: ARUSHA,
      regionId: ARUSHA,
    });
    expect(getDistrictById(ARUSHA)).toBeNull();
  });

  it("getDistrictByName matches without the apostrophe", () => {
    expect(getDistrictByName("hanang")?.name).toBe("Hanang'");
    expect(getDistrictByName("Arusha", { within: ARUSHA })?.id).toBe("TZ-DIS-ARUSHA-ARUSHA");
    expect(getDistrictByName("Arusha", { within: "TZ-REG-TANGA" })).toBeNull();
  });

  it("getDistrictsByRegion lists a region's districts", () => {
    expect(names(getDistrictsByRegion(ARUSHA))).toEqual([
      "Arumeru",
      "Arusha",
      "Karatu",
      "Longido",
      "Monduli",
      "Ngorongoro",
    ]);
    expect(getDistrictsByRegion("TZ-REG-NOWHERE")).toEqual([]);
    expect(getDistrictsByRegion("")).toEqual([]);
  });

  it("searchDistricts finds by prefix", () => {
    expect(names(searchDistricts("kino"))).toEqual(["Kinondoni"]);
  });
});

describe("wards", () => {
  it("getWards lists all 4,080", () => {
    expect(getWards()).toHaveLength(4080);
  });

  it("getWardById returns the ward or null", () => {
    expect(getWardById(AKHERI)).toEqual({
      id: AKHERI,
      name: "Akheri",
      level: "ward",
      countryCode: "TZ",
      parentId: ARUMERU,
      districtId: ARUMERU,
      regionId: ARUSHA,
    });
    expect(getWardById("nope")).toBeNull();
  });

  it("getWardByName returns a ward whose name is unique", () => {
    expect(getWardByName("akheri")?.id).toBe(AKHERI);
    expect(getWardByName("Ng\u2019anzo")?.name).toBe("Ng'anzo");
    expect(getWardByName("Narnia")).toBeNull();
  });

  it("getWardByName refuses to guess between wards that share a name", () => {
    let caught: unknown;
    try {
      getWardByName("Majengo");
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(AmbiguousNameError);
    expect(caught).toBeInstanceOf(TanzaniaGeoError);
    expect(caught).toBeInstanceOf(Error);
    const error = caught as AmbiguousNameError;
    expect(error.name).toBe("AmbiguousNameError");
    expect(error.query).toBe("Majengo");
    expect(error.matches).toHaveLength(20);
    expect(error.message).toBe(
      '20 wards are named "Majengo". Pass { within } to choose one, or read error.matches.',
    );
    expect(getWardByName("Majengo", { within: "TZ-DIS-TANGA-TANGA" })?.id).toBe(
      "TZ-WRD-TANGA-TANGA-MAJENGO",
    );
  });

  it("getWardsByDistrict and getWardsByRegion list wards", () => {
    expect(getWardsByDistrict(ARUMERU)).toHaveLength(53);
    expect(getWardsByDistrict(ARUMERU)[0]?.name).toBe("Akheri");
    expect(getWardsByRegion(ARUSHA)).toHaveLength(158);
    expect(getWardsByDistrict(ARUSHA)).toEqual([]);
    expect(getWardsByRegion(ARUMERU)).toEqual([]);
  });

  it("searchWards supports within, limit and fuzzy", () => {
    const majengo = searchWards("majengo");
    expect(majengo.slice(0, 20).every((ward) => ward.name === "Majengo")).toBe(true);
    expect(majengo.slice(20).map((ward) => ward.name)).toEqual(["Itigi Majengo"]);
    expect(searchWards("majengo", { within: "TZ-REG-TANGA" })).toHaveLength(3);
    expect(searchWards("ma", { limit: 5 })).toHaveLength(5);
    expect(searchWards("majngo")).toEqual([]);
    expect(searchWards("majngo", { fuzzy: true })).toHaveLength(20);
  });
});

describe("locations", () => {
  it("getAllLocations returns regions, then districts, then wards", () => {
    const all = getAllLocations();
    expect(all).toHaveLength(4265);
    expect(all[0]?.level).toBe("region");
    expect(all[31]?.level).toBe("district");
    expect(all[185]?.level).toBe("ward");
  });

  it("getLocationById finds a record of any level", () => {
    expect(getLocationById(ARUSHA)?.level).toBe("region");
    expect(getLocationById(ARUMERU)?.level).toBe("district");
    expect(getLocationById(AKHERI)?.level).toBe("ward");
    expect(getLocationById("nope")).toBeNull();
  });

  it("getLocationHierarchy returns the path from the region down", () => {
    expect(names(getLocationHierarchy(AKHERI) ?? [])).toEqual(["Arusha", "Arumeru", "Akheri"]);
    expect(names(getLocationHierarchy(ARUSHA) ?? [])).toEqual(["Arusha"]);
    expect(getLocationHierarchy("nope")).toBeNull();
  });

  it("getChildren and getParent walk the tree", () => {
    expect(getChildren(ARUSHA)).toEqual(getDistrictsByRegion(ARUSHA));
    expect(getChildren(ARUMERU)).toEqual(getWardsByDistrict(ARUMERU));
    expect(getChildren(AKHERI)).toEqual([]);
    expect(getParent(AKHERI)?.id).toBe(ARUMERU);
    expect(getParent(ARUMERU)?.id).toBe(ARUSHA);
    expect(getParent(ARUSHA)).toBeNull();
    expect(getParent("nope")).toBeNull();
  });

  it("searchLocations searches every level, regions first", () => {
    const results = searchLocations("Morogoro");
    expect(results.map((r) => `${r.level}:${r.name}`)).toEqual([
      "region:Morogoro",
      "district:Morogoro",
    ]);
    expect(searchLocations("dar es salam", { fuzzy: true })[0]?.name).toBe("Dar es Salaam");
  });
});

describe("getDatasetInfo", () => {
  it("reports the embedded dataset", () => {
    expect(getDatasetInfo()).toEqual({
      datasetVersion: "0.1.0",
      schemaVersion: "1.0.0",
      contractVersion: "1.0.0",
      countryCode: "TZ",
      recordCounts: { regions: 31, districts: 154, wards: 4080 },
    });
  });

  it("returns a fresh object each time", () => {
    (getDatasetInfo() as { datasetVersion: string }).datasetVersion = "changed";
    expect(getDatasetInfo().datasetVersion).toBe("0.1.0");
  });
});

describe("argument checking", () => {
  const notStrings = [undefined, null, 42, {}, ["TZ-REG-ARUSHA"]] as unknown as string[];

  it.each([
    ["getRegionById", getRegionById],
    ["getRegionByName", getRegionByName],
    ["getDistrictById", getDistrictById],
    ["getDistrictByName", getDistrictByName],
    ["getDistrictsByRegion", getDistrictsByRegion],
    ["getWardById", getWardById],
    ["getWardByName", getWardByName],
    ["getWardsByDistrict", getWardsByDistrict],
    ["getWardsByRegion", getWardsByRegion],
    ["getLocationById", getLocationById],
    ["getLocationHierarchy", getLocationHierarchy],
    ["getChildren", getChildren],
    ["getParent", getParent],
    ["searchRegions", searchRegions],
    ["searchDistricts", searchDistricts],
    ["searchWards", searchWards],
    ["searchLocations", searchLocations],
  ] as [string, (value: string) => unknown][])(
    "%s throws TypeError unless given a string",
    (_n, fn) => {
      for (const value of notStrings) expect(() => fn(value)).toThrow(TypeError);
    },
  );

  it("rejects an invalid limit with RangeError, or TypeError if it is not a number", () => {
    for (const limit of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => searchWards("ma", { limit })).toThrow(RangeError);
    }
    expect(() => searchWards("ma", { limit: "5" as unknown as number })).toThrow(TypeError);
    expect(() => searchWards("", { limit: 0 })).toThrow(RangeError);
  });

  it("rejects a within that is not a string", () => {
    expect(() => searchWards("ma", { within: 7 as unknown as string })).toThrow(TypeError);
    expect(() => getWardByName("Majengo", { within: {} as unknown as string })).toThrow(TypeError);
  });

  it("treats null and undefined options as absent", () => {
    expect(searchRegions("arusha", { within: null, limit: null, fuzzy: null })).toHaveLength(1);
    expect(searchRegions("arusha", undefined)).toHaveLength(1);
    expect(getDistrictByName("Arumeru", { within: undefined })?.id).toBe(ARUMERU);
  });

  it("only fuzzy: true turns fuzzy matching on", () => {
    expect(searchRegions("arusa", { fuzzy: "yes" as unknown as boolean })).toEqual([]);
    expect(searchRegions("arusa", { fuzzy: true })).toHaveLength(1);
  });
});
