import { useState, useRef, useEffect } from "react";
import { AppState, Text } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { capture } from "./photo";
import type { Camera } from "../features/capture";
import { Action, styles as s, color } from "../ui/controls";
export const NativeCamera: Camera = ({ read, photo }) => {
  const [permission, request] = useCameraPermissions();
  const [failed, fail] = useState(false);
  const [active, setActive] = useState(AppState.currentState === "active");
  const ref = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [tight, crop] = useState(false);
  const [busy, lock] = useState(false);
  async function take() {
    if (!ref.current || !photo || used.current) return;
    used.current = true;
    lock(true);
    try {
      photo(await capture(ref.current, tight));
    } catch {
      fail(true);
    }
  }
  const used = useRef(false);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") setReady(false);
      setActive(state === "active");
    });
    return () => sub.remove();
  }, []);
  if (failed || (!permission?.granted && permission?.canAskAgain === false))
    return (
      <Text style={[s.text, { color: color.paper }]}>
        Camera unavailable. Check permissions in Settings or enter food
        manually.
      </Text>
    );
  if (!permission?.granted)
    return (
      <Action
        kind="light"
        title="Allow camera"
        onPress={() => void request().catch(() => fail(true))}
      />
    );
  if (!active) return null;
  return (
    <>
      <CameraView
        ref={ref}
        onCameraReady={() => setReady(true)}
        style={{ height: 270, width: "100%" }}
        facing="back"
        onMountError={() => fail(true)}
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "itf14"],
        }}
        onBarcodeScanned={
          photo
            ? undefined
            : ({ data }) => {
                if (!used.current) {
                  used.current = true;
                  read?.(data);
                }
              }
        }
      />
      {photo && (
        <>
          <Text style={[s.text, { color: color.paper }]}>
            Centre the food. Preview the square crop before sending.
          </Text>
          <Action
            kind="light"
            disabled={busy}
            title={tight ? "Crop · centre 72%" : "Crop · full square"}
            onPress={() => crop(!tight)}
          />
          <Action
            title={
              !ready ? "Starting camera…" : busy ? "Preparing…" : "Take photo"
            }
            disabled={!ready || busy}
            onPress={take}
          />
        </>
      )}
    </>
  );
};
