# Documentation review · 2026-12-22

[Project overview](../../README.md) · [Systems](../../IA%20system%20documentation/docs/systems/INDEX.md) · [Screens](../../IA%20documentation/docs/INDEX.md) · [Change history](../../CHANGELOG.md)

> **Follow-up, 2026-12-22.** The [two-tab browser check](SESSION-2026-12-22-editor-retry.md) confirmed the editor retry and a persisted write. The [recovery follow-up](SESSION-2026-12-22-snapshot-recovery.md) closed finding 3. The [v18 verification](SESSION-2026-12-22-editor-and-redistribution.md) closed findings 1 and 2. The findings below record the earlier v16 assessment.

## Scope and decisions

The review followed the v16 implementation from price input to a proposed trade and from user confirmation to a saved workspace. The starting tree matched all 93 entries in the v16.1-docs manifest. The delivery folder had no Git metadata, so branch, HEAD, index and staged changes were unavailable. File comparisons use the previous archive as the baseline.

The current guides use English, with exact Spanish controls where readers need to find them on screen. Historical technical notes retain their release-specific outcomes. Generated examples, exact scenario names and AI records retain their source language. The guides link to these records without changing them. Dependencies, caches, runtime data and unrelated directories are outside the documentation inventory. The dependency version checks below read package metadata.

## Results and outstanding issues

| Priority | Finding and evidence | Impact and next check |
| --- | --- | --- |
| Medium | A polled revision can arrive while the [editor](../../web/portfolio-ui.js) is saving. In a local harness with the real editor, simulated controls and mocked HTTP responses, a preview at revision 1 led to save attempts at revisions 1 and 2 after the first attempt failed. Only one preview was requested. | A retry can use a newer revision while retaining the previous confirmation. Reopen the editor and review again. A fix should invalidate failed proposals, bind the save to the reviewed revision and require fresh confirmation. Reproduce with two real browser tabs and delayed responses before closing the issue. The harness verified the request, not a persisted write. |
| Low | [WorkspaceService](../../src/workspace-service.ts) requires a redistribution value when dropping a target, but an unknown nonempty string reached the manual path in an isolated HTTP preview. Omitting the field returned HTTP 400. | The application supplies known options. A direct caller can accidentally submit an unknown method. Check an explicit allowlist in a future implementation and test both preview and save. |
| Low | Startup checks the portfolio inputs and workspace structure but does not validate all funding and receipt metadata. See [storage behavior](../../IA%20system%20documentation/docs/systems/workspace.md#persistence-and-recovery). | Treat files as local application data. If imports from outside the simulator become a requirement, validate the full stored schema and define recovery behavior for duplicate revisions. |

All three findings were open at the end of the v16 documentation review.

## Verification

| Check | Evidence and result |
| --- | --- |
| Core and demo | `npm run demo` returned 1,000 total, a purchase of 200 in AAPL and a sale of 200 in META. Changing META to 100 in the README example reversed the trades at 40 each. |
| Automated suite | `npm run check` ran TypeScript checks and the test suite. All 171 tests passed. Matching runner names to the matrix verified the test IDs independently of the older inventory. |
| Planning | Compared the baseline and new totals, symbols, sides and amounts of the 13 English scenario rows with the corresponding saved JSON. The generated Spanish table stays tied to the [renderer](../../scripts/render-snapshots.ts) and the [hold-label test](../../test/snapshot-labels.test.ts). |
| Removal | An in-memory CLI run selected NVDA, confirmed manual weights of 30/40/30 and matched the [removal fixture](../snapshots/removal-custom.json). Two NVDA shares remained before execution. |
| HTTP and storage | Started an isolated loopback server with an empty data directory. Preview left the directory empty. Saving the adjusted targets created revision 1. Executing the four trades created revision 2 with three holdings and 1,500 total. Restart restored the same portfolio. Doubling AAPL then yielded 1,950. Missing confirmation, stale revision and empty execution returned 400. An extra content-type parameter returned 415. |
| Execution | Independent decimal valuation of saved quantities, market prices and cash matched the before/after totals for S01–S04 at revisions 5, 9, 15 and 19. See the [amounts and scenario limits](../EXECUTION_STRESS_REVIEW.md). |
| Structure | Verified 493 internal links, JSON paths, recorded source digests and version-specific counts. All 30 Markdown files rendered as HTML. Both Mermaid blocks were recognized and checked against the code paths shown. The final diagram layout on GitHub was not tested. The project has no documentation-specific npm script. |
| Limits | This review did not run a fresh visual browser walkthrough or publish a repository. Historical screenshots, controls checked with simulated responses and automated tests have distinct scopes. |

## Runtime references

Checked on 2026-12-22. The [package manifest](../../package.json) specifies Node.js `>=24.12.0 <25`. The local runtime was 24.15.0 with npm 11.16.0. The [lockfile](../../package-lock.json) and installed package metadata matched the exact declared versions of decimal.js 10.6.0, TypeScript 7.1.2 and @types/node 24.19.5.

| Key | Reference | Applicable behavior |
| --- | --- | --- |
| N | [Node 24.15.0 TypeScript](https://nodejs.org/download/release/v24.15.0/docs/api/typescript.html#type-stripping) and [TypeScript noEmit](https://www.typescriptlang.org/tsconfig/noEmit.html) | Node can erase types for the demo. The separate compiler command checks the project without emitting files. The local [compiler configuration](../../tsconfig.json) limits syntax to erasable constructs. |
| F | [Node 24.15.0 file flags](https://nodejs.org/download/release/v24.15.0/docs/api/fs.html#file-system-flags) | The `wx` flag rejects an existing path. This does not coordinate two processes that write different filenames. |
| D | [decimal.js clone](https://mikemcl.github.io/decimal.js/#clone) and [10.6.0 implementation](https://raw.githubusercontent.com/MikeMcl/decimal.js/v10.6.0/decimal.mjs) | A cloned constructor can start from library defaults. The [project](../../src/decimal.ts) sets 80 significant digits and half-even rounding. |
| P | [npm 11 clean install](https://docs.npmjs.com/cli/v11/commands/npm-ci/) | The setup command uses the existing lockfile and disables package install scripts. |
| T | [Node 24.15.0 test runner](https://nodejs.org/download/release/v24.15.0/docs/api/test.html#class-mocktimers) | Mocked time supports deterministic tests. A timer test does not measure browser latency. |

## Coverage

“Reviewed” means that the active claim was checked against the cited code or data. “Historical” preserves the outcome as recorded for that version. “Unchanged” identifies retained evidence. A dash in the reference column means the behavior is local to this project.

| Document or system | Status | Evidence | Reference | Change | Outstanding |
| --- | --- | --- | --- | --- | --- |
| [README](../../README.md) | Reviewed | Example, package scripts and numerical checks | N, D, P | Added navigation and qualified cash and storage coverage | Browser retry above |
| [Assignment checklist](../ASSIGNMENT_CHECKLIST.md) | Reviewed locally | Stock, Portfolio, the plan and test matrix | — | Linked the English scenarios and clarified dialogue format | External acceptance and repository URL unverified |
| [Planner](../../IA%20system%20documentation/docs/systems/portfolio-planning.md) | Reviewed | Stock, capturePrices, planTrades and 13 fixtures | D | Added price and trade walkthroughs | None in reviewed examples |
| [Target removal](../../IA%20system%20documentation/docs/systems/target-removal.md) | Reviewed | RemovalDraft, removalFlow and manual example | F | Compared CLI and workspace policies | Unknown redistribution mode |
| [Workspace](../../IA%20system%20documentation/docs/systems/workspace.md) | Reviewed | Router, services and isolated restart | F | Documented HTTP, quote timing and storage | Metadata validation |
| [Execution](../../IA%20system%20documentation/docs/systems/simulated-execution.md) | Reviewed | simulateExecution and four seed fills | D | Added a worked sequence and rounding example | No live trades |
| [Home](../../IA%20documentation/docs/components/screens/Home.md) | Reviewed | homeUI, portfolioUI, distributionRows and pieData | — | Traced totals and display rounding | No fresh visual run |
| [Market](../../IA%20documentation/docs/components/screens/Market.md) | Reviewed | quoteUpdate, tick and browser polling | T | Explained quote changes and timing | No latency claim |
| [Editor](../../IA%20documentation/docs/components/screens/PortfolioEditor.md) | Reviewed | portfolioUI, search, allocation and simulated failed retry | T | Documented controls and recovery | Reproduce in browser |
| [Execution panel](../../IA%20documentation/docs/components/screens/Execution.md) | Reviewed | executionUI, preview validity and HTTP examples | — | Mapped the three steps | No fresh visual run |
| [Test matrix](../TEST_MATRIX.md) | Reviewed | T001–T171 matched the runner | T | English descriptions and dated scope | Older totals are historical |
| [Execution review](../EXECUTION_STRESS_REVIEW.md) | Reviewed | [Stored S01–S04](../EXECUTION_STRESS_SNAPSHOTS.json) | — | English case descriptions | Only S01 and S02 had historical browser checks |
| [System index](../../IA%20system%20documentation/docs/systems/INDEX.md) and [registry](../../IA%20system%20documentation/docs/systems/systems-registry.json) | Reviewed | Four systems with source and test paths | — | Added navigation and owners | No numeric quality score |
| [Screen index](../../IA%20documentation/docs/INDEX.md) and [registry](../../IA%20documentation/docs/components/components-registry.json) | Reviewed | Four screen factories and their local imports | — | Indexed dependencies and indirect checks | No committed end-to-end browser suite |
| [Knowledge base](../project-knowledge-base.json) | Reviewed | Package metadata and linked implementation files | N, F, D | Mapped decisions and verification paths | Recheck versions on upgrades |
| [Changelog](../../CHANGELOG.md) | Reviewed | Documentation diff against the prior archive | — | Recorded documentation changes only | No release performed |
| [Release history](../CHANGES.md) | Historical | v1 through v16 implementation notes | — | English translation | Historical API examples are version-specific |
| [Early checklists](../CHECKLIST.md) | Historical | v2–v6 checks | — | English translation | Earlier approvals remain historical |
| [v5](../WEB_REVIEW.md) | Historical | Local HTTP walkthrough and cancellation | — | English translation | Original limits retained |
| [v6](../WORKSPACE_V6.md) | Historical | Multi-portfolio and market checks | — | English translation | Visual check incomplete in v6 |
| [v7](../HOME_V7.md) | Historical | Dashboard and portfolio totals | — | English translation | Original limits retained |
| [v9](../SIMULATED_EXECUTION.md) | Historical | Simulated fills and storage | — | English translation | Original limits retained |
| [v11](../SEARCH_EDITOR_V11.md) | Historical | Debounce and search | T | English translation | Original limits retained |
| [v12](../PROGRESS_LAYOUT_V12.md) | Historical | Indicator placement | — | English translation | Earlier suite count retained |
| [v13](../NORMALIZE_ALLOCATION_V13.md) | Historical | Normalization and zero totals | — | English translation | [Test inventory](../TEST_INVENTORY.json) stays at 153 |
| [v14](../WIZARD_V14.md) | Historical | Editor navigation | — | English translation | Adjustment issue addressed in v15 |
| [v15](../FINAL_REVIEW_V15.md) | Historical | Imported funding regression | — | Unchanged | Original results retained |
| [Generated examples](../SNAPSHOTS.md) | Unchanged | Scenario JSON, renderer and T171 | — | English interpretation in the planning guide | Regeneration intentionally excluded |
| [Collaboration record](../AI_COLLABORATION.md) and [dialogue](../AI_CONVERSATION.md) | Historical | Byte comparison against v16.1-docs | — | Unchanged | Edited selection through v15 |
