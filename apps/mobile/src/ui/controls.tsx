import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

export const color = {
  ink: "#192934",
  green: "#224AA4",
  paper: "#FFF8E9",
  muted: "#5E5C54",
  orange: "#FFB831",
  line: "#D9CFBB",
  red: "#BD391D",
};
export const styles = StyleSheet.create({
  kicker: {
    fontFamily: "Condensed",
    color: color.green,
    fontSize: 16,
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  rule: {
    borderBottomWidth: 1,
    borderBottomColor: color.line,
    paddingVertical: 12,
    gap: 5,
  },
  number: {
    fontVariant: ["tabular-nums"],
    fontSize: 17,
    fontWeight: "700",
    color: color.ink,
  },
  page: { flex: 1, backgroundColor: color.paper },
  body: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 18,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
  },
  title: {
    fontSize: 37,
    fontFamily: "Fraunces",
    letterSpacing: -1,
    color: color.ink,
  },
  heading: { fontSize: 21, fontFamily: "Fraunces", color: color.ink },
  text: { fontSize: 16, lineHeight: 23, color: color.ink },
  note: { fontSize: 14, lineHeight: 21, color: color.muted },
  label: { fontSize: 14, fontWeight: "600", color: color.ink },
  card: {
    backgroundColor: "#FFFDF6",
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: 5,
    padding: 18,
    gap: 14,
  },
  button: {
    backgroundColor: color.green,
    minHeight: 50,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  field: {
    backgroundColor: color.paper,
    borderRadius: 5,
    borderColor: color.line,
    borderWidth: 1,
    minHeight: 48,
    paddingHorizontal: 12,
    fontSize: 17,
    color: color.ink,
  },
});

export function Action({
  title,
  onPress,
  kind = "primary",
  label = title,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  kind?: "primary" | "light" | "danger";
  label?: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === "light" && { backgroundColor: "#F1E7D2" },
        kind === "danger" && { backgroundColor: color.red },
        { opacity: pressed || disabled ? 0.5 : 1 },
      ]}
    >
      <Text
        style={{
          fontWeight: "700",
          fontSize: 16,
          color: kind === "light" ? color.ink : "white",
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export function Field({
  title,
  label = title,
  value,
  change,
  numeric = false,
  placeholder,
}: {
  title: string;
  label?: string;
  value: string;
  change: (text: string) => void;
  numeric?: boolean;
  placeholder?: string;
}) {
  return (
    <View style={{ gap: 6, flexGrow: 1, flexBasis: 125 }}>
      <Text style={styles.label}>{title}</Text>
      <TextInput
        style={styles.field}
        value={value}
        onChangeText={change}
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor="#6A7973"
        keyboardType={numeric ? "decimal-pad" : "default"}
        maxLength={numeric ? 10 : 100}
        selectTextOnFocus={numeric}
        autoCorrect={false}
      />
    </View>
  );
}
