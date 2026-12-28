export {
  getDistrictById,
  getDistrictByName,
  getDistricts,
  getDistrictsByRegion,
  searchDistricts,
} from "./districts.js";
export { AmbiguousNameError, TanzaniaGeoError } from "./errors.js";
export { getDatasetInfo } from "./info.js";
export {
  getAllLocations,
  getChildren,
  getLocationById,
  getLocationHierarchy,
  getParent,
  searchLocations,
} from "./locations.js";
export { searchKey } from "./normalize.js";
export { getRegionById, getRegionByName, getRegions, searchRegions } from "./regions.js";
export type {
  DatasetInfo,
  District,
  Level,
  Location,
  NameOptions,
  Region,
  SearchOptions,
  Ward,
} from "./types.js";
export {
  getWardById,
  getWardByName,
  getWards,
  getWardsByDistrict,
  getWardsByRegion,
  searchWards,
} from "./wards.js";
