import foods from "./usda.json";
import type { Food } from "@diary/core";
export function search(query: string): Food[] {
  const terms = query.trim().toLowerCase().split(/\s+/);
  return foods
    .filter((f) => terms.every((t) => f.name.toLowerCase().includes(t)))
    .slice(0, 12);
}
export function approved(food: Food) {
  return (
    !!food.source &&
    food.source.license === "CC0" &&
    food.source.dataset === "USDA SR Legacy 2018" &&
    food.basis === 100 &&
    foods.some(
      (f) =>
        f.source.id === food.source!.id &&
        f.source.revision === food.source!.revision &&
        f.name === food.name &&
        Object.keys({ ...f.values, ...food.values }).every(
          (key) => Reflect.get(f.values, key) === Reflect.get(food.values, key),
        ),
    )
  );
}
