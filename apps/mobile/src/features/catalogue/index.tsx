import { useState } from "react";
import { Pressable, View, Text } from "react-native";
import { type Food } from "@diary/core";
import { styles as s, Field, Action } from "../../ui/controls";
import { search } from "./model";
export function SearchFoods({
  choose,
  personal,
}: {
  personal: Food[];
  choose: (food: Food) => void;
}) {
  const [query, setQuery] = useState<string>();
  if (query === undefined)
    return (
      <Action kind="light" title="Find a food" onPress={() => setQuery("")} />
    );
  const matches = search(query);
  return (
    <>
      <View style={s.row}>
        <Field
          title="Search 100 ingredients"
          value={query}
          placeholder="e.g. chicken breast"
          change={setQuery}
        />
      </View>
      {personal
        .filter((f) =>
          f.name.toLowerCase().includes(query.trim().toLowerCase()),
        )
        .slice(0, 4)
        .map((f, i) => (
          <Pressable
            key={i}
            style={s.rule}
            accessibilityRole="button"
            accessibilityLabel={"Use saved " + f.name}
            onPress={() => {
              choose(f);
              setQuery(undefined);
            }}
          >
            <Text style={s.label}>{f.name}</Text>
            <Text style={s.note}>Saved ingredient · {f.amount} g</Text>
          </Pressable>
        ))}
      <Text style={s.note}>USDA FoodData Central · SR Legacy · per 100 g</Text>
      {matches.slice(0, 5).map((food) => (
        <Pressable
          key={food.source!.id}
          accessibilityRole="button"
          onPress={() => {
            choose(food);
            setQuery(undefined);
          }}
          style={s.rule}
        >
          <Text style={s.label}>{food.name}</Text>
          <Text style={s.note}>
            {food.values.energy} kcal · {food.values.protein} g protein
          </Text>
        </Pressable>
      ))}
      {!matches.length && (
        <Text style={s.note}>No match. Enter your own label below.</Text>
      )}
      <Action
        title="Close search"
        kind="light"
        onPress={() => setQuery(undefined)}
      />
    </>
  );
}
