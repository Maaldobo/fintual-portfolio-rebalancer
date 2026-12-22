# Simulator screen guide

[Project overview](../../README.md) · [System guides](../../IA%20system%20documentation/docs/systems/INDEX.md) · [Screen registry](components/components-registry.json)

Run `npm run web` and open the loopback address printed in the terminal. The simulator displays Spanish labels. The steps below use those labels so that you can find the matching controls.

| Screen | What to look for | State change |
| --- | --- | --- |
| [Home and active portfolios](components/screens/Home.md) | **Inicio** shows the total, market tiles and current holdings beside saved targets. | Reading a workspace can trigger a scheduled market update. |
| [Market](components/screens/Market.md) | **Mercado** lets you simulate all ten prices or edit one quote. | The server revalues every portfolio from the shared market. |
| [Create or adjust](components/screens/PortfolioEditor.md) | **Ajustar** opens details, distribution and confirmation. | A new portfolio gets initial holdings. Editing an existing portfolio preserves its quantities and cash. |
| [Review and execute](components/screens/Execution.md) | **Rebalancear simulado** shows trades, the proposed result and a confirmation step. | Confirming a valid plan writes the holdings, cash and latest simulated receipt. |

## Which value am I looking at?

- **Fondos iniciales** is the original funding. It stays fixed even if prices change.
- **Valor actual** includes the latest value of the shares plus cash. The home total adds these values before display rounding.
- **Objetivo** is the saved percentage for a stock. **Actual** reflects the shares held at the latest quote. The two can diverge after price changes or target edits.
- **Saldo** is uninvested cash. The chart can hide a label that rounds to zero while the stored amount remains positive.

## How the screens stay in sync

The [page markup](../../web/index.html) and [styles](../../web/style.css) define the controls. The [browser coordinator](../../web/app.js) passes state to each screen, accepts the result of a successful write and polls the workspace every five seconds. The [shared client](../../web/common.js) translates error responses into messages.

The [allocation](../../web/allocation.mjs), [search](../../web/quote-search.mjs), [distribution](../../web/distribution.mjs) and [presentation](../../web/presentation.mjs) helpers handle editing and display. The [preview helper](../../web/reactivity.mjs) ignores outdated asynchronous results. The server owns trade calculations and file writes.

**If a portfolio save fails**, the editor keeps the draft and clears confirmation. Review the latest proposal and approve it again before retrying. The [two-tab verification](../../docs/sessions/SESSION-2026-12-22-editor-and-redistribution.md) covers a price change while a save was pending.

See [the HTTP contract](../../IA%20system%20documentation/docs/systems/workspace.md) for request examples and [the review notes](../../docs/sessions/SESSION-2026-12-22-portfolio-documentation.md) for verification limits.
