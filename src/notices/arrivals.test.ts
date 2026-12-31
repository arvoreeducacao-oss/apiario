import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { hiveReplies } from "../../modules/hive-replies";
import { onNoticeArrival } from "./arrivals";

jest.mock("../../modules/hive-replies", () => ({
  hiveReplies: { show: jest.fn(async () => true), showTool: jest.fn(async () => true) },
}));

jest.mock("expo-notifications", () => ({
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  scheduleNotificationAsync: jest.fn(async () => "shown"),
}));

const target = { tool: "favo", url: "https://crm.northwind.example/" };

const arrive = (type: string, data: unknown = target) =>
  jest.mocked(Notifications.addNotificationReceivedListener).mock.lastCall?.[0]({
    request: { trigger: { type }, content: { title: "Title", body: "Body", data } },
  } as unknown as Notifications.Notification);

beforeEach(() => jest.clearAllMocks());

describe("a notice that arrives with the app open", () => {
  it("is shown by the app on Android, in the channel of the tool", () => {
    jest.replaceProperty(Platform, "OS", "android");
    const land = jest.fn();
    onNoticeArrival(land);
    arrive("push");
    expect(land).toHaveBeenCalledWith(target);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
      content: { title: "Title", body: "Body", data: target },
      trigger: { channelId: "favo" },
    });
  });

  it("brings the question of a Hive chat, and the plain words when there is none", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const chat = {
      id: "needs:chat:1",
      tool: "hive",
      url: "https://hive-ana.northwind.example/phone/?open=chat",
    };
    onNoticeArrival(jest.fn());
    arrive("push", chat);
    await Promise.resolve();
    expect(hiveReplies?.show).toHaveBeenCalledWith({ id: chat.id, url: chat.url });
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    jest.mocked(hiveReplies!.show!).mockResolvedValueOnce(false);
    arrive("push", chat);
    await new Promise<void>((done) => setImmediate(() => done()));
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });

  it("brings the private part of a notice, and never repeats the plain words of a quiet one", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const settled = () => new Promise<void>((done) => setImmediate(() => done()));
    const sealed = { ...target, id: "message-1", ticket: "fn_1" };
    onNoticeArrival(jest.fn());
    arrive("push", sealed);
    await settled();
    expect(hiveReplies?.showTool).toHaveBeenCalledWith({
      title: "Title",
      message: "Body",
      body: JSON.stringify(sealed),
    });
    jest.mocked(hiveReplies!.showTool!).mockResolvedValue(false);
    arrive("push", { ...sealed, quiet: true });
    await settled();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    arrive("push", sealed);
    await settled();
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });

  it("is shown by the system on iPhone", () => {
    jest.replaceProperty(Platform, "OS", "ios");
    const land = jest.fn();
    onNoticeArrival(land);
    arrive("push");
    expect(land).toHaveBeenCalledTimes(1);
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it("does not repeat the one the app itself showed", () => {
    const land = jest.fn();
    onNoticeArrival(land);
    arrive("channel");
    expect(land).not.toHaveBeenCalled();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});
