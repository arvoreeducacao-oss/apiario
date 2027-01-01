import { dictationSteps } from "./steps";

const done = (state: Parameters<typeof dictationSteps>[0]) =>
  dictationSteps(state).map((step) => step.done);

describe("what is still missing to dictate", () => {
  it("starts with nothing ready", () => {
    expect(
      done({ microphone: "undetermined", keyboard: false, openAccess: false, signedIn: false }),
    ).toEqual([false, false, false]);
  });

  it("counts a refused microphone as missing", () => {
    expect(
      done({ microphone: "denied", keyboard: true, openAccess: true, signedIn: true }),
    ).toEqual([false, true, true]);
  });

  it("asks to open the keyboard once when only the full access is unknown", () => {
    const steps = dictationSteps({
      microphone: "granted",
      keyboard: true,
      openAccess: false,
      signedIn: true,
    });
    expect(steps[2]?.detail).toContain("abra o teclado uma vez");
  });
});
