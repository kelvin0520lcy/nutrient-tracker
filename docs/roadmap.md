# Delivery sequence

[Overview](../README.md) · [Architecture](architecture.md) · [Quality gates](delivery.md) · [Pilot measures](pilot.md)

Each ID is a reviewable outcome. Codex can split a larger item into smaller diffs with the same acceptance target. Work follows the dependencies below. F01–F04 and E01 are implemented for [Phase 1 review](phase-1.md). D01–D05 are implemented for [Phase 2 review](phase-2.md). Later items are planned. Elapsed time alone never clears a gate.

## Weeks 1–2 · Prove the offline diary

| ID | Depends on | Deliverable and evidence |
| --- | --- | --- |
| F01 | — | Establish the local repository, contributor instructions, private npm workspaces, Expo Router, strict TypeScript, pinned tools, test runner and CI. A clean install launches the offline shell. A deliberately invalid cross-module import fails lint |
| F02 | F01 | Implement synthetic portions, unit conversion, missing values and coverage in core. Prove the numeric examples below, invalid bases and display-only rounding |
| F03 | F01 | Build native encrypted SQLite startup with a random device key, first migration, repository and transaction tests. Wrong key, unavailable encryption and interrupted saves preserve the existing store |
| F04 | F02, F03 | Deliver Today, manual draft, preview, confirmation, detail, edit, backdate, copy and delete. Run the walkthrough below on a native build. Check large text, screen reader labels and keyboard navigation through fields |
| E01 | F01 | Prepare a private benchmark manifest, group split validator, synthetic runner and timing protocol. Demonstrate detection of repeated recipes across splits. Start evidence collection when real samples are available |

**First review walkthrough** — Start with a synthetic profile and a standalone build in airplane mode. No camera, account or server is needed.

1. Open Today. An empty day has no totals. Create item A with 160 kcal and 12 g protein per 40 g, sodium blank. Set consumed quantity to 60 g. Preview must show **240 kcal and 18 g protein**. Cancel once and verify no meal exists.
2. Repeat and add item B with 200 mg sodium, 0 kcal and 0 g protein. Confirm twice rapidly. Expect one meal, 240 kcal, 18 g protein and **200 mg sodium known for 1 of 2 items**.
3. Force-close and reopen offline. Verify the same ID, values and coverage. Edit A to 40 g. The same meal now has 160 kcal and 12 g protein. Verify a stale edit cannot restore the old portion.
4. Copy to yesterday, then delete today's original. Yesterday retains the copy. Today is blank again. Inject a storage failure halfway through another save and confirm there are no partial rows.
5. Attach the results, changed-file list, synthetic screenshots and rollback notes. Re-estimate the next milestones from native build friction, review time and evidence availability.

## Weeks 3–4 · Make repeats useful and data recoverable

| ID | Depends on | Deliverable and evidence |
| --- | --- | --- |
| D01 | F04 | Add private foods, manual label entry, measured recipes, portions and local search. Import a versioned subset targeting about 100 approved USDA records. Reject missing provenance, unapproved reuse, mass/volume guesses and double-counted dish components |
| D02 | D01 | Save combinations with prices, stall names and personal corrections. Support a library of 20 personal orders as evidence permits. Select breakfast and confirm in two taps. Changing one scoop affects only today. Replacing the favourite needs an explicit choice |
| D03 | F04 | Add dated goals, pinned nutrients, daily cash limits, currency and prepaid status. Show kcal, protein and spending first. Test midnight, backdating, price changes, missing prices and separate SGD/MYR totals |
| D04 | D03 | Show weekly totals, averages, days logged and nutrient coverage. Two logged days of 100 and 300 kcal produce a 200 kcal logged-day average with five blank days |
| D05 | D02, D04 | Implement versioned JSON backup and restore, CSV summaries and local reset. Compare a clean restore with original totals, dates, orders and goals. Reject corrupt, incompatible and interrupted imports without losing the current diary |

**Checkpoint** — Demonstrate a complete offline week and a restore on a clean installation before the pilot stores irreplaceable data.

## Weeks 5–6 · Add capture with the network disabled by default

| ID | Depends on | Deliverable and evidence |
| --- | --- | --- |
| S01 | D01, D05 | Add camera permission, barcode lookup against personal records, typed fallback, crop, preview and cancellation. Preserve leading zeros, preview every match, verify metadata removal and cleanup after a crash |
| S02 | D01 | Define versioned plate and label contracts, generated schemas, mocked adapter and correction screen. Half rice changes only rice. Test undo, invalid units, refusal, timeout and late response after edits |
| S03 | F01, S02 | Add optional sign-in, allowlist, request ledger, atomic quotas, benchmark allowance and kill switch in a local Supabase stack. Prove isolation and simultaneous last-slot requests with two users and a guest |
| S04 | S01, S02, S03 | Connect the guarded gateway and replaceable Responses adapter with mocked calls. Prove cancellation before sending, bounded payloads, manual fallback, redacted logs and no duplicate billable attempt. Keep live mode off |

**Checkpoint** — A failed or disabled gateway must leave the entire offline walkthrough intact. Enabling paid evaluation has a [separate gate](delivery.md#paid-scan-controls).

## Weeks 7–8 · Test the dinner decision and qualify scans

| ID | Depends on | Deliverable and evidence |
| --- | --- | --- |
| Q01 | D01, D02, D03 | Add English, Malay and Chinese aliases and dinner ranking. With S$6 and 550 kcal left, include S$5.50 at 500 kcal and S$6 at 550 kcal. Exclude S$7, 600 kcal and MYR-only options. Separate free, prepaid and incomplete choices |
| Q02 | E01, Q01, S04 | Freeze the benchmark, run the manual baseline and compare eligible model snapshots if authorised. Publish raw and corrected results, exclusions, timings and costs. Without qualifying evidence release manual quantities only |
| Q03 | D05, Q01, S04 | Exercise native upgrades, restore, reinstall, deletion, camera denial, revoked access, retention expiry, offline restart and kill switch. Verify session removal and account deletion separately. Prepare a signed candidate for each qualified platform |

**Checkpoint** — If live evaluation is blocked, keep Q02 explicitly unverified and proceed with the offline candidate. Q01 can start as soon as its inputs exist.

## Weeks 9–10 · Private trial and release decision

| ID | Depends on | Deliverable and evidence |
| --- | --- | --- |
| P01 | Q03, Q02 decision | Promote the reviewed private candidate to testing. Run the 14-day protocol with a consenting participant. Preserve the build ID and separate evidence before and after any fixes |
| P02 | P01 | Reproduce defects, add regressions, reconcile spending, summarise reuse and missed days, and prepare release notes with an explicit recommendation for offline, assisted or deferred release |

Use up to two contingency weeks for native setup, failed gates, sampling delays or regressions. Missing real evidence can extend the calendar further. Keep wider distribution outside the pilot.

## Source and scope tracking

| Proposal pages | Delivery coverage |
| --- | --- |
| 1–2 · product and daily use | F04, D01–D05, Q01, P01 |
| 3–4 · architecture and inference | F01–F03, S01–S04 |
| 5–6 · data and privacy | F02–F04, D01–D05, S03, Q03 |
| 7–8 · cost and validation | E01, S03–S04, Q02, P01–P02 |
| 9–10 · engineering and delivery | F01, all review gates, P02 |
| 11–12 · references | Recheck source terms at import, platform and provider requirements at build and release |

Keep regional databases and campus menus as references until reuse is cleared. Online barcode lookup is optional and deferred pending attribution, identification, licensing and data separation review. A barcode miss always allows a typed or photographed label.

### S03 infrastructure checkpoint

The [testing backend](decisions/testing-backend.md) now includes the [photo pilot](decisions/photo-first.md). The owner authorised live testing for one allowlisted account with a US$5 monthly ceiling after S04. S01–S04 have an Android test build. Q01 has budget and energy filtering with protein per dollar. Multilingual coverage, Q02 accuracy qualification and Q03 release checks remain open. No production rollout.

[Automatic analysis 0.5.0](decisions/automatic-analysis.md) extends S04 with remembered sign-in and automatic meal estimates. Q01 adds regional aliases. Q03 Android upgrade, camera revocation and offline restart checks passed. Q02 has a live connectivity check only. Full qualification and P01 remain pending.

[0.6.0 meal estimates](phase-6.md) covers S03 quota, S04 portions and ingredients, Q01 regional hints and Q03 acceptance. Q02 remains open for weighed references. The five public photographs are development examples only.

[0.7.0 weighed meals](phase-7.md) covers D03 estimated spending, S04 additional nutrients and Q03 Android upgrades. Q02 has paired package checks and published Singapore recipe comparisons. Matched weighed meal photos and held-out qualification remain open.

[0.8.0 photo diary](phase-8.md) covers D02 saved photos, D03 adult intake comparisons, D05 photo exclusions, Q02 regional portion checks and Q03 Android review. Matched unpackaged food photos with edible weights are still required for qualification.

[0.9.0 usability review](phase-9.md) covers F01 generated branding and release consistency, D01–D05 editing, saved meals, guidance inputs, weekly reads and reset recovery, S04 portion review separation and Q03 Android acceptance. No change to Q02 qualification or the production gate.
