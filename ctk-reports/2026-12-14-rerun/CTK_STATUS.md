# Product Catalog CTK Status

Run date: 2026-12-14  
Branch: `sanju_working_testing_new`  
Commit: `7511109`

## Current result

No fresh CTK suite completed on this date. A new all-pass result cannot be claimed.

The latest saved CTK execution is from 2026-11-25:

| Suite | Requests | Assertions passed | Assertions failed |
| --- | ---: | ---: | ---: |
| TMF620 v4.1 | 44 | 1,324 / 2,139 | 815 |
| TMF637 v4.0 | 6 | 21 / 33 | 12 |
| TMF638 v4.0 | 10 | 109 / 154 | 45 |

The detailed saved TMF620 result records 815 failures. This differs from the 875 count reported separately.

## Code updates on this branch

- Empty optional filter, field-selection, and pagination query values are treated as omitted across the TMF620, TMF637, and TMF638 handlers exercised by these suites.
- TMF637 Product list responses now include `isBundle`, `isCustomerVisible`, `productCharacteristic`, and a flat TMF RelatedParty reference. The purchased-product listing also accepts the `id` filter.
- The TMF620 ProductSpecification, ProductOfferingPrice, and ProductOffering handlers and the TMF638 v4 Service route are present on this branch.

## Local verification

- `node --check` passed for the modified JavaScript files.
- Loading the Express app with the local `.env` passed.
- `git diff --check` passed.

## CTK runner blocker

Docker Desktop is not exposing an accessible Linux engine. The Windows Docker service is running, but `docker info` still fails with `permission denied` for `npipe:////./pipe/dockerDesktopLinuxEngine`, and `docker desktop status` cannot retrieve engine status. A local Windows access check also hit an out-of-memory error. The CTK images therefore could not be run, and these code changes remain unvalidated by a fresh CTK execution.

The latest saved result files are under `ctk-reports/2026-11-25-rerun/`.
