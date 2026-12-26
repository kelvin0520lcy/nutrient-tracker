import {
  type Food,
  type Purchase,
  validDay,
  type Snapshot,
  scale,
} from "@diary/core";

interface Metadata {
  photo?: string;
  caption?: string;
  purchase?: Purchase;
  stall?: string;

  id: string;
  revision: number;
  day: string;
  createdAt: string;
  zone: string;
}
export interface Meal extends Metadata {
  items: Snapshot[];
}
export interface Save extends Metadata {
  operation: string;
  foods: Food[];
}
export interface Diary {
  recentPhotos?(): Meal[];
  list(day: string, includePhotos?: boolean): Meal[];
  save(command: Save): void;
  remove(operation: string, id: string, revision: number): void;
}
export class StaleMeal extends Error {
  constructor() {
    super("This meal has changed. Reload the diary before editing again.");
  }
}
export { localDay, validDay, shift } from "@diary/core";
export function preview(day: string, foods: Food[]) {
  if (!validDay(day)) throw new Error("Enter a valid date as YYYY-MM-DD.");
  if (!foods.length) throw new Error("Add a food first.");
  if (foods.length > 1 && foods.some((f) => f.batch))
    throw Error(
      "Log the recipe on its own to avoid counting ingredients twice.",
    );
  return foods.map(scale);
}
