import type { ComponentType } from "react";
export type Camera = ComponentType<{
  read?: (code: string) => void;
  photo?: (image: string) => void;
}>;
import type { Mode, Result } from "@diary/contracts";
import { ingredient } from "../catalogue/model";
import type { Food, Values } from "@diary/core";
export type Login = ((
  email: string,
  password: string,
  signal: AbortSignal,
) => Promise<Scanner>) & {
  resume?: () => Scanner | undefined;
  signOut?: () => void;
};
export type Scanner = (
  mode: Mode,
  image: string,
  signal: AbortSignal,
) => Promise<Result>;
// Search ranking is useful for human choices, but is not a food identity check.
function plainFood(name: string, preparation: string) {
  const key = name.trim().toLowerCase();
  if (
    /fried|breaded|battered|sauce|glaz|butter|oil|seasoned|coconut|skin.on|stuffed|syrup|gravy|stock|sweetened|marinat|dressing|raw meat/i.test(
      preparation,
    )
  )
    return;
  const plain: Record<string, number> = {
    "white rice": 168878,
    "brown rice": 169704,
    "chicken breast": 171477,
    "chicken thigh": 172388,
    cucumber: 168409,
    "boiled egg": 173424,
    "hard-boiled egg": 173424,
    "rice noodles": 168914,
    prawns: 175180,
    shrimp: 175180,
    peanuts: 173807,
    "cooking oil": 172336,
  };
  if (!Object.hasOwn(plain, key)) return;
  if (/chicken/.test(key) && !/roast|grill|bake/i.test(preparation)) return;
  if (/rice|noodles/.test(key) && !/plain|cooked|steam|boil/i.test(preparation))
    return;
  return ingredient(plain[key]!);
}
export function suggestions(result: Result, personal: Food[]) {
  if (result.mode === "label") {
    const values: Values = {};
    const printed = {
      energy: result.energyKcal,
      protein: result.proteinG,
      sodium: result.sodiumMg,
      fat: result.fatG,
      carbs: result.carbsG,
      fibre: result.fibreG,
      sugar: result.sugarG,
      saturatedFat: result.saturatedFatG,
    };
    for (const [key, n] of Object.entries(printed))
      if (n !== null) Object.assign(values, { [key]: n });
    return [
      {
        food: {
          name: result.name,
          basis: result.basis,
          amount: result.basis,
          values,
        } as Food,
        note: "Printed per " + result.basis + " g · check every value",
      },
    ];
  }
  return result.items.map((item) => {
    const saved = personal.find(
      (food) =>
        food.name.trim().toLowerCase() === item.name.trim().toLowerCase(),
    );
    const match = saved ?? plainFood(item.name, item.preparation);
    const food: Food = match
      ? { ...match, amount: item.grams }
      : {
          name: item.name,
          basis: 100,
          amount: item.grams,
          values: {
            ...(item.sodiumMgPer100 != null
              ? { sodium: item.sodiumMgPer100 }
              : {}),
            ...(item.fibrePer100 != null ? { fibre: item.fibrePer100 } : {}),
            ...(item.sugarPer100 != null &&
            item.sugarPer100 <= (item.carbsPer100 ?? 100)
              ? { sugar: item.sugarPer100 }
              : {}),
            ...(item.saturatedFatPer100 != null &&
            item.saturatedFatPer100 <= (item.fatPer100 ?? 100)
              ? { saturatedFat: item.saturatedFatPer100 }
              : {}),
            ...(item.carbsPer100 != null ? { carbs: item.carbsPer100 } : {}),
            ...(item.fatPer100 != null ? { fat: item.fatPer100 } : {}),
            ...(item.kcalPer100 !== null ? { energy: item.kcalPer100 } : {}),
            ...(item.proteinPer100 !== null
              ? { protein: item.proteinPer100 }
              : {}),
          },
        };
    return {
      food,
      origin: saved ? "Saved recipe" : match ? "USDA" : "GPT estimate",
      note:
        item.name +
        " · " +
        item.preparation +
        " · " +
        item.confidence +
        " confidence" +
        (item.alternative ? " · possibly " + item.alternative : ""),
    };
  });
}
export function regionalHint(dish: string, items: string[]) {
  const clues = items.join(" ").toLowerCase();
  if (
    !/lemak/i.test(dish) &&
    /\brice\b/.test(clues) &&
    /sambal/.test(clues) &&
    /anchov|ikan bilis|peanut/.test(clues)
  )
    return "Nasi lemak";
  if (
    !/laksa/i.test(dish) &&
    /noodle|mee|vermicelli/.test(clues) &&
    /coconut/.test(clues) &&
    /curry|chili|chilli/.test(clues)
  )
    return "Laksa";
  return undefined;
}
export function timedScan(
  scan: Scanner,
  mode: Mode,
  image: string,
  controller: AbortController,
  ms = 15000,
) {
  const { signal } = controller;
  const timeout = setTimeout(() => controller.abort(), ms);
  const cancelled = new Promise<never>((_, reject) => {
    const fail = () => reject(Error("Cancelled"));
    if (signal.aborted) fail();
    else signal.addEventListener("abort", fail, { once: true });
  });
  return Promise.race([
    cancelled,
    Promise.resolve().then(() => {
      if (signal.aborted) throw Error("Cancelled");
      return scan(mode, image, signal);
    }),
  ]).finally(() => clearTimeout(timeout));
}
