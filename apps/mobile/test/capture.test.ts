import test from "node:test";
import assert from "node:assert/strict";
import { example } from "@diary/contracts";
import { suggestions, timedScan } from "../src/features/capture/model";
test("personal matches take priority and printed zero stays known", () => {
  const food = {
    name: "White rice",
    basis: 100,
    amount: 70,
    values: { energy: 123 },
  };
  const rows = suggestions(example("plate"), [food]);
  assert.equal(rows[0]!.food.values.energy, 123);
  assert.equal(rows[0]!.food.amount, 180);
  assert.equal(food.amount, 70);
  assert.equal(rows[1]!.food.source?.license, "CC0");
  const label = suggestions(example("label"), [])[0]!.food;
  assert.equal(label.values.sodium, 0);
  assert.equal(label.values.sugar, undefined);
});
test("cancel before send and ignore a late response even if adapter ignores abort", async () => {
  const cancel = new AbortController();
  let called = false;
  const pending = timedScan(
    async () => {
      called = true;
      return example("plate");
    },
    "plate",
    "",
    cancel,
  );
  cancel.abort();
  await assert.rejects(pending);
  assert.equal(called, false);
  const controller = new AbortController();
  await assert.rejects(
    timedScan(
      () =>
        new Promise((resolve) =>
          setTimeout(() => resolve(example("plate")), 20),
        ),
      "plate",
      "",
      controller,
      2,
    ),
  );
  assert.equal(controller.signal.aborted, true);
});
test("unlisted dishes use editable model estimates without claiming catalogue provenance", () => {
  const result = example("plate");
  if (result.mode !== "plate") throw Error();
  result.items = [
    {
      ...result.items[0]!,
      name: "Tempeh sambal bowl",
      grams: 250,
      kcalPer100: 175,
      proteinPer100: 9,
    },
  ];
  const item = suggestions(result, [])[0]!;
  assert.equal(item.food.source, undefined);
  assert.equal(item.food.amount, 250);
  assert.equal(item.food.values.energy, 175);
  assert.equal(item.food.values.protein, 9);
});
test("generic rice, flavoured rice and fried chicken do not inherit unrelated plain food values", () => {
  const result = example("plate");
  if (result.mode !== "plate") throw Error();
  for (const [name, preparation] of [
    ["rice", "cooked in coconut milk"],
    ["white rice", "fried with egg"],
    ["chicken breast", "breaded and fried"],
    ["Snickers Mini", "wrapped chocolate"],
  ] as const) {
    const item: (typeof result.items)[number] = {
      ...result.items[0]!,
      name,
      preparation,
      grams: 10,
      kcalPer100: 490,
      proteinPer100: 7,
      carbsPer100: 60,
      fatPer100: 25,
    };
    const food: import("@diary/core").Food = suggestions(
      { ...result, items: [item] },
      [],
    )[0]!.food;
    assert.equal(food.name, name);
    assert.equal(food.source, undefined);
    assert.equal(food.values.carbs, 60);
    assert.equal(food.values.fat, 25);
  }
});
import { regionalHint } from "../src/features/capture/model";
test("regional suggestions require multiple clues and do not rename a dish automatically", () => {
  assert.equal(
    regionalHint("Curry noodle soup", ["rice noodles", "coconut curry broth"]),
    "Laksa",
  );
  assert.equal(
    regionalHint("Chicken rice-style plate", [
      "white rice",
      "sambal",
      "anchovies",
      "peanuts",
    ]),
    "Nasi lemak",
  );
  assert.equal(
    regionalHint("Nasi lemak", ["rice", "sambal", "anchovies"]),
    undefined,
  );
  assert.equal(regionalHint("Rice", ["rice", "egg"]), undefined);
});
test("extra nutrients keep milligrams and zero but reject impossible sugar and saturated fat", () => {
  const base = example("plate");
  if (base.mode !== "plate") throw Error();
  const item = {
    ...base.items[0]!,
    name: "Coconut rice",
    sodiumMgPer100: 210,
    fibrePer100: 1.5,
    sugarPer100: 0,
    saturatedFatPer100: 0.3,
    carbsPer100: 20,
    fatPer100: 1,
  };
  const read = (x: typeof item) =>
    suggestions({ ...base, items: [x] }, [])[0]!.food.values;
  assert.deepEqual(read(item), {
    sodium: 210,
    fibre: 1.5,
    sugar: 0,
    saturatedFat: 0.3,
    carbs: 20,
    fat: 1,
  });
  assert.equal(read({ ...item, sugarPer100: 21 }).sugar, undefined);
  assert.equal(
    read({ ...item, saturatedFatPer100: 3 }).saturatedFat,
    undefined,
  );
});

import { localPortion } from "../src/features/capture/localPortion";
test("local portions respect image evidence and preserve ingredient proportions", () => {
  const foods = [
    { name: "Rice", basis: 100, amount: 300, values: { energy: 100 } },
    { name: "Chicken", basis: 100, amount: 200, values: { energy: 150 } },
  ];
  const dish = "Hainanese chicken rice";
  const photo = localPortion(dish, foods, "one plate");
  assert.equal(
    photo.foods.reduce((a, f) => a + f.amount, 0),
    478,
  );
  assert.equal(photo.foods[0]?.amount, 286.8);
  assert.equal(localPortion(dish, foods).foods[0]?.amount, 247.2);
  for (const hint of [
    "half plate",
    "small serving",
    "two servings",
    "packaged tray",
    "large bowl",
    "partly eaten",
    "net 500 g",
    "extra rice",
  ])
    assert.deepEqual(localPortion(dish, foods, hint).foods, foods);
  assert.deepEqual(
    localPortion("Chicken rice crackers", foods, "").foods,
    foods,
  );
  assert.deepEqual(
    localPortion(dish, foods.slice(1), "one bite").foods,
    foods.slice(1),
  );
});
