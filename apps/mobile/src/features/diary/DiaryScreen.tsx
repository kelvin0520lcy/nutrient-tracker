import { MealPhoto } from "../../ui/MealPhoto";
import { shortName } from "../catalogue/model";
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  AppState,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Action, styles as s, color } from "../../ui/controls";
import { localDay, StaleMeal, type Meal, type Diary } from "./model";
import { startDraft, review, type Draft } from "./draft";
import {
  MealCamera,
  type Vision,
  Capture,
  type Login,
  type Camera,
} from "../capture";
import { Editor } from "./Editor";
import { type Order, servings, scale } from "@diary/core";
import type { Book } from "../../book";
import { Navigation, Masthead, type Tab } from "../../ui/Navigation";
import { Saved, SaveOrder } from "../saved";
import { GoalEditor } from "../goals";
import { WeekView } from "../insights";
import { Files } from "../backup";
import { DayView, Details, Summary, Bill } from "./Summary";

type Screen =
  | { kind: "camera"; draft: Draft }
  | { kind: "list" }
  | { kind: "Saved" | "Week" | "More" | "goals" | "backup" }
  | { kind: "saveOrder"; order: Order; replace: boolean }
  | { kind: "details" | "delete"; meal: Meal; operation: string }
  | { kind: "form"; draft: Draft }
  | { kind: "preview"; draft: Draft; result: ReturnType<typeof review> };

function read(diary: Diary, day: string) {
  try {
    return diary.list(day);
  } catch {
    return null;
  }
}

export function DiaryScreen({
  diary,
  uuid,
  book,
  login,
  vision,
  camera,
  version,
  onReset,
}: {
  diary: Diary;
  uuid: () => string;
  book: Book;
  login?: Login;
  vision?: Vision;
  camera?: Camera;
  version: string;
  onReset: (completed: boolean) => void;
}) {
  const [today, setToday] = useState(() => localDay(new Date()));
  const [day, setDay] = useState(today);
  const [meals, setMeals] = useState(() => read(diary, day));
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const reveal = useCallback(() => {
    requestAnimationFrame(() =>
      scroll.current?.scrollTo({ y: 0, animated: false }),
    );
  }, []);
  const [logout, setLogout] = useState("");
  const [page, setPage] = useState<Screen>({ kind: "list" });
  const personal = useMemo(
    () =>
      page.kind === "form"
        ? book.library
            .list(false)
            .flatMap((o) => o.foods)
            .filter((f) => !f.batch)
        : [],
    [book.library, page.kind],
  );
  const [busy, lock] = useState(false);
  const [origin, setOrigin] = useState<Order>();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<Error>();
  const navigate = (next: Screen) => {
    setError(undefined);
    setPage(next);
  };
  function show(date: string) {
    setOrigin(undefined);
    setCreating(false);
    setDay(date);
    setMeals(read(diary, date));
    navigate({ kind: "list" });
  }
  function back() {
    if (busy) return;
    if (page.kind === "preview") navigate({ kind: "form", draft: page.draft });
    else if (page.kind === "delete") navigate({ ...page, kind: "details" });
    else show(day);
  }
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (page.kind === "list") return false;
      back();
      return true;
    });
    return () => listener.remove();
  });
  useEffect(() => {
    const refresh = () => {
      const now = localDay(new Date());
      if (now !== today) {
        setToday(now);
        if (day === today && page.kind === "list") {
          setDay(now);
          setMeals(read(diary, now));
        }
      }
    };
    const timer = setInterval(refresh, 30000);
    const listener = AppState.addEventListener("change", refresh);
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, [today, day, diary, page.kind]);

  function submit() {
    try {
      if (page.kind === "form") {
        const result = review(page.draft, today);
        navigate({ kind: "preview", draft: page.draft, result });
      } else if (page.kind === "preview") {
        diary.save(page.result.command);
        show(page.draft.day);
      } else if (page.kind === "delete") {
        diary.remove(page.operation, page.meal.id, page.meal.revision);
        show(day);
      }
    } catch (e) {
      if (e instanceof StaleMeal) setError(e);
      else if (page.kind === "form" && e instanceof Error) setError(e);
      else
        setError(
          new Error(
            "Couldn’t save changes. Check available storage and retry.",
          ),
        );
    }
  }
  const form = (draft: Draft) => navigate({ kind: "form", draft });
  const tab: Tab | undefined =
    page.kind === "list"
      ? "Diary"
      : page.kind === "Saved" || page.kind === "Week" || page.kind === "More"
        ? page.kind
        : undefined;
  function select(next: Tab) {
    setOrigin(undefined);
    setCreating(false);
    if (next === "Diary") show(today);
    else if (next === "Add")
      navigate({ kind: "camera", draft: startDraft(day, uuid) });
    else navigate({ kind: next });
  }
  function repeat(o: Order) {
    setOrigin(o);
    setCreating(false);
    const draft = startDraft(
      day,
      uuid,
      {
        ...o,
        caption: o.photo ? o.title : undefined,
        id: o.id,
        revision: 0,
        day,
        createdAt: "",
        zone: "",
        items: servings(o).map(scale),
      },
      true,
    );
    navigate({ kind: "preview", draft, result: review(draft, today) });
  }
  function saveOrder(meal: Meal, replace = false) {
    const old = replace ? origin : undefined;
    const { items, stall, purchase } = meal;
    const recipe = old?.yieldGrams !== undefined;
    const foods = items.map(({ scaled, ...food }) => food);
    const order: Order = {
      id: old?.id ?? uuid(),
      version: (old?.version ?? 0) + 1,
      photo: meal.photo,
      title:
        old?.title ??
        meal.caption ??
        items.map(shortName).join(" + ").slice(0, 100),
      stall,
      purchase,
      foods: recipe && !creating ? old.foods : foods,
      yieldGrams: old?.yieldGrams,
      portion: recipe ? (creating ? old.portion : items[0]!.amount) : undefined,
    };
    navigate({ kind: "saveOrder", order, replace });
  }
  function savePreview() {
    if (page.kind === "preview")
      saveOrder(
        { ...page.result.command, items: page.result.items },
        creating && !!origin,
      );
  }
  return (
    <KeyboardAvoidingView
      style={s.page}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        ref={scroll}
        key={page.kind + day}
        contentContainerStyle={s.body}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {tab ? (
          <Masthead />
        ) : (
          <View style={[s.row, { justifyContent: "space-between" }]}>
            <Text style={s.kicker}>Daily Plate</Text>
            <Action
              disabled={busy}
              title={page.kind === "details" ? "Back" : "Cancel"}
              kind="light"
              onPress={() => show(day)}
            />
          </View>
        )}
        {page.kind === "camera" && (
          <>
            <MealCamera
              reveal={reveal}
              camera={camera}
              vision={vision}
              login={login}
              orders={book.library.list(false)}
              manual={(photo) => form({ ...page.draft, photo })}
              apply={(foods, cost, edit, dish, photo) => {
                const draft = {
                  ...page.draft,
                  cost,
                  photo,
                  dish,
                  inputs: foods.map((food) => ({
                    ...food,
                    amount: String(food.amount),
                    basis: String(food.basis),
                    values: Object.fromEntries(
                      Object.entries(food.values).map(([k, v]) => [
                        k,
                        String(v),
                      ]),
                    ),
                  })),
                };
                if (edit) return form(draft);
                try {
                  diary.save(review(draft, today).command);
                  show(draft.day);
                } catch {
                  setError(
                    Error(
                      "Couldn’t save this meal. Check the portions and retry.",
                    ),
                  );
                }
              }}
            />
            {error && (
              <Text accessibilityRole="alert" style={s.text}>
                {error.message}
              </Text>
            )}
          </>
        )}
        {page.kind === "Saved" && (
          <Saved
            recent={diary.recentPhotos?.() ?? []}
            reuse={(meal) => {
              setOrigin(undefined);
              setCreating(false);
              const draft = startDraft(day, uuid, meal, true);
              navigate({
                kind: "preview",
                draft,
                result: review(draft, today),
              });
            }}
            library={book.library}
            edit={(order) => {
              setOrigin(order);
              setCreating(true);
              form(
                startDraft(
                  day,
                  uuid,
                  {
                    ...order,
                    revision: 0,
                    day,
                    createdAt: "",
                    zone: "",
                    items: order.foods.map(scale),
                  },
                  true,
                ),
              );
            }}
            repeat={repeat}
            create={() => {
              setCreating(true);
              form(startDraft(day, uuid));
            }}
          />
        )}
        {page.kind === "Week" && (
          <WeekView diary={diary} date={day} today={today} open={show} />
        )}
        {page.kind === "More" && (
          <>
            <Text style={s.title}>Settings</Text>
            <Text style={s.note}>Version {version}</Text>
            <Action
              title="Daily goals"
              onPress={() => navigate({ kind: "goals" })}
            />
            <Action
              title="Backup & restore"
              kind="light"
              onPress={() => navigate({ kind: "backup" })}
            />
            {login?.resume?.() && (
              <Action
                kind="light"
                title="Sign out on this device"
                onPress={() => {
                  try {
                    login.signOut?.();
                    setLogout("Signed out. Meal photos stay offline.");
                  } catch {
                    setLogout(
                      "Could not clear sign-in. Unlock the device and retry.",
                    );
                  }
                }}
              />
            )}
            {logout && (logout.startsWith("Could") || !login?.resume?.()) && (
              <Text style={s.note}>{logout}</Text>
            )}
            <Text style={s.heading}>About Daily Plate</Text>
            <Text style={s.note}>
              This diary stays on your device. Export a private backup before
              reinstalling or changing phones.
            </Text>
            <Text style={s.note}>
              Food data from USDA FoodData Central, SR Legacy 2018 · CC0. Check
              the preparation and portion before confirming.
            </Text>
            <Text style={s.note}>
              SG study estimates adapted from Yeo et al. (2021),
              doi.org/10.3390/foods10071659. Scaled to edible grams and
              converted to kcal. CC BY 4.0 ·
              creativecommons.org/licenses/by/4.0/
            </Text>
          </>
        )}
        {page.kind === "goals" && (
          <GoalEditor
            initial={day}
            targets={book.goals}
            done={() => show(day)}
          />
        )}
        {page.kind === "backup" && (
          <Files
            archive={book.archive}
            lock={lock}
            reset={onReset}
            done={() => show(today)}
          />
        )}
        {page.kind === "saveOrder" && (
          <SaveOrder
            base={page.order}
            replace={page.replace}
            save={(o) => {
              book.library.save(o);
              select("Saved");
            }}
          />
        )}
        {page.kind === "list" &&
          (meals ? (
            <DayView
              day={day}
              today={today}
              meals={meals}
              goals={book.goals.effective(day)}
              orders={book.library.list()}
              repeat={repeat}
              manual={() => form(startDraft(day, uuid))}
              editGoals={() => navigate({ kind: "goals" })}
              select={show}
              open={(meal) =>
                navigate({ kind: "details", meal, operation: uuid() })
              }
            />
          ) : (
            <>
              <Text accessibilityRole="alert" style={s.text}>
                Unable to read meals.
              </Text>
              <Action title="Reload diary" onPress={() => show(day)} />
            </>
          ))}
        {page.kind === "form" && (
          <>
            <Text style={s.title}>
              {creating
                ? origin
                  ? "Edit favourite"
                  : "New favourite"
                : page.draft.revision
                  ? "Edit meal"
                  : "New meal"}
            </Text>
            {!page.draft.inputs[0]?.batch && (
              <Capture
                login={login}
                camera={camera}
                personal={personal}
                add={(foods) => {
                  const inputs = page.draft.inputs.filter(
                    (i) =>
                      i.name ||
                      i.barcode ||
                      i.amount ||
                      i.basis !== "100" ||
                      Object.keys(i.values).length,
                  );
                  form({
                    ...page.draft,
                    inputs: [
                      ...inputs,
                      ...foods.map((food) => ({
                        name: food.name,
                        barcode: food.barcode,
                        basis: String(food.basis),
                        amount: food.amount ? String(food.amount) : "",
                        source: food.source,
                        values: Object.fromEntries(
                          Object.entries(food.values).map(([k, v]) => [
                            k,
                            String(v),
                          ]),
                        ),
                      })),
                    ],
                  });
                }}
              />
            )}
            <Editor
              personal={personal}
              draft={page.draft}
              change={form}
              today={today}
            />
          </>
        )}
        {page.kind === "preview" && (
          <>
            <Text style={s.title}>Review meal</Text>
            <Text style={s.note}>{page.draft.day} · Not saved yet</Text>
            <Summary items={page.result.items} />
            <Bill {...page.result.command} />
            <MealPhoto photo={page.draft.photo} size={116} />
            <Details items={page.result.items} />
            <Action title="Back to edit" kind="light" onPress={back} />
            {!creating && (
              <Action
                title="Save as favourite"
                kind="light"
                onPress={savePreview}
              />
            )}
            {origin && !creating && (
              <Action
                title="Update saved meal"
                kind="light"
                onPress={() =>
                  saveOrder(
                    { ...page.result.command, items: page.result.items },
                    true,
                  )
                }
              />
            )}
          </>
        )}
        {page.kind === "details" && (
          <>
            <Text style={s.title}>Meal details</Text>
            <Text style={s.note}>{page.meal.day}</Text>
            <Summary items={page.meal.items} />
            <Bill {...page.meal} />
            <MealPhoto photo={page.meal.photo} size={160} />
            <Details items={page.meal.items} />
            <Action
              title="Save as favourite"
              kind="light"
              onPress={() => saveOrder(page.meal)}
            />
            <Action
              title="Edit"
              onPress={() => form(startDraft(day, uuid, page.meal))}
            />
            <Action
              title="Copy"
              kind="light"
              onPress={() => form(startDraft(today, uuid, page.meal, true))}
            />
            <Action
              title="Delete"
              kind="danger"
              onPress={() => navigate({ ...page, kind: "delete" })}
            />
          </>
        )}
        {page.kind === "delete" && (
          <>
            <Text style={s.title}>Delete meal?</Text>
            <Text style={s.text}>
              This will permanently remove the entry for {day}.
            </Text>
            <Details items={page.meal.items} />
            <Action title="Keep meal" kind="light" onPress={back} />
          </>
        )}
      </ScrollView>
      {tab ? (
        <Navigation active={tab} select={select} />
      ) : (
        (page.kind === "preview" ||
          page.kind === "form" ||
          page.kind === "delete") && (
          <View style={[s.body, { gap: 8, paddingVertical: 10 }]}>
            {error && (
              <Text
                accessibilityRole="alert"
                style={[s.text, { color: color.red }]}
              >
                {error.message}
              </Text>
            )}
            {error instanceof StaleMeal ? (
              <Action title="Reload diary" onPress={() => show(day)} />
            ) : (
              <Action
                title={
                  page.kind === "form"
                    ? "Review meal"
                    : page.kind === "preview"
                      ? creating
                        ? "Name saved meal"
                        : "Confirm meal"
                      : "Delete meal"
                }
                kind={page.kind === "delete" ? "danger" : "primary"}
                onPress={
                  page.kind === "preview" && creating ? savePreview : submit
                }
              />
            )}
          </View>
        )
      )}
    </KeyboardAvoidingView>
  );
}
