import type { Food } from "@diary/core";
import { distribute } from "./measurement";
import { studyFood } from "./study";

// Portion sizes only, adapted from Yeo et al. (2021), tables 1–2.
// Generic fried rice, noodle or curry matches are intentionally excluded.
const portions: Record<string, number> = {
  "fried carrot cake": 271,
  "chai tow kway": 271,
  "minced meat mee pok": 383,
  "lor mai kai": 354,
  "dry ban mian": 311,
  "ban mian dry": 311,
  "fried hokkien mee": 328,
  "char siew wanton noodle": 335,
  "mee soto": 281,
  "mee bandung": 466,
  "ikan penyet": 274,
  "nasi ambang": 630,
  "yang zhou fried rice": 388,
  "yangzhou fried rice": 388,
};
const exceptions =
  /\b(small|large|extra|mini|half|double|two|multiple|few|partial\w*|leftovers?|share\w*|eaten|bite\w*|pack\w*|wrapper|label\w*|net|tray|box\w*|jumbo|family|less|more)\b|\d+\s*(?:servings|bowls|plates|pieces)|[¼½¾/]/i;

export function localPortion(
  dish: string,
  foods: Food[],
  photoEvidence?: string,
): { foods: Food[]; note?: string } {
  const key = dish.trim().toLowerCase();
  const ref =
    studyFood(key)?.basis ??
    (Object.hasOwn(portions, key) ? portions[key] : undefined);
  if (!ref || foods.length < 2 || foods.some((f) => f.batch)) return { foods };
  const raw = foods.reduce((sum, f) => sum + f.amount, 0);
  const cloud = photoEvidence !== undefined;
  if (
    cloud &&
    (exceptions.test(photoEvidence) || raw < ref * 0.7 || raw > ref * 1.3)
  )
    return { foods };
  // Use a light, bounded adjustment. A study sample cannot determine plate size.
  const target = cloud ? Math.round(raw * 0.75 + ref * 0.25) : ref;
  const weights = distribute(
    foods.map((f) => f.amount),
    String(target),
  );
  if (!weights || target === raw) return { foods };
  return {
    foods: foods.map((food, i) => ({ ...food, amount: weights[i]! })),
    note: cloud
      ? "Photo estimate " +
        Math.round(raw) +
        " g · adjusted to " +
        target +
        " g using a Singapore sample (" +
        ref +
        " g)."
      : "Typical " +
        ref +
        " g serving from a Singapore study. The photo identifies the dish only.",
  };
}
