# Daily Plate 0.8.0 · Build 9

Android review build on `feature/photo-diary-guidance`. D02 and D05 cover meal reuse, D03 covers guidance and Q02–Q03 cover portion checks and native review. P01 remains gated on independent testing.

## Review on Android

Export a JSON backup before upgrading. Install the signed ARM64 test APK over the existing pilot, keeping the same signature. Check **Settings** for the build. If installation fails, keep the old app installed and verify the package and signing key. Avoid downgrading after the database upgrade.

1. Photograph an unpackaged meal or choose an image. Fit the whole dish in the square, including the rim. Check the suggested dish and components.
2. Leave **Keep photo on device** checked. Confirm once. Open **More nutrients** on Home to see the daily context.
3. Restart offline. In **Meals**, tap a recent photo. Check the date, portions and price. Cancel or confirm. For a permanent shortcut, open the diary meal and save it as a favourite.
4. Try another meal with the photo switch off. Only photos saved with new entries appear. Older entries have no recoverable image.

**Local photos are excluded from backups.** Restore, reset and uninstall remove them. See the [photo storage decision](decisions/local-meal-photos.md).

## Daily guidance

[HealthHub Singapore](https://www.healthhub.sg/programmes/nutrition-hub/tools-and-resources/) supplies the 2,000 mg adult sodium comparison. At 1,582 mg, the display reads 79% and 418 mg below the limit. The difference is not a recommendation to consume more. Incomplete days show partial coverage and cannot promise remaining headroom. The calculation covers logged food only.

[WHO healthy diet guidance](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) informs the 25 g fibre goal and general energy shares for protein (10–15%), carbohydrates (45–75%), fat (up to 30%) and saturated fat (up to 10%). Gram equivalents use 4 kcal/g for protein and carbohydrates and 9 for fat. Your dated goals take precedence. The 2,000 kcal fallback is an example for calculating comparisons. Energy needs vary. Free sugars differ from total sugars, so there is no automatic total sugar limit. These adult comparisons cannot provide individual medical advice.

## Unpackaged portions

Portion weights are adapted from [Yeo, Bi, Yeo and Henry, Foods 2021, tables 1–2](https://www.mdpi.com/2304-8158/10/7/1659) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Names are normalized for matching. The study's measured weights are sample meals. The [previous comparisons](phase-7.md) show how much ingredients can change nutrition even at the same total weight.

The app checks a narrow set of named multi-component dishes. The offline classifier identifies a dish. Matching ingredient templates take the published serving weight, preserving ratios. Saved templates retain their own portions. For GPT, an eligible whole plate within 30% of a reference gets a rounded blend of 75% photo grams and 25% reference grams. Recognized size, packaging and leftover cues bypass the adjustment. This is a text heuristic and may miss cues. The original estimate is available in one tap. Components stay editable. No extra scan, prompt, server deployment or quota change is required.

A synthetic 500 g chicken rice plate becomes 478 g and can revert to 500 g locally. Another source, [National University Hospital, page 5](https://www.nuh.com.sg/docs/nuhlibraries/content-document/care-at-nuh/specialties/endocrinology/flexible-insulin-dosing-and-carb-counting.pdf#page=5), lists 330 g for steamed chicken rice compared with the study's 412 g. The variation is why this adjustment is provisional. Neither reference establishes the weight in a particular picture. No new paid queries were made. Independent photo and scale pairs are still needed to measure error before and after adjustment.

## Checks and recovery

- Local `npm run check` passed 97 tests, type checks, lint, module boundaries, contract validation and offline replays. SQLCipher recovery and Deno checks passed. The 11 Deno tests overlap with Node suites.
- The 0.8 Android pilot passed the version, diary, camera, saved recipe and goals flows on disposable emulators. An Android System UI timeout blocked the initial diary run. Dismissing the emulator dialog and relaunching on the empty synthetic installation resolved it. A cold start retained the diary. Saved recipes, edits, deletion, repeat, weekly totals and the export screen were exercised. Backup round trips were tested at storage level.
- The final caption build was installed over the earlier test build. A public chicken rice photo was recognized offline, logged as 412 g, retained its caption and thumbnail across restart, and opened for repeat while offline. Two confirmed portions and two synthetic entries with no sodium produced a partial 10 of 12 known indication. The camera and version checks were repeated on this build.
- No physical Android phone or new iOS installation was exercised. No backend changes. Use the same test signing key for upgrades. Keep test photos, APKs, keys and personal data outside Git.
