import logo from "../../assets/daily-plate.png";
import { Image, Pressable, Text, View } from "react-native";
import { styles as s, color } from "./controls";
import { Icon } from "./art";
export type Tab = "Diary" | "Saved" | "Add" | "Week" | "More";
export function Navigation({
  active,
  select,
}: {
  active: Tab;
  select: (tab: Tab) => void;
}) {
  return (
    <View
      style={{
        borderTopWidth: 1,
        borderTopColor: color.ink,
        flexDirection: "row",
        backgroundColor: color.paper,
        paddingVertical: 6,
      }}
    >
      {(["Diary", "Saved", "Add", "Week", "More"] as const).map((tab) => {
        const add = tab === "Add",
          tint = active === tab ? color.green : color.muted;
        return (
          <Pressable
            key={tab}
            accessibilityRole="button"
            accessibilityState={{ selected: active === tab }}
            accessibilityLabel={add ? "Photograph meal" : tab}
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              gap: 2,
              minHeight: 56,
            }}
            onPress={() => select(tab)}
          >
            {add ? (
              <View
                style={{
                  backgroundColor: color.red,
                  width: 54,
                  height: 54,
                  borderRadius: 27,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name={tab} tint="white" size={30} />
              </View>
            ) : (
              <>
                <Icon name={tab} tint={tint} />
                <Text
                  style={{
                    color: tint,
                    fontSize: 13,
                    fontWeight: active === tab ? "800" : "500",
                  }}
                >
                  {
                    {
                      Diary: "Home",
                      Saved: "Meals",
                      Week: "Progress",
                      More: "Settings",
                    }[tab]
                  }
                </Text>
              </>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
export function Arrows({
  name,
  previous,
  next,
}: {
  name: string;
  previous: () => void;
  next?: () => void;
}) {
  return (
    <View style={{ flexDirection: "row" }}>
      {(["Back", "Next"] as const).map((dir, i) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={(i ? "Next " : "Previous ") + name}
          accessibilityState={{ disabled: !!i && !next }}
          disabled={!!i && !next}
          key={dir}
          onPress={i ? next : previous}
          style={{
            width: 44,
            height: 44,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: color.line,
            marginLeft: -1,
          }}
        >
          <Icon name={dir} tint={i && !next ? color.line : color.ink} />
        </Pressable>
      ))}
    </View>
  );
}
export function Masthead() {
  return (
    <View
      style={[
        s.row,
        {
          justifyContent: "space-between",
          borderBottomColor: color.ink,
          borderBottomWidth: 1,
          paddingBottom: 10,
        },
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
        <BrandMark />
        <Text
          style={{
            fontFamily: "Fraunces",
            letterSpacing: -1.5,
            fontSize: 28,
            color: color.green,
          }}
        >
          Daily Plate<Text style={{ color: color.red }}>.</Text>
        </Text>
      </View>
      <Text style={[s.kicker, { color: color.red, fontSize: 14 }]}>
        Food diary
      </Text>
    </View>
  );
}

export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <Image
      accessible={false}
      source={logo}
      style={{ width: size, height: size, borderRadius: size * 0.24 }}
    />
  );
}
