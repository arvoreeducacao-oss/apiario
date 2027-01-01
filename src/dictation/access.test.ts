import { dictation } from "../../modules/dictation";
import { allowDictation, renewDictation } from "./access";

jest.mock("../../modules/dictation", () => ({
  dictation: { state: jest.fn(), save: jest.fn(), clear: jest.fn() },
}));

const keyboard = dictation as jest.Mocked<NonNullable<typeof dictation>>;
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
