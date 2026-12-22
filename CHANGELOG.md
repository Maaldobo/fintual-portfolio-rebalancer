# Changelog

## [Unreleased]

### Fix

- The editor clears approval after a failed save or revision change. It keeps the draft for a fresh review.
- Preview and save reject unknown redistribution methods with HTTP 400. Both supported methods retain the existing holdings.

### Files changed

| Files | Change |
| --- | --- |
| [Editor](web/portfolio-ui.js) and [editor tests](test/editor-retry.test.ts) | Bound each save to its reviewed revision and resolved values. |
| [Workspace service](src/workspace-service.ts) and [HTTP tests](test/redistribution-http.test.ts) | Checked the method before processing the draft and verified persistence after a restart. |
| [Guides](README.md), [test matrix](docs/TEST_MATRIX.md) and [verification notes](docs/sessions/SESSION-2026-12-22-editor-and-redistribution.md) | Recorded 199 passing automated tests and the separate two-tab check. |

## v17

### Snapshot recovery

The simulator now validates historical funding and the last execution receipt on startup and before saving a workspace. It rejects duplicate revisions within either snapshot family and reports the filenames. The [recovery review](docs/sessions/SESSION-2026-12-22-snapshot-recovery.md) covers the storage changes and 18 new tests. All 189 tests passed.

### Browser verification

A [two-tab check](docs/sessions/SESSION-2026-12-22-editor-retry.md) reproduced a save with stale confirmation after a delayed request failed. The issue was open at the end of v17.

## v16.2-docs

### Docs

The English guides follow the same four-stock account from target removal to execution. The example explains why NVDA stays in the holdings after its target disappears and where the rounding balance goes after a trade.

- [System guides](IA%20system%20documentation/docs/systems/INDEX.md) cover the planner, target removal, local HTTP service and simulated execution.
- [Screen guides](IA%20documentation/docs/INDEX.md) use the Spanish controls shown by the application and explain them in English.
- The [planning scenarios](IA%20system%20documentation/docs/systems/portfolio-planning.md#planning-scenarios) summarize 13 saved examples. The [test matrix](docs/TEST_MATRIX.md) and [execution review](docs/EXECUTION_STRESS_REVIEW.md) distinguish automated checks from earlier browser observations.

### Files changed

| Path | Change |
| --- | --- |
| [README](README.md) and [assignment checklist](docs/ASSIGNMENT_CHECKLIST.md) | Added review paths and clarified test scope, recovery and AI disclosure. |
| [Systems](IA%20system%20documentation/docs/systems/INDEX.md) and [screens](IA%20documentation/docs/INDEX.md) | Added guides, source links, data flow and sequence diagrams, and registries. |
| [Knowledge base](docs/project-knowledge-base.json) and [documentation review](docs/sessions/SESSION-2026-12-22-portfolio-documentation.md) | Recorded source ownership, reproducible checks and outstanding issues. |
| [Technical history](docs/CHANGES.md) and [earlier checklists](docs/CHECKLIST.md) | Translated release notes and supporting technical reviews. Each result retains its original release scope. |

The application remains at v16. Runtime code, tests, generated fixtures and the two AI records are unchanged in this documentation update.

## Earlier releases

[Implementation history](docs/CHANGES.md) · [v15 review](docs/FINAL_REVIEW_V15.md) · [v14 workflow review](docs/WIZARD_V14.md)
