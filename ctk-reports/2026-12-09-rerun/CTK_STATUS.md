# Product Catalog CTK Status Report

Run date: 2026-12-09  
Branch: `sanju_working`

## Result

No new CTK suite completed in this run. The three report sets below are the latest completed runs, from 2026-11-25. The code changes made after those runs have not been validated by CTK, so an all-pass result cannot be reported.

| Suite | Requests | Assertions passed | Assertions failed |
| --- | ---: | ---: | ---: |
| TMF620 v4.1 | 44 | 1,324 / 2,139 | 815 |
| TMF637 v4.0 | 6 | 21 / 33 | 12 |
| TMF638 v4.0 | 10 | 109 / 154 | 45 |

## Latest Completed CTK Files

- TMF620: `ctk-reports/2026-11-25-rerun/TMF620-v4/htmlResults.html` and `jsonResults.json`
- TMF637: `ctk-reports/2026-11-25-rerun/TMF637-v4/htmlResults.html` and `jsonResults.json`
- TMF638: `ctk-reports/2026-11-25-rerun/TMF638-v4/htmlResults.html` and `jsonResults.json`

## Failures in the Latest Completed Run

- TMF620 returned 404 for ProductSpecification and ProductOfferingPrice routes. ProductOffering also lacked CTK-required fields and did not support the tested POST, PATCH, and DELETE operations.
- TMF637 responses lacked the ProductOffering and relatedParty attributes. The CTK status filter also ran with an empty status value and received 400.
- TMF638 v4 requests returned 404 because the service only exposed its v5 routes at that time.

## Code Changes Since That Run

The working tree now contains ProductSpecification and ProductOfferingPrice routes, ProductOffering create/update/delete handling, ProductOffering references in seeded catalog entries, additional TMF637 Product fields, and an authenticated TMF638 v4 Service route. Syntax checks passed for 23 JavaScript files, and the Express app module loaded successfully. These checks do not establish CTK conformance.

## CTK Runner Status

Docker Desktop's daemon is unavailable. `docker info` reports that it cannot connect to the Docker named pipe, the Docker Desktop service is stopped, and WSL reports no installed distributions. No new HTML or JSON CTK results were produced.
