import test from "node:test";
import assert from "node:assert/strict";
import {
  scale,
  cents,
  spending,
  recipe,
  week,
  remaining,
  type Purchase,
} from "../src";
const paid = (price: number, currency: "SGD" | "MYR" = "SGD"): Purchase => ({
  kind: "paid",
  cents: price,
  currency,
  date: "2026-12-25",
});
const ingredient = {
  name: "A",
  basis: 40,
  amount: 60,
  values: { energy: 160, protein: 12 },
};
test("money uses integer cents and separates missing, free and prepaid", () => {
  assert.equal(cents("5.5"), 550);
  assert.equal(cents("0"), 0);
  for (const value of ["", "-1", "1.234", "NaN", "1e4"])
    assert.throws(() => cents(value));
  const sum = spending([
    paid(0),
    paid(800),
    paid(200, "MYR"),
    undefined,
    { kind: "prepaid" },
  ]);
  assert.deepEqual(sum, {
    SGD: 800,
    MYR: 200,
    missing: 1,
    prepaid: 1,
    estimated: { SGD: 0, MYR: 0 },
  });
  assert.equal(remaining(sum, "SGD", 500), -300);
  assert.equal(remaining(sum, "MYR", undefined), null);
});
test("cook once, scale to a serving and keep incomplete nutrients unknown", () => {
  const dish = recipe(
    "Batch",
    [ingredient, { ...ingredient, name: "B", values: { energy: 160 } }],
    120,
    30,
  );
  assert.deepEqual(scale(dish).scaled, { energy: 120 });
  assert.throws(() => recipe("Bad", [ingredient], 0, 30));
  assert.throws(() => recipe("Bad", [dish, ingredient], 50, 25));
});
test("Monday weeks count only logged days and keep nutrient coverage", () => {
  const summary = week("2027-01-01", (day) =>
    day === "2026-12-28" || day === "2027-01-01"
      ? [
          {
            items: [
              scale({
                ...ingredient,
                basis: 1,
                amount: 1,
                values: { energy: day.endsWith("28") ? 100 : 300 },
              }),
            ],
            purchase: paid(200),
          },
        ]
      : [],
  );
  assert.equal(summary.days[0]!.day, "2026-12-28");
  assert.equal(summary.logged, 2);
  assert.equal(summary.average.energy, 200);
  assert.equal(summary.average.sodium, null);
  assert.equal(summary.total.energy.value, 400);
  assert.equal(summary.cash.SGD, 400);
  assert.equal(summary.days[1]!.values.energy.value, null);
  assert.equal(week("2026-01-01", () => []).average.protein, null);
});
