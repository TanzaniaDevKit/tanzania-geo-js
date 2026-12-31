#!/usr/bin/env node
// Tests the built package the way a consumer would meet it. Run after `npm run build`.
//
//   1. ESM and CommonJS entry points load in Node and agree with each other.
//   2. The tarball contains only what it should.
//   3. Types resolve for every module system (arethetypeswrong) and the manifest is sound (publint).
//   4. Tree-shaking works: importing one region function does not bundle the wards.
//   5. The code runs with no Node or browser globals at all.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { build } from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const bin = (name) => join(root, "node_modules", ".bin", name);
const run = (file, args) =>
  execFileSync(file, args, { cwd: root, encoding: "utf8", stdio: "pipe" });
const step = (label) => console.log(`ok  ${label}`);

const EXPECTED_EXPORTS = [
  "AmbiguousNameError",
  "TanzaniaGeoError",
  "getAllLocations",
  "getChildren",
  "getDatasetInfo",
  "getDistrictById",
  "getDistrictByName",
  "getDistricts",
  "getDistrictsByRegion",
  "getLocationById",
  "getLocationHierarchy",
  "getParent",
  "getRegionById",
  "getRegionByName",
  "getRegions",
  "getWardById",
  "getWardByName",
  "getWards",
  "getWardsByDistrict",
  "getWardsByRegion",
  "searchDistricts",
  "searchKey",
  "searchLocations",
  "searchRegions",
  "searchWards",
];

// --- 1. entry points -----------------------------------------------------------
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const esm = await import(join(root, pkg.exports["."].import.default));
const cjs = createRequire(import.meta.url)(join(root, pkg.exports["."].require.default));
for (const [kind, mod] of [
  ["ESM", esm],
  ["CommonJS", cjs],
]) {
  assert.deepEqual(Object.keys(mod).sort(), EXPECTED_EXPORTS, `${kind} exports`);
  assert.equal(mod.getRegions().length, 31, `${kind} getRegions`);
  assert.equal(mod.getWardsByDistrict("TZ-DIS-ARUSHA-ARUMERU").length, 53, `${kind} wards`);
  assert.equal(mod.searchLocations("Morogoro")[0].id, "TZ-REG-MOROGORO", `${kind} search`);
  assert.throws(() => mod.getWardByName("Majengo"), mod.AmbiguousNameError, `${kind} error class`);
}
assert.deepEqual(
  esm.getAllLocations(),
  cjs.getAllLocations(),
  "ESM and CommonJS return the same data",
);
assert.equal(esm.getDatasetInfo().datasetVersion, pkg.tanzaniaGeo.datasetVersion);
assert.equal(esm.getDatasetInfo().contractVersion, pkg.tanzaniaGeo.contractVersion);
step("ESM and CommonJS entry points load and agree");

// --- 2. tarball contents ----------------------------------------------------------
const [packed] = JSON.parse(run("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"]));
const files = packed.files.map((file) => file.path).sort();
assert.deepEqual(files, [
  "CHANGELOG.md",
  "DATA-NOTICE.md",
  "LICENSE",
  "README.md",
  "dist/index.cjs",
  "dist/index.d.cts",
  "dist/index.d.ts",
  "dist/index.js",
  "package.json",
]);
step(`tarball holds ${files.length} files, ${(packed.size / 1024).toFixed(1)} kB packed`);

// --- 3. manifest and type resolution -----------------------------------------------
run(bin("publint"), ["--strict"]);
step("publint --strict");
run(bin("attw"), ["--pack", ".", "--no-emoji"]);
step("arethetypeswrong: types resolve under node10, node16 (CJS and ESM) and bundler");

// --- 4. tree-shaking ------------------------------------------------------------------
async function bundle(source, options = {}) {
  const result = await build({
    stdin: { contents: source, resolveDir: root, loader: "js" },
    bundle: true,
    minify: true,
    write: false,
    format: "esm",
    platform: "browser",
    target: "es2021",
    logLevel: "silent",
    ...options,
  });
  return result.outputFiles[0].text;
}
const entry = JSON.stringify(`./${pkg.exports["."].import.default}`);
const WARD_MARKER = "AKHERI|Akheri";
const DISTRICT_MARKER = "ARUMERU|Arumeru";

const onlyRegions = await bundle(`import { getRegions } from ${entry}; console.log(getRegions());`);
assert.ok(!onlyRegions.includes(WARD_MARKER), "regions-only bundle contains ward data");
assert.ok(!onlyRegions.includes(DISTRICT_MARKER), "regions-only bundle contains district data");
assert.ok(onlyRegions.length < 4000, `regions-only bundle is ${onlyRegions.length} bytes`);

const noWards = await bundle(
  `import { getDistrictsByRegion } from ${entry}; console.log(getDistrictsByRegion("x"));`,
);
assert.ok(noWards.includes(DISTRICT_MARKER) && !noWards.includes(WARD_MARKER));
assert.ok(noWards.length < 8000, `districts bundle is ${noWards.length} bytes`);

const everything = await bundle(`import * as geo from ${entry}; console.log(geo);`);
assert.ok(everything.includes(WARD_MARKER));
step(
  `tree-shaking: regions only ${onlyRegions.length} B, regions + districts ${noWards.length} B, ` +
    `everything ${everything.length} B (minified)`,
);

// --- 5. no platform globals --------------------------------------------------------------
const iife = await bundle(
  `import * as geo from ${entry}; globalThis.result = [
  geo.getRegions().length, geo.getWards().length,
  geo.searchLocations("dar es salam", { fuzzy: true })[0].name,
  geo.getLocationHierarchy("TZ-WRD-ARUSHA-ARUMERU-AKHERI").map((l) => l.name).join(" > "),
];`,
  { format: "iife" },
);
assert.ok(!/\brequire\(|node:|process\.|\bBuffer\b/.test(iife), "bundle refers to Node APIs");
const sandbox = vm.createContext({}); // ECMAScript built-ins only: no process, window, fetch, console
vm.runInContext(iife, sandbox);
assert.deepEqual([...sandbox.result], [31, 4080, "Dar es Salaam", "Arusha > Arumeru > Akheri"]);
step("runs in a bare ECMAScript context with no Node or browser globals");

console.log("\nPackage checks passed.");
