# Proportional allocation · v13

In v13, **Balancear en proporción** (balance proportionally) appeared next to **Revisar portafolio** (review portfolio) when selected weights did not add up to 100%. The button applied the following calculation to each weight in the current draft.

`new weight = current weight × 100 / sum of current weights`

Draft weights of 20/30 fell short of the target and 60/90 exceeded it. Both normalized to 40/60. The user had to request this adjustment, review the draft and confirm the save separately.

## Precision and removal

The calculation used `BigInt` units of 1e-8 percentage points and the largest remainder method. The final sum was exactly 100%, with ties broken by symbol. Zero weights stayed at zero. A zero sum, invalid values or an empty selection blocked the action and prompted an explanation. The progress display allowed a temporary excess, including an individual weight greater than 100. The server still required a valid distribution before saving.

When the user removed original targets, the button selected **Balancear según los porcentajes actuales** (balance using the current percentages). The client sent the resulting weights to the existing server endpoint as a manual redistribution. This preserved the edited proportions. The separate option to redistribute according to the saved targets remained available.

## Verification

Eight new tests covered shortfalls, excesses, large weights, zero and minimum weights, exact ties, invalid inputs, immutability, independent bounds for 100 sets of proportions and confirmed persistence after target removal. Some tests grouped multiple cases. The 100 sets were inputs within a test. Type checking and all 153 tests passed.

The browser check verified that a 50% shortfall enabled the button and converted 20/30 to 40/60. A 50% excess from 60/90 also produced 40/60. All-zero weights disabled the action. After removing NVDA and editing the remaining weights to 20/30/0, the button produced 40/60/0, selected the current-percentage policy and returned a valid server preview. **Guardar** (save) remained disabled until confirmation. At the captured width, the button appeared beside **Revisar portafolio** on the same row.

The check ran in a separate tab without reloading the user’s drafts. It did not select **Guardar** or execute trades. The user changed data from other tabs during verification. Those external revisions invalidated a review screen as expected. The agent did not make those changes. The test tab was left showing 20/30/0 with 50% remaining and the button visible. This version remained unpublished.
