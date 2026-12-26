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
