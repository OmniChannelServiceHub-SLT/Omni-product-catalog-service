# Product Catalog CTK Status

Run date: 2026-12-14  
Branch: `sanju_working_testing_new`

## Result

All three v4 CTK suites passed. The runners reported zero failed requests, scripts, and assertions.

| Suite | CTK image | Requests | Assertions passed | Assertions failed |
| --- | --- | ---: | ---: | ---: |
| TMF620 | `tmforumorg/tmf620-v4.1.0-ctk:1.0.1` | 44 | 3,093 / 3,093 | 0 |
| TMF637 | `tmforumorg/tmf637-v4.0.0-ctk:1.0.1` | 6 | 36 / 36 | 0 |
| TMF638 | `tmforumorg/tmf638-v4.0.0-ctk:1.0.1` | 10 | 150 / 150 | 0 |
| **Total** |  | **60** | **3,279 / 3,279** | **0** |

## Suite reports

- TMF620: `TMF620-v4/reports/htmlResults.html` and `TMF620-v4/reports/jsonResults.json`
- TMF637: `TMF637-v4/reports/htmlResults.html` and `TMF637-v4/reports/jsonResults.json`
- TMF638: `TMF638-v4/reports/htmlResults.html` and `TMF638-v4/reports/jsonResults.json`

Bearer credentials were redacted from the exported reports, and temporary configs were removed from the working tree. The branch history still contains the temporary config in commit `31e89d2`; its short-lived token should be treated as exposed. CTK ran against an isolated MongoDB database, which was dropped afterward.

## Fixes validated

- Empty optional query, field-selection, and pagination values are treated as omitted across the exercised TMF620, TMF637, and TMF638 handlers.
- TMF637 Product responses include the CTK-required product characteristics and RelatedParty reference; the product list supports `id` and empty `status` filters.
- The TMF620 ProductSpecification, ProductOfferingPrice, and ProductOffering operations and the TMF638 v4 Service route passed their suites.

The previous saved run (2026-11-25) showed 815 TMF620 failures, 12 TMF637 failures, and 45 TMF638 failures. The stored TMF620 JSON recorded 815 failures, rather than the separately reported 875.
