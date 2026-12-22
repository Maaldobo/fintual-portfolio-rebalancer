# Historical review of v15

For current checks, see the [assignment checklist](ASSIGNMENT_CHECKLIST.md) and [test matrix](TEST_MATRIX.md).

## Adjustment regression

Two valid eight-decimal inputs, price `1.00000001` and quantity `1.00000001`, produce an exact historical portfolio value of `1.0000000200000001`. Workspace migration retains that value as initial funding. In v14, the new Details step applied the new-deposit limit of eight decimals to this immutable historical field, preventing adjustment.

`detailsError(name, funds, mode)` now distinguishes `create` (the default) from `adjust`. Creation still validates positive funding with at most eight decimals. Adjustment validates the editable name and leaves stored funding validation to the server, which already rejects any change to that historical value. The UI selects the mode from the existing portfolio ID. No monetary rounding or change to the financial core was introduced.

Three new regression tests verify exact migration/preview/save/reload, rejection of invalid new funding, name validation and rejection of tampered historical funding without writes. The first regression failed against v14 before the fix and passed after it. Those three tests supplement the prior 158 tests: **161 tests and type checking pass**.

## Documentation correction

The README explicitly states that startup parses and validates every matching workspace snapshot, restores the highest revision only when all are valid, and stops on a malformed/invalid matching snapshot. There is no automatic corruption recovery. This describes existing behavior; no recovery feature was added.

## Browser and persistence checks

An isolated browser session with synthetic data followed the previously failing historical adjustment through Details, Allocation, Confirmation and Save. Its JSON retained initial funding `1.0000000200000001`, quantity `1.00000001` and zero cash. Creation still rejected both that sixteen-decimal amount as a new deposit and zero funding.

The walkthrough also verified valid creation, back navigation, explicit proportional balancing, stock search, target removal, confirmation reset, stale-price invalidation, a confirmed rebalance after AAPL increased tenfold and TSLA fell 99.9%, no-op blocking, reload and cancellation. Six persisted workspace snapshots were compared with an independent Python decimal calculation. The execution conserved exactly `4600.5679011744440839`, including final cash `0.0000000696726639`. Visible quantities, percentages and pie boundaries matched the JSON within their display precision. Small cash remained exact without a 0.00% legend entry. No console errors were observed at the end.

These browser checks are separate from the 161 automated tests. Private screenshots, QA data and the comparison script are not part of the public project. Tests do not establish broker correctness or production financial readiness.

## Standalone deliverable

Application code, tests, examples, stored synthetic example snapshots, package/lockfile and disclosure documentation now live together in this project directory. The candidate's CV, application records, local workspace data, QA evidence, caches and previous archives remain outside the deliverable. Local dependencies installed for validation are ignored and excluded from the ZIP.

The frozen release ZIP was extracted into a separate clean directory, installed from the lockfile using the offline package cache with install scripts disabled, then passed type checking, all 161 tests and the documented demo. This verifies the local archive, not an unpublished GitHub clone. The demo returned total 1000, BUY AAPL 200 and SELL META 200.

## Scope of this review

The results above describe the local v15 archive before the additional regression tests in v16. No remote repository was tested during that review.
