# Changelog

This package follows [semantic versioning](https://semver.org). Each release
states the dataset and API contract versions it embeds.

## [0.1.0] - unreleased draft

Dataset 0.1.0 · API contract 1.0.0. Not published.

### Added

- Lookup, listing and search for 31 regions, 154 districts and 4,080 wards.
- `getRegions`, `getRegionById`, `getRegionByName`, `searchRegions`.
- `getDistricts`, `getDistrictById`, `getDistrictByName`, `getDistrictsByRegion`,
  `searchDistricts`.
- `getWards`, `getWardById`, `getWardByName`, `getWardsByDistrict`,
  `getWardsByRegion`, `searchWards`.
- `getAllLocations`, `getLocationById`, `getLocationHierarchy`, `getChildren`,
  `getParent`, `searchLocations`.
- `getDatasetInfo`, `searchKey`, `AmbiguousNameError`, `TanzaniaGeoError`.
- Search options `within`, `limit` and `fuzzy`.
- ESM and CommonJS builds with type declarations; tree-shakeable.
