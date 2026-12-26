# Phase 3 review · Daily Plate 0.3.0

Branch `feature/phase-3-capture` builds on `feature/testing-backend`, which includes Phase 2. Review the Phase 3 delta against that branch. Merging directly to an older main also brings its predecessors.

## Local walkthrough

Start an ARM64 Android emulator with a virtual back camera. From the repository root use the Node version in .nvmrc, then run `npm ci` and `npm run android`. Use the installed Daily Plate app. Expo Go cannot load the custom native encryption library. The development APK uses com.kelvinlee10.dailyplate.dev. Back up an existing diary before changing builds. Do not uninstall to resolve a signature mismatch. Use a separate emulator if needed.

1. Press **+ → Scan food**. Try **Try sample plate**. Halve only rice from 180 g to 90 g. Chicken should stay at 100 g. Undo, remove an item or edit the portion. Use suggestions and review. Cancel and confirm that the diary totals are unchanged. The two samples are static and work in airplane mode.
2. Enter **001234567890** in Barcode. Choose **Enter label** and fill in food name, amount and nutrients. Review, save as a favourite and repeat the code. The saved portion appears for review. To test with a physical pack, use its printed code when creating the favourite and then point **Scan barcode** at the same pack. The catalogue covers your saved labels only. No third-party lookup runs.
3. Select **Photo of label** or **Photo of plate**. Allow camera access, toggle the crop and wait for the shutter. Preview the crop, retake, or use **Read it yourself**. Selecting a label after typing a barcode links the code. Confirming the meal remains a separate step. Closing the photo flow discards the image.
4. Revoke camera access. Manual food entry, barcode typing and offline samples still work. Exercise live sign-in and provider accuracy only in an approved, configured pilot. The default build sends no photos and has no online scan key.

## Verification

Run `npm run check` and `npm run test:cipher` after installation. The check covers contract drift, import cycles, formatting, types, local SQLite, UI, PostgreSQL fixtures, mocked network responses and synthetic evaluation. Run the following separately with Deno 2 and Maestro installed.

~~~sh
(cd supabase/functions/scan && deno check --frozen index.ts && deno test --frozen ../../tests/scan.test.mjs ../../../packages/contracts/test/scan.test.mjs)
maestro --device "$ANDROID_SERIAL" test .maestro/phase3.yaml
~~~

Use a disposable emulator for the Maestro test. It grants the camera permission. For the concurrent reservation test use a fresh local PostgreSQL 17 cluster dedicated to testing. The test creates roles, tables and synthetic data. Set PGHOST to its private socket directory or 127.0.0.1 and run `node supabase/tests/race.mjs`. The CI job provisions its own database.

- Local tests passed including 55 checks across Node and Jest. Seven cases were also exercised in Deno. SQLCipher rejected an invalid key and recovered the original data. Android and iOS JavaScript exports succeeded.
- PostgreSQL 17.12 passed concurrent duplicate, daily and monthly slot tests using independent connections. The migration ran against synthetic Auth fixtures. Docker and the complete local Supabase stack were unavailable. Hosted Auth, PostgREST, migration deployment and provider calls remain unverified for Phase 3.
- Android 17 ARM64 standalone upgrade retained two synthetic meals, 480 kcal, 36 g protein, S$11 spent and S$7 left. The initial run hit a launcher dialog and a camera readiness race. The corrected 33-step flow passed in airplane mode, including both crop settings. Permission denial allowed typed fallback. The virtual camera displayed a live scanner preview. Physical barcode recognition, real food accuracy, crash recovery on hardware and native iOS execution remain open. CocoaPods was unavailable.
- Android test APK SHA-256 is `19bff5f1d6755b07d0504520c51ddd29bad08291c98cae16bbe73596739e67cb`. It uses development signing with JS bundled and shrinking disabled. Local evidence and the APK stay in ignored private/phase3.

See [capture ownership, deployment gates and rollback](decisions/capture.md). No model cost or deployment is required for this walkthrough.
