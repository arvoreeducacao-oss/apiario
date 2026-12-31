import type * as Lock from "./lock";
import type * as PinStore from "./pinStore";

type Handlers = { onAway: () => void; onBack: (event: { errand: boolean }) => void };

const mockHandlers: Partial<Handlers> = {};
const mockLift = jest.fn(async () => undefined);
const mockBringBack = jest.fn(async () => undefined);
const mockLeave = jest.fn(async () => undefined);
const mockConfirm = jest.fn(async () => ({ success: true }));
const mockLevel = jest.fn(async () => 1);
const mockPins = {
  readProtection: jest.fn<Promise<PinStore.Protection>, []>(),
  tryPin: jest.fn<Promise<PinStore.Attempt>, [string]>(),
  savePin: jest.fn(async () => undefined),
  spendTries: jest.fn(async () => undefined),
  forgetPin: jest.fn(async () => undefined),
};

jest.mock("react-native", () => ({ AppState: { currentState: "active" } }));

jest.mock("expo-local-authentication", () => ({
  SecurityLevel: { NONE: 0 },
  getEnrolledLevelAsync: () => mockLevel(),
  authenticateAsync: () => mockConfirm(),
}));

jest.mock("../../modules/app-lock", () => ({
  appLock: {
    addListener: (name: keyof Handlers, handler: never) => {
      mockHandlers[name] = handler;
    },
    lift: () => mockLift(),
    bringBack: () => mockBringBack(),
  },
}));

jest.mock("./leavePhone", () => ({ leavePhone: () => mockLeave() }));

jest.mock("./pinStore", () => mockPins);

const PIN = "402917";
let lock: typeof Lock;

const away = () => mockHandlers.onAway?.();
const back = (errand = false) => mockHandlers.onBack?.({ errand });
const status = () => lock.currentLock().status;

async function start(protection: PinStore.Protection): Promise<void> {
  mockPins.readProtection.mockResolvedValue(protection);
  jest.isolateModules(() => {
    lock = jest.requireActual<typeof Lock>("./lock");
  });
  await lock.prepareLock();
}

async function startOpen(): Promise<void> {
  await start("pin");
  mockPins.tryPin.mockResolvedValueOnce({ kind: "right" });
  await lock.unlock(PIN);
}

beforeEach(() => {
  jest.clearAllMocks();
  globalThis.requestAnimationFrame = (run) => {
    run(0);
    return 0;
  };
});

describe("opening the app", () => {
  it("asks for the PIN, and loads nothing before it", async () => {
    await start("pin");
    expect(lock.currentLock()).toMatchObject({ status: "locked", entered: false });
    mockPins.tryPin.mockResolvedValueOnce({ kind: "wrong", left: 9 });
    await lock.unlock("111111");
    expect(lock.currentLock()).toMatchObject({ status: "locked", entered: false });
    mockPins.tryPin.mockResolvedValueOnce({ kind: "right" });
    await lock.unlock(PIN);
    expect(lock.currentLock()).toMatchObject({ status: "open", entered: true });
  });

  it("asks again when the person leaves and comes back", async () => {
    await startOpen();
    away();
    expect(status()).toBe("locked");
    back();
    expect(status()).toBe("locked");
  });

  it("locks on the way back even when nobody saw the person leave", async () => {
    await startOpen();
    back();
    expect(status()).toBe("locked");
  });

  it("does not ask after the file picker or the camera the app itself opened", async () => {
    await startOpen();
    away();
    back(true);
    expect(status()).toBe("open");
    expect(mockLift).toHaveBeenCalledTimes(1);
  });

  it("keeps asking when an errand comes back to an app that was already locked", async () => {
    await startOpen();
    away();
    back();
    away();
    back(true);
    expect(status()).toBe("locked");
    expect(mockLift).toHaveBeenCalledTimes(1);
  });
});

describe("a dialog that was open when the person left", () => {
  it("comes back only after the right PIN", async () => {
    await startOpen();
    mockBringBack.mockClear();
    away();
    back();
    mockPins.tryPin.mockResolvedValueOnce({ kind: "wrong", left: 9 });
    await lock.unlock("111111");
    expect(mockBringBack).not.toHaveBeenCalled();
    mockPins.tryPin.mockResolvedValueOnce({ kind: "right" });
    await lock.unlock(PIN);
    expect(mockBringBack).toHaveBeenCalledTimes(1);
  });
});

describe("creating a PIN", () => {
  it("needs the lock of the phone to confirm the person", async () => {
    await start("none");
    expect(status()).toBe("new");
    mockConfirm.mockResolvedValueOnce({ success: false });
    await expect(lock.createPin(PIN)).resolves.toBe("not-confirmed");
    expect(mockPins.savePin).not.toHaveBeenCalled();
    await expect(lock.createPin(PIN)).resolves.toBe("saved");
    expect(status()).toBe("open");
  });

  it("does not open on a phone without a screen lock", async () => {
    await start("none");
    mockLevel.mockResolvedValueOnce(0);
    await expect(lock.createPin(PIN)).resolves.toBe("no-phone-lock");
    expect(mockConfirm).not.toHaveBeenCalled();
    expect(status()).toBe("new");
  });

  it("refuses an easy PIN and never replaces the PIN of a locked app", async () => {
    await start("none");
    await expect(lock.createPin("123456")).resolves.toBe("failed");
    await start("pin");
    await expect(lock.createPin(PIN)).resolves.toBe("failed");
    expect(mockPins.savePin).not.toHaveBeenCalled();
  });
});

describe("leaving the phone", () => {
  it("signs out of everything before the forgotten PIN goes away", async () => {
    await start("pin");
    const steps: string[] = [];
    mockPins.spendTries.mockImplementationOnce(async () => void steps.push("spend"));
    mockLeave.mockImplementationOnce(async () => void steps.push("leave"));
    mockPins.forgetPin.mockImplementationOnce(async () => void steps.push("forget"));
    await lock.forgotPin();
    expect(steps).toEqual(["spend", "leave", "forget"]);
    expect(lock.currentLock()).toMatchObject({ status: "new", entered: false, erased: true });
  });

  it("signs out at the tenth wrong PIN", async () => {
    await start("pin");
    mockPins.tryPin.mockResolvedValueOnce({ kind: "over" });
    await lock.unlock("111111");
    expect(mockLeave).toHaveBeenCalledTimes(1);
    expect(status()).toBe("new");
  });

  it("finishes what an earlier run left in the middle", async () => {
    await start("over");
    expect(mockLeave).toHaveBeenCalledTimes(1);
    expect(status()).toBe("new");
  });
});

describe("changing the PIN", () => {
  it("needs the current PIN and stops when the person leaves the app", async () => {
    await startOpen();
    lock.startChange();
    mockPins.tryPin.mockResolvedValueOnce({ kind: "wrong", left: 9 });
    await expect(lock.changePin("111111", "770412")).resolves.toBe(false);
    expect(mockPins.savePin).not.toHaveBeenCalled();
    away();
    expect(lock.currentLock()).toMatchObject({ status: "locked", changing: false });
    await expect(lock.changePin(PIN, "770412")).resolves.toBe(false);
  });

  it("saves the new PIN", async () => {
    await startOpen();
    lock.startChange();
    mockPins.tryPin.mockResolvedValueOnce({ kind: "right" });
    await expect(lock.changePin(PIN, "770412")).resolves.toBe(true);
    expect(mockPins.savePin).toHaveBeenCalledWith("770412");
    expect(lock.currentLock()).toMatchObject({ status: "open", changing: false });
  });
});
