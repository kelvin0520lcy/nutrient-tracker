import { Image } from "react-native";
export function MealPhoto({
  photo,
  size = 76,
}: {
  photo?: string;
  size?: number;
}) {
  return photo ? (
    <Image
      accessibilityLabel="Saved meal photo"
      source={{ uri: "data:image/jpeg;base64," + photo }}
      style={{ height: size, width: size, borderRadius: 8 }}
    />
  ) : null;
}
