import { hiveReplies } from "../../modules/hive-replies";
import { forgetHiveKey, needsHiveKey, readHiveMessage, takeHiveKey } from "./hiveKey";

jest.mock("../../modules/hive-replies", () => ({
  hiveReplies: {
    known: jest.fn(() => ({ host: "hive-ana.northwind.example", audience: "SHA256:ana" })),
    pair: jest.fn(async () => undefined),
    leave: jest.fn(async () => undefined),
  },
}));

const HOST = "hive-ana.northwind.example";

describe("the key the app keeps for the Hive", () => {
  it("reads only what the page of the Hive says to the app", () => {
    expect(readHiveMessage('{"type":"hive-app-ready","audience":"SHA256:ana"}')).toEqual({
      type: "hive-app-ready",
      audience: "SHA256:ana",
    });
    expect(readHiveMessage('{"type":"hive-app-code","code":"ABCD2345","expiresAt":1}')).toEqual({
      type: "hive-app-code",
      code: "ABCD2345",
    });
    expect(readHiveMessage('{"type":"hive-app-code","error":"no network"}')).toBeNull();
    expect(readHiveMessage('{"type":"record"}')).toBeNull();
    expect(readHiveMessage("null")).toBeNull();
    expect(readHiveMessage("not json")).toBeNull();
  });

  it("is asked for once per Hive", () => {
    expect(needsHiveKey(HOST, "SHA256:ana")).toBe(false);
    expect(needsHiveKey("hive-bia.northwind.example", "SHA256:ana")).toBe(true);
    expect(needsHiveKey(HOST, "SHA256:new")).toBe(true);
    jest.mocked(hiveReplies!.known).mockReturnValueOnce(null);
    expect(needsHiveKey(HOST, "SHA256:ana")).toBe(true);
  });

  it("never stops the app when the Hive does not answer", async () => {
    jest.mocked(hiveReplies!.pair).mockRejectedValueOnce(new Error("offline"));
    jest.mocked(hiveReplies!.leave).mockRejectedValueOnce(new Error("offline"));
    await expect(takeHiveKey(HOST, "ABCD2345")).resolves.toBeUndefined();
    await expect(forgetHiveKey()).resolves.toBeUndefined();
  });
});
