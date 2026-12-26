// node --import tsx eval/portions.mjs. Sources and exclusions in docs/phase-7.md.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const { scale, totals, kcalFromKj } = require("@diary/core");
const { studyFood } = require("../apps/mobile/src/features/capture/study.ts");
const { estimate } = require("../apps/mobile/src/features/capture/estimate.ts");
const {
  distribute,
  inconsistent,
} = require("../apps/mobile/src/features/capture/measurement.ts");

// Edible grams, kJ and macros per 100 g, sodium per portion (Foods 2021, 10, 1659).
const dishes = [
  ["Chicken rice", 412, 789, 9.3, 7.4, 21.2, 638],
  ["Char kway teow", 362, 762, 4, 6.3, 27.4, 929],
  ["Laksa", 577, 639, 8, 5.3, 18.3, 1380],
  ["Nasi lemak", 395, 785, 9.2, 9, 17.7, 459],
];
const keys = ["energy", "protein", "fat", "carbs", "sodium"];
const round = (n) => Number(n.toFixed(2));
for (const [name, g, kj, p, f, c, sodium] of dishes) {
  const foods = estimate(name, []);
  const amounts = foods.map((food) => food.amount);
  const weights = distribute(amounts, String(g));
  assert.ok(weights);
  assert.equal(round(weights.reduce((a, b) => a + b, 0)), g);
  const values = totals(
    foods.map((food, i) => scale({ ...food, amount: weights[i] })),
  );
  const ref = [...[kcalFromKj(kj), p, f, c].map((v) => (v * g) / 100), sodium];
  // Reference conversion contract only. The sample is not independent accuracy evidence.
  const study = studyFood(name);
  assert.equal(study.basis, g);
  const half = scale({ ...study, amount: g / 2 }).scaled;
  keys.forEach((k, i) =>
    assert.ok(Math.abs(half[k] * 2 - ref[i]) < 1e-6, name + " " + k),
  );
  console.log(
    name,
    amounts.reduce((a, b) => a + b, 0),
    "to",
    g,
    "g",
    keys.join(" / "),
  );
  console.log(
    "published",
    ref.map(round),
    "scaled recipe",
    keys.map((k) =>
      values[k].known === foods.length ? round(values[k].value) : null,
    ),
  );
}

// Grams, kcal, protein, fat, carbs, sugar, sodium mg. Two views of each tray.
const trays = [
  [275, 580, 20.4, 23.7, 71.5, 6.6, 981.8],
  [275, 569, 15.7, 16.8, 89.1, 7.2, 1411.9],
  [275, 572, 16, 16.2, 90.2, 2.8, 1137.1],
];
const observed = [
  [275, 540, 21.99, 24.31, 61.9, 5.265, 837],
  [275, 580, 20.4, 23.7, 71.5, 6.6, 981.8],
  [275, 569.25, 15.675, 16.775, 89.1, 7.15, 1411.85],
  [275, 569, 15.7, 18.8, 87, 7.2, 1419.9],
  [275, 572, 16.225, 15.95, 90.75, 2.75, 1138.5],
  [275, 572, 16, 16.2, 29.8, 2.8, 1137.1],
];
assert.equal(observed.length, trays.length * 2);
for (const [index, view] of ["package", "panel"].entries()) {
  const scans = observed.filter((_, i) => i % 2 === index);
  const mae = trays[0].map((_, j) => {
    const errors = scans.flatMap((row, i) =>
      i === 2 && j === 1 ? [] : [Math.abs(row[j] - trays[i][j])],
    );
    return round(errors.reduce((a, b) => a + b, 0) / errors.length);
  });
  console.log(view, "MAE (energy n=2, others n=3)", mae);
  const flags = scans.map(([, energy, protein, fat, carbs]) =>
    inconsistent({ energy, protein, fat, carbs }),
  );
  assert.deepEqual(flags, [false, false, view === "panel"]);
  console.log("Energy warnings", flags);
}
