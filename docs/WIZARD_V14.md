# Step-by-step portfolio workflows · v14

## Create and adjust

**Crear** (create) and **Ajustar** (adjust) shared three steps, **Datos → Distribución → Revisar y confirmar** (details, allocation, review and confirmation). **Anterior** (back) preserved the name, funds, selection and weights. Existing initial funds stayed read-only. Blank fields during creation retained the proposed automatic values for review before saving.

When weights fell short of or exceeded 100%, **Balancear en proporción** (balance proportionally) appeared beside **Acciones seleccionadas** (selected stocks). It retained the exact normalization from v13. Progress appeared below the chart and legend during editing and stayed visible in review. **Revisar portafolio** (review portfolio) appeared only in **Distribución**. The last step showed targets, the plan and controls to go back or save. **Guardar** (save) required explicit confirmation. Adjusting targets executed no trades.

## Simulated execution

**Rebalancear simulado** (simulated rebalancing) followed **Operaciones → Resultado → Confirmar** (trades, result, confirmation). The first step showed sales and purchases and allowed recalculation. The second compared quantities before and after execution and displayed cash and a pie chart. The final step summarized the result and required confirmation. Going back cleared the checkbox. A new revision invalidated the plan and returned the user to **Operaciones**. A plan with no executable changes blocked further progress. **Cancelar** (cancel) wrote no JSON.

The interface displayed one step at a time and hid the portfolio cards during the workflow. **Nuevo portafolio** (new portfolio) was disabled to protect the draft. The market controls remained accessible. A price change invalidated earlier proposals. Canceling or saving restored the cards.

## Small cash balances

`pieData` hid the **Saldo** (cash) label only when the displayed percentage rounded to 0.00% at two decimal places. The balance still contributed to the denominator and the calculated slice. Text, totals and JSON retained the exact cash amount. Small stock positions kept their labels, as did cash balances with a visible percentage, including a 100% cash portfolio. Zero and negative values produced no slices.

## Verification

Type checking and 158 tests passed, including 153 previous tests and five new presentation and input validation tests. The new tests covered tiny cash balances without changing the denominator, visible cash and 100% cash, small stock positions, negative-zero labels and invalid initial data. A separate browser walkthrough checked step transitions.

The isolated walkthrough used synthetic data.

1. Create a portfolio with `1000.12345678` and normalize 20/30/0/0 → 40/60/0/0. Go back and verify that the data remains. Save only after confirmation.
2. Adjust the portfolio by removing MSFT and adding TSLA through search. Normalize 30/20 → 60/40.
3. Walk through all three simulation steps. Verify that going back clears confirmation, a plan without executable changes cannot advance and canceling writes nothing.
4. Change AAPL from 200 → 2000 and verify that the previous confirmation becomes invalid. Confirm a new rebalance and reload to check persistence. The final summary included targets with a weight of 0%.

An independent comparison of five JSON snapshots verified exact value conservation at `1000.12345678` for the first execution and `6400.79012278` after the price change. Final cash was `0.00001528`. Adjusting targets preserved holdings. Executing left the other portfolio unchanged. Displayed quantities and legend percentages matched JSON within a display tolerance of 0.005 percentage points. The saved gradient capture provides visual evidence. There was no reported new automated comparison of slice angles.

The first visual pass exposed incorrect text encoding in new labels. The issue was reported and fixed before repeating the walkthrough. A browser automation click failed while advancing to **Confirmar**. The reviewer checked the resulting screen and completed the interaction without changing code for that failure. No console errors were visible at the end.

Screenshots, snapshots and detailed comparisons remain in the private review folder, outside the public ZIP. Earlier tabs and their drafts stayed open without reloading. The project remained unpublished and the application was not submitted.
