# Keeping photos with confirmed meals

Accepted for the Android 0.8 pilot. D02, D05 and Q03.

A photo helps distinguish similar orders without a second scan. Capture and label processing previously kept only transient crops. Full images in a public folder could outlive the diary. Embedding them in the ordinary backup would expose them in plaintext and exhaust the 5 MB import budget quickly.

The capture feature receives a thumbnail adapter from bootstrap. It downsizes the sanitized square crop to 224 pixels, encodes JPEG and deletes the temporary file. A failed thumbnail can be skipped. Only an explicit save writes it. Keep photo on device is initially on for each new meal. The user can switch it off before confirmation. Label images stay transient.

Schema 4 adds meal and order photo tables under the existing SQLCipher key. Schema 5 adds the optional meal caption. Image rows use foreign keys and the same transaction as the parent. Deleting the owner removes its image. Saved orders keep one latest thumbnail. Copies and favourites are independent, so deleting one cannot delete another meal's picture. The gallery takes up to 12 distinct thumbnails from the last 24 photo entries by creation time. A repeat opens an editable review for the selected diary day. It never invokes a scanner. Full history is still available by date.

JSON and CSV omit thumbnails and photo captions. Restore removes local photos when it replaces the diary. Reset and uninstall also remove them. A user's original gallery files are untouched. The optional cloud flow for the original scan is unchanged. No new network service, key, permissions or libraries. Revisit if portable encrypted backups are introduced or profiling shows a need for deduplicated storage. Older apps must refuse the newer schema.
