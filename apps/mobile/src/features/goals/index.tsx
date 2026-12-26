import { readDecimal } from "@diary/core";
import { useState } from "react";
import { View, Text, Pressable } from "react-native";
import {
  cents,
  keys,
  currencies,
  nutrients,
  validDay,
  type Goals,
  type Nutrient,
  type Currency,
} from "@diary/core";
import { Action, Field, styles as s, color } from "../../ui/controls";
import type { Targets } from "../../book";
export function GoalEditor({
  initial,
  targets,
  done,
}: {
  initial: string;
  targets: Targets;
  done: () => void;
}) {
  const [day, setDay] = useState(initial);
  const [existing] = useState(() => targets.effective(initial));
  const [pins, setPins] = useState(existing.pins);
  const [values, setValues] = useState<Partial<Record<Nutrient, string>>>(() =>
    Object.fromEntries(keys.map((k) => [k, String(existing.targets[k] ?? "")])),
  );
  const [money, setMoney] = useState<Partial<Record<Currency, string>>>(() =>
    Object.fromEntries(
      currencies.map((c) => [
        c,
        existing.limits[c] === undefined
          ? ""
          : (existing.limits[c] / 100).toFixed(2),
      ]),
    ),
  );
  const [error, setError] = useState(false);
  function submit() {
    try {
      if (!validDay(day)) throw Error();
      const result: Goals = { day, targets: {}, limits: {}, pins };
      for (const c of currencies) {
        if (money[c]?.trim()) result.limits[c] = cents(money[c]);
      }
      for (const key of keys) {
        const text = values[key]?.trim();
        if (!text) continue;
        const n = readDecimal(text);
        if (!(n > 0 && n <= 1e10)) throw Error();
        result.targets[key] = n;
      }
      targets.set(result);
      done();
    } catch {
      setError(true);
    }
  }
  return (
    <>
      <Text style={s.title}>Daily goals</Text>
      <Text style={s.note}>
        These settings apply from the date below until the next change. Leave a
        target blank to clear it.
      </Text>
      <View style={s.row}>
        <Field title="Effective date" value={day} change={setDay} />
      </View>
      <Text style={s.kicker}>Daily cash limits</Text>
      <View style={s.row}>
        {currencies.map((c) => (
          <Field
            numeric
            key={c}
            title={c + " limit"}
            value={money[c] ?? ""}
            placeholder="No limit"
            change={(v) => setMoney({ ...money, [c]: v })}
          />
        ))}
      </View>
      <Text style={s.kicker}>Nutrient targets</Text>
      <View style={s.row}>
        {keys.map((k) => (
          <Field
            numeric
            key={k}
            title={nutrients[k].label + " (" + nutrients[k].unit + ")"}
            value={values[k] ?? ""}
            change={(v) => setValues({ ...values, [k]: v })}
          />
        ))}
      </View>
      <Text style={s.heading}>Also show on diary</Text>
      <View style={s.row}>
        {keys.slice(2).map((k) => (
          <Pressable
            key={k}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: pins.includes(k) }}
            accessibilityLabel={nutrients[k].label}
            style={[
              s.button,
              { backgroundColor: pins.includes(k) ? color.green : "#F1E7D2" },
            ]}
            onPress={() =>
              setPins(
                pins.includes(k) ? pins.filter((p) => p !== k) : [...pins, k],
              )
            }
          >
            <Text
              style={[
                s.label,
                { color: pins.includes(k) ? "white" : color.ink },
              ]}
            >
              {nutrients[k].label}
            </Text>
          </Pressable>
        ))}
      </View>
      {error && (
        <Text accessibilityRole="alert" style={{ color: color.red }}>
          Check the date, positive targets and currency amounts.
        </Text>
      )}
      <Action title="Save goals" onPress={submit} />
      {targets.history().map((g) => (
        <Text key={g.day} style={s.note}>
          {g.day} · {g.targets.energy ?? "—"} kcal / {g.targets.protein ?? "—"}{" "}
          g protein
        </Text>
      ))}
    </>
  );
}
