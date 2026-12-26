import { studyFood } from "./study";
import { distribute } from "./measurement";
import { useState } from "react";
import { View, Text } from "react-native";
import {
  display,
  nutrients,
  estimatePrice,
  price as displayPrice,
  scale,
  totals,
  cents,
  type Food,
} from "@diary/core";
import { shortName } from "../catalogue/model";
import { styles as s, Action, color, Field } from "../../ui/controls";
export type ApplyMeal = (
  foods: Food[],
  price: string,
  edit: boolean,
  dish?: string,
  photo?: string,
) => void;
export function Portions({
  dish,
  details,
  foods,
  apply,
  cloud,
  cost,
  price,
}: {
  dish: string;
  details: string[];
  foods: Food[];
  apply: ApplyMeal;
  cloud: boolean;
  cost: string;
  price: (text: string) => void;
}) {
  const initial = () =>
    foods.map((f, i) => ({
      food: f,
      detail: details[i],
      grams: String(f.amount),
    }));
  const [rows, set] = useState(initial);
  const list = rows.map((r) => ({
    ...r.food,
    amount: /^(?:\d+[.,]?\d*|[.,]\d+)$/.test(r.grams.trim())
      ? Number(r.grams.replace(",", "."))
      : NaN,
  }));
  const invalid = list.some((f) => !(f.amount > 0 && f.amount <= 10000));
  const [weight, weigh] = useState<string | null>(null);
  const study = studyFood(dish);
  const target = study
    ? distribute([study.basis], weight || String(study.basis))?.[0]
    : undefined;
  const weights = distribute(
    list.map((f) => f.amount),
    weight ?? "",
  );
  const known = list.filter((f) => Object.keys(f.values).length);
  const t = totals(invalid ? [] : known.map(scale));
  const complete = !invalid && known.length === list.length;
  let validPrice = true;
  if (cost.trim())
    try {
      cents(cost);
    } catch {
      validPrice = false;
    }
  return (
    <>
      <View
        style={{
          gap: 5,
          backgroundColor: color.green,
          padding: 15,
          borderRadius: 6,
        }}
      >
        <Text style={[s.heading, { color: color.paper }]}>
          {display(t.energy.value)} kcal / {display(t.protein.value)} g protein
        </Text>
        {!invalid && (
          <Text style={[s.text, { color: color.paper }]}>
            {t.carbs.known === list.length ? display(t.carbs.value) : "—"} g
            carbs · {t.fat.known === list.length ? display(t.fat.value) : "—"} g
            fat
          </Text>
        )}
        {!invalid && (
          <Text style={[s.note, { color: color.paper }]}>
            {(["sodium", "fibre", "sugar", "saturatedFat"] as const)
              .map((k) =>
                t[k].known
                  ? nutrients[k].label +
                    " " +
                    display(t[k].value) +
                    " " +
                    nutrients[k].unit +
                    (t[k].known !== list.length ? " (partial)" : "")
                  : "",
              )
              .filter(Boolean)
              .join(" · ")}
          </Text>
        )}
        <Text style={[s.note, { color: color.paper }]}>
          {!complete ||
          t.energy.known !== list.length ||
          t.protein.known !== list.length
            ? "Partial totals · check missing values"
            : cloud
              ? "Estimated serving · adjust only if needed"
              : "Typical portions · not measured from the photo"}
        </Text>
      </View>
      <Text style={s.number}>
        {invalid
          ? "Check portions"
          : "About " +
            Math.round(list.reduce((sum, f) => sum + f.amount, 0)) +
            " g in total"}
      </Text>
      <View style={s.row}>
        {[
          [rows.length === 1 ? "½ serving" : "Half plate", 0.5],
          [rows.length === 1 ? "One serving" : "Full plate", 1],
          [
            rows.length === 1 ? "2 servings" : "1½ plates",
            rows.length === 1 ? 2 : 1.5,
          ],
        ].map(([title, factor]) => (
          <Action
            key={title}
            title={String(title)}
            kind="light"
            onPress={() =>
              set(
                rows.map((r) => ({
                  ...r,
                  grams: String(
                    Math.round(r.food.amount * Number(factor) * 100) / 100,
                  ),
                })),
              )
            }
          />
        ))}
      </View>
      {weight === null ? (
        <Action title="Weigh meal" kind="light" onPress={() => weigh("")} />
      ) : (
        <>
          <Text style={s.note}>
            Exclude the container and leftovers. This scales all ingredients in
            their current proportions. Their ratios remain estimates.
          </Text>
          <Field title="Net weight (g)" numeric value={weight} change={weigh} />
          {!!weight && !weights && (
            <Text style={s.note}>
              Check each portion and use up to 10,000 g with at most two decimal
              places.
            </Text>
          )}
          <View style={s.row}>
            <Action
              title="Apply weight"
              disabled={!weights}
              onPress={() => {
                if (!weights) return;
                set(
                  rows.map((row, i) => ({
                    ...row,
                    food: { ...row.food, amount: weights[i]! },
                    grams: String(weights[i]!),
                  })),
                );
                weigh(null);
              }}
            />
            <Action title="Cancel" kind="light" onPress={() => weigh(null)} />
          </View>
          {study && (
            <>
              <Text style={s.number}>{study.name}</Text>
              <Text style={s.note}>
                One published portion weighed {study.basis} g. Replace the
                ingredients with a single study estimate. Recipes vary. Fibre,
                sugar and saturated fat are unavailable.
              </Text>
              {!!target && (
                <Text style={s.text}>
                  {target} g ·{" "}
                  {display(
                    scale({ ...study, amount: target }).scaled.energy ?? null,
                  )}{" "}
                  kcal ·{" "}
                  {display(
                    scale({ ...study, amount: target }).scaled.protein ?? null,
                  )}{" "}
                  g protein
                </Text>
              )}
              <Action
                title="Use study estimate"
                kind="light"
                disabled={!target}
                onPress={() => {
                  if (!target) return;
                  set([
                    {
                      food: { ...study, amount: target },
                      detail:
                        "Scaled from Yeo et al. (2021) · See Settings for source. Undo portions restores the ingredients.",
                      grams: String(target),
                    },
                  ]);
                  weigh(null);
                }}
              />
            </>
          )}
        </>
      )}
      {rows.map(({ food, grams, detail }, i) => {
        const scaled =
          !invalid && Object.keys(food.values).length
            ? scale(list[i]!).scaled
            : undefined;
        const label = shortName(food);
        const change = (v: string) =>
          set(rows.map((r, j) => (j === i ? { ...r, grams: v } : r)));
        return (
          <View key={i} style={s.rule}>
            <Text style={s.number}>{label}</Text>
            {scaled && (
              <Text style={s.label}>
                {display(scaled.energy ?? null)} kcal ·{" "}
                {display(scaled.protein ?? null)} g protein
              </Text>
            )}
            {!!detail && <Text style={s.note}>{detail}</Text>}
            <View style={s.row}>
              <Field
                numeric
                title="Grams"
                label={label + " grams"}
                value={grams}
                change={change}
              />
              <Action
                kind="light"
                title="Half"
                label={"Half " + label}
                disabled={invalid}
                onPress={() => change(String(list[i]!.amount / 2))}
              />
              {rows.length > 1 && (
                <Action
                  title="Remove"
                  label={"Remove " + label}
                  kind="light"
                  onPress={() => set(rows.filter((_, j) => j !== i))}
                />
              )}
            </View>
          </View>
        );
      })}
      <View style={s.row}>
        <Field
          title="Price (S$) · optional"
          label="Meal price"
          numeric
          value={cost}
          change={price}
        />
        <Action
          kind="light"
          title="Undo portions"
          onPress={() => {
            set(initial());
            weigh(null);
          }}
        />
      </View>
      {!cost.trim() && (
        <Text style={s.note}>
          {displayPrice(estimatePrice([dish, ...list.map((f) => f.name)]))} if
          blank · enter 0 for free
        </Text>
      )}
      {!validPrice && <Text style={s.note}>Use a price like 5.50.</Text>}
      <Action
        title="Confirm meal"
        disabled={!complete || !validPrice || weight !== null}
        onPress={() => apply(list, cost, false, dish)}
      />
      <Action
        title="Edit ingredients & payment"
        kind="light"
        disabled={invalid || weight !== null}
        onPress={() => apply(list, cost, true, dish)}
      />
    </>
  );
}
