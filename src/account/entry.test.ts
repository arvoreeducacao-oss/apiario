import {
  formEntry,
  hashAfter,
  isDoorClosed,
  isLoginPage,
  needsAccount,
  putHashScript,
} from "./entry";

const FAVO = "https://favo.northwind.example";

it("sends the token to the tool and asks for the page the person wanted", () => {
  const entry = formEntry("favo", `${FAVO}/deals?owner=1`, "a.b+c");
  expect(entry).toMatchObject({
    uri: `${FAVO}/api/auth/app`,
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  expect(Object.fromEntries(new URLSearchParams(entry?.body))).toEqual({
    credential: "a.b+c",
    return_to: "/deals?owner=1",
  });
});

it("signs in to Revoada at its own address", () => {
  const entry = formEntry("revoada", "https://revoada.northwind.example/", "t");
  expect(entry?.uri).toBe("https://revoada.northwind.example/auth/app");
  expect(needsAccount("revoada")).toBe(true);
});

it("keeps what comes after the # for when the tool opens", () => {
  const entry = formEntry("revoada", "https://revoada.northwind.example/#share=1&to=c2", "t");
  expect(new URLSearchParams(entry?.body).get("return_to")).toBe("/");
  expect(entry && hashAfter(entry)).toBe("#share=1&to=c2");
  expect(hashAfter({ uri: "https://revoada.northwind.example/#share=1" })).toBe("");
});

it("waits for the tool to take its own # before it puts ours", () => {
  jest.useFakeTimers();
  const location = { hash: "#token=abc" };
  new Function("location", "setTimeout", putHashScript("#share=1"))(location, setTimeout);
  jest.advanceTimersByTime(300);
  expect(location.hash).toBe("#token=abc");
  location.hash = "";
  jest.advanceTimersByTime(100);
  expect(location.hash).toBe("#share=1");
  jest.useRealTimers();
});

it("uses the name each tool gives to the page", () => {
  const body = formEntry("polen", "https://polen.northwind.example/drive", "t")?.body;
  expect(new URLSearchParams(body).get("next")).toBe("/drive");
});

it("keeps the Hive out and has no form for ZumZum", () => {
  expect(needsAccount("hive")).toBe(false);
  expect(needsAccount("zumzum")).toBe(true);
  expect(formEntry("zumzum", "https://meetings.northwind.example/", "t")).toBeNull();
});

it("knows a login page from one that explains a refusal", () => {
  expect(isLoginPage("favo", `${FAVO}/login?next=%2Fdeals`)).toBe(true);
  expect(isLoginPage("favo", `${FAVO}/login?conta=sem-acesso`)).toBe(false);
  expect(isLoginPage("favo", `${FAVO}/login?error=rejected`)).toBe(false);
  expect(isLoginPage("colmeia", "https://colmeia.northwind.example/sign-in?auth_error=x")).toBe(false);
  expect(isLoginPage("polen", "https://polen.northwind.example/login")).toBe(false);
  expect(isLoginPage("favo", "")).toBe(false);
});

it("tells a tool without the app sign-in from a page that is missing", () => {
  const door = { uri: `${FAVO}/api/auth/app`, method: "POST" as const };
  expect(isDoorClosed(door, 404)).toBe(true);
  expect(isDoorClosed(door, 503)).toBe(true);
  expect(isDoorClosed(door, 401)).toBe(false);
  expect(isDoorClosed({ uri: FAVO }, 404)).toBe(false);
});
