import { readDecimal } from "@diary/core";
import { MealPhoto } from "../../ui/MealPhoto";
import type { Meal } from "../diary/model";
import { shortName } from "../catalogue/model";
import { useState } from "react";
import { Text, View, Pressable, ScrollView } from "react-native";
import {
  servings,
  price,
  totals,
  scale,
  display,
  type Order,
  type Food,
} from "@diary/core";
import type { Library } from "../../book";
import { Action, Field, color, styles as s } from "../../ui/controls";

export function Saved({
  recent = [],
  reuse,
  library,
  repeat,
  create,
  edit,
}: {
  recent?: Meal[];
  reuse?: (meal: Meal) => void;
  library: Library;
  repeat: (order: Order) => void;
  create: () => void;
  edit: (o: Order) => void;
}) {
  const [query, setQuery] = useState("");
  const [remove, setRemove] = useState<string>();
  const [error, setError] = useState(false);
  const [orders, setOrders] = useState(() => library.list());
  const term = query.trim().toLowerCase();
  function matches(
    title: string | undefined,
    stall: string | undefined,
    items: Food[],
  ) {
    return [title, stall, ...items.flatMap((f) => [f.name, shortName(f)])]
      .join(" ")
      .toLowerCase()
      .includes(term);
  }
  const photos = recent.filter((m) => matches(m.caption, m.stall, m.items));
  const list = orders.filter((o) => matches(o.title, o.stall, o.foods));
  return (
    <>
      <Text style={s.title}>Usual orders</Text>
      {!!photos.length && reuse && (
        <>
          <Text style={s.kicker}>Recent photos · tap to repeat</Text>
          <ScrollView horizontal contentContainerStyle={{ gap: 12 }}>
            {photos.map((m) => (
              <Pressable
                key={m.id}
                accessibilityRole="button"
                accessibilityLabel={
                  "Repeat photo " +
                  (m.caption || m.items.map(shortName).join(", "))
                }
                style={{ width: 108, gap: 4 }}
                onPress={() => reuse(m)}
              >
                <MealPhoto photo={m.photo} size={108} />
                <Text numberOfLines={2} style={s.label}>
                  {m.caption || m.stall || m.items.map(shortName).join(", ")}
                </Text>
                <Text style={s.note}>{m.day}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}
      <Text style={s.note}>
        Choose a meal to review it. Adjust the portions for today or save a new
        version.
      </Text>
      <View style={s.row}>
        <Field
          title="Find a saved meal"
          placeholder="Order, stall or ingredient"
          value={query}
          change={setQuery}
        />
      </View>
      <Action title="Create saved meal" onPress={create} />
      {!list.length && !photos.length && (
        <Text style={s.note}>
          {query
            ? "No matches."
            : "Save a single label, a favourite combination or a recipe here."}
        </Text>
      )}
      {error && (
        <Text accessibilityRole="alert" style={{ color: color.red }}>
          Couldn’t remove the saved meal.
        </Text>
      )}
      {list.map((o) => {
        const n = totals(servings(o).map(scale));
        return (
          <View key={o.id} style={s.card}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={"Repeat " + o.title}
              onPress={() => repeat(o)}
              style={{ gap: 7 }}
            >
              <Text style={s.kicker}>
                {o.yieldGrams
                  ? "Recipe · " + o.portion + " g"
                  : o.stall || "Saved meal"}{" "}
              </Text>
              <MealPhoto photo={o.photo} size={100} />
              <Text style={s.heading}>{o.title} ↗</Text>
              <Text style={s.note}>{o.foods.map(shortName).join(", ")}</Text>
              <Text style={s.number}>
                {display(n.energy.value)} kcal · {display(n.protein.value)} g
                protein
              </Text>
              <Text style={s.note}>
                {price(o.purchase)}
                {o.purchase?.kind === "paid" ? " · " + o.purchase.date : ""}
              </Text>
            </Pressable>
            <Action
              kind="light"
              title="Edit saved meal"
              onPress={() => edit(o)}
            />
            {remove === o.id ? (
              <>
                <Text style={s.text}>
                  Remove all saved versions? Logged meals stay in your diary.
                </Text>
                <Action
                  title="Remove saved meal"
                  kind="danger"
                  onPress={() => {
                    try {
                      library.remove(o.id, o.version);
                      setOrders((old) =>
                        old.filter((item) => item.id !== o.id),
                      );
                      setError(false);
                      setRemove(undefined);
                    } catch {
                      setError(true);
                    }
                  }}
                />
                <Action
                  kind="light"
                  title="Keep"
                  onPress={() => setRemove(undefined)}
                />
              </>
            ) : (
              <Pressable
                accessibilityRole="button"
                hitSlop={10}
                onPress={() => setRemove(o.id)}
              >
                <Text style={{ color: color.red }}>Remove</Text>
              </Pressable>
            )}
          </View>
        );
      })}
    </>
  );
}

export function SaveOrder({
  base,
  replace,
  save,
}: {
  base: Order;
  replace: boolean;
  save: (order: Order) => void;
}) {
  const [title, setTitle] = useState(base.title);
  const [advanced, toggle] = useState(!!base.yieldGrams);
  const [batch, setBatch] = useState(!!base.yieldGrams);
  const [yieldText, setYield] = useState(String(base.yieldGrams ?? ""));
  const [portion, setPortion] = useState(String(base.portion ?? ""));
  const [error, setError] = useState("");
  function submit() {
    try {
      if (!title.trim()) throw Error();
      const order = {
        ...base,
        title: title.trim(),
        yieldGrams: batch ? readDecimal(yieldText) : undefined,
        portion: batch ? readDecimal(portion) : undefined,
      };
      servings(order);
      save(order);
    } catch {
      setError(
        "Check the name, nutrient values and positive gram amounts. Recipes need a nutrient known for every ingredient.",
      );
    }
  }
  return (
    <>
      <Text style={s.title}>
        {replace ? "Replace order?" : "Save an order"}
      </Text>
      <Text style={s.note}>
        {replace
          ? "This creates a new saved version. Earlier diary entries stay the same."
          : "Keep these portions for next time. Saving here doesn’t log a meal."}
      </Text>
      <View style={s.row}>
        <Field
          title="Order name"
          value={title}
          change={setTitle}
          placeholder="e.g. Morning toast"
        />
      </View>
      {!base.foods.some((f) => f.batch) && !advanced && (
        <Action
          title="Recipe options"
          kind="light"
          onPress={() => toggle(true)}
        />
      )}
      {advanced && !base.foods.some((f) => f.batch) && (
        <View style={s.row}>
          <Action
            kind={batch ? "light" : "primary"}
            title="Combination"
            onPress={() => setBatch(false)}
          />
          <Action
            kind={batch ? "primary" : "light"}
            title="Recipe"
            onPress={() => setBatch(true)}
          />
        </View>
      )}
      {batch && (
        <>
          <Text style={s.note}>
            Enter the finished weight of the whole batch and the portion you
            eat. The price is per portion. Only nutrients known for every
            ingredient are included.
          </Text>
          <View style={s.row}>
            <Field
              numeric
              title="Cooked batch (g)"
              value={yieldText}
              change={setYield}
            />
            <Field
              numeric
              title="Portion (g)"
              value={portion}
              change={setPortion}
            />
          </View>
        </>
      )}
      {base.foods.map((food: Food, i) => (
        <Text style={s.text} key={i}>
          {food.name} · {food.amount} g
        </Text>
      ))}
      <Text style={s.number}>{price(base.purchase)}</Text>
      {!!error && (
        <Text accessibilityRole="alert" style={{ color: color.red }}>
          {error}
        </Text>
      )}
      <Action
        title={replace ? "Confirm replacement" : "Save to library"}
        onPress={submit}
      />
    </>
  );
}
