import { fireEvent, render, screen } from "@testing-library/react-native";
import { AppState } from "react-native";
import { example } from "@diary/contracts";
import { Capture, type Camera } from "../src/features/capture";
import { Action } from "../src/ui/controls";
const originalState = AppState.currentState;
beforeEach(() => {
  AppState.currentState = "active";
});
afterEach(() => {
  AppState.currentState = originalState;
});
const camera: Camera = ({ read, photo }) => (
  <Action
    title="Test shot"
    onPress={() => (read ? read("012345678905") : photo?.("AAAA"))}
  />
);
const press = (name: string) =>
  fireEvent.press(screen.getByRole("button", { name }));
const type = (name: string, value: string) =>
  fireEvent.changeText(screen.getByLabelText(name), value);
test("barcode miss can be linked to an offline photo transcription", async () => {
  const add = jest.fn();
  await render(<Capture camera={camera} personal={[]} add={add} />);
  await press("Packaged food");
  await press("Scan barcode");
  await press("Test shot");
  await press("Photo of label");
  await press("Test shot");
  await type("Food name", "Oats");
  await type("Portion (g)", "40");
  await type("Protein (g)", "8");
  await press("Add to draft");
  expect(add).toHaveBeenCalledWith([
    {
      name: "Oats",
      barcode: "012345678905",
      basis: 100,
      amount: 40,
      values: { protein: 8 },
    },
  ]);
});
test("sign-in and retake never upload, send needs a separate tap", async () => {
  const before = AppState.currentState;
  AppState.currentState = "active";
  try {
    const add = jest.fn(),
      scan = jest.fn(async () => example("label")),
      login = jest.fn(async () => scan);
    await render(
      <Capture camera={camera} login={login} personal={[]} add={add} />,
    );
    await press("Packaged food");
    await press("Photo of label");
    await press("Test shot");
    await press("Retake");
    await press("Test shot");
    await type("Email", "test@example.invalid");
    await type("Password", "synthetic");
    await press("Sign in");
    expect(scan).not.toHaveBeenCalled();
    await press("Send crop for analysis");
    expect(scan).toHaveBeenCalledTimes(1);
    expect(add).not.toHaveBeenCalled();
    await press("Use suggestions");
    expect(add).toHaveBeenCalledTimes(1);
  } finally {
    AppState.currentState = before;
  }
});
import { MealCamera } from "../src/features/capture";
test("real photo entry runs inference, fixes portions and confirms with a price", async () => {
  const apply = jest.fn(),
    classify = jest.fn(async () => [
      { name: "Hainanese chicken rice", score: 0.87 },
    ]);
  await render(
    <MealCamera
      camera={camera}
      vision={{ classify }}
      orders={[]}
      apply={apply}
      manual={jest.fn()}
    />,
  );
  await press("Test shot");
  await screen.findByText("Hainanese chicken rice");
  expect(classify).toHaveBeenCalledWith("AAAA");
  expect(screen.getByText("About 412 g in total")).toBeTruthy();
  await press("Half White rice");
  expect(screen.getByLabelText("White rice grams").props.value).toBe("107.79");
  await type("Meal price", "5.50");
  expect(apply).not.toHaveBeenCalled();
  await press("Confirm meal");
  expect(apply.mock.calls[0]![0][0].amount).toBe(107.79);
  expect(apply.mock.calls[0]![0][1].amount).toBe(131.75);
  expect(apply.mock.calls[0]![1]).toBe("5.50");
});
test("a remembered session analyses each shot once and scales the estimated plate without typing", async () => {
  const scan = jest.fn(async () => example("plate")),
    apply = jest.fn(),
    classify = jest.fn();
  const login = Object.assign(async () => scan, { resume: () => scan });
  await render(
    <MealCamera
      camera={camera}
      login={login}
      vision={{ classify }}
      orders={[]}
      manual={jest.fn()}
      apply={apply}
    />,
  );
  await press("Test shot");
  await screen.findByText("GPT · estimate");
  expect(scan).toHaveBeenCalledTimes(1);
  expect(classify).not.toHaveBeenCalled();
  expect(apply).not.toHaveBeenCalled();
  await press("Half plate");
  await press("Confirm meal");
  expect(
    apply.mock.calls[0][0].map((f: { amount: number }) => f.amount),
  ).toEqual([90, 50]);
});
test.each(["Scan: Scan limit reached. Use offline portions.", "offline"])(
  "automatic fallback when %s",
  async (reason) => {
    const scan = jest.fn(async () => {
        throw Error(reason);
      }),
      apply = jest.fn(),
      classify = jest.fn(async () => [{ name: "Nasi lemak", score: 0.8 }]);
    const login = Object.assign(async () => scan, { resume: () => scan });
    await render(
      <MealCamera
        camera={camera}
        login={login}
        vision={{ classify }}
        orders={[]}
        manual={jest.fn()}
        apply={apply}
      />,
    );
    await press("Test shot");
    await screen.findByText("Nasi lemak");
    expect(scan).toHaveBeenCalledTimes(1);
    expect(classify).toHaveBeenCalledTimes(1);
    expect(apply).not.toHaveBeenCalled();
  },
);
test("first sign in analyses the selected meal and retake reuses the session", async () => {
  const scan = jest.fn(async () => example("plate")),
    login = jest.fn(async () => scan);
  await render(
    <MealCamera
      camera={camera}
      login={login}
      orders={[]}
      manual={jest.fn()}
      apply={jest.fn()}
    />,
  );
  await press("Test shot");
  await press("Sign in for GPT analysis");
  await type("Email", "test@example.invalid");
  await type("Password", "synthetic");
  await press("Sign in");
  await screen.findByText("GPT · estimate");
  await press("Retake");
  await press("Test shot");
  await screen.findByText("GPT · estimate");
  expect(scan).toHaveBeenCalledTimes(2);
  expect(login).toHaveBeenCalledTimes(1);
});
test("a camera result delivered in the background never starts an upload", async () => {
  const before = AppState.currentState;
  AppState.currentState = "background";
  try {
    const scan = jest.fn(async () => example("plate")),
      login = Object.assign(async () => scan, { resume: () => scan });
    await render(
      <MealCamera
        camera={camera}
        login={login}
        orders={[]}
        manual={jest.fn()}
        apply={jest.fn()}
      />,
    );
    await press("Test shot");
    expect(scan).not.toHaveBeenCalled();
  } finally {
    AppState.currentState = before;
  }
});
test("an unreadable cloud result keeps a usable local estimate and its source visible", async () => {
  const scan = jest.fn(async () => {
    throw Error("Scan: GPT couldn’t identify food in this crop.");
  });
  const login = Object.assign(async () => scan, { resume: () => scan });
  await render(
    <MealCamera
      camera={camera}
      login={login}
      vision={{ classify: async () => [{ name: "Nasi lemak", score: 0.9 }] }}
      orders={[]}
      manual={jest.fn()}
      apply={jest.fn()}
    />,
  );
  await press("Test shot");
  await screen.findByText("Offline estimate");
  expect(screen.getByText("Nasi lemak")).toBeTruthy();
  expect(screen.getByText(/couldn’t identify food/)).toBeTruthy();
  expect(scan).toHaveBeenCalledTimes(1);
});
test("mini snack keeps its specific name, serving and per-item macros when adjusted", async () => {
  const base = example("plate");
  if (base.mode !== "plate") throw Error();
  const scan = jest.fn(async () => ({
    ...base,
    dish: "Snickers Mini",
    portion: "One wrapped mini bar",
    items: [
      {
        ...base.items[0]!,
        name: "Snickers Mini",
        preparation: "chocolate bar",
        alternative: null,
        grams: 10,
        kcalPer100: 490,
        proteinPer100: 7,
        carbsPer100: 60,
        fatPer100: 25,
      },
    ],
  }));
  const login = Object.assign(async () => scan, { resume: () => scan }),
    apply = jest.fn();
  await render(
    <MealCamera
      camera={camera}
      login={login}
      orders={[]}
      manual={jest.fn()}
      apply={apply}
    />,
  );
  await press("Test shot");
  await screen.findByText("One wrapped mini bar");
  expect(screen.getAllByText("Snickers Mini").length).toBeGreaterThan(0);
  expect(screen.getByText(/6 g carbs.*2.5 g fat/)).toBeTruthy();
  await type("Snickers Mini grams", "20");
  expect(screen.getByText(/12 g carbs.*5 g fat/)).toBeTruthy();
  await press("Confirm meal");
  expect(apply.mock.calls[0][0][0].name).toBe("Snickers Mini");
  expect(apply.mock.calls[0][0][0].amount).toBe(20);
});
test("weak offline noodle guess is offered without preselecting a meal", async () => {
  const classify = async () => [
    { name: "Khao soi", score: 75 / 256 },
    { name: "Char kway teow", score: 31 / 256 },
  ];
  await render(
    <MealCamera
      camera={camera}
      vision={{ classify }}
      orders={[]}
      manual={jest.fn()}
      apply={jest.fn()}
    />,
  );
  await press("Test shot");
  await screen.findByText(/Unsure/);
  expect(screen.queryByText("Confirm meal")).toBeNull();
  await press("Char kway teow");
  expect(screen.getByText("Confirm meal")).toBeTruthy();
});
test("correcting an unsure dish refocuses the result and removes discarded guesses", async () => {
  const reveal = jest.fn();
  const classify = async () => [
    { name: "Ramen", score: 0.25 },
    { name: "Misua", score: 0.1 },
  ];
  await render(
    <MealCamera
      camera={camera}
      vision={{ classify }}
      orders={[]}
      manual={jest.fn()}
      apply={jest.fn()}
      reveal={reveal}
    />,
  );
  await press("Test shot");
  await screen.findByText(/Unsure/);
  reveal.mockClear();
  await type("Change dish", "laksa");
  await press("laksa");
  expect(reveal).toHaveBeenCalled();
  expect(screen.queryByText("Ramen")).toBeNull();
  expect(screen.getByText("Confirm meal")).toBeTruthy();
});

import { Correction } from "../src/features/capture/Correction";
test("net food weight anchors serving controls and never saves on its own", async () => {
  const apply = jest.fn();
  await render(
    <MealCamera
      camera={camera}
      vision={{
        classify: async () => [{ name: "Hainanese chicken rice", score: 0.87 }],
      }}
      orders={[]}
      apply={apply}
      manual={jest.fn()}
    />,
  );
  await press("Test shot");
  await screen.findByText("Hainanese chicken rice");
  await press("Weigh meal");
  await type("Net weight (g)", "-2");
  expect(screen.getByRole("button", { name: "Apply weight" })).toBeDisabled();
  await type("Net weight (g)", "516");
  await press("Apply weight");
  expect(screen.getByLabelText("White rice grams").props.value).toBe("270");
  await press("Half plate");
  expect(screen.getByLabelText("White rice grams").props.value).toBe("135");
  await press("Undo portions");
  expect(screen.getByLabelText("White rice grams").props.value).toBe("215.58");
  expect(apply).not.toHaveBeenCalled();
});
test("inconsistent label shows the suspect numbers and lets me correct the product name", async () => {
  const base = example("label");
  if (base.mode !== "label") throw Error();
  const accept = jest.fn();
  await render(
    <Correction
      result={{
        ...base,
        name: "Product of Malaysia",
        basis: 250,
        energyKcal: 560,
        proteinG: 15,
        fatG: 16,
        carbsG: 30,
      }}
      personal={[]}
      accept={accept}
    />,
  );
  expect(screen.getByText(/Check the label/)).toBeTruthy();
  expect(screen.getByText(/30 g carbohydrate/)).toBeTruthy();
  await type("Product name", "Rice tray");
  await press("Use suggestions");
  expect(accept.mock.calls[0][0][0].name).toBe("Rice tray");
});
import { distribute, inconsistent } from "../src/features/capture/measurement";
test("shares conserve weight, invalid weights cannot zero an ingredient", () => {
  expect(distribute([1, 1, 1], "10,01")).toEqual([3.34, 3.33, 3.34]);
  expect(distribute([1, 100], "0.01")).toBeUndefined();
  expect(inconsistent({ energy: 400, protein: 4 })).toBe(false);
  expect(inconsistent({ energy: 400, protein: 10, carbs: 45, fat: 20 })).toBe(
    false,
  );
});
import { studyFood } from "../src/features/capture/study";
test("study estimates require a matching dish and explicit selection, scaling sodium once", async () => {
  expect(studyFood("laksa potato chips")).toBeUndefined();
  expect(studyFood("laksa")?.values.sodium).toBe(1380);
  const apply = jest.fn();
  await render(
    <MealCamera
      camera={camera}
      vision={{
        classify: async () => [{ name: "Hainanese chicken rice", score: 0.87 }],
      }}
      orders={[]}
      apply={apply}
      manual={jest.fn()}
    />,
  );
  await press("Test shot");
  await screen.findByText("Hainanese chicken rice");
  await press("Weigh meal");
  await type("Net weight (g)", "206");
  await press("Use study estimate");
  expect(screen.getByText(/388.5 kcal \/ 19.2 g protein/)).toBeTruthy();
  expect(screen.getByText(/Sodium 319 mg/)).toBeTruthy();
  expect(apply).not.toHaveBeenCalled();
  await press("Confirm meal");
  expect(apply.mock.calls[0][0]).toEqual([
    expect.objectContaining({
      basis: 412,
      amount: 206,
      name: "Steamed chicken rice · SG study",
    }),
  ]);
});
test("only the thumbnail reaches a confirmed meal", async () => {
  const apply = jest.fn();
  await render(
    <MealCamera
      camera={camera}
      vision={{
        thumbnail: async () => "/9j/AAAA",
        classify: async () => [{ name: "Hainanese chicken rice", score: 0.87 }],
      }}
      orders={[]}
      apply={apply}
      manual={jest.fn()}
    />,
  );
  await press("Test shot");
  await screen.findByText("Hainanese chicken rice");
  expect(apply).not.toHaveBeenCalled();
  await press("Confirm meal");
  expect(apply.mock.calls[0][4]).toBe("/9j/AAAA");
});
test("manual fallback after a missed recognition keeps the photo unless declined", async () => {
  const manual = jest.fn();
  await render(
    <MealCamera
      camera={camera}
      vision={{ thumbnail: async () => "/9j/AAAA", classify: async () => [] }}
      orders={[]}
      apply={jest.fn()}
      manual={manual}
    />,
  );
  await press("Test shot");
  await screen.findByText("Keep photo on device ✓");
  await press("Enter manually");
  expect(manual).toHaveBeenCalledWith("/9j/AAAA");
  await press("Keep photo on device ✓");
  await press("Enter manually");
  expect(manual).toHaveBeenLastCalledWith(undefined);
});
test("regional photo correction is reversible without another scan", async () => {
  const base = example("plate");
  if (base.mode !== "plate") throw Error();
  const scan = jest.fn(async () => ({
    ...base,
    dish: "Hainanese chicken rice",
    portion: "one typical plate",
    items: base.items.map((f, i) => ({ ...f, grams: i === 0 ? 300 : 200 })),
  }));
  const login = Object.assign(async () => scan, { resume: () => scan }),
    apply = jest.fn();
  await render(
    <MealCamera
      camera={camera}
      login={login}
      orders={[]}
      manual={jest.fn()}
      apply={apply}
    />,
  );
  await press("Test shot");
  await screen.findByText("About 478 g in total");
  await press("Use original photo estimate");
  expect(screen.getByText("About 500 g in total")).toBeTruthy();
  expect(scan).toHaveBeenCalledTimes(1);
  expect(apply).not.toHaveBeenCalled();
});
test("portion editing rejects scientific notation and accepts comma decimals", async () => {
  const apply = jest.fn();
  await render(
    <MealCamera
      camera={camera}
      vision={{
        classify: async () => [{ name: "Hainanese chicken rice", score: 0.9 }],
      }}
      orders={[]}
      apply={apply}
      manual={jest.fn()}
    />,
  );
  await press("Test shot");
  await type("White rice grams", "1e3");
  expect(screen.getByRole("button", { name: "Confirm meal" })).toBeDisabled();
  await type("White rice grams", "123,5");
  await press("Confirm meal");
  expect(apply.mock.calls[0][0][0].amount).toBe(123.5);
});
test("label correction accepts decimal comma with half serving", async () => {
  const accept = jest.fn();
  await render(
    <Correction result={example("label")} personal={[]} accept={accept} />,
  );
  await type("Portion 1 grams", "80,5");
  await press("Half portion 1");
  await press("Use suggestions");
  expect(accept.mock.calls[0][0][0].amount).toBe(40.25);
});
