import * as Notifications from "expo-notifications";

import { onNoticeTap, openedByNotice } from "./taps";

jest.mock("expo-notifications", () => ({
  DEFAULT_ACTION_IDENTIFIER: "default",
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  clearLastNotificationResponse: jest.fn(),
  getLastNotificationResponse: jest.fn(() => null),
}));

const DEAL = "https://crm.northwind.example/deals/1";
const URL_OF_PAGE = "https://polen.northwind.example/approvals/1";

const tap = (
  identifier: string,
  data: unknown = { tool: "polen", url: URL_OF_PAGE },
  actionIdentifier = "default",
) =>
  ({
    actionIdentifier,
    notification: { request: { identifier, content: { data } } },
  }) as unknown as Notifications.NotificationResponse;

const nextTap = (response: Notifications.NotificationResponse) =>
  jest.mocked(Notifications.addNotificationResponseReceivedListener).mock.lastCall?.[0](response);

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});

afterEach(() => jest.useRealTimers());

describe("tapping a notice", () => {
  it("opens the page that started the app, once", () => {
    const open = jest.fn();
    jest.mocked(Notifications.getLastNotificationResponse).mockReturnValueOnce(tap("a"));
    onNoticeTap(open);
    jest.runAllTimers();
    nextTap(tap("a"));
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith({ tool: "polen", url: URL_OF_PAGE });
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled();
  });

  it("tells when a notice started the app", () => {
    expect(openedByNotice()).toBe(false);
    jest.mocked(Notifications.getLastNotificationResponse).mockReturnValueOnce(tap("a"));
    expect(openedByNotice()).toBe(true);
    jest
      .mocked(Notifications.getLastNotificationResponse)
      .mockReturnValueOnce(tap("a", { tool: "polen", url: "https://example.com" }));
    expect(openedByNotice()).toBe(false);
  });

  it("opens each notice tapped with the app open", () => {
    const open = jest.fn();
    onNoticeTap(open);
    nextTap(tap("a"));
    nextTap(tap("b"));
    expect(open).toHaveBeenCalledTimes(2);
  });

  it("stays closed when a button of the notice was the one pressed", () => {
    const open = jest.fn();
    onNoticeTap(open);
    nextTap(tap("a", undefined, "option.0"));
    expect(open).not.toHaveBeenCalled();
    nextTap(tap("a"));
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("opens the page a button of the notice points at", () => {
    const open = jest.fn();
    const data = { tool: "favo", url: DEAL, opens: { call: `${DEAL}?call=1`, bad: "https://example.com" } };
    onNoticeTap(open);
    nextTap(tap("a", data, "bad"));
    nextTap(tap("a", data, "reply"));
    expect(open).not.toHaveBeenCalled();
    nextTap(tap("a", data, "call"));
    expect(open).toHaveBeenCalledWith({ tool: "favo", url: `${DEAL}?call=1` });
  });

  it("does not open a page outside the tools", () => {
    const open = jest.fn();
    onNoticeTap(open);
    nextTap(tap("a", { tool: "polen", url: "https://example.com" }));
    expect(open).not.toHaveBeenCalled();
  });
});
