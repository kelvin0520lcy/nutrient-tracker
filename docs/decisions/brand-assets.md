# Daily Plate brand assets

Accepted for the 0.9.0 pilot.

The application needs an identifiable launcher icon and a matching in-app mark. The source is the small, editable SVG function in [tools/brand.mjs](../../tools/brand.mjs). A camera frame surrounds a plate and egg. Keep the adaptive foreground inside the circular mask and use the cobalt background from the Android configuration.

[tools/icons.mjs](../../tools/icons.mjs) renders two 1,024-pixel PNG files for Expo and React Native. The PNGs are generated outputs, ignored by Git. A normal root `npm ci` runs the generator. When installation scripts are disabled, run `npm run postinstall` before starting Metro, linting or prebuilding. The brand test compares the output with fresh renders. Rebuild the native project to see launcher changes.

The pinned development dependency `@resvg/resvg-js` 2.6.2 is MPL-2.0 licensed. It uses a platform-specific optional binary on the build host. Install development and optional dependencies on each build host. Do not copy node_modules between architectures. Only PNG output ships in the app. This avoids maintaining independent drawings, manual image export or an extra runtime SVG parser. Revisit if the renderer loses support for a build host. No new mobile permissions, network services, data collection, schema changes or usage fees.
