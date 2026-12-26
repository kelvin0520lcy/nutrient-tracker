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
  await press("Scan food");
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
    await press("Scan food");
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
