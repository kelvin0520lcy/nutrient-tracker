import { useEffect, useState, useRef } from "react";
import { AppState, View, Text, Image, ActivityIndicator } from "react-native";
import {
  display,
  scale,
  totals,
  cents,
  type Food,
  type Order,
} from "@diary/core";
import { shortName } from "../catalogue/model";
import { styles as s, Action, color, Field } from "../../ui/controls";
import { estimate, menu } from "./estimate";
import { SignIn } from "./SignIn";
import {
  suggestions,
  timedScan,
  type Camera,
  type Login,
  type Scanner,
} from "./model";

type Guess = { name: string; score: number };
export type Vision = {
  classify?: (image: string) => Promise<Guess[]>;
  pick?: () => Promise<string | undefined>;
};
interface Props {
  camera?: Camera;
  vision?: Vision;
  login?: Login;
  orders: Order[];
  manual: () => void;
  apply: (foods: Food[], price: string, edit: boolean) => void;
}
export function MealCamera({
  camera: Lens,
  vision,
  login,
  orders,
  manual,
  apply,
}: Props) {
  const [photo, setPhoto] = useState("");
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [title, name] = useState("");
  const [foods, replace] = useState<Food[]>([]);
  const [cost, price] = useState("");
  const [busy, lock] = useState("");
  const [message, notify] = useState("");
  const [signing, sign] = useState(false);
  const [scan, setScan] = useState<Scanner | undefined>(() =>
    login?.resume?.(),
  );
  const [cloud, remote] = useState(false);
  const [query, search] = useState("");
  const active = useRef<AbortController | null>(null);
  function cancel() {
    active.current?.abort();
    active.current = null;
    lock("");
  }
  useEffect(() => {
    const sub = AppState.addEventListener("change", (v) => {
      if (v !== "active" && active.current) {
        cancel();
        notify("Analysis stopped. Try again when ready.");
      }
    });
    return () => {
      active.current?.abort();
      active.current = null;
      sub.remove();
    };
  }, []);
  function select(dish: string) {
    name(dish);
    remote(false);
    replace(estimate(dish, orders));
    notify("");
    search("");
  }
  async function inspect(image: string) {
    if (!image) return;
    cancel();
    setPhoto(image);
    setGuesses([]);
    select("");
    if (!vision?.classify) return;
    const op = new AbortController();
    active.current = op;
    lock("Checking on this phone…");
    try {
      const list = await vision.classify(image);
      if (op.signal.aborted) return;
      setGuesses(list);
      if (list[0] && list[0].score >= 0.25) select(list[0].name);
      else notify("I’m unsure. Choose a dish below or use GPT.");
    } catch {
      if (!op.signal.aborted)
        notify("Device recognition unavailable. Choose a dish or use GPT.");
    } finally {
      if (active.current === op) {
        active.current = null;
        lock("");
      }
    }
  }
  async function send() {
    if (!scan || active.current || AppState.currentState !== "active") return;
    const op = new AbortController();
    active.current = op;
    lock("Identifying ingredients…");
    notify("");
    try {
      const result = await timedScan(scan, "plate", photo, op, 30000);
      if (op.signal.aborted) return;
      const rows = suggestions(
        result,
        orders.flatMap((o) => o.foods).filter((f) => !f.batch),
      );
      replace(rows.map((r) => r.food));
      remote(true);
      name("Your plate");
      setGuesses([]);
      notify(
        rows.some((r) => r.note.includes("low confidence"))
          ? "Some items are uncertain. Check them before saving."
          : "",
      );
    } catch (e) {
      if (active.current === op)
        notify(
          e instanceof Error && e.message.startsWith("Scan: ")
            ? e.message.slice(6)
            : "Couldn’t analyse this plate. Check access or use the offline estimate.",
        );
    } finally {
      if (active.current === op) {
        active.current = null;
        lock("");
      }
    }
  }
  if (!photo)
    return (
      <>
        <Text style={s.title}>What’s on your plate?</Text>
        {Lens && (
          <View
            style={{
              padding: 12,
              gap: 10,
              backgroundColor: color.ink,
              borderRadius: 10,
            }}
          >
            <Lens photo={inspect} />
          </View>
        )}
        {vision?.pick && (
          <Action
            title="Choose meal photo"
            kind="light"
            onPress={async () => {
              try {
                const img = await vision.pick?.();
                if (img) await inspect(img);
              } catch {
                notify("Couldn’t open this photo. Try another.");
              }
            }}
          />
        )}
        {!!message && <Text style={s.note}>{message}</Text>}
        <Action title="Enter manually" kind="light" onPress={manual} />
      </>
    );
  return (
    <>
      <View style={s.row}>
        <Image
          accessibilityLabel="Meal crop"
          style={{ width: 98, height: 98, borderRadius: 6 }}
          source={{ uri: "data:image/jpeg;base64," + photo }}
        />
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={s.kicker}>
            {cloud ? "GPT · estimate" : "On this phone"}
          </Text>
          <Action
            title="Retake"
            kind="light"
            onPress={() => {
              cancel();
              setPhoto("");
              sign(false);
              notify("");
            }}
          />
        </View>
      </View>
      {busy ? (
        <>
          <ActivityIndicator />
          <Text style={s.heading}>{busy}</Text>
          <Action kind="light" title="Cancel analysis" onPress={cancel} />
        </>
      ) : (
        <>
          {!cloud && login && (
            <>
              <Text style={s.note}>
                For mixed meals, send only this crop via Supabase to OpenAI.
                Check for faces first. OpenAI may retain it for up to 30 days.
              </Text>
              {signing ? (
                <SignIn
                  login={login}
                  done={(fn) => {
                    setScan(() => fn);
                    sign(false);
                  }}
                />
              ) : (
                <Action
                  title={scan ? "Send crop to GPT" : "Sign in for GPT analysis"}
                  onPress={scan ? send : () => sign(true)}
                />
              )}
            </>
          )}
          {!!message && (
            <Text
              accessibilityRole="alert"
              style={[s.text, { color: color.red }]}
            >
              {message}
            </Text>
          )}
          {!!title && <Text style={s.heading}>{title}</Text>}
          {!cloud && guesses.length > 0 && (
            <View style={s.row}>
              {guesses
                .filter((g) => g.name !== title)
                .map((g) => (
                  <Action
                    key={g.name}
                    kind="light"
                    title={g.name}
                    onPress={() => select(g.name)}
                  />
                ))}
            </View>
          )}
          {foods.length > 0 ? (
            <Portions
              key={title + String(cloud)}
              foods={foods}
              cost={cost}
              price={price}
              apply={apply}
              cloud={cloud}
            />
          ) : (
            <Text style={s.note}>
              No matching portion yet. Search for a dish or enter it manually.
            </Text>
          )}
          {!cloud && (
            <>
              <View style={s.row}>
                <Field
                  title="Change dish"
                  value={query}
                  change={search}
                  placeholder="Chicken rice, nasi lemak…"
                />
              </View>
              {!!query.trim() && (
                <View style={s.row}>
                  {[
                    ...new Set([
                      query.trim(),
                      ...orders.map((o) => o.title),
                      ...menu,
                    ]),
                  ]
                    .filter(
                      (n) =>
                        n.toLowerCase().includes(query.toLowerCase()) &&
                        estimate(n, orders).length,
                    )
                    .slice(0, 5)
                    .map((n) => (
                      <Action
                        key={n}
                        title={n}
                        kind="light"
                        onPress={() => select(n)}
                      />
                    ))}
                </View>
              )}
            </>
          )}
          <Action title="Enter manually" kind="light" onPress={manual} />
        </>
      )}
    </>
  );
}

function Portions({
  foods,
  apply,
  cloud,
  cost,
  price,
}: {
  foods: Food[];
  apply: Props["apply"];
  cloud: boolean;
  cost: string;
  price: (text: string) => void;
}) {
  const initial = () =>
    foods.map((f) => ({ food: f, grams: String(f.amount) }));
  const [rows, set] = useState(initial);
  const list = rows.map((r) => ({
    ...r.food,
    amount: Number(r.grams.replace(",", ".")),
  }));
  const invalid = list.some((f) => !(f.amount > 0 && f.amount <= 10000));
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
        <Text style={[s.note, { color: color.paper }]}>
          {!complete ||
          t.energy.known !== list.length ||
          t.protein.known !== list.length
            ? "Partial totals · check missing values"
            : cloud
              ? "AI estimates · check ingredients and portions"
              : "Typical portions · not measured from the photo"}
        </Text>
      </View>
      {rows.map(({ food, grams }, i) => {
        const label = shortName(food);
        const change = (v: string) =>
          set(rows.map((r, j) => (j === i ? { ...r, grams: v } : r)));
        return (
          <View key={i} style={s.rule}>
            <Text style={s.number}>{label}</Text>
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
          onPress={() => set(initial())}
        />
      </View>
      {!validPrice && <Text style={s.note}>Use a price like 5.50.</Text>}
      <Action
        title="Confirm meal"
        disabled={!complete || !validPrice}
        onPress={() => apply(list, cost, false)}
      />
      <Action
        title="Edit ingredients & payment"
        kind="light"
        disabled={invalid}
        onPress={() => apply(list, cost, true)}
      />
    </>
  );
}
