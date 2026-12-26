import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { estimate } from "../src/features/capture/estimate";
import { approved, search } from "../src/features/catalogue/model";
test("bundled classifier and labels are aligned to the reviewed release", () => {
  const root = "apps/mobile/modules/plate-vision/android/src/main/assets/";
  const bytes = readFileSync(root + "plate.tflite");
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    "03dd6d9129501f97be00775d9e17b5d9ad13be730149352adb8f4ca953b7a650",
  );
  const labels = readFileSync(root + "plate-labels.txt", "utf8")
    .trim()
    .split("\n");
  assert.equal(labels.length, 2024);
  assert.equal(labels[319], "Nasi lemak");
});
test("regional dishes map to editable portions without fabricating nutrients", () => {
  for (const name of [
    "Nasi lemak",
    "Hainanese chicken rice",
    "Fried rice",
    "cai fan",
    "鸡饭",
    "nasi ayam",
    "Char kway teow",
  ]) {
    const foods = estimate(name, []);
    assert.ok(foods.length >= 3, name);
    assert.ok(foods.every(approved));
  }
  assert.deepEqual(estimate("unknown dish", []), []);
  assert.equal(search("白饭")[0]?.source?.id, "168878");
});
test("personal corrections override default portions without mutating the saved meal", () => {
  const foods = [
    { name: "Rice", basis: 100, amount: 88, values: { energy: 128 } },
  ];
  const result = estimate("Nasi lemak", [
    { title: "Nasi lemak", foods, version: 1, id: "mine" },
  ]);
  assert.equal(result[0]?.amount, 88);
  result[0]!.amount = 44;
  assert.equal(foods[0]!.amount, 88);
});
test("regional names select the same editable portions", () => {
  for (const names of [
    ["fried rice", "nasi goreng", "炒饭"],
    ["laksa", "叻沙"],
    ["roast duck rice", "nasi itik panggang", "烧鸭饭"],
    ["chicken curry", "kari ayam", "咖喱鸡"],
  ]) {
    const base = estimate(names[0]!, []);
    assert.ok(base.length > 1);
    for (const other of names.slice(1))
      assert.deepEqual(estimate(other, []), base);
  }
});
