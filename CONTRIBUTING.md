# Contributing

Thank you for helping to improve TanzaniaGeo. It is a free, community-driven
project, and contributions of every kind are welcome: bug fixes, improvements,
tests, documentation, and integrations built on this package.

## Ways to contribute

| You want to                                     | Do this                                                                                                                      |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Report a bug in this package                    | Open an issue with the _Bug report_ template                                                                                 |
| Suggest an improvement or a new feature         | Open an issue with the _Feature request_ template                                                                            |
| Report a wrong, missing or misplaced place name | Open a _Data correction_ issue in [tanzania-geo-data](https://github.com/TanzaniaDevKit/tanzania-geo-data/issues/new/choose) |
| Fix or add something yourself                   | Open a pull request; the sections below say what it needs                                                                    |
| Report a security problem                       | Follow [SECURITY.md](SECURITY.md); do not open a public issue                                                                |

## Where a change belongs

| You want to change                                                 | Where                                                                                   |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| A place name, a missing or misplaced ward                          | The data repository, `tanzania-geo-data`. Never here.                                   |
| What a function returns, how search ranks, how names match         | The API contract in the data repository first (`docs/api-contract.md`), then every SDK. |
| JavaScript-specific behaviour: types, packaging, performance, docs | Here.                                                                                   |

`data/` and `src/generated/` are produced by scripts. A pull request that edits
them by hand will fail CI.

## Working on the code

```bash
npm install
npm run check
```

Requirements for a change:

- `npm run check` passes.
- New behaviour has a test. Shared behaviour is tested by the contract fixtures;
  JavaScript-specific behaviour goes in `test/api.test.ts`.
- No runtime dependencies, and no Node.js or browser APIs in `src/`. The source
  is compiled against the ES2021 library only, so using one is a type error.
- Nothing executes at import time. Data is decoded on first use, per level, so
  that unused levels can be removed by bundlers. `npm run test:package` checks
  the resulting bundle sizes.

## Updating the dataset

1. A new dataset release is made in the data repository.
2. `npm run data:sync` copies it into `data/` and verifies every checksum.
3. `npm run data:generate` regenerates `src/generated/`.
4. Update `tanzaniaGeo.datasetVersion` in `package.json`, the version table in
   `README.md`, and `CHANGELOG.md`.
5. `npm run check`.

Until the data repository publishes tagged releases, `data:sync` reads a local
checkout (`../tanzania-geo-data` or `$TANZANIA_GEO_DATA_DIR`). It should be
changed to fetch a tagged release once one exists.

## Versioning

| Change                                                            | Version |
| ----------------------------------------------------------------- | ------- |
| A function removed or renamed; a result changes for the same data | major   |
| New function or option; a new dataset minor version               | minor   |
| Fixes, documentation, performance                                 | patch   |
| A new dataset major version (identifiers retired or moved)        | major   |

## Releasing

A release is a deliberate step taken by a maintainer. Nothing publishes on its own.

1. The status of the bundled dataset is settled in the data repository, and
   `DATA-NOTICE.md` says so. The MIT License of the software does not cover it.
2. In `package.json`: remove `"private": true`.
3. Update the version and `CHANGELOG.md`; run `npm run check`.
4. Commit, tag `v<version>`, push, and publish a GitHub release for the tag.

Publishing the GitHub release runs `.github/workflows/publish.yml`, which
repeats every check and runs `npm publish --provenance` using npm trusted
publishing (OIDC). No npm token is stored in the repository. Trusted publishing
must first be configured for the package on npmjs.com.

## Conduct and security

See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and [SECURITY.md](SECURITY.md).
