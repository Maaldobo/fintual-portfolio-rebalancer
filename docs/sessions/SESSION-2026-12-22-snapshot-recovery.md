# Snapshot recovery · 2026-12-22

[Storage guide](../../IA%20system%20documentation/docs/systems/workspace.md#persistence-and-recovery) · [Test matrix](../TEST_MATRIX.md) · [Original findings](SESSION-2026-12-22-portfolio-documentation.md)

**Finding 3 closed in `1d92163`.** The simulator used to accept invalid funding and execution receipts. When two files claimed the same revision, the selected file could depend on directory order. Recovery now stops on either problem and preserves the files for inspection.

## Decisions

- The [snapshot reader](../../src/snapshot-store.ts) validates every matching file in each family. It compares internal revisions, including older revisions, before returning the latest valid state. The two families can use the same revision independently.
- The [workspace model](../../src/workspace-model.ts) checks saved accounts, quotes and the last execution both on restore and before saving. It preserves the extra precision of imported funding. The [legacy service](../../src/web-service.ts) still reads old files that omit cash.
- The receipt must describe a possible previous account. For example, buying two shares at 50 for a total of 100 is arithmetically correct. If the current account holds just one share, reversing that purchase gives a negative starting quantity. The validator rejects it. A sale of the entire position is valid even if the symbol has since disappeared from the holdings.
- Later quote and target changes leave the receipt intact. Reversing a fill uses its recorded price so a later market move cannot invalidate an otherwise consistent receipt.

## Verification

The same [18 tests](../../test/storage-validation.test.ts) ran against the previous source and the fix in isolated directories. T173, T179, T186 and T189 are compatibility checks.

| Source | Check | Passed | Failed |
| --- | --- | ---: | ---: |
| `43f6b9d` | New cases only | 4 | 14 |
| `1d92163` | New cases only | 18 | 0 |
| `1d92163` | Full automated suite | 189 | 0 |

Run `node --test test/storage-validation.test.ts` for the focused cases or `npm run check` for type checking and the full suite.

Two additional checks are outside the automated count.

1. Restoring the [browser run](SESSION-2026-12-22-editor-retry.md) one revision at a time reproduced totals of 2,100, 2,100 and 1,500. The second snapshot retained the edited targets.
2. Importing ten positions with both price and quantity set to `999999999999.99999999` and cash set to `999999999999.9999999999999999` preserved historical funding of `10000000000000999999800000.0000000000000009` across a restart.

## Recovery limits and remaining findings

Stop the server and keep the original directory intact. Compare conflicting files in a copy against a trusted backup or the last confirmed activity. Verify the selected revision, balances, targets and receipt before resuming. A consistent snapshot cannot prove its own origin or reconstruct missing history. The simulator does not repair files or coordinate concurrent writers. Run one server per data directory.

At the end of v17, the [two-tab retry](SESSION-2026-12-22-editor-retry.md) and the fallback to manual redistribution for an unknown method were still open. The [v18 verification](SESSION-2026-12-22-editor-and-redistribution.md) covers both fixes.
