import { readPageColors } from "./pageColors";

it("keeps the last color of each tool, and drops what is not a color of a tool", () => {
  expect(
    readPageColors(JSON.stringify({ favo: "#ffffff", polen: "red;", other: "#000000", hive: 3 })),
  ).toEqual({ favo: "#ffffff" });
});

it("starts empty without anything saved", () => {
  for (const saved of [null, "", "not json", "null"]) {
    expect(readPageColors(saved)).toEqual({});
  }
});
