import { Linking } from "react-native";

import { dictation } from "../../modules/dictation";
import {
  allowDictation,
  openDictationSettings,
  openKeyboardSettings,
  renewDictation,
} from "./access";

jest.mock("../../modules/dictation", () => ({
  dictation: {
    state: jest.fn(),
    save: jest.fn(),
    clear: jest.fn(),
    showDemo: jest.fn(),
    openKeyboards: jest.fn(),
  },
}));

const keyboard = dictation as jest.Mocked<Required<NonNullable<typeof dictation>>>;
const SITE = "https://zumzum.northwind.example";
const READY = { microphone: "granted", keyboard: true, openAccess: true } as const;

describe("the key the keyboard dictates with", () => {
  beforeEach(() => jest.clearAllMocks());

  it("goes with the address of the notes tool", () => {
    allowDictation("device");
    expect(keyboard.save).toHaveBeenCalledWith(SITE, "device");
  });

  it("is renewed only for who already turned the dictation on", () => {
    keyboard.state.mockReturnValueOnce({ ...READY, signedIn: false });
    renewDictation("newer");
    expect(keyboard.save).not.toHaveBeenCalled();
    keyboard.state.mockReturnValueOnce({ ...READY, signedIn: true });
    renewDictation("newer");
    expect(keyboard.save).toHaveBeenCalledWith(SITE, "newer");
  });
});

describe("the settings the setup opens", () => {
  const openSettings = jest.spyOn(Linking, "openSettings").mockResolvedValue();

  beforeEach(() => jest.clearAllMocks());

  it("are the keyboards of the phone when only the keyboard is off", () => {
    keyboard.state.mockReturnValueOnce({ ...READY, keyboard: false, signedIn: true });
    openDictationSettings();
    expect(keyboard.openKeyboards).toHaveBeenCalled();
    expect(openSettings).not.toHaveBeenCalled();
  });

  it("are the ones of the app while the microphone is off", () => {
    keyboard.state.mockReturnValueOnce({
      ...READY,
      microphone: "undetermined",
      keyboard: false,
      signedIn: true,
    });
    openDictationSettings();
    expect(openSettings).toHaveBeenCalled();
    expect(keyboard.openKeyboards).not.toHaveBeenCalled();
  });

  it("are the keyboards of the phone in the demo, which needs no microphone", () => {
    openKeyboardSettings();
    expect(keyboard.openKeyboards).toHaveBeenCalled();
    expect(openSettings).not.toHaveBeenCalled();
  });
});
