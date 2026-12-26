import type { Order, Goals } from "@diary/core";
import type { Diary } from "./features/diary/model";

export interface Library {
  list(includePhotos?: boolean): Order[];
  save(order: Order): void;
  remove(id: string, version: number): void;
}
export interface Targets {
  effective(day: string): Goals;
  set(goals: Goals): void;
  history(): Goals[];
}
export type PendingRestore = {
  count: number;
  orders: number;
  goals: number;
  apply(): void;
};
export interface Archive {
  exportFile(format: "json" | "csv"): Promise<boolean>;
  pick(): Promise<PendingRestore | null>;
  reset(): Promise<void>;
}
export interface Book {
  diary: Diary;
  library: Library;
  goals: Targets;
  archive: Archive;
}
