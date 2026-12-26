# Automatic meal analysis · Android 0.5.0

## S04 and Q03 decision

The owner opted into automatic meal recognition for this private testing build. The first meal photo is processed locally until the user chooses **Sign in for GPT analysis**. Signing in sends that crop and enables future automatic meal scans, including picker images. Signing in from packaged food also enables subsequent meal scans. Labels always require a send tap. Keep faces and personal details out of frame. The [testing deployment, provider retention, configuration and cost controls](photo-first.md) still apply. No new dependencies, permissions or schema changes.

The scan adapter keeps access tokens in memory and rotates one refresh token in Expo SecureStore, separate from the SQLCipher key. Credentials and tokens are excluded from backups. After a restart the first scan refreshes the session. Invalid refresh credentials require a new sign-in. Network failures preserve the session. Settings → Sign out on this device clears the local session. It does not revoke other devices. Reset also clears it. Leave the diary installed if sign-out fails, unlock the phone and retry.

The camera requests one analysis per shot. Backgrounding or cancellation discards pending results. An attempt already sent may still be billed. A quota response suppresses later uploads in this process for the Singapore day. After a restart the server rechecks limits. Timeouts, service failure and rejected requests use the Android classifier where available. No retry queue. Users can adjust individual amounts or the whole serving before confirming. Only confirmation saves a meal.

## Evidence and limits

One authorised [chicken rice sample](https://commons.wikimedia.org/wiki/File:Hainanese_chicken_rice_in_Singapore_-_20140213.jpg) passed through the mobile client from the Mac and the testing Supabase gateway. Authentication and analysis returned 200 and local test-session logout returned 204. GPT-5.4 mini estimated chicken rice at 260 g, chilli sauce at 20 g and cucumber at 30 g. The app computed 462.5 kcal and 18.6 g protein. The ledger recorded 1,119 input and 156 output tokens for US$0.001542. No live calls run in CI.

The offline ARM64 emulator identified the same dish. Its standard recipe suggested 344 g, 506.3 kcal and 40.2 g protein. Half plate saved 172 g, 253.2 kcal and 20.1 g protein after confirmation. The discrepancy illustrates uncertainty about chicken quantity. The photograph has no weighed reference. Keep Q02 open for weighed plates and manual comparisons.

The emulator retained diary data across upgrade and cold restart. Camera capture, retake, crop, barcode fallback and picking a photo after revoking camera permission worked. Session rotation, quota, network failure and background delivery use synthetic tests. Verify actual sign-in across restarts and sign-out on the pilot handset before the trial. Keep the previous installation and export a private backup before changing signing keys. No production or native iOS qualification.

## S04 correction · Android 0.5.1

Four testing requests settled usage with 14 output tokens and ended in HTTP 502. The historical logs cannot identify the exact response. The earlier instruction allowed rejecting an entire meal when any detail was ambiguous. The updated provider contract asks for a short visual observation and best-supported items with estimated grams. The service discards the observation, keeps the original v1 phone contract and returns HTTP 422 for no identifiable food. Label transcription remains strict. A failed provider request or invalid response still cannot write a meal. Only a coarse failure stage is logged.

Android distinguishes service errors, timeouts and unreadable crops, labels local estimates and preserves portion correction. No extra provider calls, schema changes, dependencies or permissions. The pilot owner reserved the final live scan for handset verification. Test a well-lit meal, check for **GPT · estimate** and review the components before confirming. If it fails, record the time and message to correlate with logs. Avoid repeated billable retakes.
