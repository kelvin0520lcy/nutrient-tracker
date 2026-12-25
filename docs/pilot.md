# Pilot evidence and release decisions

[Overview](../README.md) · [Delivery sequence](roadmap.md) · [Spend and privacy controls](delivery.md#paid-scan-controls)

**Status** — No pilot results exist yet. All thresholds below are proposed release criteria. Passing a personal pilot supports a feasibility decision for this setup only.

## Prepare the evidence before tuning

Codex prepares the manifest validator, synthetic data, runner, timing tools and analysis. Keep consented evidence in private storage outside the repository. An actual participant or independently measured dataset must supply portion weights, labels and usability observations. Never use generated weights as ground truth.

| Meal group | Development | Held out | Reference |
| --- | ---: | ---: | --- |
| Packaged products | 10 | 15 | Printed label and weighed portion |
| Weighed home meals | 10 | 15 | Ingredient weights, cooking fat, cooked yield and served weight |
| Local single dishes | 10 | 15 | Independently measured preparation or recreation |
| Mixed plates | 10 | 15 | Measured components and separate portion references |
| **Total** | **40** | **60** | **100 distinct meals** |

Assign related recipes and repeat photos to one split. Exclude unverified stall portions from accuracy scoring and retain them only for consented usability observations. Report sample counts, exclusions and reasons before running. A shortage of eligible cases leaves the full benchmark incomplete.

1. Record a pseudonymous case ID, group, recipe family, split, mode, reference method, source versions, eligible nutrients and reference values. Protect the final 60 cases from tuning.
2. Compare manual search and the proposal's two candidate models, GPT-5.4 nano and mini, subject to a fresh availability, pricing, image support and output validation check. Freeze the app build, catalogue, prompt, schema, model snapshots and device conditions before final comparison.
3. Budget 80 development calls and 120 held-out calls for one attempt per model per case. This consumes **all 200** proposed benchmark attempts. Develop and rehearse with mocks. Count failures and never silently rerun a case. Further paid attempts require a new owner decision and must still fit the monthly ceiling.
4. Randomise timed task order. Start the timer at the first logging action and stop at visible confirmation. Include network wait and corrections. Count taps, edited fields, failures and abandoned tasks. Record the initial draft and final values separately in the private evaluation dataset.
5. Report per model, mode and group, plus the manual baseline. Show counts, missingness, mean absolute errors, signed bias, worst cases, time distribution, usage and actual cost. A failed draft remains in the completion denominator. Missing values never count as zero error.

## Decision table

| Measure | Proposed passing condition | Action if missed |
| --- | --- | --- |
| Draft usability | At least 54 of 60 held-out cases yield an editable, schema-valid draft with a usable food or label match. A blank manual fallback counts as a failure | Inspect unmatched foods and expand approved catalogue coverage |
| Corrected accuracy | Mean absolute error at most 100 kcal and 8 g protein per eligible meal. Publish eligible counts for each metric and raw errors beside corrected errors | Require manual quantities in weak groups. Withhold unqualified estimation |
| Speed | Median under 20 seconds for new meals and under 5 seconds for saved orders. Show manual baseline and completion rate | Reduce steps, retest and keep faster paths available |
| Reliability | Zero lost confirmed meals, duplicate saves and cross-user disclosures in the suite. Verified recovery and deletion | Block affected release, fix and add regression tests |
| Adoption | At least two meals on at least 10 of 14 days | Review missed days, repeated orders and friction before expanding |
| Cost | Reconciled gateway spend within US$5 monthly including evaluation, with no unexplained charges | Disable paid calls and investigate the ledger |

Calculate mean absolute error as the sum of absolute differences from the reference divided by the number of eligible paired observations. Report how many observations were missing. A metric with no eligible observations is unverified. Select the lowest measured cost among candidates meeting the applicable gates. If neither qualifies or evaluation is incomplete, keep assisted search with user-entered quantities and disable unqualified scans.

## Fourteen-day trial

- **Before day 1** — Record the candidate manifest, qualified features, starting targets and backup test. Keep opt-in observations minimal and separate from normal diary data.
- **Days 1–7** — Measure new and repeat logging, saved order reuse, corrections, missed days, spending and failures. Review blockers after seven days.
- **Days 8–14** — Repeat the same measurements. Annotate any build change, compare weeks and reconcile usage against the provider bill.
- **Report** — Codex provides counts, exceptions, open defects, cost, confidence limits of the evidence and a decision for each feature. Kelvin reviews and controls private production promotion.

## Expansion is a separate decision

Before inviting others, verify current consent and deletion procedures, cross-border processing, applicable jurisdictions, provider retention, food data reuse, account recovery and deletion, email delivery, device loss recovery, distribution eligibility and recurring cost. Document who can disable scans and support incidents. Defer invitations while a critical control or its evidence is missing.
