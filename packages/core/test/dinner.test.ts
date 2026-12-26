import test from "node:test";
import assert from "node:assert/strict";
import { dinner, type Order } from "../src";
function make(
  id: string,
  cents: number,
  energy: number,
  protein: number,
  currency: "SGD" | "MYR" = "SGD",
): Order {
  return {
    id,
    title: id,
    version: 1,
    foods: [{ name: id, amount: 100, basis: 100, values: { energy, protein } }],
    purchase: { kind: "paid", date: "2026-01-01", currency, cents },
  };
}
test("dinner suggestions honour inclusive budgets and calories, currency and protein value", () => {
  const orders = [
    make("ok", 550, 500, 20),
    make("best", 600, 550, 30),
    make("price", 700, 400, 99),
    make("large", 500, 600, 55),
    make("wrong", 400, 340, 33, "MYR"),
    make("free", 0, 340, 20),
    { ...make("unknown", 230, 320, 34), purchase: undefined },
  ];
  const ranked = dinner(orders, 550, 600, "SGD");
  assert.deepEqual(
    ranked.map((r) => r.order.id),
    ["best", "ok"],
  );
  assert.equal(dinner(orders, 0, 600, "SGD").length, 0);
});
