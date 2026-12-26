import { scale, totals } from "./nutrition";
import { servings, type Order, type Currency } from "./plan";
export function dinner(
  orders: Order[],
  energy: number,
  cents: number,
  currency: Currency,
) {
  return orders
    .flatMap((order) => {
      const p = order.purchase;
      if (
        p?.kind !== "paid" ||
        p.cents <= 0 ||
        p.currency !== currency ||
        p.cents > cents
      )
        return [];
      const n = totals(servings(order).map(scale));
      if (
        n.energy.known !== n.energy.count ||
        n.protein.known !== n.protein.count ||
        n.energy.value === null ||
        n.protein.value === null ||
        n.energy.value > energy
      )
        return [];
      return [
        {
          order,
          energy: n.energy.value,
          protein: n.protein.value,
          ratio: (n.protein.value * 100) / p.cents,
          price: p.cents,
          date: p.date,
        },
      ];
    })
    .sort(
      (a, b) =>
        b.ratio - a.ratio ||
        a.price - b.price ||
        a.order.id.localeCompare(b.order.id),
    );
}
