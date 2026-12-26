import type { Values } from "@diary/core";

// Round cumulative shares so hundredths add up to the entered total.
export function distribute(amounts: number[], input: string) {
  const target = Number(input.replace(",", "."));
  if (
    !/^\d+([.,]\d{1,2})?$/.test(input) ||
    !(target > 0 && target <= 10000) ||
    !amounts.length ||
    amounts.some((v) => !(v > 0 && v <= 10000))
  )
    return;
  const total = amounts.reduce((a, b) => a + b, 0);
  let sum = 0,
    previous = 0;
  const weights = amounts.map((v) => {
    sum += v;
    const end = Math.round((target * 100 * sum) / total);
    const weight = (end - previous) / 100;
    previous = end;
    return weight;
  });
  return weights.every((w) => w > 0) ? weights : undefined;
}

// A prompt for human review only. Fibre, polyols and rounding can affect energy.
export function inconsistent({ energy, protein, fat, carbs }: Values) {
  if (energy == null || protein == null || fat == null || carbs == null)
    return false;
  return (
    Math.abs(4 * (protein + carbs) + 9 * fat - energy) >
    Math.max(20, energy * 0.2)
  );
}
