#!/usr/bin/env node
// Vendors one release of the canonical dataset into ./data and verifies it.
//
//   node scripts/sync-data.mjs            copy from the data repository, verifying checksums
//   node scripts/sync-data.mjs --verify   verify the vendored copy only (used in CI)
//
// The data repository is ../tanzania-geo-data, or $TANZANIA_GEO_DATA_DIR.
// Nothing in ./data is ever edited by hand: corrections are made in the data
// repository and arrive here through this script.

import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "data");

// vendored name -> path in the data repository
const DATASET_FILES = {
  "regions.json": "data/generated/regions.json",
  "districts.json": "data/generated/districts.json",
  "wards.json": "data/generated/wards.json",
};
const OTHER_FILES = {
  "dataset.json": "data/metadata/dataset.json",
  "contract.json": "fixtures/contract.json",
  "search-fold.json": "fixtures/search-fold.json",
};

const sha256 = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

function fail(message) {
  console.error(`data: ${message}`);
  process.exit(1);
}

/** Checks the vendored files against dataset.json and the lock file. */
function verify() {
  const dataset = readJson(join(dataDir, "dataset.json"));
  const lock = readJson(join(dataDir, "lock.json"));
  for (const [name, source] of Object.entries(DATASET_FILES)) {
    const expected = dataset.files[source]?.sha256;
    if (!expected) fail(`dataset.json has no checksum for ${source}`);
    if (sha256(join(dataDir, name)) !== expected) {
      fail(`${name} does not match the checksum in dataset.json`);
    }
  }
  for (const name of [...Object.keys(DATASET_FILES), ...Object.keys(OTHER_FILES)]) {
    if (sha256(join(dataDir, name)) !== lock.files[name]) {
      fail(`${name} does not match data/lock.json; run \`npm run data:sync\``);
    }
  }
  const contract = readJson(join(dataDir, "contract.json"));
  if (contract.dataset_version !== dataset.dataset_version) {
    fail(
      `contract fixtures are for dataset ${contract.dataset_version}, data is ${dataset.dataset_version}`,
    );
  }
  if (lock.datasetVersion !== dataset.dataset_version)
    fail("lock.json names another dataset version");
  const pkg = readJson(join(root, "package.json"));
  if (pkg.tanzaniaGeo.datasetVersion !== dataset.dataset_version) {
    fail(`package.json declares dataset ${pkg.tanzaniaGeo.datasetVersion}`);
  }
  if (pkg.tanzaniaGeo.contractVersion !== contract.contract_version) {
    fail(`package.json declares contract ${pkg.tanzaniaGeo.contractVersion}`);
  }
  return { dataset, contract };
}

if (!process.argv.includes("--verify")) {
  const source = resolve(
    process.env.TANZANIA_GEO_DATA_DIR ?? join(root, "..", "tanzania-geo-data"),
  );
  if (!existsSync(join(source, "data/metadata/dataset.json"))) {
    fail(`no dataset found at ${source}; set TANZANIA_GEO_DATA_DIR`);
  }
  mkdirSync(dataDir, { recursive: true });
  const files = {};
  for (const [name, relative] of Object.entries({ ...DATASET_FILES, ...OTHER_FILES })) {
    copyFileSync(join(source, relative), join(dataDir, name));
    files[name] = sha256(join(dataDir, name));
  }
  const dataset = readJson(join(dataDir, "dataset.json"));
  const contract = readJson(join(dataDir, "contract.json"));
  const lock = {
    datasetVersion: dataset.dataset_version,
    schemaVersion: dataset.schema_version,
    contractVersion: contract.contract_version,
    files,
  };
  writeFileSync(join(dataDir, "lock.json"), `${JSON.stringify(lock, null, 2)}\n`);
}

const { dataset, contract } = verify();
console.log(
  `data: dataset ${dataset.dataset_version}, contract ${contract.contract_version} ` +
    `(${contract.case_count} cases), checksums verified`,
);
