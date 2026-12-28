import {
  CONTRACT_VERSION,
  DATASET_VERSION,
  DISTRICT_COUNT,
  REGION_COUNT,
  SCHEMA_VERSION,
  WARD_COUNT,
} from "./generated/meta.js";
import type { DatasetInfo } from "./types.js";

/** Versions and record counts of the dataset embedded in this package. */
export function getDatasetInfo(): DatasetInfo {
  return {
    datasetVersion: DATASET_VERSION,
    schemaVersion: SCHEMA_VERSION,
    contractVersion: CONTRACT_VERSION,
    countryCode: "TZ",
    recordCounts: { regions: REGION_COUNT, districts: DISTRICT_COUNT, wards: WARD_COUNT },
  };
}
