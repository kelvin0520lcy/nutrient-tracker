import { render, screen, fireEvent } from "@testing-library/react-native";
import { DiaryScreen } from "../src/features/diary";
import {
  preview,
  type Diary,
  type Meal,
  StaleMeal,
} from "../src/features/diary/model";

const press = async (name: string) =>
  fireEvent.press(screen.getByRole("button", { name }));
const type = async (label: string, value: string) =>
  fireEvent.changeText(screen.getByLabelText(label), value);

async function setup() {
  const rows = new Map<string, Meal>();
  let n = 0;
  const diary: Diary = {
    list: (day) => [...rows.values()].filter((m) => m.day === day),
    save: jest.fn(({ operation, foods, ...metadata }) => {
      rows.set(metadata.id, {
        ...metadata,
        revision: metadata.revision + 1,
        items: preview(metadata.day, foods),
      });
    }),
    remove: jest.fn((op, id) => {
      rows.delete(id);
    }),
  };
  await render(<DiaryScreen uuid={() => String(++n)} diary={diary} />);
  return diary;
}
async function fill() {
  await press("Add meal");
  await type("Food 1 name", "A");
  await type("Food 1 label grams", "40");
  await type("Food 1 eaten grams", "60");
  await type("Food 1 Energy", "160");
  await type("Food 1 Protein", "12");
  await press("Review meal");
}
test("invalid entries and cancelled previews never save", async () => {
  const diary = await setup();
  await press("Add meal");
  await press("Review meal");
  expect(screen.getByRole("alert")).toBeTruthy();
  await press("Cancel");
  await fill();
  expect(screen.getByText("240 kcal")).toBeTruthy();
  expect(screen.getByText("18 g")).toBeTruthy();
  await press("Cancel");
  expect(diary.save).not.toHaveBeenCalled();
});
test("manual confirmation, partial coverage, edit, copy and delete", async () => {
  const diary = await setup();
  await fill();
  await press("Back to edit");
  await press("Add food");
  await type("Food 2 name", "B");
  await type("Food 2 eaten grams", "100");
  await type("Food 2 Energy", "0");
  await type("Food 2 Protein", "0");
  await type("Food 2 Sodium", "200");
  await press("Review meal");
  expect(screen.getByText("200 mg")).toBeTruthy();
  expect(screen.getByText("1 of 2 known")).toBeTruthy();
  await press("Confirm meal");
  expect(diary.save).toHaveBeenCalledTimes(1);
  await press("Open A, B");
  await press("Edit");
  await type("Food 1 eaten grams", "40");
  await press("Review meal");
  await press("Confirm meal");
  expect(screen.getByText("160 kcal")).toBeTruthy();
  await press("Open A, B");
  await press("Copy");
  await press("Yesterday");
  await press("Review meal");
  await press("Confirm meal");
  await press("Next day");
  await press("Open A, B");
  await press("Delete");
  await press("Delete meal");
  expect(screen.getByText("No meals yet")).toBeTruthy();
  await press("Previous day");
  expect(screen.getByText("160 kcal")).toBeTruthy();
});
test("failed saves keep drafts and stale revisions offer a reload", async () => {
  const diary = await setup();
  await fill();
  (diary.save as jest.Mock)
    .mockImplementationOnce(() => {
      throw Error("disk");
    })
    .mockImplementationOnce(() => {
      throw new StaleMeal();
    });
  await press("Confirm meal");
  expect(screen.getByText("240 kcal")).toBeTruthy();
  await press("Confirm meal");
  await press("Reload diary");
  expect(screen.getByText("No meals yet")).toBeTruthy();
});
