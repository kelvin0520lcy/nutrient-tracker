import { localPortion } from "./localPortion";
import { studyFood } from "./study";
import { distribute } from "./measurement";
import { useEffect, useState, useRef } from "react";
import { AppState, View, Text, Image, ActivityIndicator } from "react-native";
import {
  display,
  nutrients,
  estimatePrice,
  price as displayPrice,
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
  regionalHint,
  suggestions,
  timedScan,
  type Camera,
  type Login,
  type Scanner,
} from "./model";

type Guess = { name: string; score: number };
export type Vision = {
  thumbnail?: (photo: string) => Promise<string>;
  classify?: (image: string) => Promise<Guess[]>;
  pick?: () => Promise<string | undefined>;
};
interface Props {
  reveal?: () => void;
  camera?: Camera;
  vision?: Vision;
  login?: Login;
  orders: Order[];
  manual: (photo?: string) => void;
  apply: (
    foods: Food[],
    price: string,
    edit: boolean,
    dish?: string,
    photo?: string,
  ) => void;
}
export function MealCamera({
  reveal,
  camera: Lens,
  vision,
  login,
  orders,
  manual,
  apply,
}: Props) {
  const [photo, setPhoto] = useState("");
  const [thumb, setThumb] = useState<string | null>(null);
  const [keep, setKeep] = useState(true);
  const thumbnail = vision?.thumbnail;
  useEffect(() => {
    if (!photo || !thumbnail) return;
    let live = true;
    thumbnail(photo).then(
      (v) => {
        if (live) setThumb(v);
      },
      () => {
        if (live) setThumb("");
      },
    );
    return () => {
      live = false;
    };
  }, [photo, thumbnail]);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [title, name] = useState("");
  const [foods, replace] = useState<Food[]>([]);
  const [original, remember] = useState<Food[]>();
  const [portion, setPortion] = useState("");
  const [details, setDetails] = useState<string[]>([]);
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
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    const sub = AppState.addEventListener("change", (v) => {
      if (v !== "active" && active.current) {
        cancel();
        notify("Analysis stopped. Try again when ready.");
      }
    });
    return () => {
      active.current?.abort();
      active.current = null;
      mounted.current = false;
      sub.remove();
    };
  }, []);
  // Wait until the result replaces the focused search field on Android.
  useEffect(() => {
    if (!title || busy) return;
    reveal?.();
  }, [title, busy, reveal]);
  function select(dish: string) {
    if (dish) setGuesses([]);
    setPortion("");
    setDetails([]);
    name(dish);
    remote(false);
    const raw = estimate(dish, orders);
    remember(undefined);
    if (orders.some((o) => o.title.toLowerCase() === dish.trim().toLowerCase()))
      replace(raw);
    else {
      const adjusted = localPortion(dish, raw);
      replace(adjusted.foods);
      if (adjusted.note) setPortion(adjusted.note);
    }
    notify("");
    search("");
  }
  async function inspect(image: string, scanner = scan) {
    if (!image || !mounted.current || active.current) return;
    setPhoto(image);
    setGuesses([]);
    select("");
    let reason = "";
    if (scanner && AppState.currentState === "active") {
      const op = new AbortController();
      active.current = op;
      lock("Estimating foods and portions…");
      try {
        const result = await timedScan(scanner, "plate", image, op, 18000);
        if (active.current !== op || op.signal.aborted) return;
        const rows = suggestions(
          result,
          orders.flatMap((o) => o.foods).filter((f) => !f.batch),
        );
        const raw = rows.map((r) => r.food);
        const adjusted =
          result.mode === "plate"
            ? localPortion(
                result.dish ?? "",
                raw,
                [
                  result.portion,
                  ...result.items.flatMap((i) => [i.name, i.preparation]),
                ].join(" "),
              )
            : { foods: raw, note: undefined };
        replace(adjusted.foods);
        if (adjusted.note) remember(raw);
        remote(true);
        if (result.mode === "plate") {
          name(
            result.dish?.trim() ||
              result.items
                .map((i) => i.name)
                .slice(0, 3)
                .join(" · "),
          );
          const hint = regionalHint(
            result.dish ?? "",
            result.items.map((item) => item.name),
          );
          setPortion(
            [
              hint ? "Possible local dish · " + hint : undefined,
              result.portion,
              adjusted.note,
            ]
              .filter(Boolean)
              .join("\n"),
          );
          setDetails(
            rows.map((r, i) => {
              const item = result.items[i]!;
              return [
                item.preparation,
                item.confidence + " confidence",
                "origin" in r ? r.origin : "",
                item.alternative ? "Possibly " + item.alternative : "",
              ]
                .filter(Boolean)
                .join(" · ");
            }),
          );
        }
        if (rows.some((r) => r.note.includes("low confidence")))
          notify("Check uncertain items before saving.");
        return;
      } catch (error) {
        if (active.current !== op) return;
        reason =
          error instanceof Error && error.message.startsWith("Scan: ")
            ? error.message.slice(6)
            : "GPT unavailable. Using offline recognition.";
        if (login?.resume && !login.resume()) setScan(undefined);
      } finally {
        if (active.current === op) {
          active.current = null;
          lock("");
        }
      }
    }
    if (!vision?.classify) {
      notify(reason);
      return;
    }
    const op = new AbortController();
    active.current = op;
    lock("Checking on this phone…");
    try {
      const list = await vision.classify(image);
      if (op.signal.aborted) return;
      setGuesses(list.filter((g) => estimate(g.name, orders).length > 0));
      if (list[0] && list[0].score >= 0.4) {
        select(list[0].name);
        notify(reason);
      } else
        notify(
          (reason + " Unsure which dish this is. Try a name below.").trim(),
        );
    } catch {
      if (!op.signal.aborted)
        notify(
          (
            reason + " Device recognition unavailable. Choose a dish below."
          ).trim(),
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
        {scan && (
          <Text style={s.note}>
            GPT auto · Each meal photo you take or choose goes to OpenAI via
            Supabase. Keep faces out of frame. Sign out in Settings for offline
            only.
          </Text>
        )}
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
        <Action title="Enter manually" kind="light" onPress={() => manual()} />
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
            {cloud
              ? "GPT · estimate"
              : busy
                ? "Analysing…"
                : foods.length
                  ? "Offline estimate"
                  : "On this phone"}
          </Text>
          <Action
            title="Retake"
            kind="light"
            onPress={() => {
              cancel();
              setPhoto("");
              setThumb(null);
              setKeep(true);
              price("");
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
          {!cloud && login && !scan && (
            <>
              <Text style={s.note}>
                Sign in once to analyse this and future meal photos
                automatically. Check for faces first. OpenAI may retain it for
                up to 30 days.
              </Text>
              {signing ? (
                <SignIn
                  login={login}
                  done={(fn) => {
                    setScan(() => fn);
                    sign(false);
                    void inspect(photo, fn);
                  }}
                />
              ) : (
                <Action
                  title="Sign in for GPT analysis"
                  onPress={() => sign(true)}
                />
              )}
            </>
          )}
          {!!message && (
            <Text
              accessibilityRole="alert"
              style={foods.length ? s.note : [s.text, { color: color.red }]}
            >
              {message}
            </Text>
          )}
          {!!title && (
            <Text style={s.heading}>
              {title.slice(0, 1).toUpperCase() + title.slice(1)}
            </Text>
          )}
          {!!portion && <Text style={s.note}>{portion}</Text>}
          {original && (
            <Action
              kind="light"
              title="Use original photo estimate"
              onPress={() => {
                replace(original);
                remember(undefined);
                setPortion("Using original photo estimate.");
              }}
            />
          )}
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
          {thumbnail && (
            <>
              {thumb === null ? (
                <Text style={s.note}>Preparing photo…</Text>
              ) : thumb ? (
                <Action
                  title={
                    keep ? "Keep photo on device ✓" : "Keep photo on device"
                  }
                  kind="light"
                  onPress={() => setKeep(!keep)}
                />
              ) : (
                <Text style={s.note}>
                  Photo unavailable. You can still log this meal.
                </Text>
              )}
            </>
          )}
          {foods.length > 0 && !(thumbnail && thumb === null) ? (
            <Portions
              key={title + String(cloud) + String(!!original)}
              foods={foods}
              dish={title}
              details={details}
              cost={cost}
              price={price}
              apply={(foods, cost, edit, dish) =>
                apply(
                  foods,
                  cost,
                  edit,
                  dish,
                  keep && thumb ? thumb : undefined,
                )
              }
              cloud={cloud}
            />
          ) : (
            <Text style={s.note}>
              For a new photo, fit the whole meal inside the square.
            </Text>
          )}
          {!cloud && (
            <>
              <View style={s.row}>
                <Field
                  key={title}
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
          <Action
            title="Enter manually"
            kind="light"
            disabled={!!thumbnail && thumb === null}
            onPress={() => manual(keep && thumb ? thumb : undefined)}
          />
        </>
      )}
    </>
  );
}

function Portions({
  dish,
  details,
  foods,
  apply,
  cloud,
  cost,
  price,
}: {
  dish: string;
  details: string[];
  foods: Food[];
  apply: Props["apply"];
  cloud: boolean;
  cost: string;
  price: (text: string) => void;
}) {
  const initial = () =>
    foods.map((f, i) => ({
      food: f,
      detail: details[i],
      grams: String(f.amount),
    }));
  const [rows, set] = useState(initial);
  const list = rows.map((r) => ({
    ...r.food,
    amount: Number(r.grams.replace(",", ".")),
  }));
  const invalid = list.some((f) => !(f.amount > 0 && f.amount <= 10000));
  const [weight, weigh] = useState<string | null>(null);
  const study = studyFood(dish);
  const target = study
    ? distribute([study.basis], weight || String(study.basis))?.[0]
    : undefined;
  const weights = distribute(
    list.map((f) => f.amount),
    weight ?? "",
  );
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
        {!invalid && (
          <Text style={[s.text, { color: color.paper }]}>
            {t.carbs.known === list.length ? display(t.carbs.value) : "—"} g
            carbs · {t.fat.known === list.length ? display(t.fat.value) : "—"} g
            fat
          </Text>
        )}
        {!invalid && (
          <Text style={[s.note, { color: color.paper }]}>
            {(["sodium", "fibre", "sugar", "saturatedFat"] as const)
              .map((k) =>
                t[k].known
                  ? nutrients[k].label +
                    " " +
                    display(t[k].value) +
                    " " +
                    nutrients[k].unit +
                    (t[k].known !== list.length ? " (partial)" : "")
                  : "",
              )
              .filter(Boolean)
              .join(" · ")}
          </Text>
        )}
        <Text style={[s.note, { color: color.paper }]}>
          {!complete ||
          t.energy.known !== list.length ||
          t.protein.known !== list.length
            ? "Partial totals · check missing values"
            : cloud
              ? "Estimated serving · adjust only if needed"
              : "Typical portions · not measured from the photo"}
        </Text>
      </View>
      <Text style={s.number}>
        {invalid
          ? "Check portions"
          : "About " +
            Math.round(list.reduce((sum, f) => sum + f.amount, 0)) +
            " g in total"}
      </Text>
      <View style={s.row}>
        {[
          [rows.length === 1 ? "½ serving" : "Half plate", 0.5],
          [rows.length === 1 ? "One serving" : "Full plate", 1],
          [
            rows.length === 1 ? "2 servings" : "1½ plates",
            rows.length === 1 ? 2 : 1.5,
          ],
        ].map(([title, factor]) => (
          <Action
            key={title}
            title={String(title)}
            kind="light"
            onPress={() =>
              set(
                rows.map((r) => ({
                  ...r,
                  grams: String(
                    Math.round(r.food.amount * Number(factor) * 100) / 100,
                  ),
                })),
              )
            }
          />
        ))}
      </View>
      {weight === null ? (
        <Action title="Weigh meal" kind="light" onPress={() => weigh("")} />
      ) : (
        <>
          <Text style={s.note}>
            Exclude the container and leftovers. This scales all ingredients in
            their current proportions. Their ratios remain estimates.
          </Text>
          <Field title="Net weight (g)" numeric value={weight} change={weigh} />
          {!!weight && !weights && (
            <Text style={s.note}>
              Check each portion and use up to 10,000 g with at most two decimal
              places.
            </Text>
          )}
          <View style={s.row}>
            <Action
              title="Apply weight"
              disabled={!weights}
              onPress={() => {
                if (!weights) return;
                set(
                  rows.map((row, i) => ({
                    ...row,
                    food: { ...row.food, amount: weights[i]! },
                    grams: String(weights[i]!),
                  })),
                );
                weigh(null);
              }}
            />
            <Action title="Cancel" kind="light" onPress={() => weigh(null)} />
          </View>
          {study && (
            <>
              <Text style={s.number}>{study.name}</Text>
              <Text style={s.note}>
                One published portion weighed {study.basis} g. Replace the
                ingredients with a single study estimate. Recipes vary. Fibre,
                sugar and saturated fat are unavailable.
              </Text>
              {!!target && (
                <Text style={s.text}>
                  {target} g ·{" "}
                  {display(
                    scale({ ...study, amount: target }).scaled.energy ?? null,
                  )}{" "}
                  kcal ·{" "}
                  {display(
                    scale({ ...study, amount: target }).scaled.protein ?? null,
                  )}{" "}
                  g protein
                </Text>
              )}
              <Action
                title="Use study estimate"
                kind="light"
                disabled={!target}
                onPress={() => {
                  if (!target) return;
                  set([
                    {
                      food: { ...study, amount: target },
                      detail:
                        "Scaled from Yeo et al. (2021) · See Settings for source. Undo portions restores the ingredients.",
                      grams: String(target),
                    },
                  ]);
                  weigh(null);
                }}
              />
            </>
          )}
        </>
      )}
      {rows.map(({ food, grams, detail }, i) => {
        const scaled =
          !invalid && Object.keys(food.values).length
            ? scale(list[i]!).scaled
            : undefined;
        const label = shortName(food);
        const change = (v: string) =>
          set(rows.map((r, j) => (j === i ? { ...r, grams: v } : r)));
        return (
          <View key={i} style={s.rule}>
            <Text style={s.number}>{label}</Text>
            {scaled && (
              <Text style={s.label}>
                {display(scaled.energy ?? null)} kcal ·{" "}
                {display(scaled.protein ?? null)} g protein
              </Text>
            )}
            {!!detail && <Text style={s.note}>{detail}</Text>}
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
          onPress={() => {
            set(initial());
            weigh(null);
          }}
        />
      </View>
      {!cost.trim() && (
        <Text style={s.note}>
          {displayPrice(estimatePrice([dish, ...list.map((f) => f.name)]))} if
          blank · enter 0 for free
        </Text>
      )}
      {!validPrice && <Text style={s.note}>Use a price like 5.50.</Text>}
      <Action
        title="Confirm meal"
        disabled={!complete || !validPrice || weight !== null}
        onPress={() => apply(list, cost, false, dish)}
      />
      <Action
        title="Edit ingredients & payment"
        kind="light"
        disabled={invalid || weight !== null}
        onPress={() => apply(list, cost, true, dish)}
      />
    </>
  );
}
