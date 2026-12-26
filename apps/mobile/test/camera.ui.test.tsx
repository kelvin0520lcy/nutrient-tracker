import { fireEvent, render, screen } from "@testing-library/react-native";
import { AppState } from "react-native";
import { example } from "@diary/contracts";
import { Capture, type Camera } from "../src/features/capture";
import { Action } from "../src/ui/controls";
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
  await press("Half White rice");
  expect(screen.getByLabelText("White rice grams").props.value).toBe("90");
  await type("Meal price", "5.50");
  expect(apply).not.toHaveBeenCalled();
  await press("Confirm meal");
  expect(apply.mock.calls[0]![0][0].amount).toBe(90);
  expect(apply.mock.calls[0]![0][1].amount).toBe(110);
  expect(apply.mock.calls[0]![1]).toBe("5.50");
});
