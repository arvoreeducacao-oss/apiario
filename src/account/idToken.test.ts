import { toBase64Url, utf8 } from "@/bytes/bytes";

import { isCompanyAccount, isUsable, readCredential } from "./idToken";

const ISSUED = 1_800_000_000;

const tokenWith = (claims: object) => `h.${toBase64Url(utf8(JSON.stringify(claims)))}.s`;

describe("readCredential", () => {
  it("reads who the token belongs to", () => {
    const token = tokenWith({ email: "ana@northwind.example", name: "Ana Conceição", iat: ISSUED });
    expect(readCredential(token)).toEqual({
      token,
      issuedAt: ISSUED * 1000,
      person: { email: "ana@northwind.example", name: "Ana Conceição" },
    });
  });

  it("shows the e-mail when the account has no name", () => {
    const token = tokenWith({ email: "ana@northwind.example", iat: ISSUED });
    expect(readCredential(token)?.person.name).toBe("ana@northwind.example");
  });

  it("refuses what is not a token", () => {
    for (const text of ["", "a.b", "a.%%.c", tokenWith({ iat: ISSUED }), tokenWith({ email: "a@b.c" })]) {
      expect(readCredential(text)).toBeNull();
    }
  });
});

it("uses a token only while every tool still takes it", () => {
  const credential = { token: "t", issuedAt: 0, person: { email: "", name: "" } };
  expect(isUsable(credential, 7 * 60 * 1000)).toBe(true);
  expect(isUsable(credential, 8 * 60 * 1000)).toBe(false);
});

it("takes only company accounts", () => {
  const from = (email: string) => isCompanyAccount({ email, name: "" });
  expect(from("ana@northwind.example")).toBe(true);
  expect(from("ana@Northwind.example")).toBe(true);
  expect(from("ana@gmail.com")).toBe(false);
  expect(from("ana@northwind.example.evil.com")).toBe(false);
});
