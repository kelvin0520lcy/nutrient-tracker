import { useState, useEffect } from "react";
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
import { Editor } from "./Editor";
import { DayView, Details, Summary } from "./Summary";

type Screen =
  | { kind: "list" }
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
}: {
  diary: Diary;
  uuid: () => string;
}) {
  const [today, setToday] = useState(() => localDay(new Date()));
  const [day, setDay] = useState(today);
  const [meals, setMeals] = useState(() => read(diary, day));
  const [page, setPage] = useState<Screen>({ kind: "list" });
  const [error, setError] = useState<Error>();
  const navigate = (next: Screen) => {
    setError(undefined);
    setPage(next);
  };
  function show(date: string) {
    setDay(date);
    setMeals(read(diary, date));
    navigate({ kind: "list" });
  }
  function back() {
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
  return (
    <KeyboardAvoidingView
      style={s.page}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        key={page.kind + day}
        contentContainerStyle={s.body}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={[s.row, { justifyContent: "space-between" }]}>
          <View style={s.row}>
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                borderWidth: 5,
                borderColor: color.green,
                backgroundColor: color.orange,
              }}
            />
            <Text style={[s.heading, { letterSpacing: -0.6 }]}>
              Daily Plate
            </Text>
          </View>
          {page.kind === "list" ? (
            <Text style={s.note}>On this device</Text>
          ) : (
            <Action
              title={page.kind === "details" ? "Back" : "Cancel"}
              kind="light"
              onPress={() => show(day)}
            />
          )}
        </View>
        {page.kind === "list" &&
          (meals ? (
            <DayView
              day={day}
              today={today}
              meals={meals}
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
              {page.draft.revision ? "Edit meal" : "New meal"}
            </Text>
            <Editor draft={page.draft} change={form} today={today} />
          </>
        )}
        {page.kind === "preview" && (
          <>
            <Text style={s.title}>Review meal</Text>
            <Text style={s.note}>{page.draft.day} · Not saved yet</Text>
            <Summary items={page.result.items} />
            <Details items={page.result.items} />
            <Action title="Back to edit" kind="light" onPress={back} />
          </>
        )}
        {page.kind === "details" && (
          <>
            <Text style={s.title}>Meal details</Text>
            <Text style={s.note}>{page.meal.day}</Text>
            <Summary items={page.meal.items} />
            <Details items={page.meal.items} />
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
      {page.kind !== "details" && (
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
          ) : page.kind === "list" ? (
            meals && (
              <Action
                title="Add meal"
                onPress={() => form(startDraft(day, uuid))}
              />
            )
          ) : (
            <Action
              title={
                page.kind === "form"
                  ? "Review meal"
                  : page.kind === "preview"
                    ? "Confirm meal"
                    : "Delete meal"
              }
              kind={page.kind === "delete" ? "danger" : "primary"}
              onPress={submit}
            />
          )}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
