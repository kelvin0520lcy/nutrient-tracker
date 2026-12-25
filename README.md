# Nutrition and food spending tracker

**Planning stage · Private NUS pilot · One person, one phone, 14 days**

Before dinner, the app should answer two questions. How much energy and protein have I logged today? Which of my usual meals fit the money and energy I have left?

This is the engineering plan for [proposal v1.0](NutritionTrackerProposal.pdf). The workspace currently contains the proposal and planning documents. There is no runnable app, Git repository or deployment yet.

## Start here

| Review question | Where to look |
| --- | --- |
| What will I see first? | [Delivery sequence and first acceptance walkthrough](docs/roadmap.md) |
| Where does a feature belong? | [Module boundaries, data model and worked extension](docs/architecture.md) |
| How will changes reach testing and production? | [Engineering standards, review and recovery](docs/delivery.md) |
| When can we trust a scan or expand the pilot? | [Evaluation and go/no-go criteria](docs/pilot.md) |

## Recommended approach

Build one **offline-first Expo app**, organised by feature, and one small optional service for scanning. Keep nutrition and spending rules in pure TypeScript. Only a confirmed action on the phone can change the diary. A saved breakfast, a typed snack and an edited photo all enter through the same save operation.

The first checkpoint is a meal that survives a restart in airplane mode, can be edited without duplication, and clearly shows missing nutrition data. Deliver the full offline experience and prove recovery before enabling paid scans. If scans fall short, the diary, saved meals and dinner filter still ship privately.

## Working agreement

**Codex** owns the engineering backlog, implementation, SQL, automated checks, documentation, build and release scripts, diagnosis, fixes and a review packet for each change. Codex selects the next unblocked item in the agreed sequence and flags consequential trade-offs.

**Kelvin** reviews the evidence and controls pushes to testing and production. Pushing to testing never promotes to production. No recurring manual setup, coding or test scripting is assigned to Kelvin. Device signing, account access, authorising spend and consent remain owner-controlled where required.

**Evidence that requires real people** stays separate from engineering work. A 14-day habit trial, real portion weights and physical-device timings require a consenting participant or supplied evidence. Codex prepares the collection tools and analysis. Missing evidence stays marked unverified.

## Assumptions to review

- Start with an English interface and English, Malay and Chinese food search. Target iOS and Android. Use the first available native target for early feedback and qualify each distributed platform separately.
- Start with a private installation. Production means a private release to the intended pilot device. Student invitations and store publication are separate decisions.
- Use the proposal's ten active weeks and up to two buffer weeks for sequencing. Re-estimate after week two. The proposal's 5–7 weekly owner hours include hands-on work and are not a commitment under this review-only workflow.
- Defer sync, social features, maps, wearables, coaching and automatic leftover detection. Revisit sync only with explicit ownership, conflict, deletion and recovery rules.
