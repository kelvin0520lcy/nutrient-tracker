import { z } from "zod";
export type Mode = "plate" | "label";
const name = z.string().min(1).max(90);
const grams = z.number().positive().max(10000);
const value = z.number().nonnegative().max(100000).nullable();
export const outputs = {
  plate: z.strictObject({
    version: z.literal(1),
    mode: z.literal("plate"),
    dish: name.optional(),
    portion: z.string().trim().min(1).max(140).optional(),
    items: z
      .array(
        z.strictObject({
          name,
          grams,
          preparation: name,
          sodiumMgPer100: z.number().min(0).max(40000).nullable().optional(),
          fibrePer100: z.number().min(0).max(100).nullable().optional(),
          sugarPer100: z.number().min(0).max(100).nullable().optional(),
          saturatedFatPer100: z.number().min(0).max(100).nullable().optional(),
          carbsPer100: z.number().min(0).max(100).nullable().optional(),
          fatPer100: z.number().min(0).max(100).nullable().optional(),
          kcalPer100: z.number().min(0).max(950).nullable(),
          proteinPer100: z.number().min(0).max(100).nullable(),
          alternative: name.nullable(),
          confidence: z.enum(["low", "medium", "high"]),
        }),
      )
      .min(1)
      .max(8),
  }),
  label: z.strictObject({
    version: z.literal(1),
    mode: z.literal("label"),
    name,
    basis: grams,
    unit: z.literal("g"),
    energyKcal: value,
    proteinG: value,
    sodiumMg: value,
    carbsG: value,
    fatG: value,
    sugarG: value,
    fibreG: value,
    saturatedFatG: value,
  }),
};
export type Result = z.infer<(typeof outputs)[Mode]>;
export const request = z.strictObject({
  version: z.literal(1),
  mode: z.enum(["label", "plate"]),
  id: z.uuid(),
  image: z.string().min(4).max(1333336).base64(),
});
export function parseResult(mode: Mode, raw: unknown): Result {
  const result = outputs[mode].parse(raw);
  if (
    result.mode === "label" &&
    Object.values(result).filter((v) => typeof v === "number").length <= 2
  )
    throw Error("No printed values");
  return result;
}
export function example(mode: Mode): Result {
  return mode === "plate"
    ? {
        version: 1,
        mode,
        items: [
          {
            name: "white rice",
            grams: 180,
            kcalPer100: null,
            proteinPer100: null,
            preparation: "cooked",
            alternative: "brown rice",
            confidence: "medium",
          },
          {
            name: "chicken breast",
            grams: 100,
            kcalPer100: null,
            proteinPer100: null,
            preparation: "roasted",
            alternative: null,
            confidence: "low",
          },
        ],
      }
    : {
        version: 1,
        mode,
        name: "Example oats",
        unit: "g",
        basis: 40,
        energyKcal: 160,
        proteinG: 5,
        sodiumMg: 0,
        fatG: 3,
        carbsG: 27,
        saturatedFatG: null,
        sugarG: null,
        fibreG: null,
      };
}
export function schema(mode: Mode) {
  return z.toJSONSchema(outputs[mode], { target: "draft-7" });
}

// Accept only baseline JPEG from our re-encoder. Remove APP and comment
// segments before preview. Reject trailing data, additional scans and metadata.
export function cleanJpeg(bytes: Uint8Array) {
  const invalid = () => {
    throw Error("Unsupported photo");
  };
  if (bytes.length > 1000000 || bytes[0] !== 255 || bytes[1] !== 216) invalid();
  let pos = 2,
    frame = false;
  const out = new Uint8Array(bytes.length);
  out.set([255, 216]);
  let cursor = 2;
  while (pos < bytes.length) {
    const marker = bytes[pos + 1]!,
      size = bytes[pos + 2]! * 256 + bytes[pos + 3]!,
      end = pos + 2 + size;
    if (
      bytes[pos] !== 255 ||
      !Number.isInteger(size) ||
      size < 2 ||
      end > bytes.length
    )
      invalid();
    if (marker === 192) {
      if (frame || size < 11) invalid();
      frame = true;
      for (const i of [pos + 5, pos + 7]) {
        const side = bytes[i]! * 256 + bytes[i + 1]!;
        if (!side || side > 1024) invalid();
      }
    }
    if (marker === 218) {
      if (!frame || size < 6 || end >= bytes.length - 2) invalid();
      for (let i = end; i < bytes.length; i++) {
        if (bytes[i] !== 255) continue;
        const next = bytes[++i]!;
        if (next === 217 && i === bytes.length - 1) {
          out.set(bytes.subarray(pos), cursor);
          return out.slice(0, cursor + bytes.length - pos);
        }
        if (next !== 0 && !(next >= 208 && next <= 215)) invalid();
      }
      invalid();
    }
    if ([192, 196, 219, 221].includes(marker)) {
      out.set(bytes.subarray(pos, end), cursor);
      cursor += end - pos;
    } else if (!(marker >= 224 && marker <= 239) && marker !== 254) invalid();
    pos = end;
  }
  throw Error("Incomplete JPEG");
}
