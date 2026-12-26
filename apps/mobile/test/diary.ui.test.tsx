import config from "../app.json";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { type Book } from "../src/book";
import { DiaryScreen } from "../src/features/diary";
import {
  preview,
  type Diary,
  type Meal,
  StaleMeal,
} from "../src/features/diary/model";
import { Summary } from "../src/features/diary/Summary";
import { Files } from "../src/features/backup";
import { Saved } from "../src/features/saved";

const press = async (name: string) =>
  fireEvent.press(screen.getByRole("button", { name }));
const type = async (label: string, value: string) =>
  fireEvent.changeText(screen.getByLabelText(label), value);

async function setup(extra: Partial<Book> = {}) {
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
  const book: Book = {
    diary,
    library: { list: () => [], save: jest.fn(), remove: jest.fn() },
    goals: {
      effective: (day) => ({ day, pins: ["sodium"], limits: {}, targets: {} }),
      history: () => [],
      set: jest.fn(),
    },
    archive: { pick: jest.fn(), exportFile: jest.fn(), reset: jest.fn() },
    ...extra,
  };
  await render(
    <DiaryScreen
      version={config.expo.version}
      book={book}
      onReset={jest.fn()}
      uuid={() => String(++n)}
      diary={diary}
    />,
  );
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
  await press("Food 2 more nutrients");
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

test("saved breakfast takes two taps and changing the next portion does not alter it", async () => {
  const breakfast = {
    id: "fav",
    title: "Breakfast",
    version: 1,
    foods: [{ name: "Egg", basis: 100, amount: 50, values: { energy: 150 } }],
  };
  const library = {
    list: () => [breakfast],
    save: jest.fn(),
    remove: jest.fn(),
  };
  const diary = await setup({ library });
  await press("Repeat Breakfast");
  expect(diary.save).not.toHaveBeenCalled();
  await press("Confirm meal");
  expect(diary.save).toHaveBeenCalledTimes(1);
  await press("Repeat Breakfast");
  await press("Back to edit");
  await type("Food 1 eaten grams", "100");
  await type("Price (SGD)", "5.50");
  await press("Review meal");
  await press("Confirm meal");
  expect(screen.getByText("225 kcal")).toBeTruthy();
  expect(screen.getByText("≈ S$10.50")).toBeTruthy();
  expect(screen.getByText("S$5.50 paid · S$5.00 estimated")).toBeTruthy();
  expect(library.save).not.toHaveBeenCalled();
  expect(breakfast.foods[0]!.amount).toBe(50);
  await press("Repeat Breakfast");
  await press("Update saved meal");
  expect(library.save).not.toHaveBeenCalled();
  await press("Confirm replacement");
  expect(library.save).toHaveBeenCalledWith(
    expect.objectContaining({ id: "fav", version: 2 }),
  );
});
test("goals, budget, weekly screen and manual prepaid entry", async () => {
  const set = jest.fn();
  await setup({
    goals: {
      effective: (day) => ({ day, targets: {}, limits: {}, pins: [] }),
      set,
      history: () => [],
    },
  });
  await press("Settings");
  await press("Daily goals");
  await type("SGD limit", "12.30");
  await type("Protein (g)", "80");
  await press("Save goals");
  expect(set).toHaveBeenCalledWith(
    expect.objectContaining({
      limits: { SGD: 1230 },
      targets: { protein: 80 },
    }),
  );
  await fill();
  await press("Back to edit");
  await press("Prepaid");
  await press("Review meal");
  await press("Confirm meal");
  expect(screen.getByText("1 prepaid")).toBeTruthy();
  await press("Progress");
  expect(screen.getByText("1 of 7 days logged")).toBeTruthy();
  await press("Previous week");
  expect(screen.getByText("0 of 7 days logged")).toBeTruthy();
});
test("backup preview must be confirmed and reset needs an exact phrase", async () => {
  const apply = jest.fn();
  const archive = {
    pick: jest.fn(async () => ({ count: 2, goals: 1, orders: 1, apply })),
    reset: jest.fn(),
    exportFile: jest.fn(async () => true),
  };
  await setup({ archive });
  await press("Settings");
  await press("Backup & restore");
  await press("Export JSON backup");
  await press("Export CSV summary");
  expect(archive.exportFile.mock.calls).toHaveLength(2);
  await press("Restore from JSON");
  await press("Keep current diary");
  expect(apply).not.toHaveBeenCalled();
  await press("Restore from JSON");
  await press("Replace diary");
  expect(apply).toHaveBeenCalledTimes(1);
  await press("Settings");
  await press("Backup & restore");
  await press("Reset local data");
  await press("Erase this device");
  expect(archive.reset).not.toHaveBeenCalled();
  await type("Type ERASE to confirm", "ERASE");
  await press("Erase this device");
  expect(archive.reset).toHaveBeenCalledTimes(1);
});
test("making a recipe from catalogue food stays out of the diary", async () => {
  const library = { list: () => [], save: jest.fn(), remove: jest.fn() };
  const diary = await setup({ library });
  await press("Meals");
  await press("Create saved meal");
  await press("Find a food");
  await type("Search 100 ingredients", "rice white");
  await fireEvent.press(screen.getByText(/Rice, white, long-grain/));
  await press("Review meal");
  await press("Name saved meal");
  await press("Recipe options");
  await press("Recipe");
  await type("Order name", "Rice batch");
  await type("Cooked batch (g)", "120");
  await type("Portion (g)", "60");
  await press("Save to library");
  expect(library.save).toHaveBeenCalledWith(
    expect.objectContaining({
      title: "Rice batch",
      yieldGrams: 120,
      portion: 60,
    }),
  );
  expect(diary.save).not.toHaveBeenCalled();
});
test("typed UPC matches a saved EAN, remains editable and needs confirmation", async () => {
  const diary = await setup({
    library: {
      list: () => [
        {
          id: "a",
          version: 1,
          title: "Oats",
          foods: [
            {
              barcode: "0001234567890",
              name: "Oats",
              amount: 50,
              basis: 100,
              values: { energy: 200 },
            },
          ],
        },
      ],
      save: jest.fn(),
      remove: jest.fn(),
    },
  });
  await press("Add meal");
  await press("Packaged food");
  await type("Barcode", "001234567890");
  await press("Use Oats");
  expect(screen.getByLabelText("Food 1 name").props.value).toBe("Oats");
  await press("Review meal");
  expect(screen.getByText("100 kcal")).toBeTruthy();
  expect(diary.save).not.toHaveBeenCalled();
});
test("primary button opens the meal camera without packaged foods or samples", async () => {
  await setup();
  await press("Photograph meal");
  expect(screen.getByText("What’s on your plate?")).toBeTruthy();
  expect(screen.queryByText("Scan barcode")).toBeNull();
  expect(screen.queryByText("Try sample plate")).toBeNull();
});
test("settings displays the build version", async () => {
  await setup();
  await press("Settings");
  expect(screen.getByText("Version " + config.expo.version)).toBeTruthy();
});
test("daily sodium is explained and unpinned nutrients are discoverable", async () => {
  await render(
    <Summary
      items={preview("2026-01-01", [
        {
          name: "Soup",
          amount: 100,
          basis: 100,
          values: { sodium: 1582, fibre: 6 },
        },
      ])}
      goals={{ day: "2026-01-01", targets: {}, limits: {}, pins: ["sodium"] }}
    />,
  );
  expect(screen.getByText(/418 mg below/)).toBeTruthy();
  await press("More nutrients");
  expect(screen.getByText(/19 g to go/)).toBeTruthy();
});

test("leaving the erase screen invalidates the confirmation", async () => {
  const reset = jest.fn();
  await setup({ archive: { reset, exportFile: jest.fn(), pick: jest.fn() } });
  await press("Settings");
  await press("Backup & restore");
  await press("Reset local data");
  await type("Type ERASE to confirm", "ERASE");
  await press("Keep diary");
  await press("Reset local data");
  expect(
    screen.getByRole("button", { name: "Erase this device" }),
  ).toBeDisabled();
  expect(reset).not.toHaveBeenCalled();
});

test("failed erasure is reported separately from success", async () => {
  const reset = jest.fn();
  await render(
    <Files
      archive={{
        reset: async () => {
          throw Error("unavailable");
        },
        pick: jest.fn(),
        exportFile: jest.fn(),
      }}
      lock={jest.fn()}
      reset={reset}
      done={jest.fn()}
    />,
  );
  await press("Reset local data");
  await type("Type ERASE to confirm", "ERASE");
  await press("Erase this device");
  expect(reset).toHaveBeenCalledWith(false);
});
test("manual editing reads the saved ingredient list once and skips photos", async () => {
  const list = jest.fn(() => []);
  await setup({ library: { list, save: jest.fn(), remove: jest.fn() } });
  list.mockClear();
  await press("Add meal");
  await type("Food 1 name", "Milk");
  await type("Food 1 eaten grams", "50");
  expect(list).toHaveBeenCalledTimes(1);
  expect(list).toHaveBeenCalledWith(false);
});
test("saved search filters recent photos by caption and ingredient", async () => {
  const list = jest.fn(() => []);
  const meal = {
    id: "m",
    caption: "Chicken rice",
    revision: 1,
    day: "2026-01-01",
    zone: "UTC",
    createdAt: "",
    photo: "/9j/AAAA",
    items: preview("2026-01-01", [
      { name: "Cucumber", basis: 100, amount: 15, values: { energy: 10 } },
    ]),
  };
  await render(
    <Saved
      recent={[meal]}
      reuse={jest.fn()}
      library={{ list, save: jest.fn(), remove: jest.fn() }}
      create={jest.fn()}
      edit={jest.fn()}
      repeat={jest.fn()}
    />,
  );
  await type("Find a saved meal", "coffee");
  expect(screen.queryByText("Chicken rice")).toBeNull();
  await type("Find a saved meal", "cucumber");
  expect(screen.getByText("Chicken rice")).toBeTruthy();
  expect(screen.queryByText("No matches.")).toBeNull();
  expect(list).toHaveBeenCalledTimes(1);
});
test("personal search results do not also report no matches", async () => {
  const library = {
    list: () => [
      {
        id: "unique",
        version: 1,
        title: "Dish",
        foods: [
          {
            name: "Custom bun",
            amount: 60,
            basis: 100,
            values: { protein: 10 },
          },
        ],
      },
    ],
    save: jest.fn(),
    remove: jest.fn(),
  };
  await setup({ library });
  await press("Add meal");
  await press("Find a food");
  await type("Search 100 ingredients", "Custom bun");
  expect(screen.getByText("Custom bun")).toBeTruthy();
  expect(screen.queryByText(/No match\./)).toBeNull();
});
test("recipe editor accepts decimal commas but rejects exponents", async () => {
  const save = jest.fn();
  await setup({ library: { list: () => [], save, remove: jest.fn() } });
  await fill();
  await press("Save as favourite");
  await press("Recipe options");
  await press("Recipe");
  await type("Cooked batch (g)", "1e3");
  await type("Portion (g)", "20");
  await press("Save to library");
  expect(save).not.toHaveBeenCalled();
  await type("Cooked batch (g)", "80,5");
  await type("Portion (g)", "40,25");
  await press("Save to library");
  expect(save).toHaveBeenCalledWith(
    expect.objectContaining({ yieldGrams: 80.5, portion: 40.25 }),
  );
});
