import test from "node:test";
import assert from "node:assert/strict";
import { review, startDraft } from "../src/features/diary/draft";
import { type Meal } from "../src/features/diary/model";

const day = "2026-12-25";
function make() {
  const draft = startDraft(day, () => "id");
  draft.inputs = [
    {
      name: "  Snack  ",
      basis: "40",
      amount: "60",
      values: { sodium: "", protein: "1,5", energy: "0" },
    },
  ];
  return draft;
}
test("optional nutrients, decimal quantities and explicit zero survive review", () => {
  const result = review(make(), day);
  assert.equal(result.items[0]!.name, "Snack");
  assert.deepEqual(result.items[0]!.scaled, { protein: 2.25, energy: 0 });
});
test("no future days, invalid dates, text, negative values or partial numbers", () => {
  for (const date of ["2026-12-26", "2026-02-29", "25/12/26", ""])
    assert.throws(() => review({ ...make(), day: date }, day));
  for (const text of ["-1", "2g", "1.2.3", "1e2", " ", "Infinity", "0"]) {
    const draft = make();
    draft.inputs[0]!.amount = text;
    assert.throws(() => review(draft, day));
  }
});
test("edit preserves identity and timezone, copy gets a fresh ID and an independent draft", () => {
  const source: Meal = {
    id: "original",
    revision: 3,
    day,
    createdAt: "2026-12-25T01:00:00Z",
    zone: "Asia/Singapore",
    items: review(make(), day).items,
  };
  let i = 0;
  const uuid = () => String(++i);
  const edit = startDraft(day, uuid, source);
  const copy = startDraft(day, uuid, source, true);
  assert.equal(edit.id, source.id);
  assert.equal(edit.zone, source.zone);
  assert.equal(edit.revision, 3);
  assert.equal(copy.revision, 0);
  assert.notEqual(copy.id, source.id);
  assert.notEqual(copy.operation, edit.operation);
  copy.inputs[0]!.values.protein = "20";
  assert.equal(edit.inputs[0]!.values.protein, "1.5");
  assert.equal(source.items[0]!.values.protein, 1.5);
});
test("unknown amounts are estimates, never a paid bill, free and prepaid still win", () => {
  const draft = make();
  draft.inputs[0]!.name = "Chicken rice";
  const meal = review(draft, day);
  assert.deepEqual(meal.command.purchase, {
    kind: "estimated",
    currency: "SGD",
    cents: 425,
  });
  const edit = startDraft(day, () => "draft", {
    ...meal.command,
    items: meal.items,
  });
  assert.equal(edit.cost, "");
  assert.deepEqual(review(edit, day).command.purchase, meal.command.purchase);
  assert.equal(
    review({ ...draft, cost: "0" }, day).command.purchase?.kind,
    "paid",
  );
  assert.equal(
    review({ ...draft, prepaid: true }, day).command.purchase?.kind,
    "prepaid",
  );
  assert.deepEqual(
    review({ ...draft, currency: "MYR" }, day).command.purchase,
    { kind: "estimated", currency: "MYR", cents: 850 },
  );
});
test("blank prices are recalculated when the food changes, while unchanged orders retain their estimate", () => {
  const draft = make();
  draft.inputs[0]!.name = "Chicken rice";
  const meal = review(draft, day);
  const edit = startDraft(day, () => "id", {
    ...meal.command,
    items: meal.items,
  });
  edit.inputs[0]!.name = "Mini Snickers";
  assert.deepEqual(review(edit, day).command.purchase, {
    kind: "estimated",
    currency: "SGD",
    cents: 100,
  });
});
test("the editor catches impossible storage ranges before confirmation", () => {
  const draft = make();
  draft.inputs[0]!.amount = "10000000001";
  assert.throws(() => review(draft, day), /gram/i);
  assert.throws(
    () => review({ ...make(), stall: "a".repeat(101) }, day),
    /stall/i,
  );
});
