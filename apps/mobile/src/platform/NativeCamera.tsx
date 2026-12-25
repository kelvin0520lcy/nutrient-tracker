import { useState, useRef, useEffect } from "react";
import { AppState, Text } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import type { Camera } from "../features/capture";
import { Action, styles as s, color } from "../ui/controls";
export const NativeCamera: Camera = ({ read }) => {
  const [permission, request] = useCameraPermissions();
  const [failed, fail] = useState(false);
  const [active, setActive] = useState(AppState.currentState === "active");
  const used = useRef(false);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) =>
      setActive(state === "active"),
    );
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
    <CameraView
      style={{ height: 270, width: "100%" }}
      facing="back"
      onMountError={() => fail(true)}
      barcodeScannerSettings={{
        barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "itf14"],
      }}
      onBarcodeScanned={({ data }) => {
        if (!used.current) {
          used.current = true;
          read(data);
        }
      }}
    />
  );
};
