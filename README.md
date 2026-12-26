# Nutrition and food spending tracker

**Daily Plate · Photo-first Android pilot · Offline diary for a private NUS pilot**

Before dinner, the app should answer two questions. How much energy and protein have I logged today? Which of my usual meals fit the money and energy I have left?

Use **Enter manually** for manual portions or search the offline catalogue. Select **Meals** to create a favourite, save a private label or scale a recipe by cooked yield. Tap a usual order and confirm to log it. Editing a portion in your diary leaves the original saved version intact.

**Edit goals** sets dated nutrition goals, pinned nutrients and independent SGD and MYR limits. **Progress** summarises logged days and missing values. **Settings → Backup & restore** exports private JSON backups or CSV summaries. Save files in a trusted folder. Exports are unencrypted. A confirmed restore replaces local data. Reset also destroys the device key.

Tap the **centre camera** to photograph a meal or choose an existing image. Android can suggest a dish offline. Choose **Sign in for GPT analysis** once. That crop and future meal photos are sent automatically while signed in. Android falls back to on-device suggestions if offline or over quota. Check the [dish name, serving and ingredient estimates](docs/phase-6.md). Adjust the serving or individual amounts and confirm. The pilot allows up to 30 attempts per Singapore day, subject to the shared US$5 monthly cap. Use **Settings → Sign out on this device** for offline-only use. **Enter manually → Packaged food** keeps barcode and label tools available. See the [photo pilot decision and testing guide](docs/decisions/automatic-analysis.md) for configuration, privacy and known limits.

See the [Phase 2 review](docs/phase-2.md) for test evidence, schema changes and limitations. The app works without an account, paid service or network connection.

## Android 0.9.0 · Build 10

The [review guide](docs/phase-9.md) covers saved photo search, estimates, decimal entry, reset recovery and update testing. The launcher and header share one [editable logo](tools/brand.mjs). Run a full `npm ci` at the root to generate the icon assets. When install scripts are disabled or the logo changes, run `npm run postinstall` explicitly before checking or building. Regenerate native assets with Expo prebuild after an icon change.

## Android 0.8.0 · Build 9

Open **More nutrients** on Home to compare logged totals with adult guidance or your own goals. The camera uses Singapore portion references for selected dishes. **Keep photo on device** stores a small image when you confirm. Open **Meals** and tap the photo to repeat without scanning. Photos stay in the encrypted diary, outside JSON and CSV. Restore removes them. Back up before upgrading to schema 5 and avoid downgrading. See the [Android review guide](docs/phase-8.md) for sources, limits and acceptance checks.

## Android 0.7.0 · Build 8

Check the installed version in **Settings**. Back up before upgrading. The local schema advances to 3, so keep the newer app after upgrading. **Weigh meal** lets you adjust the total edible grams and compare selected Singapore dishes with published samples. A blank price creates an estimate. Enter 0 for free meals. See the [Android testing guide and measured comparisons](docs/phase-7.md) for the label warnings, sources and limitations.

## Run locally

Use Node 24.24.0 (see `.nvmrc`), npm and a native Expo build. Android needs a JDK 17 and Android SDK. iOS needs macOS, Xcode and CocoaPods. Expo Go lacks SQLCipher and will show a locked screen.

```sh
nvm install
npm ci
npm run check
npm run test:cipher
npm run android
# Alternatively, on a configured Mac
npm run ios
```

Run commands at the workspace root. The first native run generates the platform project. Rebuild after changing native dependencies or config plugins. Use `npm start` for later Metro sessions with an installed development build. A development build can require Metro at startup. For a standalone Android test build with bundled JS, use the following from a clean checkout after installing dependencies.

```sh
cd apps/mobile
npx expo prebuild --no-install --platform android
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a \
  -Pandroid.enableMinifyInReleaseBuilds=false \
  -Pandroid.enableShrinkResourcesInReleaseBuilds=false --max-workers=3
adb install -r app/build/outputs/apk/release/app-release.apk
cd ../../..
npm run test:device
```

The generated APK uses a development signing key and a development app ID. Use an isolated ARM64 emulator with a fresh install and Maestro on PATH. The device flow writes and deletes synthetic records. It never clears application data. Turn off connectivity on the test target to verify cold starts. See [Phase 1 evidence and rollback](docs/phase-1.md).

## Where code lives

- [Route](apps/mobile/app/index.tsx) → [startup](apps/mobile/src/bootstrap/Startup.tsx) → [diary feature](apps/mobile/src/features/diary/DiaryScreen.tsx)
- [Shared calculations](packages/core/src/index.ts) and [SQLite persistence](apps/mobile/src/platform/database.ts) have independent tests. UI components consume the diary interface.
- [Synthetic evaluation](eval/README.md) and [contributor guide](AGENTS.md) explain how to extend and verify the project.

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

## Testing backend

The [Supabase testing environment and smoke checks](docs/decisions/testing-backend.md) are independent of mobile startup. Run `npm run test:gateway` for local PostgreSQL and handler tests.
