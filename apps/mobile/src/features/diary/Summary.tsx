import { Text, View, Pressable } from "react-native";
import { totals, display, keys, nutrients, type Snapshot } from "@diary/core";
import { color, styles as s, Action } from "../../ui/controls";
import { shift, type Meal } from "./model";

export function Summary({ items }: { items: Snapshot[] }) {
  const values = totals(items);
  return (
    <View
      style={{
        backgroundColor: color.ink,
        borderRadius: 24,
        gap: 16,
        padding: 22,
      }}
    >
      <View
        style={[s.row, { alignItems: "flex-start", columnGap: 20, rowGap: 16 }]}
      >
        {keys
          .filter((key, i) => i < 3 || values[key].known)
          .map((key, i) => {
            const { value, known, count } = values[key];
            const name = nutrients[key];
            return (
              <View key={key} style={{ flexBasis: 116, flexGrow: 1, gap: 4 }}>
                <Text style={{ fontSize: 15, color: "#CEE1D8" }}>
                  {name.label}
                </Text>
                <Text
                  style={{
                    fontSize: i < 2 ? 27 : 20,
                    fontWeight: "700",
                    letterSpacing: -0.5,
                    color: key === "protein" ? color.orange : "white",
                  }}
                >
                  {display(value) + " " + name.unit}
                </Text>
                {known < count && (
                  <Text style={{ fontSize: 13, color: "#DCEADA" }}>
                    {known} of {count} known
                  </Text>
                )}
              </View>
            );
          })}
      </View>
    </View>
  );
}
export function Details({ items }: { items: Snapshot[] }) {
  return (
    <View style={s.card}>
      {items.map((item, i) => (
        <View key={i} style={{ gap: 4 }}>
          <Text style={s.heading}>{item.name}</Text>
          <Text style={s.note}>
            {item.amount} g eaten · Label per {item.basis} g
          </Text>
          <Text style={s.text}>
            {keys
              .filter((key) => item.scaled[key] !== undefined)
              .map(
                (key) =>
                  nutrients[key].label +
                  " " +
                  display(item.scaled[key]!) +
                  " " +
                  nutrients[key].unit,
              )
              .join("  ·  ")}
          </Text>
        </View>
      ))}
    </View>
  );
}
export function DayView({
  day,
  today,
  meals,
  select,
  open,
}: {
  day: string;
  today: string;
  meals: Meal[];
  select: (day: string) => void;
  open: (meal: Meal) => void;
}) {
  return (
    <>
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <View>
          <Text style={s.title}>
            {day === today
              ? "Today"
              : day === shift(today, -1)
                ? "Yesterday"
                : "Diary"}
          </Text>
          <Text style={s.note}>
            {new Date(day + "T12:00:00Z").toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "short",
              year: "numeric",
              timeZone: "UTC",
            })}
          </Text>
        </View>
        <View style={s.row}>
          <Action
            title="‹"
            label="Previous day"
            kind="light"
            onPress={() => select(shift(day, -1))}
          />
          <Action
            title="›"
            label="Next day"
            kind="light"
            disabled={day >= today}
            onPress={() => select(shift(day, 1))}
          />
        </View>
      </View>
      {day !== today && (
        <Action
          title="Jump to today"
          kind="light"
          onPress={() => select(today)}
        />
      )}
      <Summary items={meals.flatMap((meal) => meal.items)} />
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <Text style={s.heading}>Meals</Text>
        <Text style={s.note}>{meals.length} logged</Text>
      </View>
      {!meals.length && (
        <View style={[s.card, { alignItems: "center", paddingVertical: 32 }]}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: "#FDE9CD",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 22,
                borderWidth: 2,
                borderColor: color.ink,
                padding: 5,
              }}
            >
              <View
                style={{
                  flex: 1,
                  borderColor: color.ink,
                  borderWidth: 1,
                  borderRadius: 20,
                }}
              />
            </View>
          </View>
          <Text style={s.heading}>No meals yet</Text>
          <Text style={[s.note, { textAlign: "center" }]}>
            Add what you ate and review the portions before saving.
          </Text>
        </View>
      )}
      {meals.map((meal) => {
        const names = meal.items.map((item) => item.name).join(", ");
        const values = totals(meal.items);
        return (
          <Pressable
            key={meal.id}
            accessibilityRole="button"
            accessibilityLabel={"Open " + names}
            onPress={() => open(meal)}
            style={({ pressed }) => [
              s.card,
              s.row,
              { opacity: pressed ? 0.65 : 1 },
            ]}
          >
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={s.heading}>{names}</Text>
              <Text style={s.note}>
                {display(values.energy.value)} kcal ·{" "}
                {display(values.protein.value)} g protein
                {values.protein.known < meal.items.length ||
                values.energy.known < meal.items.length
                  ? "  ·  partial"
                  : ""}
              </Text>
            </View>
            <Text style={s.heading}>›</Text>
          </Pressable>
        );
      })}
    </>
  );
}
