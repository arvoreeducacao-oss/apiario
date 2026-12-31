import { saveWidgetPhone, ServiceRefusal } from "@/notices/service";

import { homeWidgets } from "../../modules/home-widgets";
import { linkWidgetPhone, readNewWidget } from "./widgetPhone";

jest.mock("@/notices/service", () => {
  class ServiceRefusal extends Error {
    readonly status: number;
    constructor(status: number) {
      super();
      this.status = status;
    }
  }
  return { SERVICE: "https://notices.test", ServiceRefusal, saveWidgetPhone: jest.fn() };
});

jest.mock("../../modules/home-widgets", () => {
  let linked = false;
  let keys = 1;
  return {
    pinnedWidgets: null,
    homeWidgets: {
      takeAsked: () => null,
      widgetsLinked: () => linked,
      widgetsKey: () => `key-${keys}`,
      linkWidgets: jest.fn(() => {
        linked = true;
      }),
      unlinkWidgets: jest.fn(async () => {
        linked = false;
        keys += 1;
      }),
      readWidgets: async () => [],
    },
  };
});

const save = jest.mocked(saveWidgetPhone);

beforeEach(async () => {
  await homeWidgets?.unlinkWidgets();
  jest.clearAllMocks();
});

it("signs this phone up once, even when asked twice at the same time", async () => {
  save.mockResolvedValue("fw_1");
  await Promise.all([linkWidgetPhone(), linkWidgetPhone()]);
  await linkWidgetPhone();
  expect(save).toHaveBeenCalledTimes(1);
  expect(homeWidgets?.linkWidgets).toHaveBeenCalledWith("fw_1", "https://notices.test");
});

it("makes a new key when the one of this phone belongs to another account", async () => {
  save.mockRejectedValueOnce(new ServiceRefusal(409)).mockResolvedValueOnce("fw_2");
  await linkWidgetPhone();
  const [first, second] = save.mock.calls.map(([key]) => key);
  expect(first).not.toBe(second);
  expect(homeWidgets?.linkWidgets).toHaveBeenCalledWith("fw_2", "https://notices.test");
});

it("tries again later when the service does not answer", async () => {
  save.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce("fw_3");
  await expect(linkWidgetPhone()).rejects.toThrow("offline");
  await linkWidgetPhone();
  expect(homeWidgets?.linkWidgets).toHaveBeenCalledTimes(1);
});

it("hears only the widget the person has just put on the phone", () => {
  expect(readNewWidget('{"type":"polen-widget-on-phone","id":"w_1","title":"Reuniões"}')).toEqual({
    id: "w_1",
    title: "Reuniões",
  });
  for (const message of ["", "null", "[]", '{"type":"polen-widget-on-phone"}', '{"type":"other","id":"w","title":"t"}']) {
    expect(readNewWidget(message)).toBeNull();
  }
});
