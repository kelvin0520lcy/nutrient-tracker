import { display, nutrients, type Nutrient, type Values } from "./nutrition";
// General adult comparisons only. See docs/phase-8.md for sources.
export function guide(
  k: Nutrient,
  n: number | null,
  complete: boolean,
  targets: Values,
) {
  const unit = " " + nutrients[k].unit;
  const kcal = targets.energy ?? 2000;
  const custom = targets[k];
  const basis = targets.energy ? "your energy goal" : "2000 kcal";
  if (custom == null) {
    if (k === "sugar")
      return "Includes naturally occurring sugar. Free sugar limits don’t apply to this total.";
    if (k === "energy") return "Needs vary · set your daily goal";
    if (k === "protein" || k === "carbs") {
      const [lo, hi] = k === "protein" ? [0.1, 0.15] : [0.45, 0.75];
      return (
        "Adult guide " +
        display((kcal * lo) / 4) +
        "–" +
        display((kcal * hi) / 4) +
        " g at " +
        basis
      );
    }
  }
  const limit = ["sodium", "saturatedFat", "fat", "sugar"].includes(k);
  const target =
    custom ??
    (k === "sodium"
      ? 2000
      : k === "fibre"
        ? 25
        : (kcal * (k === "fat" ? 0.3 : 0.1)) / 9);
  const heading =
    (custom != null ? "Your " : "Adult ") +
    (limit ? "limit " : "goal ") +
    display(target) +
    unit +
    (custom == null && (k === "saturatedFat" || k === "fat")
      ? " at " + basis
      : "");
  if (n === null || target <= 0) return heading;
  const diff = Number((target - n).toFixed(6));
  const delta = display(Math.abs(diff)) + unit;
  if (!complete)
    return (
      heading +
      " · Partial" +
      (limit && diff < 0 ? " · at least " + delta + " over" : "")
    );
  const status = limit
    ? diff < 0
      ? delta + " over"
      : diff === 0
        ? "limit reached"
        : delta + " below limit"
    : diff <= 0
      ? "goal met"
      : delta + " to go";
  return heading + " · " + Math.floor((n / target) * 100) + "% · " + status;
}
