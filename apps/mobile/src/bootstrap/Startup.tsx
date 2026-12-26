import { BrandMark } from "../ui/Navigation";
import Constants from "expo-constants";
import { useState, useEffect } from "react";
import { ActivityIndicator, Text, View, Platform } from "react-native";
import { randomUUID } from "expo-crypto";
import { useFonts } from "expo-font";
import { Fraunces_800ExtraBold } from "@expo-google-fonts/fraunces/800ExtraBold";
import { BarlowCondensed_700Bold } from "@expo-google-fonts/barlow-condensed/700Bold";
import { scanClient } from "../platform/scanClient";
import { recognise } from "../platform/vision";
import { pickPlate, thumbnail, discardPhotos } from "../platform/photo";
import { NativeCamera } from "../platform/NativeCamera";
import { openDiary, scanVault } from "../platform/native";
import { DiaryScreen } from "../features/diary";
import { Action, styles } from "../ui/controls";

const login = scanClient(
  process.env.EXPO_PUBLIC_PLATE_TEST_KEY,
  randomUUID,
  fetch,
  scanVault,
);
let opening: ReturnType<typeof openDiary> | undefined;
function connect() {
  if (!opening) {
    try {
      discardPhotos();
    } catch {
      /* cache cleanup must not block offline access */
    }
  }
  return (opening ??= openDiary().catch((error) => {
    opening = undefined;
    throw error;
  }));
}
export function Startup() {
  const [loaded, fontError] = useFonts({
    Fraunces: Fraunces_800ExtraBold,
    Condensed: BarlowCondensed_700Bold,
  });
  const [retry, setRetry] = useState(0);
  const [resetFailed, markResetFailed] = useState(false);
  const [failed, setFailed] = useState(false);
  const [diary, setDiary] = useState<Awaited<ReturnType<typeof openDiary>>>();
  useEffect(() => {
    let active = true;
    connect().then(
      (value) => {
        if (active) setDiary(value);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [retry]);
  if (diary && (loaded || fontError))
    return (
      <DiaryScreen
        version={
          (Constants.nativeAppVersion ??
            Constants.expoConfig?.version ??
            "dev") +
          " · Build " +
          (Constants.nativeBuildVersion ??
            (Platform.OS === "android"
              ? Constants.expoConfig?.android?.versionCode
              : Constants.expoConfig?.ios?.buildNumber) ??
            "local")
        }
        login={login}
        vision={{ classify: recognise, pick: pickPlate, thumbnail }}
        camera={NativeCamera}
        diary={diary.diary}
        book={diary}
        uuid={randomUUID}
        onReset={(completed) => {
          try {
            login?.signOut?.();
          } catch {
            completed = false;
          }
          markResetFailed(!completed);
          setFailed(!completed);
          opening = undefined;
          setDiary(undefined);
          if (completed) setRetry((n) => n + 1);
        }}
      />
    );
  return (
    <View style={[styles.page, styles.body, { justifyContent: "center" }]}>
      <View style={{ alignSelf: "center" }}>
        <BrandMark size={80} />
      </View>
      {failed ? (
        <>
          <Text style={styles.title}>
            {resetFailed ? "Reset incomplete" : "Diary locked"}
          </Text>
          {resetFailed && (
            <Text accessibilityRole="alert" style={styles.text}>
              Deletion could not be verified. Retry to reopen the diary and
              check what remains before using the app.
            </Text>
          )}
          <Text style={styles.text}>
            Unlock your device and retry. Use a native Daily Plate build with
            SQLCipher. Keep the app installed to preserve your data.
          </Text>
          <Action
            title="Retry"
            onPress={() => {
              markResetFailed(false);
              setFailed(false);
              setRetry(retry + 1);
            }}
          />
        </>
      ) : (
        <ActivityIndicator />
      )}
    </View>
  );
}
