# Meal estimates · Android 0.6.0

## Review a scan

Install over the previous test APK using the same signing key. Open the camera and photograph one meal. In the GPT estimate, check the dish name, serving description and component list. For a packaged snack include the legible brand and size. If the exact weight is printed, use it in the grams field. A photo of the front cannot verify a product label. For printed nutrition use Enter manually → Packaged food → Photo of label and check the serving basis.

Serving buttons apply a fraction of the original estimate. Adjust individual grams afterwards. Remove uneaten sides. Review the resulting calories, protein, carbs and fat. A dash means unavailable. A low confidence note or an alternative dish is a reason to check the item. Only confirmation writes a meal. The diary stores the food rows, amounts and nutrient snapshots. The photo, suggested dish heading and confidence notes are transient.

## Decisions

- S03 raises interactive attempts from 6 to 30 per allowlisted account per Singapore day. The ordered migration replaces only the reservation function. Existing usage still counts. Each attempt reserves at most US$0.011544 and the US$5 monthly ledger cap can stop scans earlier. A denied request can stay cached until the next day or a full app restart.
- S04 uses an opt-in request header, `x-plate-details: 1`, for dish, portion, carb and fat fields. The gateway removes the extra fields for older clients. No new permissions, third-party dependencies or device schema changes. No photos are stored in the usage ledger. Sign-in and retention follow the [automatic analysis decision](decisions/automatic-analysis.md).
- Personal matches take precedence. Automatic USDA matches are restricted to a short list of identified ingredients with preparation checks. Ambiguous items use the returned per-100 g values. This keeps coconut rice or fried chicken from silently taking plain rice or roasted chicken values. The source appears beside the item. Offline templates remain approximate. Classifier scores below 0.4 require an explicit choice.
- Q01 offers local dish hints based on multiple component names. These suggestions never silently change amounts or nutrition. The protein and calorie figures can change materially with oil, sauce, leftovers and meat cuts.

## Q02 development observations

Five public photos were centre cropped to 1,024 pixels and stripped of metadata. The Mac test ran the mobile client and calculation logic against the signed-in testing gateway. The session signed out afterwards. All five GPT calls settled for a combined US$0.015981. The same photos were checked separately with the bundled offline model. The amounts below are GPT estimates after app matching and scaling. There are no measured reference portions for these photos.

| Public photo | GPT description | g | kcal | Protein (g) | Offline first choice |
| --- | --- | ---: | ---: | ---: | --- |
| [Hainanese chicken rice](https://commons.wikimedia.org/wiki/File:Hainanese_chicken_rice_in_Singapore_-_20140213.jpg) | Chicken rice | 440 | 619.3 | 37.6 | Hainanese chicken rice |
| [Nasi lemak](https://commons.wikimedia.org/wiki/File:Nasi_lemak.jpg) | Chicken rice-style plate with sambal chicken | 430 | 678 | 36.5 | Nasi lemak |
| [Katong laksa](https://commons.wikimedia.org/wiki/File:Bowl_of_Katong_Laksa.jpg) | Curry noodle soup | 525 | 568.3 | 20.5 | Khao soi, weak score |
| [Char kuay teow](https://commons.wikimedia.org/wiki/File:Char_kuay_teow.jpg) | Char kway teow | 380 | 481.3 | 17.8 | Char kway teow |
| [Thai fried rice](https://commons.wikimedia.org/wiki/File:Thaifriedrice.jpg) | Fried rice | 560 | 858.4 | 34.1 | Fried rice |

The nasi lemak and laksa cases motivated the regional hints. The weak offline laksa guess motivated the confirmation threshold. Exclude these examples from held-out evaluation. The [pilot protocol](pilot.md) still requires weighed portions, measured recipe yields and printed labels. A standard serving from a nutrition guide cannot validate an individual photo.

## Q03 user-flow review

- On the isolated ARM64 Android emulator, upgraded 0.5.1 in place. Repeated a priced favourite and checked the weekly totals. Exported JSON and CSV through the Android folder picker, reset the disposable test diary and restored the JSON after previewing three meals, one order and one goal record. The prior daily total, order and spending limit returned.
- Ran `.maestro/diary.yaml` on the empty synthetic diary for manual food entry, incomplete nutrient coverage, restart, edit, copy, date changes and deletion. Ran `.maestro/phase6.yaml` for a rice catalogue recipe, cooked yield, portion and price, goals and weekly review. A 50 g serving of the 100 g batch showed 65 kcal and the S$2.50 charge left S$9.50 of the test budget.
- With internet disabled, the Android picker recognised nasi lemak and declined to choose a meal from weak guesses for laksa. Correcting the latter initially left the title off screen. After fixing focus, the final build returned to the Laksa heading and macro summary. Tested plate scaling, individual halving, undo, price entry and confirmation. The diary rose from 240 to 791.3 kcal and S$5.50 to S$11.00 after the full template was confirmed.
- Packaged snack coverage uses a synthetic mini bar fixture. No original wrapper was supplied. Physical handset sign-in, actual snack identification and the paid label reader were not exercised in this round. Authentication refresh and label handling have automated coverage. No production promotion.
