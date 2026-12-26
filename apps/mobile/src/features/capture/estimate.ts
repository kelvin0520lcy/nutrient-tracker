import { servings, type Food, type Order } from "@diary/core";
import { ingredient, search } from "../catalogue/model";
type Portion = [number, number];
const rice: Portion = [168878, 180],
  chicken: Portion = [171477, 110],
  oil: Portion = [172336, 9],
  soy: Portion = [174278, 10],
  egg: Portion = [173423, 50],
  greens: Portion = [170391, 75],
  noodles: Portion = [168914, 200],
  prawn: Portion = [175180, 60];
const dishes: [string, Portion[]][] = [
  [
    "hainanese chicken rice|chicken rice|nasi ayam|鸡饭|海南鸡饭|海南鸡肉饭",
    [rice, chicken, [168409, 35], oil, soy],
  ],
  [
    "nasi lemak|椰浆饭",
    [rice, [170172, 45], [173424, 50], [173807, 20], [168409, 35], oil],
  ],
  [
    "cai fan|cai png|economic rice|mixed rice|杂菜饭|nasi campur",
    [rice, chicken, greens, egg, oil],
  ],
  [
    "fried rice|thai fried rice|yangzhou fried rice|nasi goreng|炒饭|hokkien fried rice",
    [rice, egg, prawn, oil, soy],
  ],
  [
    "char kway teow|炒粿条|mee siam|fried noodles|chow mein|mee goreng",
    [noodles, egg, prawn, [169138, 45], oil, soy],
  ],
  [
    "laksa|叻沙|咖喱面|curry mee",
    [noodles, [170172, 70], prawn, [173424, 50], [174290, 45]],
  ],
  [
    "duck rice|roast duck rice|nasi itik panggang|烧鸭饭",
    [rice, [172411, 100], greens, soy],
  ],
  [
    "claypot chicken rice|hainanese curry rice",
    [rice, [172388, 110], greens, oil, soy],
  ],
  [
    "chicken curry|kari ayam|咖喱鸡|butter chicken|ayam masak merah",
    [[172388, 130], [170172, 60], oil],
  ],
  ["omelette|omelet|scrambled eggs", [[172187, 110]]],
  ["fried chicken|炸鸡|ayam goreng|crispy fried chicken", [[172388, 145], oil]],
  ["kaya toast|french toast", [[167532, 60], [173410, 10], [169655, 12], egg]],
  ["chicken sandwich", [[167532, 65], chicken, [168431, 25]]],
  [
    "greek salad|salad",
    [
      [168431, 100],
      [170457, 60],
      [168409, 50],
      [171413, 12],
    ],
  ],
  [
    "spaghetti aglio e olio",
    [
      [168912, 190],
      [171413, 15],
      [169230, 5],
    ],
  ],
  ["char siu", [[168250, 130], soy, [169655, 10]]],
];
export const menu = dishes.flatMap(([names]) => names.split("|"));
export function estimate(name: string, orders: Order[]): Food[] {
  const key = name.trim().toLowerCase();
  if (!key) return [];
  const saved = orders.find((o) => o.title.toLowerCase() === key);
  if (saved)
    return servings(saved).map((f) => ({ ...f, values: { ...f.values } }));
  const recipe = dishes.find(([names]) => names.split("|").includes(key));
  if (recipe)
    return recipe[1].map(([id, amount]) => ({ ...ingredient(id), amount }));
  return search(key).slice(0, 1);
}
