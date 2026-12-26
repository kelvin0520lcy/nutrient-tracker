import { useState } from "react";
import { View, Text, Pressable } from "react-native";
import {
  week,
  shift,
  display,
  money,
  nutrients,
  keys,
  currencies,
} from "@diary/core";
import type { Diary } from "../diary/model";
import { Arrows } from "../../ui/Navigation";
import { Action, styles as s, color } from "../../ui/controls";
export function WeekView({
  diary,
  date,
  today,
  open,
}: {
  diary: Diary;
  date: string;
  today: string;
  open: (day: string) => void;
}) {
  const [anchor, setAnchor] = useState(date);
  const data = week(anchor, (d) => diary.list(d, false));
  const first = data.days[0]!.day,
    last = data.days[6]!.day;
  const peak = Math.max(1, ...data.days.map((d) => d.values.energy.value ?? 0));
  const [metric, setMetric] = useState<"energy" | "protein">("energy");
  const maximum =
    metric === "energy"
      ? peak
      : Math.max(1, ...data.days.map((d) => d.values.protein.value ?? 0));
  return (
    <>
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <Text style={s.title}>The week</Text>
        <Arrows
          name="week"
          previous={() => setAnchor(shift(first, -7))}
          next={last < today ? () => setAnchor(shift(first, 7)) : undefined}
        />
      </View>
      <Text style={s.note}>
        {first} — {last}
      </Text>
      <Text style={s.heading}>{data.logged} of 7 days logged</Text>
      <View style={s.row}>
        {(["energy", "protein"] as const).map((k) => (
          <Action
            key={k}
            title={nutrients[k].label}
            onPress={() => setMetric(k)}
            kind={metric === k ? "primary" : "light"}
          />
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 2, alignItems: "flex-end" }}>
        {data.days.map(({ day, values }, i) => {
          const n = values[metric].value;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                day + " " + display(n) + " " + nutrients[metric].unit
              }
              disabled={day > today}
              key={day}
              onPress={() => open(day)}
              style={{ flex: 1, alignItems: "center", gap: 6 }}
            >
              <Text style={[s.label, { fontSize: 12 }]}>{display(n)}</Text>
              <View
                style={{
                  height: n === null ? 1 : Math.max(4, (96 * n) / maximum),
                  backgroundColor:
                    n === null
                      ? color.line
                      : metric === "energy"
                        ? color.red
                        : color.green,
                  width: "72%",
                }}
              />
              <Text style={s.label}>
                {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"][i]}
              </Text>
              <Text style={s.note}>{day.slice(-2)}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={s.note}>
        Tap a day to open it. A dash means no data. Averages use logged days
        only.
      </Text>
      <View style={s.card}>
        <View style={s.row}>
          <Text style={[s.kicker, { flex: 1 }]}>Nutrient</Text>
          <Text style={s.kicker}>Total</Text>
          <Text style={[s.kicker, { width: 62, textAlign: "right" }]}>Avg</Text>
        </View>
        {keys.map((k) => {
          const n = data.total[k];
          return (
            <View key={k} style={[s.row, s.rule]}>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>
                  {nutrients[k].label} ({nutrients[k].unit})
                </Text>
                <Text style={s.note}>
                  {n.known}/{n.count} items
                </Text>
              </View>
              <Text style={s.number}>{display(n.value)}</Text>
              <Text style={[s.number, { width: 62, textAlign: "right" }]}>
                {display(data.average[k])}
              </Text>
            </View>
          );
        })}
      </View>
      <Text style={s.heading}>Spending</Text>
      {currencies.map((c) => (
        <Text style={s.number} key={c}>
          {c} ·{" "}
          {data.logged
            ? money(data.cash[c], c) +
              " total  /  " +
              money(data.cash[c] / data.logged, c) +
              " per logged day" +
              (data.cash.estimated[c]
                ? " · " + money(data.cash.estimated[c], c) + " estimated"
                : "")
            : "—"}
        </Text>
      ))}
      <Text style={s.note}>
        {data.cash.missing} unpriced · {data.cash.prepaid} prepaid. Unpriced
        meals are excluded from these figures. Partial nutrient totals include
        known amounts only.
      </Text>
    </>
  );
}
