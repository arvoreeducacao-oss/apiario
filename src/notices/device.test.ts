import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { hiveCalls } from "../../modules/hive-replies/calls";
import { toolCards } from "../../modules/hive-replies/tool-cards";
import { isNewToken, linkDevice, unlinkDevice } from "./device";
import { forgetDevice, saveDevice } from "./service";

const mockStore = new Map<string, string>();

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async (key: string) => mockStore.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockStore.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockStore.delete(key);
  }),
}));

jest.mock("expo-notifications", () => ({
  AndroidImportance: { HIGH: 6 },
  getDevicePushTokenAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  unregisterForNotificationsAsync: jest.fn(async () => undefined),
}));

jest.mock("../../modules/hive-replies", () => ({ hiveReplies: {} }));

jest.mock("../../modules/hive-replies/calls", () => ({
  hiveCalls: { token: jest.fn(async () => null) },
}));

jest.mock("../../modules/hive-replies/tool-calls", () => ({ toolCalls: {} }));

jest.mock("../../modules/hive-replies/tool-cards", () => ({
  toolCards: { phone: jest.fn(async () => null), leave: jest.fn(async () => undefined) },
}));

jest.mock("./service", () => ({
  saveDevice: jest.fn(async () => ({ polen: true })),
  forgetDevice: jest.fn(async () => undefined),
}));

const nextToken = (data: string) =>
  jest.mocked(Notifications.getDevicePushTokenAsync).mockResolvedValueOnce({ type: "ios", data });

beforeEach(() => {
  mockStore.clear();
  jest.clearAllMocks();
});

describe("this phone in the notices service", () => {
  it("tells the service about the phone and answers the choices", async () => {
    nextToken("first");
    await expect(linkDevice()).resolves.toEqual({ polen: true });
    expect(saveDevice).toHaveBeenCalledWith(expect.objectContaining({ pushToken: "first", readsNotices: true }));
    expect(jest.mocked(saveDevice).mock.calls[0]?.[0]).not.toHaveProperty("previousToken");
  });

  it("sends the token that rings the phone when it has one", async () => {
    nextToken("first");
    await linkDevice();
    expect(saveDevice).toHaveBeenLastCalledWith(expect.objectContaining({ takesCalls: false }));
    expect(jest.mocked(saveDevice).mock.calls[0]?.[0]).not.toHaveProperty("callToken");
    if (!hiveCalls) {
      throw new Error("the calls are missing");
    }
    jest.mocked(hiveCalls.token).mockResolvedValueOnce("rings");
    nextToken("first");
    await linkDevice();
    expect(saveDevice).toHaveBeenLastCalledWith(expect.objectContaining({ callToken: "rings", takesCalls: true }));
  });

  it("says how to put a card on the lock screen when the phone can show one", async () => {
    nextToken("first");
    await linkDevice();
    expect(jest.mocked(saveDevice).mock.calls[0]?.[0]).not.toHaveProperty("cardToken");
    if (!toolCards) {
      throw new Error("the cards are missing");
    }
    jest.mocked(toolCards.phone).mockResolvedValueOnce({ token: "starts", key: "opens" });
    nextToken("first");
    await linkDevice();
    expect(saveDevice).toHaveBeenLastCalledWith(
      expect.objectContaining({ cardToken: "starts", cardKey: "opens" }),
    );
    await unlinkDevice();
    expect(toolCards.leave).toHaveBeenCalled();
  });

  it("rings an Android phone by the token of the notices", async () => {
    const system = jest.replaceProperty(Platform, "OS", "android");
    nextToken("first");
    await linkDevice();
    system.restore();
    expect(saveDevice).toHaveBeenCalledWith(
      expect.objectContaining({ pushToken: "first", platform: "android", takesCalls: true }),
    );
  });

  it("replaces the token that changed", async () => {
    nextToken("first");
    nextToken("second");
    await linkDevice();
    await linkDevice();
    expect(saveDevice).toHaveBeenLastCalledWith(
      expect.objectContaining({ pushToken: "second", previousToken: "first" }),
    );
  });

  it("does not keep a token the service did not take", async () => {
    nextToken("first");
    jest.mocked(saveDevice).mockRejectedValueOnce(new Error("offline"));
    await expect(linkDevice()).rejects.toThrow("offline");
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it("stops the notices on this phone even when the service does not answer", async () => {
    nextToken("first");
    await linkDevice();
    jest.mocked(forgetDevice).mockRejectedValueOnce(new Error("offline"));
    await unlinkDevice();
    expect(Notifications.unregisterForNotificationsAsync).toHaveBeenCalled();
    expect(mockStore.size).toBe(0);
  });

  it("only takes a token for new when the phone did not just give it", async () => {
    nextToken("first");
    jest.mocked(saveDevice).mockRejectedValueOnce(new Error("offline"));
    const link = linkDevice().catch(() => null);
    await expect(isNewToken("first")).resolves.toBe(false);
    await expect(isNewToken("second")).resolves.toBe(true);
    await link;
  });

  it("ends off when the person turns it on and off in a hurry", async () => {
    nextToken("first");
    const on = linkDevice();
    const off = unlinkDevice();
    await Promise.all([on, off]);
    expect(forgetDevice).toHaveBeenCalledWith("first");
    expect(mockStore.size).toBe(0);
  });
});
