# Integrated interface and validation · v5

## Running the build

```sh
npm ci --ignore-scripts
npm run check
npm run web
```

Open the `127.0.0.1` address printed by the server. It selects an available port automatically and listens only on loopback. The package excludes the state generated during testing. With no `data/` directory, the initial portfolio contains AAPL/MSFT/NVDA/AMZN with target weights of 25/35/15/25.

## How the interface connects to the core

- `web/server.ts` serves the HTML, CSS, JavaScript and endpoints for state, preview and save from the same origin.
- `src/web-service.ts` calls `Portfolio` and `RemovalDraft`. The interface displays the percentages and trades returned by the server and leaves the financial calculations to the core.
- Each percentage edit schedules a preview after 140 ms. `web/reactivity.mjs` ignores stale responses. Editing or canceling invalidates earlier requests. Saving requires a valid proposal and explicit confirmation.
- The pie charts show the saved and proposed target allocations. The table displays share counts, current values, target weights and trade amounts. Only the chart drawing step converts values to `Number`. The plan retains decimal precision.
- Saving creates `data/portfolio-<revision>-<uuid>.json` with exclusive file creation. The active state changes only after a successful write. A stale revision cannot overwrite a newer one.
- At startup the server validates the files and restores the highest revision. A new browser session reads that state through `GET /api/state`.

## Chrome walkthrough

1. Removing NVDA freed 15 percentage points. The remaining manual weights initially totaled 85 and stayed blocked at 95. When the weights reached AAPL 30/MSFT 40/AMZN 30, the table and pie chart updated.
2. Before saving, the active targets remained 25/35/15/25. On a portfolio worth 1,500, the plan proposed selling 150 worth of AAPL and 200 of NVDA to buy 200 of MSFT and 150 of AMZN.
3. The save button remained disabled until the confirmation box was checked. Saving created revision 1 and wrote a JSON file. Reloading restored the 30/40/30 distribution.
4. Removing AAPL from that revision with proportional redistribution proposed 57.14285714% MSFT and 42.85714286% AMZN. The weights totaled exactly 100.
5. Cancellation was tested both during editing and at confirmation. Both paths preserved revision 1, the single JSON file, its hash and the active distribution. The proportional proposal remained unsaved.

Screenshots and file checks remain in the private review records outside the distribution package because full captures include the browser frame and other tabs.

## Tests and limits

All 93 automated tests and the type check passed. The nine additional web tests covered previews without mutation, JSON writes, recovery after restart, write errors, rejection of invalid or unconfirmed saves, stale revisions, out-of-order responses, cancellation and the HTTP flow. The eight visual observations were counted separately from the automated tests.

The application runs locally in one process using synthetic data. It places no orders, requests no live market prices and makes no changes to financial accounts. A crash during a partial write can leave a corrupt file that blocks startup. This prevents silent data loss from skipping damaged files. Run only one server per `data/` directory. The interface handles removal and redistribution. The core `configure` method also supports adding and editing positions.

The layout check used desktop Chrome at its existing 80% zoom level. It covered one browser and no mobile devices.
