export const nutrients = {
  energy: { label: "Energy", unit: "kcal" },
  protein: { label: "Protein", unit: "g" },
  sodium: { label: "Sodium", unit: "mg" },
  carbs: { label: "Carbohydrate", unit: "g" },
  fat: { label: "Fat", unit: "g" },
  fibre: { label: "Fibre", unit: "g" },
  sugar: { label: "Total sugar", unit: "g" },
  saturatedFat: { label: "Saturated fat", unit: "g" },
} as const;
export type Nutrient = keyof typeof nutrients;
export const keys = Object.keys(nutrients) as Nutrient[];
export type Values = Partial<Record<Nutrient, number>>;
// Both quantities are edible grams. An absent nutrient is unknown, even when others are measured.
export const barcodePattern = /^(?:\d{8}|\d{12,14})$/;
export interface Food {
  barcode?: string;
  source?: { id: string; revision: string; license: string; dataset: string };
  batch?: boolean;
  name: string;
  basis: number;
  amount: number;
  values: Values;
}
export interface Snapshot extends Food {
  scaled: Values;
}
export function scale(food: Food): Snapshot {
  const { amount, basis, values } = food;
  const name = food.name.trim();
  if (food.barcode !== undefined && !barcodePattern.test(food.barcode))
    throw Error("Enter an 8, 12, 13 or 14 digit barcode.");
  if (!name || name.length > 100) throw new Error("Enter a food name.");
  if (![amount, basis].every((v) => Number.isFinite(v) && v > 0))
    throw new Error("Enter positive gram amounts.");
  const scaled: Values = {};
  for (const key of keys) {
    const n = values[key];
    if (n === undefined) continue;
    const result = n * (amount / basis);
    if (n < 0 || !Number.isFinite(result))
      throw new Error("Check nutrient amounts.");
    scaled[key] = result;
  }
  if (!Object.keys(scaled).length)
    throw new Error("Enter at least one nutrient.");
  return { ...food, name, scaled };
}
type Coverage = { known: number; count: number; value: number | null };
export function totals(items: readonly Snapshot[]) {
  const result = {} as Record<Nutrient, Coverage>;
  for (const key of keys) {
    let known = 0,
      sum = 0;
    for (const item of items) {
      const n = item.scaled[key];
      if (n !== undefined) {
        known++;
        sum += n;
      }
    }
    result[key] = { known, count: items.length, value: known ? sum : null };
  }
  return result;
}
export function display(value: number | null) {
  return value === null ? "—" : String(Math.round(value * 10) / 10);
}
export function kcalFromKj(kj: number) {
  return kj / 4.184;
}
export function sodiumMg(amount: number, unit: "g" | "mg") {
  return unit === "g" ? amount * 1000 : amount;
}

/** Unsigned user-entered decimal. NaN keeps invalid drafts distinct from zero. */
export function readDecimal(input: string) {
  const text = input.trim().replace(",", ".");
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(text)) return NaN;
  const value = Number(text);
  return Number.isFinite(value) ? value : NaN;
}
