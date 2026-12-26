import type { Currency, Purchase } from "./plan";
// One order, independent of how much was eaten. SGD and MYR are independent assumptions.
const categories: [RegExp, number, number][] = [
  [/snickers|chocolate|candy|biscuit|cookie|mini bar|sweet bar/i, 100, 250],
  [/nasi lemak|椰浆饭|nasi goreng|fried rice|炒饭/i, 500, 900],
  [/chicken rice|nasi ayam|鸡饭/i, 425, 850],
  [/duck rice|烧鸭饭/i, 480, 1000],
  [/economic rice|mixed rice|cai fan|nasi campur|杂菜饭/i, 380, 850],
  [/laksa|叻沙|char k[wu]ay teow|炒粿条/i, 550, 1000],
  [/noodle|mee |bee hoon|面/i, 450, 850],
  [/sandwich|toast|oats|bread/i, 250, 500],
  [/kopi|coffee|tea\b|drink/i, 160, 300],
];
export function estimatePrice(
  names: string[],
  currency: Currency = "SGD",
): Extract<Purchase, { kind: "estimated" }> {
  const description = names.join(" ");
  const match = categories.find(([pattern]) => pattern.test(description));
  const amount = currency === "SGD" ? (match?.[1] ?? 500) : (match?.[2] ?? 900);
  return { kind: "estimated", currency, cents: amount };
}
