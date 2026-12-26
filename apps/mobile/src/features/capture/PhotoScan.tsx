import { useEffect, useState, useRef } from "react";
import { Text, View, Image, AppState } from "react-native";
import { example, type Mode, type Result } from "@diary/contracts";
import type { Food } from "@diary/core";
import { Action, styles as s, color } from "../../ui/controls";
import type { Camera } from "./model";
import { timedScan, type Scanner } from "./model";
import { SignIn } from "./SignIn";
import { Transcribe } from "./Transcribe";
import type { Login } from "./model";
import { Correction } from "./Correction";

export function PhotoScan({
  mode,
  lens: Lens,
  personal,
  accept,
  login,
  sample,
}: {
  mode: Mode;
  lens?: Camera;
  personal: Food[];
  accept: (foods: Food[]) => void;
  login?: Login;
  sample: boolean;
}) {
  const [scan, setScan] = useState<Scanner | undefined>(() =>
    login?.resume?.(),
  );
  const [image, setImage] = useState("");
  const [result, setResult] = useState<Result | undefined>(() =>
    sample ? example(mode) : undefined,
  );
  const [busy, lock] = useState(false);
  const [failed, fail] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    const cancel = () => {
      active.current?.abort();
      active.current = null;
    };
    const listener = AppState.addEventListener("change", (state) => {
      if (state !== "active") {
        cancel();
        lock(false);
      }
    });
    return () => {
      cancel();
      listener.remove();
    };
  }, []);
  async function send() {
    if (!scan || active.current || AppState.currentState !== "active") return;
    const controller = new AbortController();
    active.current = controller;
    lock(true);
    fail(false);
    try {
      const value = await timedScan(scan, mode, image, controller);
      if (active.current === controller && !controller.signal.aborted)
        setResult(value);
    } catch {
      if (active.current === controller) fail(true);
    } finally {
      if (active.current === controller) {
        active.current = null;
        lock(false);
      }
    }
  }
  return (
    <>
      <Text style={s.title}>{mode === "plate" ? "Plate" : "Label"}</Text>
      {sample && <Text style={s.kicker}>Sample only · no photo analysed</Text>}
      {result ? (
        <>
          {mode === "label" && !!image && (
            <Image
              accessibilityLabel="Scanned label"
              resizeMode="contain"
              style={{ width: "100%", aspectRatio: 1 }}
              source={{ uri: "data:image/jpeg;base64," + image }}
            />
          )}
          <Correction personal={personal} result={result} accept={accept} />
        </>
      ) : image ? (
        <>
          <Image
            accessibilityLabel="Photo to send"
            style={{ width: "100%", aspectRatio: 1 }}
            source={{ uri: "data:image/jpeg;base64," + image }}
          />
          {login && (
            <Text style={s.note}>
              Only this crop will be sent to Supabase and OpenAI. Remove faces
              and personal details. OpenAI may retain content for abuse
              monitoring for up to 30 days.
            </Text>
          )}
          {failed && (
            <Text accessibilityRole="alert" style={s.text}>
              No result. Check access or enter the food manually.
            </Text>
          )}
          {busy ? (
            <Action
              title="Cancel scan"
              onPress={() => {
                active.current?.abort();
                active.current = null;
                lock(false);
              }}
            />
          ) : (
            <>
              {login && !scan ? (
                <SignIn login={login} done={(fn) => setScan(() => fn)} />
              ) : scan ? (
                <Action title="Send crop for analysis" onPress={send} />
              ) : (
                <Text style={s.note}>
                  Offline preview · Your photo stays on this device.
                </Text>
              )}
              <Action
                kind="light"
                title="Retake"
                onPress={() => {
                  setScan(() => login?.resume?.());
                  setImage("");
                  fail(false);
                }}
              />
              <Transcribe accept={accept} />
            </>
          )}
        </>
      ) : Lens ? (
        <View style={{ backgroundColor: color.ink, padding: 12, gap: 12 }}>
          <Lens photo={setImage} />
        </View>
      ) : null}
    </>
  );
}
