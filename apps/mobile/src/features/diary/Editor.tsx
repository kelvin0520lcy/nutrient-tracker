import { useState } from "react";
import { View, Text } from "react-native";
import { keys, nutrients } from "@diary/core";
import { Action, Field, styles as s } from "../../ui/controls";
import { type Draft, type Input, empty } from "./draft";
import { shift } from "./model";

function ItemEditor({
  input,
  index,
  update,
  remove,
}: {
  input: Input;
  index: number;
  update: (input: Input) => void;
  remove?: () => void;
}) {
  const [more, setMore] = useState(false);
  const prefix = "Food " + (index + 1);
  return (
    <View style={s.card}>
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <Text style={s.heading}>{prefix}</Text>
        {remove && (
          <Action
            kind="light"
            title="Remove"
            label={"Remove " + prefix}
            onPress={remove}
          />
        )}
      </View>
      <View style={s.row}>
        <Field
          title="Name"
          label={prefix + " name"}
          placeholder="e.g. Peanut butter"
          value={input.name}
          change={(name) => update({ ...input, name })}
        />
      </View>
      <View style={s.row}>
        <Field
          numeric
          title="Label basis (g)"
          label={prefix + " label grams"}
          value={input.basis}
          change={(basis) => update({ ...input, basis })}
        />
        <Field
          numeric
          title="Eaten (g)"
          label={prefix + " eaten grams"}
          value={input.amount}
          change={(amount) => update({ ...input, amount })}
        />
      </View>
      <Text style={s.note}>
        Enter nutrients per {input.basis || "…"} g on the label. Leave unknown
        values blank.
      </Text>
      <View style={s.row}>
        {keys.slice(0, more ? keys.length : 3).map((key) => (
          <Field
            key={key}
            numeric
            title={nutrients[key].label + " (" + nutrients[key].unit + ")"}
            label={prefix + " " + nutrients[key].label}
            value={input.values[key] ?? ""}
            placeholder="—"
            change={(text) =>
              update({ ...input, values: { ...input.values, [key]: text } })
            }
          />
        ))}
      </View>
      <Action
        kind="light"
        title={more ? "Fewer nutrients" : "More nutrients"}
        onPress={() => setMore(!more)}
      />
    </View>
  );
}
export function Editor({
  draft,
  change,
  today,
}: {
  draft: Draft;
  change: (draft: Draft) => void;
  today: string;
}) {
  const inputs = draft.inputs;
  const date = (day: string) => change({ ...draft, day });
  return (
    <>
      <View style={s.card}>
        <View style={s.row}>
          <Field
            title="Meal date"
            placeholder="YYYY-MM-DD"
            value={draft.day}
            change={date}
          />
        </View>
        <View style={s.row}>
          <Action kind="light" title="Today" onPress={() => date(today)} />
          <Action
            kind="light"
            title="Yesterday"
            onPress={() => date(shift(today, -1))}
          />
        </View>
      </View>
      {inputs.map((input, i) => (
        <ItemEditor
          key={i}
          input={input}
          index={i}
          update={(item) =>
            change({
              ...draft,
              inputs: inputs.map((old, j) => (i === j ? item : old)),
            })
          }
          remove={
            inputs.length > 1
              ? () =>
                  change({ ...draft, inputs: inputs.filter((_, j) => i !== j) })
              : undefined
          }
        />
      ))}
      <Action
        kind="light"
        title="Add food"
        onPress={() => change({ ...draft, inputs: [...inputs, empty()] })}
      />
    </>
  );
}
