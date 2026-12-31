import * as SecureStore from "expo-secure-store";

import { MOST_TRIES, waitAfter } from "./pin";
import { forgetPin, readProtection, readStanding, savePin, spendTries, tryPin } from "./pinStore";

const mockStore = new Map<string, string>();
const mockStretch = jest.fn(async (pin: string, salt: string, rounds: number) => `${pin}/${salt}/${rounds}`);

jest.mock("expo-secure-store", () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  getItemAsync: jest.fn(async (key: string) => mockStore.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockStore.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockStore.delete(key);
  }),
}));

jest.mock("expo-crypto", () => ({
  getRandomBytes: (length: number) => Uint8Array.from({ length }, () => Math.floor(Math.random() * 256)),
}));

jest.mock("../../modules/app-lock", () => ({
  appLock: {
    stretch: (pin: string, salt: string, rounds: number) => mockStretch(pin, salt, rounds),
  },
}));

const PIN = "402917";
const WRONG = "402918";
let now = 1_800_000_000_000;

beforeEach(async () => {
  jest.spyOn(Date, "now").mockImplementation(() => now);
  mockStore.clear();
  await savePin(PIN);
  mockStretch.mockClear();
});

async function failTimes(times: number): Promise<void> {
  for (let failures = 1; failures <= times; failures += 1) {
    await tryPin(WRONG);
    now += waitAfter(failures);
  }
}

describe("the PIN kept on this phone", () => {
  it("never stays in plain text, and the same PIN is kept differently each time", async () => {
    const first = JSON.parse(mockStore.get("app-pin") ?? "{}") as { salt: string };
    await savePin(PIN);
    const second = JSON.parse(mockStore.get("app-pin") ?? "{}") as { salt: string };
    expect(first).not.toHaveProperty("pin");
    expect(second.salt).not.toBe(first.salt);
  });

  it("opens with the right PIN and forgets the wrong tries", async () => {
    await failTimes(3);
    await expect(tryPin(PIN)).resolves.toEqual({ kind: "right" });
    await expect(tryPin(WRONG)).resolves.toEqual({ kind: "wrong", left: MOST_TRIES - 1 });
  });

  it("counts the try before it checks, so closing the app does not give it back", async () => {
    let failuresWhileChecking = 0;
    mockStretch.mockImplementationOnce(async () => {
      failuresWhileChecking = (JSON.parse(mockStore.get("app-pin") ?? "{}") as { failures: number }).failures;
      return "other";
    });
    await tryPin(WRONG);
    expect(failuresWhileChecking).toBe(1);
  });

  it("does not check a PIN when the try cannot be counted", async () => {
    jest.mocked(SecureStore.setItemAsync).mockRejectedValueOnce(new Error("full"));
    await expect(tryPin(PIN)).rejects.toThrow("full");
    expect(mockStretch).not.toHaveBeenCalled();
  });

  it("counts every try of two that come together", async () => {
    await Promise.all([tryPin(WRONG), tryPin(WRONG)]);
    await expect(tryPin(WRONG)).resolves.toEqual({ kind: "wrong", left: MOST_TRIES - 3 });
  });

  it("refuses even the right PIN until the wait ends", async () => {
    await failTimes(4);
    await expect(tryPin(WRONG)).resolves.toEqual({ kind: "wait", until: now + 30_000, left: 5 });
    now += 29_000;
    await expect(tryPin(PIN)).resolves.toEqual({ kind: "wait", until: now + 1000, left: 5 });
    await expect(readStanding()).resolves.toEqual({ until: now + 1000, left: 5 });
    now += 1000;
    await expect(readStanding()).resolves.toEqual({ until: null, left: 5 });
    await expect(tryPin(PIN)).resolves.toEqual({ kind: "right" });
  });

  it("never waits longer than the rule when the clock goes back", async () => {
    await failTimes(4);
    await tryPin(WRONG);
    now -= 365 * 24 * 60 * 60 * 1000;
    await expect(tryPin(PIN)).resolves.toEqual({ kind: "wait", until: now + 30_000, left: 5 });
  });

  it("is over at the tenth wrong PIN, and the right one no longer opens", async () => {
    await failTimes(MOST_TRIES - 1);
    await expect(readProtection()).resolves.toBe("pin");
    await expect(tryPin(WRONG)).resolves.toEqual({ kind: "over" });
    await expect(readProtection()).resolves.toBe("over");
    now += 24 * 60 * 60 * 1000;
    await expect(tryPin(PIN)).resolves.toEqual({ kind: "over" });
  });

  it("stays over when the app closes in the middle of leaving the phone", async () => {
    await spendTries();
    await expect(readProtection()).resolves.toBe("over");
    await forgetPin();
    await expect(readProtection()).resolves.toBe("none");
  });

  it("does not take a broken record for a phone without a PIN", async () => {
    mockStore.set("app-pin", "{}");
    await expect(readProtection()).rejects.toThrow("broken");
  });
});
