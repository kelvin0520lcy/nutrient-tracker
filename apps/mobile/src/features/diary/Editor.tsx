import { useState } from "react";
import { View, Text } from "react-native";
import { estimatePrice, price, keys, nutrients, type Food } from "@diary/core";
import { Action, Field, styles as s } from "../../ui/controls";
import { type Draft, type Input, empty } from "./draft";
import { SearchFoods } from "../catalogue";
import { shift } from "./model";

function ItemEditor({
  input,
  personal,
  index,
  update,
  remove,
}: {
  input: Input;
  personal: Food[];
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
      {input.batch ? (
        <>
          <Text style={s.heading}>{input.name}</Text>
          <Text style={s.note}>
            Adjust your portion of this {input.basis} g batch. Edit ingredients
            in Saved.
          </Text>
          <View style={s.row}>
            <Field
              numeric
              title="Eaten (g)"
              label={prefix + " eaten grams"}
              value={input.amount}
              change={(amount) => update({ ...input, amount })}
            />
          </View>
        </>
      ) : (
        <>
          <SearchFoods
            personal={personal}
            choose={(food) =>
              update({
                barcode: food.barcode ?? input.barcode,
                name: food.name,
                basis: String(food.basis),
                amount: String(food.amount),
                source: food.source,
                values: Object.fromEntries(
                  Object.entries(food.values).map(([k, v]) => [k, String(v)]),
                ),
              })
            }
          />

          {input.barcode && (
            <View style={s.row}>
              <Text style={s.kicker}>{input.barcode}</Text>
              <Action
                kind="light"
                title="Unlink code"
                onPress={() => update({ ...input, barcode: undefined })}
              />
            </View>
          )}
          {input.source && (
            <Text style={s.note}>
              USDA · {input.source.id} · {input.source.revision}
            </Text>
          )}
          <View style={s.row}>
            <Field
              title="Name"
              label={prefix + " name"}
              placeholder="e.g. Peanut butter"
              value={input.name}
              change={(name) => update({ ...input, name, source: undefined })}
            />
          </View>
          <View style={s.row}>
            <Field
              numeric
              title="Label basis (g)"
              label={prefix + " label grams"}
              value={input.basis}
              change={(basis) => update({ ...input, basis, source: undefined })}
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
            Enter nutrients per {input.basis || "…"} g on the label. Leave
            unknown values blank.
          </Text>
          <View style={s.row}>
            {keys.slice(0, more ? keys.length : 2).map((key) => (
              <Field
                key={key}
                numeric
                title={nutrients[key].label + " (" + nutrients[key].unit + ")"}
                label={prefix + " " + nutrients[key].label}
                value={input.values[key] ?? ""}
                placeholder="—"
                change={(text) =>
                  update({
                    ...input,
                    source: undefined,
                    values: { ...input.values, [key]: text },
                  })
                }
              />
            ))}
          </View>
          <Action
            kind="light"
            label={prefix + (more ? " fewer nutrients" : " more nutrients")}
            title={more ? "Fewer nutrients" : "More nutrients"}
            onPress={() => setMore(!more)}
          />
        </>
      )}
    </View>
  );
}
export function Editor({
  draft,
  personal,
  change,
  today,
}: {
  draft: Draft;
  personal: Food[];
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
          personal={personal}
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
      {!inputs[0]?.batch && (
        <Action
          kind="light"
          title="Add food"
          onPress={() => change({ ...draft, inputs: [...inputs, empty()] })}
        />
      )}
      <View style={s.card}>
        <Text style={s.heading}>The bill</Text>
        <View style={s.row}>
          {(["SGD", "MYR", "Prepaid"] as const).map((c) => (
            <Action
              key={c}
              title={c}
              kind={
                (draft.prepaid ? c === "Prepaid" : c === draft.currency)
                  ? "primary"
                  : "light"
              }
              onPress={() =>
                change({
                  ...draft,
                  prepaid: c === "Prepaid",
                  currency: c === "Prepaid" ? draft.currency : c,
                })
              }
            />
          ))}
        </View>
        {!draft.prepaid && (
          <View style={s.row}>
            <Field
              numeric
              title={"Price (" + draft.currency + ")"}
              placeholder="Estimate automatically"
              value={draft.cost ?? ""}
              change={(cost) => change({ ...draft, cost })}
            />
          </View>
        )}
        <View style={s.row}>
          <Field
            title="Stall or place"
            placeholder="Optional"
            value={draft.stall ?? ""}
            change={(stall) => change({ ...draft, stall })}
          />
        </View>
        <Text style={s.note}>
          {draft.prepaid
            ? "Already paid. Excluded from daily cash spending."
            : draft.cost?.trim()
              ? "Enter 0 for a free meal."
              : price(
                  draft.purchase?.kind === "estimated" &&
                    draft.purchase.currency === draft.currency
                    ? draft.purchase
                    : estimatePrice(
                        [draft.dish ?? "", ...inputs.map((f) => f.name)],
                        draft.currency,
                      ),
                ) + " if blank. Enter 0 for free."}
        </Text>
      </View>
    </>
  );
}
