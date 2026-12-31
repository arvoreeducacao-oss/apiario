import { isLight, parseCssColor, toHex } from "./luminance";

describe("page color", () => {
  it("reads the formats a page reports", () => {
    expect(parseCssColor("#FEFEFC")).toEqual([254, 254, 252]);
    expect(parseCssColor("rgb(12, 12, 12)")).toEqual([12, 12, 12]);
    expect(parseCssColor("rgba(0, 0, 0, 0)")).toBeNull();
    expect(parseCssColor("oklch(0.2 0 0)")).toBeNull();
  });

  it("writes hex back", () => {
    expect(toHex([254, 254, 252])).toBe("#fefefc");
    expect(toHex([0, 8, 255])).toBe("#0008ff");
  });

  it("tells light pages from dark ones", () => {
    expect(isLight("#FEFEFC")).toBe(true);
    expect(isLight("#0C0C0C")).toBe(false);
  });
});
