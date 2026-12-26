import { readDecimal } from "@diary/core";
import { useState } from "react";
import { Text, View } from "react-native";
import type { Food } from "@diary/core";
import { Field, Action, styles as s } from "../../ui/controls";
export function Transcribe({ accept }: { accept: (foods: Food[]) => void }) {
  const [name, setName] = useState(""),
    [basis, setBasis] = useState("100"),
    [amount, setAmount] = useState(""),
    [energy, setEnergy] = useState(""),
    [protein, setProtein] = useState("");
  const valid =
    name.trim() &&
    name.trim().length <= 100 &&
    readDecimal(basis) > 0 &&
    readDecimal(amount) > 0 &&
    (!energy || readDecimal(energy) >= 0) &&
    (!protein || readDecimal(protein) >= 0);
  return (
    <View style={s.card}>
      <Text style={s.heading}>Read it yourself</Text>
      <Text style={s.note}>
        Use the photo as a reference. Only the fields go into your draft.
      </Text>
      <View style={s.row}>
        <Field title="Food name" value={name} change={setName} />
      </View>
      <View style={s.row}>
        <Field numeric title="Basis (g)" value={basis} change={setBasis} />
        <Field numeric title="Portion (g)" value={amount} change={setAmount} />
      </View>
      <View style={s.row}>
        <Field
          numeric
          title="Energy (kcal)"
          value={energy}
          change={setEnergy}
        />
        <Field
          numeric
          title="Protein (g)"
          value={protein}
          change={setProtein}
        />
      </View>
      <Action
        title="Add to draft"
        disabled={!valid}
        onPress={() =>
          accept([
            {
              name: name.trim(),
              basis: readDecimal(basis),
              amount: readDecimal(amount),
              values: {
                ...(energy ? { energy: readDecimal(energy) } : {}),
                ...(protein ? { protein: readDecimal(protein) } : {}),
              },
            },
          ])
        }
      />
    </View>
  );
}
