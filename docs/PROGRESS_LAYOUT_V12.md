# Allocation indicators below the pie chart · v12

The single progress block showed **Repartido** (assigned), **Por repartir** (remaining) and **Exceso** (excess). Its editing position was `allocation-progress-slot`, after `draft-pie`, which contained the chart and legend. During review, `progress()` moved that same node into `review-progress`, outside the hidden editor. Returning to editing moved it back. The IDs used by calculations and events stayed the same.

## Verification

Visual checks confirmed a single instance below the legend as the three values changed from 100/0/0 → 99/1/0 → 100/0/0. The block stayed visible during review and returned below the legend when editing resumed. The draft remained unsaved.

The JavaScript syntax check passed. The full calculation suite was not rerun for this layout change. The private report `AUDITORIA_REGRESIONES_v11.md` documents the previous version and its 145 tests. Those results predate this change.

An automatic safeguard rejected reloading the original tab because a draft might have been lost. The review used a new view and left the original tab untouched. This check made no purchases, sales, publications or persistent changes.
