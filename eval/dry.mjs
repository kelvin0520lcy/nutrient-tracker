import { groups, validate, report } from "./manifest.mjs";
export const synthetic = groups.flatMap((group) =>
  Array.from({ length: 25 }, (_, i) => ({
    id: group + i,
    family: group + i,
    group,
    split: i < 10 ? "dev" : "held",
  })),
);
validate(synthetic);
const held = synthetic.filter((row) => row.split === "held");
const outcome = report(held.map((_, i) => ({ usable: i % 10 !== 0 })));
console.log(
  "Synthetic dry run only · 100 cases · 40 dev · 60 held · no network",
  outcome,
);
