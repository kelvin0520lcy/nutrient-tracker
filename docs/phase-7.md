# Daily Plate 0.7.0 · Build 8

Android pilot on `feature/weighed-meals`. D03 covers estimated spending, S04 covers nutrient estimates, Q02 covers reference comparisons and Q03 covers upgrade checks. Qualification for production is still open.

## Using the build

Export a JSON backup from Settings first. Install the ARM64 test APK over the previous test version with the same signature. Keep the installed app if Android refuses the upgrade. Check the signature and version before retrying. Uninstalling removes the local diary key. Check **Settings** for the version and build number.

- Photograph a meal or choose a photo. Compare the ingredients with the food. Remove unconsumed items first. **Weigh meal** takes the edible weight without dish, packaging or leftovers. **Apply weight** scales the current ingredients proportionally. Half and full portions now use that weight. Ratios, sauces and oil are still estimates.
- For a matching dish, **Use study estimate** replaces the draft ingredients with one named reference row. The preview uses the entered grams or the published serving if left blank. This loses ingredient detail and unmeasured nutrients. **Undo portions** restores the original scan. Only confirmation logs the meal.
- For packaging, use **Enter manually → Packaged food → Photo of label**. Compare the scanned crop and nutrient values, fix the product name if necessary and check grams eaten. **Use suggestions** opens the editable draft. A warning appears if protein and carbohydrate at 4 kcal/g and fat at 9 kcal/g disagree with printed energy by more than both 20 kcal and 20%. Rounding, fibre and polyols affect that comparison. It cannot catch every transcription error.
- Leave price blank for a planning estimate. Enter 0 for free or the actual amount to replace the estimate. Prepaid takes priority. Estimates affect the projected budget and are separated from paid spending in totals and CSV. Existing unpriced entries stay unchanged until reviewed and saved.

## Development checks with public labels

Six authorised requests through the testing endpoint, using the app client and calculation path. All returned usable numeric suggestions and the temporary session signed out. The six ledger entries totalled US$0.010022. Each tray was scanned once in meal mode with packaging visible and once in label mode with a close-up of the printed panel. This is three products, with two views each. All six returned 275 g, which was printed on the packages. These checks cannot establish how well the camera estimates weight without text.

| CP Singapore tray | Printed kcal / protein g | Whole pack kcal / protein g | Panel kcal / protein g |
| --- | --- | --- | --- |
| [Nasi lemak with chicken rendang](https://cpshopz.sg/brands/cp/ready-meal/cp-nasi-lemak-with-chicken-rendang-275g.html) | 580 / 20.4 | 540 / 21.99 | 580 / 20.4 |
| [Kampung fried rice](https://cpshopz.sg/products/all-items/cp-kampung-fried-rice-275g.html) | 569 / 15.7 | 569.25 / 15.68 | 569 / 15.7 |
| [Chicken sausage fried rice](https://cpshopz.sg/products/ready-meal/cp-chicken-sausage-fried-rice-275g.html) | 572 / 16 | 572 / 16.23 | 572 / 16 |

The last panel prints 280 kcal/100 g and 572 kcal/tray. Those conflict, so calorie errors exclude that product. The Kampung nutrition panel specifies one 275 g tray and takes precedence over inconsistent marketing copy. Missing fibre and saturated fat have no reference here. The panel crops omitted the dish name. Two results used the country of origin and one used a generic name. Review the product field.

| Mean absolute error | kcal (2) | Protein g (3) | Fat g (3) | Carbs g (3) | Sugar g (3) | Sodium mg (3) |
| --- | --- | --- | --- | --- | --- | --- |
| Whole pack | 20.13 | 0.61 | 0.30 | 3.38 | 0.48 | 48.75 |
| Panel | 0 | 0 | 0.67 | 20.83 | 0 | 2.67 |

The sausage rice panel returned 29.8 g carbs against 90.2 g printed. The new check flags that captured response on replay. The Kampung panel errors in fat (+2 g), carbs (−2.1 g) and sodium (+8 mg) do not trigger it. No further billable retests were made.

## Singapore meal references

Adapted from Penny Liu Qing Yeo, Xinyan Bi, Michelle Ting Yun Yeo and Christiani Jeyakumar Henry, [Energy Content and Nutrient Profiles of Frequently Consumed Meals in Singapore](https://www.mdpi.com/2304-8158/10/7/1659), Foods 2021, tables 1, 2, 7 and 8, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Energy uses kJ divided by 4.184. Energy and macros per 100 g are scaled to portion weight. Sodium is already per portion. “Laska” is displayed as laksa. The study also supplies a separate 285 g roasted chicken rice reference.

| Dish | Offline preset → published g | Preset at published weight, kcal / protein g / sodium mg | Published sample, kcal / protein g / sodium mg |
| --- | --- | --- | --- |
| Steamed chicken rice | 344 → 412 | 606 / 48.2 / 770 | 777 / 38.3 / 638 |
| Char kway teow | 374 → 362 | 466 / 26.9 / 746 | 659 / 14.5 / 929 |
| Laksa | 425 → 577 | 748 / 41.2 / 243 | 881 / 46.2 / 1380 |
| Nasi lemak | 339 → 395 | 717 / 21.0 / 84 | 741 / 36.3 / 459 |

These are different recipes at equal weights. The gap shows why getting grams right is insufficient. Reusing those samples to score the study option would be circular. Run `node --import tsx eval/portions.mjs` to compare the bundled ingredient presets and replay the captured package numbers offline. The [earlier plate photos](phase-6.md) have no matched measurements. Q02 still needs distinct photographed, weighed portions with nutrition references under the [pilot protocol](pilot.md).

## Compatibility decision

Keep food snapshots and personal data on the device. Store the study choice in the food name with an SG study suffix and ordinary nutrient values. The existing USDA source field remains reserved for verified catalogue entries. The app requests `x-plate-details: 2` for sodium, sugar, fibre and saturated fat estimates. Earlier clients retain their response shape. Printed label mode leaves absent values empty. No new dependencies, permissions, backend tables or additional model requests per meal. Existing 30 daily attempts and US$5 shared monthly cap still apply.

An estimated purchase is a separate type so guesses never become receipts. Schema 3 advances the local compatibility guard without rewriting the diary. Older apps must refuse to open the upgraded database. The current reader accepts earlier backups. Older readers may reject backups containing estimated purchases. Keep a pre-upgrade backup and avoid downgrading.

The [SingStat-derived hawker examples](https://liddat.com/hawker-game/) inform rounded SGD defaults for chicken rice, duck rice, economic rice and noodles. Other categories and MYR values are planning assumptions. A generic order defaults to S$5 or RM9. Pricing uses the food name, with no location tracking, currency conversion or live merchant lookup.

## Review handoff

Run `npm run check` with Node 24.24.0. It includes 89 tests, contract and boundary checks, the synthetic pilot and the offline portion replay. Run `npm run test:cipher` separately. Deno type checking and 11 Deno tests also passed, overlapping the gateway and contract suites. No live model calls run in CI.

On a disposable Android installation, run the Maestro diary flow from an empty diary, phase 2 with only the 240 kcal Toast fixture, phase 6 with an empty diary, and the version and phase 3 flows with camera access. An initial external test wrapper erroneously cleared app state on both launches of the diary test. Reset the fixture only before the first launch so the second launch actually checks persistence. Never clear a personal installation. The version flow pins this build and must change with the next release.

On read-only Android emulators, the upgrade retained existing goals and a favourite. The offline camera recognised a public chicken rice photo. The 412 g ingredient correction showed 606.4 kcal. The separate 206 g study selection showed 388.5 kcal, 19.2 g protein and 319 mg sodium. Confirmation with no price showed S$4.25 estimated and S$0 paid. Native backup checks reached the export screen. File round trips are covered in automated storage tests. A physical phone, a new iOS build and a matched free-serving photo dataset remain unverified.
