import { DEFAULT_PREFERENCES, readPreferences } from "./preferences";

describe("readPreferences", () => {
  it("starts with the notices off and leaves out the tool that already writes on Slack", () => {
    expect(readPreferences(null)).toEqual(DEFAULT_PREFERENCES);
    expect(DEFAULT_PREFERENCES.notices).toBe(false);
    expect(DEFAULT_PREFERENCES.noticesByTool).toEqual({
      hive: true,
      polen: true,
      zumzum: true,
      favo: true,
      colmeia: true,
      propolis: false,
      revoada: true,
      wiki: true,
    });
  });

  it("keeps what the person chose", () => {
    const chosen = {
      ...DEFAULT_PREFERENCES,
      notices: true,
      noticesByTool: { ...DEFAULT_PREFERENCES.noticesByTool, favo: false },
      vibration: false,
      home: ["favo", "hive", null, "polen", "zumzum", "colmeia"] as const,
    };
    expect(readPreferences(JSON.stringify(chosen))).toEqual(chosen);
  });

  it("fills a tool that was not stored yet", () => {
    const stored = JSON.stringify({ notices: true, noticesByTool: { hive: false } });
    const preferences = readPreferences(stored);
    expect(preferences.noticesByTool.hive).toBe(false);
    expect(preferences.noticesByTool.colmeia).toBe(true);
  });

  it("shows the whole honeycomb to who never chose the apps", () => {
    const stored = JSON.stringify({ notices: true, vibration: true });
    expect(readPreferences(stored).home).toEqual(DEFAULT_PREFERENCES.home);
  });

  it("ignores a broken value", () => {
    expect(readPreferences("{")).toEqual(DEFAULT_PREFERENCES);
    expect(readPreferences("null")).toEqual(DEFAULT_PREFERENCES);
    expect(readPreferences('{"notices":"yes"}').notices).toBe(false);
  });
});
