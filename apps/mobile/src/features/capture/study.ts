import { kcalFromKj, type Food } from "@diary/core";
// Yeo et al., Foods 2021, 10, 1659. See docs/phase-7.md for units and attribution.
const samples: [
  RegExp,
  string,
  number,
  number,
  number,
  number,
  number,
  number,
][] = [
  [
    /^(hainanese chicken rice|steamed chicken rice|chicken rice|海南鸡饭|鸡饭)$/i,
    "Steamed chicken rice",
    412,
    789,
    9.3,
    7.4,
    21.2,
    638,
  ],
  [
    /^(roast(ed)? chicken rice|烧鸡饭)$/i,
    "Roasted chicken rice",
    285,
    768,
    8.3,
    6.3,
    23.4,
    489,
  ],
  [
    /^(char k[wu]ay teow|炒粿条)$/i,
    "Char kway teow",
    362,
    762,
    4,
    6.3,
    27.4,
    929,
  ],
  [/^(laksa|katong laksa|叻沙)$/i, "Laksa", 577, 639, 8, 5.3, 18.3, 1380],
  [/^(nasi lemak|椰浆饭)$/i, "Nasi lemak", 395, 785, 9.2, 9, 17.7, 459],
];
export function studyFood(dish: string): Food | undefined {
  const row = samples.find(([alias]) => alias.test(dish.trim()));
  if (!row) return;
  const [, name, basis, kj, protein, fat, carbs, sodium] = row;
  const factor = basis / 100;
  return {
    name: name + " · SG study",
    basis,
    amount: basis,
    values: {
      energy: kcalFromKj(kj) * factor,
      protein: protein * factor,
      fat: fat * factor,
      carbs: carbs * factor,
      sodium,
    },
  };
}
