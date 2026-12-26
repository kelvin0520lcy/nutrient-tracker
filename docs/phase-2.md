# Phase 2 review · Daily Plate 0.2.0

The feature branch completes D01–D05 on top of the existing main commit, which included some Phase 2 files while work was underway. Review the complete branch together. The branch contains no exported diaries or real meal data.

## What's changed

- **Diary** uses an original illustrated plate, café menu typography, a receipt-style spending summary and bottom navigation. Fonts are bundled locally. No runtime download or account is required.
- **Saved** keeps named versions of meals, personal label values, portions, stall names and price dates. Save a single food to reuse it as an ingredient. For a cooked recipe, enter all ingredients, final batch grams and portion grams. A nutrient missing from any ingredient remains unknown for the combined recipe. The diary records one portion or the ingredients separately.
- **Goals** take effect on a local date. Enter cash limits separately in SGD and MYR. Zero is free, blank means unknown and prepaid adds no cash expense. The diary flags incomplete spending.
- **Week** begins Monday. It includes logged-day averages, per-item coverage, spending and drill-down by day. Missing days stay blank.
- **Your data** uses the native folder and file pickers. Exported JSON and CSV are plaintext. CSV is for reporting only. JSON v1 includes meals, price history, saved versions, goals and operation receipts. It omits the device key. Backups are limited to 5 MB. The checksum detects accidental changes. Only restore a file you trust.

## Architecture and recovery decision

Core calculations live in `packages/core/src`. Feature folders own their UI and interact with the interfaces in `apps/mobile/src/book.ts`. SQLite, secure storage and the OS file picker stay under `src/platform`. The original diary screen coordinates navigation. Validation uses Zod. New native rendering dependencies are Expo Font and react-native-svg with Fraunces and Barlow Condensed. No new cloud service, bulk storage permission or paid request was introduced.

Schema v2 adds optional meal details and item provenance, versioned saved orders and effective-dated goals. An upgrade preserves v1 meals with unknown prices. The previous app rejects newer schemas. Keep the old APK and an isolated test copy for compatibility testing. Never downgrade a populated v2 installation. Stop distribution and apply a forward fix if migration fails.

Import validates size, checksum, fields, identifiers, revisions, quantities and recalculated nutrient values in an isolated in-memory SQLite database. It shows record counts before confirmation. Replacement uses one transaction on the existing SQLCipher connection. Foreign keys, integrity checks and full read-back comparison must pass before commit. This keeps the original key and avoids switching database files or sidecars. A failed transaction rolls back. A successful replacement has no undo, so export a copy first. Reset requires typing ERASE and removes local storage and key, leaving external files alone.

## Data provenance

The 100 bundled records come from [USDA FoodData Central SR Legacy](https://fdc.nal.usda.gov/download-datasets/), April 2018, under the [USDA CC0 data terms](https://fdc.nal.usda.gov/api-guide/#bkmk-licensing). The offline importer pins the reviewed archive digest, record IDs and nutrient mappings. Rebuild with `python3 tools/import-usda.py /path/to/FoodData_Central_sr_legacy_food_csv_2018-04.zip`. Food quantities are in grams. Review the cooking method before selecting a record. No regional catalogue or real personal orders are packaged.

## Verification log

- Local `npm run check` covered format, lint, import boundaries, TypeScript, 33 tests and the dry benchmark. `npm run test:cipher` verified rejection of the wrong key and recovery with the original.
- Automated fixtures cover migration from schema 1, atomic rollback during writes and restore, invalid files, duplicate IDs, altered snapshots, a seven-day round trip with 20 synthetic saved orders, currency separation, incomplete coverage and calendar boundaries.
- Android ARM64 tests used a disposable Pixel emulator in airplane mode. A synthetic v1 Toast meal survived the upgrade. The [upgrade flow](../.maestro/phase2.yaml) requires the 40 g label and 60 g portion from the first walkthrough, named Toast, as the only existing meal. It added S$5.50, saved the order, repeated it and showed S$7 left of S$18. The weekly view showed one logged day.
- The Android file picker exported and verified JSON and CSV. Reset survived restart. A fresh installation on a separate emulator restored the JSON and retained both entries, 480 kcal, 36 g protein, S$11 spending, the saved breakfast and goals across another restart. The saved editor opened. Final wording and test-flow adjustments followed this device run.
- Native iOS, physical phones and remote GitHub Actions remain unverified. Local builds are for development only. Production signing and promotion remain with Kelvin.
