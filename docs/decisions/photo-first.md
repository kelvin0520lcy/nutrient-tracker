# Photo-first Android pilot · 0.4.0

See [0.5.0 automatic analysis](automatic-analysis.md) for the current sign-in, upload and testing flow.

## Decision and scope

S01–S04 make the centre camera the shortest path to a draft. Use the system picker through expo-image-picker or grant camera permission. Only Confirm meal writes the diary. The local diary schema and encryption key stay unchanged. Q01 ranks saved orders within remaining calories and same-currency spend by protein per dollar. Incomplete totals can hide suggestions.

The Android Expo module runs Google's [AIY food classifier](https://www.kaggle.com/models/google/aiy/tfLite/vision-classifier-food-v1/1) through LiteRT 1.4.2. It predicts a dish name. A saved match or supported dish can supply editable typical portions. This cannot weigh ingredients or reliably separate a mixed plate. iOS has no local classifier. The camera, classifier and network adapters are injected independently. Rebuild native projects when updating the module.

## Testing service

Set EXPO_PUBLIC_PLATE_TEST_KEY in apps/mobile/.env.local to the testing project's publishable key before building for online testing. Omit it for offline builds. Keep OPENAI_API_KEY only in Supabase Edge Function secrets. Apply the ordered migrations with pg_cron enabled and verify plate-scan-expiry is scheduled. Deploy scan with JWT verification. Allowlist only a verified pilot UUID in plate_private.scan_access. The ledger migration starts disabled.

For daily-plate-testing the authorised policy pins gpt-5.4-mini-2026-03-17 with a reservation of 11,544 microdollars per request at [standard rates](https://developers.openai.com/api/docs/models/gpt-5.4-mini) of $0.75/$4.50 per million input/output tokens and limits of 8,192/1,200 tokens. Six attempts per user per Singapore day and a shared US$5 monthly scan ledger limit apply. This covers this gateway only. Check rates before changing snapshots. Ambiguous failures keep the reservation. Disable plate_private.scan_policy.enabled to stop new reservations. Remove the account's access row to revoke scanning.

Only Send crop to GPT sends the selected image through Supabase to OpenAI. The request sets store to false. Provider abuse monitoring may retain content for up to 30 days. The ledger tracks identity, request ID, time, usage and cost without photos or meal text. Sign-in is temporary. Never put passwords, photos, exports or server keys in Git or CI.

## Review on Android

Install the ARM64 APK with adb install -r. If the signature differs, preserve the old installation and back up first. Do not uninstall to resolve an update error. Use a separate test device if needed.

1. In airplane mode choose a chicken rice photo, halve the rice, confirm and restart. Check that the changed totals persist. Cancel a second shot and verify the count stays unchanged. Run maestro test .maestro/phase3.yaml on an isolated emulator for shutter, retake and packaged-food fallback.
2. Reconnect, choose a mixed meal, sign in with the confirmed pilot email and password, then tap Send crop to GPT. Verify the GPT estimate, adjust grams, enter the price and confirm once. On sign-in failure check the project and confirmed account. For unavailable scans check access, quota, function secrets and provider billing. Use manual entry while offline.
3. Keep live scans out of CI. A successful photograph is a smoke test. Q02 still needs representative plates with known ingredients and weights before making accuracy claims.

## Build evidence

The isolated ARM64 emulator upgraded in place. With connectivity off, the picker recognised a [public chicken rice photo](https://commons.wikimedia.org/wiki/File:Hainanese_chicken_rice_in_Singapore_-_20140213.jpg). Halving rice from 180 to 90 g changed the suggested total from 506.3 to 389.3 kcal. The confirmed meal persisted after cold restart. The camera and packaged-food Maestro flow passed. Clean installation, npm checks, Deno tests, SQLCipher recovery and both bundle exports passed. The gateway rejected unsigned access. Signed-in live inference, a physical phone and native iOS remain unverified.
