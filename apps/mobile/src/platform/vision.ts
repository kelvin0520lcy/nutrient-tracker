import { requireOptionalNativeModule } from "expo-modules-core";
export type Prediction = { name: string; score: number };
const engine = requireOptionalNativeModule<{
  classify: (image: string) => Promise<Prediction[]>;
}>("PlateVision");
export const recognise = engine
  ? (image: string) => engine.classify(image)
  : undefined;
