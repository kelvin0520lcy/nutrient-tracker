import { useState } from "react";
import { Text, View } from "react-native";
import type { Archive, PendingRestore } from "../../book";
import { Action, Field, styles as s, color } from "../../ui/controls";

export function Files({
  archive,
  done,
  reset,
  lock,
}: {
  archive: Archive;
  done: () => void;
  reset: (completed: boolean) => void;
  lock: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<PendingRestore>();
  const [clearing, setClearing] = useState(false);
  const [word, setWord] = useState("");
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setMessage("");
    setBusy(true);
    lock(true);
    try {
      await action();
    } catch {
      setMessage(
        "Couldn’t complete this action. Check the file format, 5 MB limit, available space and folder access.",
      );
    } finally {
      setBusy(false);
      lock(false);
    }
  }
  if (clearing)
    return (
      <>
        <Text style={s.title}>Erase diary?</Text>
        <Text style={s.text}>
          All local meals, goals, saved recipes and the encryption key will be
          deleted. Export a backup first. Files outside the app will remain.
        </Text>
        <View style={s.row}>
          <Field title="Type ERASE to confirm" value={word} change={setWord} />
        </View>
        <Action
          kind="danger"
          title="Erase this device"
          disabled={busy || word !== "ERASE"}
          onPress={() =>
            run(async () => {
              try {
                await archive.reset();
              } catch {
                reset(false);
                return;
              }
              reset(true);
            })
          }
        />
        <Action
          kind="light"
          title="Keep diary"
          disabled={busy}
          onPress={() => {
            setWord("");
            setClearing(false);
          }}
        />
      </>
    );
  if (pending)
    return (
      <>
        <Text style={s.title}>Restore diary?</Text>
        <Text style={s.text}>
          This replaces all meals, saved orders and goals. Local meal photos
          will be deleted. Export your current diary first if you want to keep
          it.
        </Text>
        <View style={s.card}>
          <Text style={s.heading}>
            {pending.count} {pending.count === 1 ? "meal" : "meals"}
          </Text>
          <Text style={s.text}>
            Saved orders · {pending.orders} / Goal records · {pending.goals}
          </Text>
        </View>
        <Action
          title="Replace diary"
          kind="danger"
          disabled={busy}
          onPress={() =>
            run(async () => {
              pending.apply();
              done();
            })
          }
        />
        <Action
          title="Keep current diary"
          kind="light"
          disabled={busy}
          onPress={() => setPending(undefined)}
        />
        {!!message && (
          <Text accessibilityRole="alert" style={{ color: color.red }}>
            {message}
          </Text>
        )}
      </>
    );
  return (
    <>
      <Text style={s.title}>Your data</Text>
      <Text style={s.text}>
        Exports are unencrypted and contain private information. Choose a folder
        you trust. Anyone with the JSON file can read your diary.
      </Text>
      <Text style={s.note}>
        Photos stay on this device and are excluded from exports. JSON includes
        your diary, private foods, saved versions and goals. CSV contains daily
        totals and coverage only.
      </Text>
      {(["json", "csv"] as const).map((format) => (
        <Action
          key={format}
          title={
            format === "json" ? "Export JSON backup" : "Export CSV summary"
          }
          disabled={busy}
          onPress={() =>
            run(async () => {
              if (await archive.exportFile(format))
                setMessage(
                  "Saved and verified the " + format.toUpperCase() + " file.",
                );
            })
          }
        />
      ))}
      <Action
        title="Restore from JSON"
        disabled={busy}
        kind="light"
        onPress={() =>
          run(async () => {
            const next = await archive.pick();
            if (next) setPending(next);
          })
        }
      />
      <Text accessibilityLiveRegion="polite" style={s.note}>
        {busy ? "Working…" : message}
      </Text>
      <Action
        title="Reset local data"
        disabled={busy}
        kind="danger"
        onPress={() => setClearing(true)}
      />
    </>
  );
}
