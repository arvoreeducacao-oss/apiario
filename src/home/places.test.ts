import { TOOL_ORDER } from "@/tools/tools";

import {
  DEFAULT_PLACES,
  type HomePlaces,
  describePlaces,
  isDefault,
  isSamePick,
  readPlaces,
  slotOf,
  takeOut,
  toolsOutside,
  trade,
} from "./places";

describe("readPlaces", () => {
  it("starts with the honeycomb full", () => {
    expect(readPlaces(undefined)).toEqual(DEFAULT_PLACES);
    expect(readPlaces("hive")).toEqual(DEFAULT_PLACES);
    expect(isDefault(readPlaces(null))).toBe(true);
  });

  it("keeps the order and the empty places the person left", () => {
    const chosen = ["favo", null, "hive", "polen", null, "zumzum"];
    expect(readPlaces(JSON.parse(JSON.stringify(chosen)))).toEqual(chosen);
  });

  it("drops a tool that repeats or that the app does not know", () => {
    expect(readPlaces(["hive", "hive", "leaf", 3])).toEqual([
      "hive",
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it("never reads more places than the honeycomb has", () => {
    expect(readPlaces([...DEFAULT_PLACES, "hive", "polen"])).toEqual(DEFAULT_PLACES);
  });
});

describe("changing the honeycomb", () => {
  it("trades two apps of the home", () => {
    const places = trade(DEFAULT_PLACES, { place: 0 }, { place: 3 });
    expect(places.slice(0, 4)).toEqual(["favo", "polen", "zumzum", "hive"]);
    expect(trade(places, { place: 3 }, { place: 0 })).toEqual(DEFAULT_PLACES);
  });

  it("moves an app to an empty place", () => {
    const places = trade(takeOut(DEFAULT_PLACES, 5), { place: 0 }, { place: 5 });
    expect(places).toEqual([null, "polen", "zumzum", "favo", "colmeia", "hive"]);
  });

  it("puts an app from outside in the place of another, from either side", () => {
    const places = takeOut(DEFAULT_PLACES, 0);
    const expected: HomePlaces = [null, "hive", "zumzum", "favo", "colmeia", "propolis"];
    expect(trade(places, { tool: "hive" }, { place: 1 })).toEqual(expected);
    expect(trade(places, { place: 1 }, { tool: "hive" })).toEqual(expected);
    expect(toolsOutside(expected)).toContain("polen");
  });

  it("never loses or repeats an app", () => {
    const places = trade(DEFAULT_PLACES, { place: 1 }, { place: 1 });
    expect(places).toEqual(DEFAULT_PLACES);
    const outside = takeOut(DEFAULT_PLACES, 2);
    expect([...outside, ...toolsOutside(outside)].filter(Boolean).sort()).toEqual(
      [...TOOL_ORDER].sort(),
    );
  });
});

it("knows where each app lives, and which ones have no place", () => {
  expect(slotOf(DEFAULT_PLACES, "favo")).toBe("right");
  expect(slotOf(takeOut(DEFAULT_PLACES, 3), "favo")).toBeNull();
});

it("compares what the person picked", () => {
  expect(isSamePick(null, { place: 0 })).toBe(false);
  expect(isSamePick({ place: 0 }, { place: 0 })).toBe(true);
  expect(isSamePick({ place: 0 }, { place: 1 })).toBe(false);
  expect(isSamePick({ tool: "hive" }, { tool: "hive" })).toBe(true);
  expect(isSamePick({ tool: "hive" }, { place: 0 })).toBe(false);
});

it("says the apps of the home in the order they appear", () => {
  expect(describePlaces(DEFAULT_PLACES)).toBe(
    "Hive, Pólen, ZumZum, Favo, Colmeia e Própolis",
  );
  expect(describePlaces([null, "favo", null, null, null, null])).toBe("Favo");
  expect(describePlaces([null, null, null, null, null, null])).toBe("Nenhum app");
});
