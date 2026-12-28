# temp_2 CTK Final Report

## Scope

- Repository: Omni Product Catalog Service
- Branch: `temp_2` (tracks `origin/temp_`)
- HEAD: `410e29a22c26def63bda9db62334e08f5914bbff` (`update`, 2026-11-25)
- CTK suites present in archived evidence: TMF620 v4, TMF637 v4, and TMF638 v4.

## Result

**The APIs do not currently pass all CTKs.** The latest archived rerun in this checkout is dated 2026-11-25 and reports assertion failures in every suite. No code was changed in this run.

| Suite | Requests | Assertions | Failed assertions | Pass rate | Result |
| --- | ---: | ---: | ---: | ---: | --- |
| TMF620 v4 | 44 | 2,139 | 815 | 61.9% | FAIL |
| TMF637 v4 | 6 | 33 | 12 | 63.6% | FAIL |
| TMF638 v4 | 10 | 154 | 45 | 70.8% | FAIL |

Request execution completed for each suite; assertion failures mean those requests did not conform. The archived CTK run used a TMF638 v4 suite while the service mounts its Service API at v5, so the TMF638 result is diagnostic and is not a version-matched conformance result.

## Main known gaps

- **TMF620:** ProductSpecification and ProductOfferingPrice resources are absent; ProductOffering CRUD and mandatory fields/filters are incomplete.
- **TMF637:** Standard collection filtering and complete mandatory Product response attributes are incomplete.
- **TMF638:** The service uses v5 while the archived suite is v4; the service collection and required Service profile/filters are incomplete.
- The older full report also records 18 selected legacy endpoint smoke checks passing. Those checks are not CTK conformance and do not override the failures above.

## Fresh-run status

A fresh CTK run could not be started in this environment: Docker reports that the Docker Desktop Linux engine pipe is missing. There is also no listener on the service or MongoDB ports (3005 and 27017), so the CTKs have no running target here. The figures above are archived results from `ctk-reports/2026-11-25-rerun/`, not results from a new execution today.

## Evidence

- TMF620: [raw CTK JSON](2026-11-25-rerun/TMF620-v4/jsonResults.json), [HTML report](2026-11-25-rerun/TMF620-v4/htmlResults.html)
- TMF637: [raw CTK JSON](2026-11-25-rerun/TMF637-v4/jsonResults.json), [HTML report](2026-11-25-rerun/TMF637-v4/htmlResults.html)
- TMF638: [raw CTK JSON](2026-11-25-rerun/TMF638-v4/jsonResults.json), [HTML report](2026-11-25-rerun/TMF638-v4/htmlResults.html)
- Earlier detailed gap analysis: [PRODUCT_CATALOG_CTK_REPORT.md](PRODUCT_CATALOG_CTK_REPORT.md)
