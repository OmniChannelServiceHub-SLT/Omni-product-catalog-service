# temp_2 CTK Final Report

## Result

**PASS — all three CTK suites completed with zero failed assertions** against `temp_2` on 2026-12-28.

| Suite | Requests | Assertions | Failed assertions | Pass rate | Result |
| --- | ---: | ---: | ---: | ---: | --- |
| TMF620 v4.0 | 44 | 853 | 0 | 100% | PASS |
| TMF637 v4.0 | 6 | 36 | 0 | 100% | PASS |
| TMF638 v4.0 | 10 | 158 | 0 | 100% | PASS |
| **Total** | **60** | **1,047** | **0** | **100%** | **PASS** |

The Postman CTK collections and their assertion scripts were run through Newman against `http://127.0.0.1:13006`. Only the collection base URLs and bearer token were set for the local test target. Docker Desktop’s Linux engine was unavailable, so Newman ran the collections directly. The TMF638 suite targets the service’s v4 inventory surface; voice provisioning remains on its separate v5 surface.

## Changes on `temp_2`

- Added TMF620 ProductSpecification and ProductOfferingPrice resources with collection retrieval, filtering, ID retrieval, POST, PATCH, and DELETE behavior.
- Completed ProductOffering mandatory attributes and CRUD behavior required by TMF620 v4.
- Completed the TMF637 Product response profile and status filtering for existing usage snapshots.
- Added a TMF638 v4 inventory surface with authenticated owner-scoped retrieval and isolated storage, preserving the existing v5 voice-provisioning model.

## Test setup and cleanup

The service used the configured development MongoDB database on port 13006. A development-only `ctk` principal mapped to the existing sample subscriber for the TMF637 run. Test-created ProductSpecification and Service records were removed by exact IDs after the suites completed. Temporary run files containing the short-lived test token were removed.

## Earlier evidence

The archived 2026-11-25 reports recorded failures before these changes. They are retained for comparison: [TMF620](2026-11-25-rerun/TMF620-v4/htmlResults.html), [TMF637](2026-11-25-rerun/TMF637-v4/htmlResults.html), [TMF638](2026-11-25-rerun/TMF638-v4/htmlResults.html). The older endpoint smoke matrix is not used as the CTK result.
