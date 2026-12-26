import { readDecimal } from "@diary/core";
import { inconsistent } from "./measurement";
import { nutrients } from "@diary/core";
import { useState } from "react";
import { View, Text } from "react-native";
import type { Result } from "@diary/contracts";
import type { Food } from "@diary/core";
import { Action, Field, styles as s } from "../../ui/controls";
import { suggestions } from "./model";
export function Correction({
  result,
  personal,
  accept,
}: {
  result: Result;
  personal: Food[];
  accept: (foods: Food[]) => void;
}) {
  const original = () =>
    suggestions(result, personal).map((row) => ({
      ...row,
      grams: String(row.food.amount),
    }));
  const [rows, set] = useState(original);
  const valid = (v: string) => readDecimal(v) > 0 && readDecimal(v) <= 10000;
  return (
    <>
      <Text style={s.heading}>Check the portions</Text>
      <Text style={s.note}>
        Estimates can be wrong. Change the food or nutrient values in the editor
        before confirming.
      </Text>
      {rows.map(({ food, note, grams }, i) => {
        const change = (value: string) =>
          set(rows.map((r, j) => (i === j ? { ...r, grams: value } : r)));
        return (
          <View key={i} style={s.card}>
            <Text style={s.kicker}>{note}</Text>
            {result.mode === "label" ? (
              <>
                <Field
                  title="Product name"
                  value={food.name}
                  change={(name) =>
                    set(rows.map((r) => ({ ...r, food: { ...r.food, name } })))
                  }
                />
                <Text style={s.text}>
                  {(
                    [
                      "carbs",
                      "fat",
                      "sodium",
                      "sugar",
                      "fibre",
                      "saturatedFat",
                    ] as const
                  )
                    .filter((k) => food.values[k] != null)
                    .map(
                      (k) =>
                        food.values[k] +
                        " " +
                        nutrients[k].unit +
                        " " +
                        nutrients[k].label.toLowerCase(),
                    )
                    .join(" · ")}
                </Text>
                {inconsistent(food.values) && (
                  <Text accessibilityRole="alert" style={s.number}>
                    Check the label. The calories differ substantially from the
                    protein, carbs and fat. Check the serving column and correct
                    values in the editor.
                  </Text>
                )}
              </>
            ) : (
              <Text style={s.heading}>{food.name}</Text>
            )}
            <Text style={s.note}>
              {Object.keys(food.values).length
                ? (food.values.energy ?? "—") +
                  " kcal · " +
                  (food.values.protein ?? "—") +
                  " g protein per " +
                  food.basis +
                  " g"
                : "No match · add nutrients in the editor"}
            </Text>
            <View style={s.row}>
              <Field
                numeric
                title="Eaten (g)"
                label={"Portion " + (i + 1) + " grams"}
                value={grams}
                change={change}
              />
              <Action
                kind="light"
                title="Half"
                label={"Half portion " + (i + 1)}
                disabled={!valid(grams)}
                onPress={() => change(String(readDecimal(grams) / 2))}
              />
              {rows.length > 1 && (
                <Action
                  kind="light"
                  title="Remove"
                  onPress={() => set(rows.filter((_, j) => i !== j))}
                />
              )}
            </View>
          </View>
        );
      })}
      <Action
        title="Undo changes"
        kind="light"
        onPress={() => set(original())}
      />
      <Action
        title="Use suggestions"
        disabled={rows.some(
          (r) =>
            !valid(r.grams) ||
            !r.food.name.trim() ||
            r.food.name.trim().length > 100,
        )}
        onPress={() =>
          accept(rows.map((r) => ({ ...r.food, amount: readDecimal(r.grams) })))
        }
      />
    </>
  );
}
