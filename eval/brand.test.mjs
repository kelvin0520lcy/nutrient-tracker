import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import { mark } from "../tools/brand.mjs";

test("launcher and adaptive icon are reproducible from one mark", () => {
  const { expo } = JSON.parse(readFileSync("apps/mobile/app.json", "utf8"));
  for (const [path, adaptive] of [
    [expo.icon, false],
    [expo.android.adaptiveIcon.foregroundImage, true],
  ]) {
    const rendered = new Resvg(mark(adaptive)).render();
    assert.equal(rendered.width, 1024);
    assert.equal(rendered.height, 1024);
    assert.deepEqual(readFileSync("apps/mobile/" + path), rendered.asPng());
    assert.equal(rendered.pixels[3], adaptive ? 0 : 255);
  }
});

test("the version in the mobile package, both platforms and the Android test agree", () => {
  const { expo } = JSON.parse(readFileSync("apps/mobile/app.json", "utf8"));
  const mobile = JSON.parse(readFileSync("apps/mobile/package.json", "utf8"));
  assert.equal(mobile.version, expo.version);
  assert.equal(String(expo.android.versionCode), expo.ios.buildNumber);
  assert.ok(
    readFileSync(".maestro/version.yaml", "utf8").includes(
      "Version " + expo.version + " · Build " + expo.android.versionCode,
    ),
  );
});
