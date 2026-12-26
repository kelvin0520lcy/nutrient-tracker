import { useState } from "react";
import { View, Text, Modal, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { barcodePattern, type Food } from "@diary/core";
import { Action, styles as s, Field, color } from "../../ui/controls";

import { PhotoScan } from "./PhotoScan";
import type { Mode } from "@diary/contracts";
import type { Camera, Login } from "./model";
export type { Camera, Login } from "./model";
function canonical(code: string) {
  return code.length === 12 ? "0" + code : code;
}
export function Capture({
  login,
  camera: Lens,
  personal,
  add,
}: {
  login?: Login;
  camera?: Camera;
  personal: Food[];
  add: (foods: Food[]) => void;
}) {
  const [photo, select] = useState<{ mode: Mode; sample: boolean }>();
  const [open, show] = useState(false);
  const [code, setCode] = useState("");
  const [camera, shoot] = useState(false);
  function close() {
    select(undefined);
    show(false);
    shoot(false);
    setCode("");
  }
  function chooseFood(food: Food) {
    add([food]);
    close();
  }
  const valid = barcodePattern.test(code);
  const matches = valid
    ? personal.filter(
        (f) => f.barcode && canonical(f.barcode) === canonical(code),
      )
    : [];
  return (
    <>
      <Action title="Scan food" onPress={() => show(true)} />
      {open && (
        <Modal onRequestClose={close} animationType="slide">
          <SafeAreaView style={s.page}>
            <ScrollView
              key={photo?.mode ?? "codes"}
              contentContainerStyle={s.body}
              keyboardShouldPersistTaps="handled"
            >
              <View style={[s.row, { justifyContent: "space-between" }]}>
                <Text style={s.kicker}>Daily Plate / Counter</Text>
                <Action kind="light" title="Close" onPress={close} />
              </View>
              {photo ? (
                <PhotoScan
                  {...photo}
                  login={login}
                  lens={Lens}
                  personal={personal}
                  accept={(foods) => {
                    add(
                      foods.map((food) =>
                        photo.mode === "label" && valid
                          ? { ...food, barcode: code }
                          : food,
                      ),
                    );
                    close();
                  }}
                />
              ) : (
                <>
                  <Text style={s.title}>Scan food</Text>
                  <View
                    style={{
                      backgroundColor: color.ink,
                      padding: 16,
                      gap: 12,
                      borderRadius: 6,
                    }}
                  >
                    <Text style={[s.heading, { color: color.paper }]}>
                      01 / Packaged food
                    </Text>
                    {camera && Lens ? (
                      <Lens
                        read={(value) => {
                          setCode(value);
                          shoot(false);
                        }}
                      />
                    ) : (
                      <Action
                        title="Scan barcode"
                        kind="light"
                        disabled={!Lens}
                        onPress={() => shoot(true)}
                      />
                    )}
                  </View>
                  <View style={s.row}>
                    <Field
                      title="Barcode"
                      placeholder="Or type the digits"
                      value={code}
                      change={(v) => {
                        shoot(false);
                        setCode(v.trim());
                      }}
                    />
                  </View>
                  <Text style={s.note}>
                    Search your favourites on this device. Save a new label as a
                    favourite to recognise it next time.
                  </Text>
                  {!!code && !valid && (
                    <Text style={s.note}>Use 8, 12, 13 or 14 digits.</Text>
                  )}
                  {matches.map((food, i) => (
                    <View style={s.card} key={i}>
                      <Text style={s.heading}>{food.name}</Text>
                      <Text style={s.text}>
                        {food.amount} g portion · {food.values.energy ?? "—"}{" "}
                        kcal per {food.basis} g
                      </Text>
                      <Action
                        title={"Use " + food.name}
                        onPress={() => chooseFood(food)}
                      />
                    </View>
                  ))}
                  {valid && !matches.length && (
                    <>
                      <Text style={s.heading}>No saved label yet</Text>
                      <Action
                        title="Enter label"
                        onPress={() =>
                          chooseFood({
                            barcode: code,
                            name: "",
                            basis: 100,
                            amount: 0,
                            values: {},
                          })
                        }
                      />
                    </>
                  )}
                  {!camera && (
                    <>
                      <View
                        style={[
                          s.card,
                          { borderTopWidth: 4, borderTopColor: color.red },
                        ]}
                      >
                        <Text style={s.heading}>02 / Photo counter</Text>
                        <Text style={s.note}>
                          Choose a plate or a nutrition label. You control what
                          leaves your phone.
                        </Text>
                        <View style={s.row}>
                          {(["plate", "label"] as const).map((mode) => (
                            <Action
                              key={mode}
                              title={"Photo of " + mode}
                              disabled={!Lens}
                              onPress={() => select({ mode, sample: false })}
                            />
                          ))}
                        </View>
                        <Text style={s.kicker}>Practice · offline</Text>
                        {(["plate", "label"] as const).map((mode) => (
                          <Action
                            key={mode}
                            kind="light"
                            title={"Try sample " + mode}
                            onPress={() => select({ mode, sample: true })}
                          />
                        ))}
                      </View>
                    </>
                  )}
                </>
              )}
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
    </>
  );
}
