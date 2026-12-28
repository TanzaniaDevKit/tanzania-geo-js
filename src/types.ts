/** The administrative levels in the dataset, from largest to smallest. */
export type Level = "region" | "district" | "ward";

/** A first-level administrative area. */
export interface Region {
  /** Stable identifier. Opaque: never parse it; it is not a government code. */
  readonly id: string;
  /** Display name, for example `"Dar es Salaam"`. */
  readonly name: string;
  readonly level: "region";
  /** ISO 3166-1 alpha-2 country code. */
  readonly countryCode: "TZ";
  /** Regions have no parent record. */
  readonly parentId: null;
}

/** A second-level area. Some entries are councils rather than districts. */
export interface District {
  readonly id: string;
  readonly name: string;
  readonly level: "district";
  readonly countryCode: "TZ";
  /** Always equal to {@link District.regionId}. */
  readonly parentId: string;
  readonly regionId: string;
}

/** A third-level area. Ward names are unique only within a district. */
export interface Ward {
  readonly id: string;
  readonly name: string;
  readonly level: "ward";
  readonly countryCode: "TZ";
  /** Always equal to {@link Ward.districtId}. */
  readonly parentId: string;
  readonly districtId: string;
  readonly regionId: string;
}

/** A record of any level. Narrow it with the `level` property. */
export type Location = Region | District | Ward;

/** Limits a by-name lookup to part of the country. */
export interface NameOptions {
  /** Only consider records inside this region or district (by `id`). */
  within?: string | null;
}

/** Options accepted by every search function. */
export interface SearchOptions {
  /** Only return records inside this region or district (by `id`). */
  within?: string | null;
  /** Return at most this many results. Must be an integer of 1 or more. */
  limit?: number | null;
  /** Also return near-misses such as `"morogro"` for Morogoro. Off by default. */
  fuzzy?: boolean | null;
}

/** Describes the dataset embedded in this version of the package. */
export interface DatasetInfo {
  /** Version of the canonical TanzaniaGeo dataset. */
  readonly datasetVersion: string;
  /** Version of the record schema. */
  readonly schemaVersion: string;
  /** Version of the cross-SDK API contract this package implements. */
  readonly contractVersion: string;
  readonly countryCode: "TZ";
  readonly recordCounts: {
    readonly regions: number;
    readonly districts: number;
    readonly wards: number;
  };
}
