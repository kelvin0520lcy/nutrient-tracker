import foods from "./usda.json";
import type { Food } from "@diary/core";
const aliases: Record<string, string> = {
  白饭: "white rice",
  "nasi putih": "white rice",
  鸡胸肉: "chicken breast",
  ayam: "chicken",
  鸡蛋: "egg",
  telur: "egg",
  豆腐: "tofu",
  青菜: "pak-choi",
  sayur: "pak-choi",
  面: "noodles",
  mee: "noodles",
  米粉: "rice noodles",
  鱼: "fish",
  ikan: "fish",
};
const names: Record<string, string> = {
  "168878": "White rice",
  "171477": "Chicken breast",
  "172388": "Chicken thigh",
  "173424": "Boiled egg",
  "173423": "Fried egg",
  "170391": "Bok choy",
  "174278": "Soy sauce",
  "168409": "Cucumber",
  "172336": "Cooking oil",
  "170172": "Coconut milk",
  "173807": "Peanuts",
  "175180": "Prawns",
  "169138": "Bean sprouts",
  "168914": "Rice noodles",
  "172187": "Scrambled eggs",
  "172411": "Roast duck",
};
export function shortName(food: Pick<Food, "name" | "source">) {
  return food.source
    ? (names[food.source.id] ?? food.name.split(",").slice(0, 2).join(", "))
    : food.name;
}
export function ingredient(id: number): Food {
  const food = foods.find((f) => f.source.id === String(id));
  if (!food) throw Error("Missing ingredient");
  return { ...food, values: { ...food.values } };
}
export function search(query: string): Food[] {
  const key = query.trim().toLowerCase();
  const terms = (Object.hasOwn(aliases, key) ? aliases[key]! : key).split(
    /\s+/,
  );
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
