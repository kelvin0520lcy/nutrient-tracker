# Phase 1 review · Daily Plate 0.1.0

**Scope** — F01–F04 and the synthetic part of E01. One local diary per installation. No cloud infrastructure, authentication, model traffic, spend, camera access or production release. This build uses disposable data. Backup and recovery belong to D05.

## Read the change in this order

| Area | Implementation | Evidence |
| --- | --- | --- |
| Project and checks | [Workspace](../package.json), [CI](../.github/workflows/check.yml), [dependency rules](../tools/boundaries.mjs) | Clean npm install and strict TypeScript. A temporary forbidden React import in core failed the boundary check |
| Nutrition | [Core](../packages/core/src/index.ts) | [Portions and coverage tests](../packages/core/test/nutrition.test.ts) |
| Persistence | [SQL and migration](../apps/mobile/src/platform/database.ts), [native setup](../apps/mobile/src/platform/native.ts), [key handling](../apps/mobile/src/platform/encryption.ts) | [Real SQLite transactions](../apps/mobile/test/db/repository.test.ts), [startup tests](../apps/mobile/test/storage.test.ts), [host SQLCipher test](../tools/test-cipher.c) |
| User flow | [Diary screen](../apps/mobile/src/features/diary/DiaryScreen.tsx), [entry form](../apps/mobile/src/features/diary/Editor.tsx), [draft](../apps/mobile/src/features/diary/draft.ts) | [Component scenarios](../apps/mobile/test/diary.ui.test.tsx), [input tests](../apps/mobile/test/draft.test.ts), [Maestro walkthrough](../.maestro/diary.yaml) |
| Evaluation | [Protocol](../eval/README.md) and [validator](../eval/manifest.mjs) | [Split and failure checks](../eval/manifest.test.mjs) |

## Local evidence

- `npm ci` in an isolated copy installed the lockfile. `npm run check` passed formatting, lint, import and cycle rules, type checking, 19 tests and the synthetic runner. The suite contains nine calculation, startup and draft tests, five real SQLite tests, three interactive component scenarios and two evaluation tests.
- `npm run test:cipher` compiled Expo's bundled SQLCipher against macOS CommonCrypto. A wrong key could not read the schema. The correct key still recovered the original 240 kcal record. Host repository tests use Node SQLite to exercise the exact migration and statements separately.
- A forced second-item failure rolled back all writes. A failed first migration left the previous schema intact. Replaying a successful operation did not duplicate or resurrect a meal. Stale edits and deletes were rejected.
- The synthetic benchmark intentionally marks six held-out cases as failures to test reporting. Its 54/60 count measures the fixture, not a model. No real participant or physical-device timing data was collected.
- Expo exported both Android and iOS JavaScript bundles. Native iOS prebuild generated SQLCipher settings and a SQLite directory backup exclusion. Swift syntax was checked. CocoaPods was unavailable on PATH. Native iOS execution, backup behaviour and uninstall/reinstall remain unverified.
- The local Android ARM64 build completed with Expo SDK 58, React Native 0.88.2 and Java 17. Gradle reported deprecation and memory warnings. The APK uses the development ID `com.kelvinlee10.dailyplate.dev` and a local test signing key. It is unsuitable for distribution. Its SHA-256 is `7bf6973b00f43a960f84494d646179250dd471e1418c9b534be4c8ec7f073ac1`.
- Android's merged manifest includes the Expo network and vibration permissions plus SecureStore biometric declarations. This feature makes no network calls or biometric prompts. Camera, audio recording and broad storage access are absent. Android backup is disabled.
- Maestro 2.14.0 ran on an isolated Pixel 10 Pro emulator in airplane mode with Wi-Fi disabled. A System UI timeout interrupted the first attempt during emulator startup. On the rerun, a two-item meal survived process termination and reopened at 240 kcal, 18 g protein and 200 mg sodium known for one of two items. Editing to 40 g changed the summary to 160 kcal and kept one entry.
- The complete Maestro flow passed, including copying to yesterday, deleting today's original, verifying the independent copy and removing the synthetic copy. A separate visual check at 150% Android font size covered Today and the entry form. Hardware Back returned to Today. GitHub Actions is configured but has not run against these local changes. Manual screen-reader and physical-device qualification remain open.

## Test data and assumptions

Use the [first acceptance walkthrough](roadmap.md#weeks-12--prove-the-offline-diary). The name Daily Plate and development identifiers are provisional. User-entered grams are the only serving basis in this phase. Energy, protein and sodium are prominent, with five more fields under More nutrients. Values round to one decimal for display. The day is local to the recorded entry. The timestamp tracks creation. Only confirmed meals persist across process death.

The app uses one keyed SQLite connection for the small synchronous transactions in this pilot. Reassess transaction latency before bulk import or reporting. Keep real profiles off development installations until backup, restore and reset pass.

## Rollback

There is no earlier diary schema to roll back to. Withdraw the test APK and stop testing if a critical defect is found. Do not uninstall or clear storage on an installation containing valuable data. Keep the encrypted file and matching device key intact for a forward fix. For a disposable emulator, closing the read-only session discards the test installation. No server rollback is involved.

For source review, inspect `git status --short --untracked-files=all` alongside `git diff`. New files are untracked. Keep the original proposal and local development files out of the changeset. Do not use a blanket clean or reset in this shared workspace.
