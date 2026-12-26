import type { ComponentType } from "react";
export type Camera = ComponentType<{
  read?: (code: string) => void;
  photo?: (image: string) => void;
}>;
import type { Mode, Result } from "@diary/contracts";
import { search } from "../catalogue/model";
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
    const match =
      personal.find(
        (food) => food.name.toLowerCase() === item.name.toLowerCase(),
      ) ??
      search(item.name + " " + item.preparation)[0] ??
      search(item.name)[0];
    const food: Food = match
      ? { ...match, amount: item.grams }
      : {
          name: item.name,
          basis: 100,
          amount: item.grams,
          values: {
            ...(item.kcalPer100 !== null ? { energy: item.kcalPer100 } : {}),
            ...(item.proteinPer100 !== null
              ? { protein: item.proteinPer100 }
              : {}),
          },
        };
    return {
      food,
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
