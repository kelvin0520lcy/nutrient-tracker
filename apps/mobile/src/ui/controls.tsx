import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

export const color = {
  ink: "#183C32",
  green: "#175840",
  paper: "#F7F7F0",
  muted: "#50665F",
  orange: "#FBC384",
  line: "#D9E0D8",
  red: "#A13125",
};
export const styles = StyleSheet.create({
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
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -1,
    color: color.ink,
  },
  heading: { fontSize: 20, fontWeight: "700", color: color.ink },
  text: { fontSize: 16, lineHeight: 23, color: color.ink },
  note: { fontSize: 14, lineHeight: 21, color: color.muted },
  label: { fontSize: 14, fontWeight: "600", color: color.ink },
  card: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: 20,
    padding: 18,
    gap: 14,
  },
  button: {
    backgroundColor: color.green,
    minHeight: 50,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  field: {
    backgroundColor: color.paper,
    borderRadius: 12,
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
        kind === "light" && { backgroundColor: "#E5ECE5" },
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
