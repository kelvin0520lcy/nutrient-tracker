# Daily Plate 0.9.0 · Build 10

Review branch `feature/brand-and-quality`. Based on the 0.8.0 photo diary. This pilot retains local schema 5 and the existing backup format, camera permissions, model and cost controls. It adds one [build dependency](decisions/brand-assets.md). No backend deployment is required.

## What changed

| Area | Behaviour to verify | Source |
| --- | --- | --- |
| F01 identity | Launcher, startup and header share the egg and camera mark. Settings reports 0.9.0 and build 10. | `tools/brand.mjs`, `apps/mobile/app.json`, `ui/Navigation.tsx` |
| D01 editing | Changing chicken rice to a mini chocolate bar updates an automatic estimate. Unchanged estimates and entered prices survive editing. Invalid amounts and overlong stall names fail before confirmation. | `features/diary/draft.ts`, `Editor.tsx` |
| D02 reuse | Search matches recent photo captions, stalls, ingredient names and saved orders. Matching personal food no longer appears alongside an empty result message. | `features/saved`, `features/catalogue` |
| D03 and D04 | Decimal commas work in portion, label and recipe controls. Weekly reads skip image bytes. A saved ingredient list is read once during ordinary form editing. | `packages/core/src/nutrition.ts`, `platform/records.ts`, `features/insights` |
| D05 reset | Canceling clears the typed phrase. A failed reset has a separate recovery message. The app reopens storage before resuming. | `features/backup`, `bootstrap/Startup.tsx`, `platform/native.ts` |
| S04 capture | Camera lifecycle and inference stay in MealCamera. Ingredient editing, scaling and weight comparison live in Portions. | `features/capture/MealCamera.tsx`, `Portions.tsx` |
| Q03 navigation | Screen-reader names match the four visible tabs. The Home section reads “Logged meals” and the Meals tab has a stable test ID. | `ui/Navigation.tsx`, `.maestro/phase6.yaml` |

Mobile paths in this table are relative to `apps/mobile/src`.

## Reproducing the review

Use the Node version in `.nvmrc`. From the repository root run `npm ci`, `npm run check`, and `npm run test:cipher`. In `supabase/functions/scan`, run `deno check --frozen index.ts` and `deno test --frozen ../../tests/scan.test.mjs ../../../packages/contracts/test/scan.test.mjs`. CI also exercises concurrent scan reservations against PostgreSQL and exports both mobile bundles. Keep live calls out of CI.

Use a disposable emulator with synthetic data. Do not reset a personal device to prepare test data. Run each flow with `maestro --device DEVICE_ID test .maestro/FLOW.yaml`.

- **version** checks Settings. **phase3** exercises camera, retake, crop and barcode fallback.
- **diary** starts empty, adds two foods, relaunches, edits, copies across dates and deletes both entries. Keep state on the second launch.
- **phase2** starts with only Toast, 160 kcal and 12 g protein per 40 g, 60 g eaten. Verify the original and one repeat total 480 kcal and S$11 after pricing. Check goals, progress and backup navigation.
- **phase6** starts empty. Find white rice, save a recipe and confirm the 50 g portion shows 65 kcal. The first run selected the Meals heading. The updated test targets the tab by ID and passed on rerun.
- In airplane mode choose a public chicken rice photo, confirm, restart and search “chicken” under Meals. Tap its thumbnail, review and confirm. Export JSON to a disposable folder. Type ERASE then cancel. Reopening reset must require the phrase again. On an isolated fixture only, reset and restore. The observed preview had four meals, one saved order and one goal record. The prior day showed 1,692.8 kcal, 132.4 g protein, S$11 paid and S$8.50 estimated. Photos are deliberately excluded from backups.

## Maintenance and release

Keep changes in pure core functions, compact feature screens and injected platform adapters. Add a synthetic regression before a fix. Follow [architecture](architecture.md) and [delivery](delivery.md). Run the import guard and all tests through `npm run check`. The release test catches version drift. Update the Expo version, Android version code, iOS build number, mobile package version, lockfile and Maestro version assertion together. The root package has a separate development version.

Install the signed ARM64 pilot over the matching previous build. Export first and keep the existing installation if Android rejects the signature. Do not uninstall to bypass an upgrade error. For a regression, pause distribution, correct the feature branch and ship a higher build number with the same key. Do not downgrade a populated diary. If reset fails, retry opening the diary and verify what remains before attempting another reset.

Testing covered Android emulators and offline or mocked service paths. An iOS export does not verify a physical iPhone. Physical camera behaviour, fresh live GPT predictions and independent weighed-photo accuracy remain unverified. No production release or clinical accuracy claim is implied.
