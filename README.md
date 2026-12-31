# tanzania-geo

**Geographical data made simple.** Tanzania's regions, districts and wards as an
offline, typed lookup library for JavaScript and TypeScript.

Part of [**TanzaniaGeo**](https://github.com/TanzaniaDevKit), a free,
community-driven developer project that provides consistent, developer-friendly
geographical data for Tanzania. Created by Fikiri SM.

**Documentation:** <https://tanzaniadevkit.github.io/tanzania-geo-docs/sdk/javascript> ·
[Data explorer](https://tanzaniadevkit.github.io/tanzania-geo-docs/explorer)

- 31 regions, 154 districts, 4,080 wards, embedded in the package
- No network, no database, no dependencies
- Works in Node.js and in browsers; ESM and CommonJS; full type declarations
- Tree-shakeable: a region dropdown costs under 3 kB

> **Status: 0.1.0 draft — not published to npm.** Until the first release,
> install it from GitHub; see [Install](#install).
>
> This package provides **offline lookup**. It is not government verification or
> an official register of administrative areas; see
> [About the data](#about-the-data).

## Install

`tanzania-geo` is not on npm yet. Until its first release, install it from
GitHub: clone the repository, build it, and install it from the folder.

```bash
git clone https://github.com/TanzaniaDevKit/tanzania-geo-js.git
cd tanzania-geo-js && npm install && npm run build
cd ../your-app && npm install ../tanzania-geo-js
```

After the first release the command will be:

```bash
npm install tanzania-geo
```

## Quick start

```ts
import {
  getRegions,
  getDistrictsByRegion,
  getWardsByDistrict,
  searchLocations,
} from "tanzania-geo";

const regions = getRegions();
// [{ id: "TZ-REG-ARUSHA", name: "Arusha", level: "region", ... }, ...]

const districts = getDistrictsByRegion("TZ-REG-ARUSHA");
// Arumeru, Arusha, Karatu, Longido, Monduli, Ngorongoro

const wards = getWardsByDistrict("TZ-DIS-ARUSHA-ARUMERU");
// 53 wards, in name order

const results = searchLocations("Morogoro");
// the region Morogoro, then the district Morogoro
```

CommonJS works the same way:

```js
const { getRegions } = require("tanzania-geo");
```

## Three rules

1. **Store `id`, not `name`.** Names can be corrected in a later release;
   identifiers do not change.
2. **Never parse an `id`.** It is opaque, and it is not a government code. Use
   `regionId`, `districtId` and `parentId`.
3. **Never identify a ward by name alone.** 244 ward names occur in more than
   one district; `Majengo` occurs in 20. A lookup by name finds 246 ambiguous,
   because it ignores apostrophes: `Kimanga` and `Kimang'a`, and `Ngapa` and
   `Ng'apa`, are different wards that it cannot tell apart.

## Records

```ts
interface Region {
  id;
  name;
  level: "region";
  countryCode: "TZ";
  parentId: null;
}
interface District {
  id;
  name;
  level: "district";
  countryCode: "TZ";
  parentId;
  regionId;
}
interface Ward {
  id;
  name;
  level: "ward";
  countryCode: "TZ";
  parentId;
  districtId;
  regionId;
}
type Location = Region | District | Ward;
```

All properties are strings except a region's `parentId`, which is `null`.
Records are frozen. Every list is a new array you may sort or filter freely.

## API

### Regions

| Function                         | Returns          |
| -------------------------------- | ---------------- |
| `getRegions()`                   | `Region[]`       |
| `getRegionById(id)`              | `Region \| null` |
| `getRegionByName(name)`          | `Region \| null` |
| `searchRegions(query, options?)` | `Region[]`       |

### Districts

| Function                               | Returns            |
| -------------------------------------- | ------------------ |
| `getDistricts()`                       | `District[]`       |
| `getDistrictById(id)`                  | `District \| null` |
| `getDistrictByName(name, { within }?)` | `District \| null` |
| `getDistrictsByRegion(regionId)`       | `District[]`       |
| `searchDistricts(query, options?)`     | `District[]`       |

### Wards

| Function                           | Returns        |
| ---------------------------------- | -------------- |
| `getWards()`                       | `Ward[]`       |
| `getWardById(id)`                  | `Ward \| null` |
| `getWardByName(name, { within }?)` | `Ward \| null` |
| `getWardsByDistrict(districtId)`   | `Ward[]`       |
| `getWardsByRegion(regionId)`       | `Ward[]`       |
| `searchWards(query, options?)`     | `Ward[]`       |

### Any level

| Function                           | Returns                                                     |
| ---------------------------------- | ----------------------------------------------------------- |
| `getAllLocations()`                | `Location[]` — regions, then districts, then wards          |
| `getLocationById(id)`              | `Location \| null`                                          |
| `getLocationHierarchy(id)`         | `Location[] \| null` — region first, the record itself last |
| `getChildren(id)`                  | `Location[]`                                                |
| `getParent(id)`                    | `Location \| null`                                          |
| `searchLocations(query, options?)` | `Location[]`                                                |

### Other

| Function           | Returns                                              |
| ------------------ | ---------------------------------------------------- |
| `getDatasetInfo()` | Dataset, schema and contract versions; record counts |
| `searchKey(text)`  | The normalised form used for matching                |

## Behaviour

### Not found

A missing record is not an error.

| Call                                                          | Result when nothing matches |
| ------------------------------------------------------------- | --------------------------- |
| `get…ById`, `get…ByName`, `getParent`, `getLocationHierarchy` | `null`                      |
| Everything that returns a list                                | `[]`                        |

Identifiers are case-sensitive and matched exactly. A level-specific lookup
given another level's identifier returns `null`
(`getRegionById("TZ-DIS-ARUSHA-ARUMERU")`).

### Order

Lists are in name order, ignoring case and apostrophes, with ties broken by
`id`. The order is the same on every platform; no locale is involved.

### Names

Names are matched ignoring case, accents, apostrophes and punctuation:

```ts
getDistrictByName("hanang"); // Hanang'
getRegionByName("DAR-ES-SALAAM"); // Dar es Salaam
getWardByName("Ng’anzo"); // Ng'anzo
```

### Ambiguous names

When several records share a name, a by-name lookup throws rather than guess:

```ts
import { getWardByName, AmbiguousNameError } from "tanzania-geo";

getWardByName("Majengo");
// AmbiguousNameError: 20 wards are named "Majengo".
//   Pass { within } to choose one, or read error.matches.

getWardByName("Majengo", { within: "TZ-DIS-TANGA-TANGA" }); // the one in Tanga district

try {
  getWardByName(userInput);
} catch (error) {
  if (error instanceof AmbiguousNameError) showChoices(error.matches);
  else throw error;
}
```

`within` takes the `id` of a region or district.

### Search

```ts
searchWards("kino"); // prefix
searchLocations("salaam"); // a later word: Dar es Salaam
searchWards("ma", { within: "TZ-REG-TANGA", limit: 10 });
searchLocations("morogro", { fuzzy: true }); // a typo still finds Morogoro
```

| Option   | Meaning                                            | Default    |
| -------- | -------------------------------------------------- | ---------- |
| `within` | Only records inside this region or district        | everywhere |
| `limit`  | At most this many results; an integer of 1 or more | no limit   |
| `fuzzy`  | Also return near-misses                            | `false`    |

Results are ranked: exact match, then names starting with the query, then names
in which a later word starts with it, then names containing it, then (with
`fuzzy`) names within one or two edits. Within a rank, regions come before
districts before wards, then name order. An empty query returns `[]`.

Fuzzy matching allows one edit for queries of 4 to 7 characters and two for 8 or
more. Shorter queries are never matched fuzzily.

### Errors

| Error                                             | When                                                         |
| ------------------------------------------------- | ------------------------------------------------------------ |
| `AmbiguousNameError` (extends `TanzaniaGeoError`) | A by-name lookup matches several records                     |
| `TypeError`                                       | An argument has the wrong type, such as a number for an `id` |
| `RangeError`                                      | `limit` is not an integer of 1 or more                       |

## Recipes

### Dependent dropdowns (registration, delivery or address forms)

```ts
import { getRegions, getDistrictsByRegion, getWardsByDistrict } from "tanzania-geo";

const regionOptions = getRegions().map((r) => ({ value: r.id, label: r.name }));

function onRegionChange(regionId: string) {
  return getDistrictsByRegion(regionId).map((d) => ({ value: d.id, label: d.name }));
}

function onDistrictChange(districtId: string) {
  return getWardsByDistrict(districtId).map((w) => ({ value: w.id, label: w.name }));
}
```

An empty or unknown `id` gives an empty list, so an unselected dropdown needs no
special case.

### Showing a stored location

Store the ward's `id`. To display it:

```ts
import { getLocationHierarchy } from "tanzania-geo";

const path = getLocationHierarchy("TZ-WRD-ARUSHA-ARUMERU-AKHERI");
path
  ?.map((l) => l.name)
  .reverse()
  .join(", "); // "Akheri, Arumeru, Arusha"
```

### Autocomplete

```ts
import { searchLocations, getLocationHierarchy } from "tanzania-geo";

function suggest(text: string) {
  return searchLocations(text, { limit: 8, fuzzy: true }).map((location) => ({
    id: location.id,
    label: getLocationHierarchy(location.id)!
      .map((l) => l.name)
      .reverse()
      .join(", "),
  }));
}
```

### Validating submitted input

```ts
import { getWardById } from "tanzania-geo";

function isValidAddress(input: { regionId: string; districtId: string; wardId: string }) {
  const ward = getWardById(input.wardId);
  return ward !== null && ward.districtId === input.districtId && ward.regionId === input.regionId;
}
```

### Filtering your own records by region

```ts
import { getWardsByRegion } from "tanzania-geo";

const wardIds = new Set(getWardsByRegion("TZ-REG-MWANZA").map((w) => w.id));
const inMwanza = customers.filter((c) => wardIds.has(c.wardId));
```

## Size and speed

Measured on the built package (Node 26, Apple silicon).

| What you import       | Minified bundle             |
| --------------------- | --------------------------- |
| `getRegions` only     | 2.8 kB                      |
| Regions and districts | 5.6 kB                      |
| Everything            | 79 kB (about 40 kB gzipped) |

Data is decoded on first use, per level: about 8 ms for all 4,265 records. After
that a lookup by `id` is a map read, and a search over every level takes about
0.2 ms (about 1 ms with `fuzzy`).

## Compatibility

|                |                                                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Module systems | ESM (`import`) and CommonJS (`require`)                                                                                   |
| Language level | ES2021                                                                                                                    |
| Node.js        | 18 and later declared; tested on 26. CI runs 22, 24 and 26.                                                               |
| Browsers       | Any that support ES2021. Tested by running the bundle in a context with no Node or browser globals, not in real browsers. |
| TypeScript     | Declarations included. Types resolve under `node10`, `node16` and `bundler` module resolution.                            |

## Data and versions

This package embeds one release of the canonical TanzaniaGeo dataset, which is
maintained in the [tanzania-geo-data](https://github.com/TanzaniaDevKit/tanzania-geo-data) repository.

| Package | Dataset | API contract |
| ------- | ------- | ------------ |
| 0.1.0   | 0.1.0   | 1.0.0        |

```ts
import { getDatasetInfo } from "tanzania-geo";
getDatasetInfo();
// { datasetVersion: "0.1.0", schemaVersion: "1.0.0", contractVersion: "1.0.0",
//   countryCode: "TZ", recordCounts: { regions: 31, districts: 154, wards: 4080 } }
```

Every TanzaniaGeo SDK implements the same API contract ([`docs/api-contract.md`](https://github.com/TanzaniaDevKit/tanzania-geo-data/blob/main/docs/api-contract.md)
in the data repository) and passes the same 433 shared test cases, so a query gives the same answer in JavaScript, Python, PHP
and Dart.

Data problems (a misspelled, missing or misplaced ward) are fixed in the
dataset, not here. Please report them to the
[tanzania-geo-data](https://github.com/TanzaniaDevKit/tanzania-geo-data/issues/new/choose) repository with its
_Data correction_ issue template.

## About the data

The TanzaniaGeo geographical dataset was compiled by consulting geographical
information published in National Bureau of Statistics (NBS) books and
publications. The project structures this information into developer-friendly
formats to make Tanzanian geographical data easier to access and integrate into
software applications.

TanzaniaGeo is an independent community project. NBS does not endorse, own,
maintain or sponsor it, and the records have not been checked one by one against
a current official list. Open data-quality questions are listed in
[`docs/data-quality.md`](https://github.com/TanzaniaDevKit/tanzania-geo-data/blob/main/docs/data-quality.md) in the
`tanzania-geo-data` repository.

## Development

```bash
npm install
npm run check        # everything below, in order
```

| Script                  | Does                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------ |
| `npm run data:sync`     | Copy a dataset release from `../tanzania-geo-data` into `data/`, verifying checksums |
| `npm run data:generate` | Regenerate `src/generated/` from `data/`                                             |
| `npm run data:check`    | Verify `data/` checksums and that `src/generated/` is current                        |
| `npm run lint`          | Biome lint and format check                                                          |
| `npm run typecheck`     | Type-check source and tests, including type-level tests                              |
| `npm test`              | Unit tests and the 433 contract cases                                                |
| `npm run build`         | Build ESM, CommonJS and declarations into `dist/`                                    |
| `npm run test:package`  | Test the built package: entry points, tarball, types, tree-shaking                   |

`data/` and `src/generated/` are never edited by hand.

## TanzaniaGeo repositories

| Repository                                                                     | What it is                                                       |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| [tanzania-geo-data](https://github.com/TanzaniaDevKit/tanzania-geo-data)       | The canonical dataset, the API contract and the cross-SDK checks |
| [tanzania-geo-js](https://github.com/TanzaniaDevKit/tanzania-geo-js)           | JavaScript and TypeScript SDK                                    |
| [tanzania-geo-python](https://github.com/TanzaniaDevKit/tanzania-geo-python)   | Python SDK                                                       |
| [tanzania-geo-php](https://github.com/TanzaniaDevKit/tanzania-geo-php)         | PHP SDK                                                          |
| [tanzania-geo-laravel](https://github.com/TanzaniaDevKit/tanzania-geo-laravel) | Laravel integration                                              |
| [tanzania-geo-dart](https://github.com/TanzaniaDevKit/tanzania-geo-dart)       | Dart and Flutter SDK                                             |
| [tanzania-geo-docs](https://github.com/TanzaniaDevKit/tanzania-geo-docs)       | Documentation and data explorer                                  |

## Contributing

TanzaniaGeo is a community project: corrections, improvements, tests,
documentation and integrations are welcome. Report a bug or suggest a feature
with this repository's issue templates, and see
[CONTRIBUTING.md](CONTRIBUTING.md) for how to set up, what a change needs and
where each kind of change belongs.

## Releasing

Nothing is published automatically, and nothing has been published yet.
`package.json` is marked `"private": true`, which makes `npm publish` refuse.
The first release needs the status of the bundled dataset to be settled (the
MIT License of the software does not cover it), that flag removed, and a GitHub
release published by a maintainer. See
[CONTRIBUTING.md](CONTRIBUTING.md#releasing).

## License

The software in this repository is released under the [MIT License](LICENSE).
Copyright (c) 2026 Fikiri SM.

**The MIT License does not cover the geographical dataset** embedded in this
package. No license has been assigned to the dataset. Its source attribution and
status are in [DATA-NOTICE.md](DATA-NOTICE.md), and
[`LICENSING.md`](https://github.com/TanzaniaDevKit/tanzania-geo-data/blob/main/LICENSING.md) in
the `tanzania-geo-data` repository records what is still to be settled.
