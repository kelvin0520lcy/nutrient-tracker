import { readDecimal } from "@diary/core";
import {
  cents,
  estimatePrice,
  keys,
  type Currency,
  type Food,
  type Values,
  type Nutrient,
} from "@diary/core";
import { preview, type Meal, type Save } from "./model";
export interface Input {
  barcode?: string;
  source?: Food["source"];
  batch?: boolean;
  name: string;
  basis: string;
  amount: string;
  values: Partial<Record<Nutrient, string>>;
}
export const empty = (): Input => ({
  name: "",
  basis: "100",
  amount: "",
  values: {},
});
export type Draft = Omit<Save, "foods"> & {
  inputs: Input[];
  cost?: string;
  currency?: Currency;
  prepaid?: boolean;
  dish?: string;
  originalNames?: string[];
};
export function startDraft(
  day: string,
  uuid: () => string,
  source?: Meal,
  copy = false,
): Draft {
  const edit = copy ? undefined : source;
  return {
    id: edit?.id ?? uuid(),
    operation: uuid(),
    revision: edit?.revision ?? 0,
    day,
    originalNames: source?.items.map((item) => item.name),
    zone: edit?.zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    createdAt: edit?.createdAt ?? new Date().toISOString(),
    photo: source?.photo,
    caption: source?.caption,
    stall: source?.stall,
    purchase: source?.purchase,
    cost:
      source?.purchase?.kind === "paid"
        ? (source.purchase.cents / 100).toFixed(2)
        : "",
    currency:
      source?.purchase && source.purchase.kind !== "prepaid"
        ? source.purchase.currency
        : "SGD",
    prepaid: source?.purchase?.kind === "prepaid",
    inputs: source?.items.map((food) => ({
      barcode: food.barcode,
      source: food.source,
      batch: food.batch,
      name: food.name,
      basis: String(food.basis),
      amount: String(food.amount),
      values: Object.fromEntries(
        Object.entries(food.values).map(([key, value]) => [key, String(value)]),
      ),
    })) ?? [empty()],
  };
}
function decimal(text: string) {
  const value = readDecimal(text);
  if (Number.isNaN(value)) throw Error("Use numbers for grams and nutrients.");
  return value;
}
function parse(input: Input): Food {
  const values: Values = {};
  for (const key of keys) {
    const text = input.values[key]?.trim();
    if (text) {
      const n = decimal(text);
      if (n > 1e12) throw Error("Check the nutrient amount.");
      values[key] = n;
    }
  }
  if (!input.amount.trim() || !input.basis.trim())
    throw Error("Enter both gram amounts.");
  const basis = decimal(input.basis),
    amount = decimal(input.amount);
  if (!(basis > 0 && amount > 0 && basis <= 1e10 && amount <= 1e10))
    throw Error("Check both gram amounts.");
  return {
    barcode: input.barcode,
    source: input.source,
    batch: input.batch,
    name: input.name,
    basis,
    amount,
    values,
  };
}
export function projectedPrice(draft: Draft) {
  const { purchase, inputs, currency, dish, originalNames } = draft;
  const unchanged =
    originalNames?.length === inputs.length &&
    inputs.every((v, i) => v.name.trim() === originalNames[i]);
  if (
    unchanged &&
    purchase?.kind === "estimated" &&
    purchase.currency === currency
  )
    return purchase;
  return estimatePrice([dish ?? "", ...inputs.map((f) => f.name)], currency);
}

export function review(draft: Draft, today: string) {
  const { inputs, cost, currency, prepaid, dish, originalNames, ...metadata } =
    draft;
  if ((metadata.stall?.trim().length ?? 0) > 100)
    throw Error("Keep the stall name within 100 characters.");
  if (inputs.length > 100) throw Error("Use at most 100 foods per meal.");
  const foods = inputs.map((input, i) => {
    try {
      return parse(input);
    } catch (error) {
      throw Error("Food " + (i + 1) + " · " + (error as Error).message);
    }
  });
  const items = preview(metadata.day, foods);
  if (metadata.day > today) throw Error("Choose today or an earlier date.");
  const old = metadata.purchase;
  const purchase: Save["purchase"] = prepaid
    ? { kind: "prepaid" }
    : cost?.trim()
      ? {
          kind: "paid",
          currency: currency ?? "SGD",
          cents: cents(cost),
          date:
            old?.kind === "paid" &&
            old.cents === cents(cost) &&
            old.currency === currency
              ? old.date
              : metadata.day,
        }
      : projectedPrice(draft);
  return {
    command: {
      ...metadata,
      caption: metadata.photo
        ? (
            dish ||
            (originalNames?.length === inputs.length &&
            originalNames.every((n, i) => inputs[i]?.name.trim() === n)
              ? metadata.caption
              : undefined)
          )
            ?.trim()
            .slice(0, 100)
        : undefined,
      foods,
      purchase,
      stall: metadata.stall?.trim() || undefined,
    },
    items,
  };
}
