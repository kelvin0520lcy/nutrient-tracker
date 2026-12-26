import {
  keys,
  scale,
  totals,
  type Food,
  type Snapshot,
  type Nutrient,
  type Values,
} from "./nutrition";
import { shift } from "./calendar";
export * from "./calendar";
export const currencies = ["SGD", "MYR"] as const;
export type Currency = (typeof currencies)[number];
export type Purchase =
  | { kind: "paid"; currency: Currency; cents: number; date: string }
  | { kind: "estimated"; currency: Currency; cents: number }
  | { kind: "prepaid" };
export type Goals = {
  day: string;
  targets: Values;
  pins: Nutrient[];
  limits: Partial<Record<Currency, number>>;
};
export type Order = {
  photo?: string;
  id: string;
  version: number;
  title: string;
  foods: Food[];
  purchase?: Purchase;
  stall?: string;
  yieldGrams?: number;
  portion?: number;
};
export function cents(text: string) {
  const v = text.trim().replace(",", ".");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(v))
    throw Error("Enter a price with up to two decimal places.");
  const [whole, fraction = ""] = v.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
export function money(n: number, c: Currency) {
  return (c === "SGD" ? "S$" : "RM ") + (n / 100).toFixed(2);
}
export function price(p?: Purchase) {
  return !p
    ? "Price unknown"
    : p.kind === "prepaid"
      ? "Prepaid"
      : (p.kind === "estimated" ? "Est. " : "") + money(p.cents, p.currency);
}
export function spending(purchases: (Purchase | undefined)[]) {
  const sum = {
    SGD: 0,
    MYR: 0,
    missing: 0,
    prepaid: 0,
    estimated: { SGD: 0, MYR: 0 },
  };
  for (const p of purchases) {
    if (!p) {
      sum.missing++;
      continue;
    }
    if (p.kind === "prepaid") {
      sum.prepaid++;
      continue;
    }
    if (
      !Number.isSafeInteger(p.cents) ||
      p.cents < 0 ||
      !currencies.includes(p.currency)
    )
      throw Error("Invalid payment");
    if (p.kind === "estimated") sum.estimated[p.currency] += p.cents;
    sum[p.currency] += p.cents;
  }
  return sum;
}
export function remaining(
  sum: ReturnType<typeof spending>,
  currency: Currency,
  limit?: number,
) {
  return limit === undefined ? null : limit - sum[currency];
}
export function recipe(
  name: string,
  foods: Food[],
  basis: number,
  amount: number,
): Food {
  if (foods.some((f) => f.batch) || !foods.length)
    throw Error("Use ingredients only for a recipe.");
  const values: Values = {};
  const batch = totals(foods.map(scale));
  for (const key of keys)
    if (batch[key].known === foods.length) values[key] = batch[key].value!;
  const food = { name, values, basis, amount, batch: true };
  scale(food);
  return food;
}
export function servings(order: Order) {
  return order.yieldGrams === undefined
    ? order.foods
    : [recipe(order.title, order.foods, order.yieldGrams, order.portion!)];
}
export function week(
  date: string,
  read: (day: string) => { items: Snapshot[]; purchase?: Purchase }[],
) {
  const monday = shift(
    date,
    -((new Date(date + "T12:00Z").getUTCDay() + 6) % 7),
  );
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = shift(monday, i),
      meals = read(day);
    return {
      day,
      meals,
      values: totals(meals.flatMap((m) => m.items)),
      cash: spending(meals.map((m) => m.purchase)),
    };
  });
  const meals = days.flatMap((d) => d.meals);
  const total = totals(meals.flatMap((m) => m.items));
  const logged = days.filter((d) => d.meals.length).length;
  const average = {} as Record<Nutrient, number | null>;
  for (const key of keys) {
    const n = total[key].value;
    average[key] = n === null ? null : n / logged;
  }
  return {
    days,
    total,
    average,
    logged,
    cash: spending(meals.map((m) => m.purchase)),
  };
}
