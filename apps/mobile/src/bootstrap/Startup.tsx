import { useState, useEffect } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { randomUUID } from "expo-crypto";
import { openDiary } from "../platform/native";
import { DiaryScreen } from "../features/diary";
import { Action, styles } from "../ui/controls";

let opening: ReturnType<typeof openDiary> | undefined;
function connect() {
  return (opening ??= openDiary().catch((error) => {
    opening = undefined;
    throw error;
  }));
}
export function Startup() {
  const [retry, setRetry] = useState(0);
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
  if (diary) return <DiaryScreen diary={diary} uuid={randomUUID} />;
  return (
    <View style={[styles.page, styles.body, { justifyContent: "center" }]}>
      {failed ? (
        <>
          <Text style={styles.title}>Diary locked</Text>
          <Text style={styles.text}>
            We couldn’t open the encrypted diary. Unlock your device and retry.
            Use a native Daily Plate build with SQLCipher. Keep the app
            installed to preserve your data.
          </Text>
          <Action
            title="Retry"
            onPress={() => {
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
