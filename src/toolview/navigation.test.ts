import {
  destinationFor,
  homeOf,
  isSameHost,
  parseHiveAddress,
  parseHiveLink,
  parseHiveQrCode,
  toolForHost,
} from "./navigation";

const POLEN = "polen.northwind.example";

describe("where a link goes", () => {
  it("stays inside the current tool", () => {
    expect(destinationFor(`https://${POLEN}/drive`, "polen", POLEN)).toEqual({
      kind: "stay",
    });
    expect(destinationFor("about:blank", "polen", POLEN)).toEqual({ kind: "stay" });
  });

  it("opens another tool of ours in its own cell", () => {
    expect(destinationFor("https://favo.northwind.example/x", "polen", POLEN)).toEqual({
      kind: "tool",
      tool: "favo",
    });
  });

  it("flags the Google sign in, which refuses embedded browsers", () => {
    expect(
      destinationFor("https://accounts.google.com/o/oauth2/v2/auth", "polen", POLEN),
    ).toEqual({ kind: "login" });
  });

  it("enters again when the door of the network asks for its own login", () => {
    expect(
      destinationFor(
        "https://team.cloudflareaccess.com/cdn-cgi/access/login/polen.northwind.example",
        "polen",
        POLEN,
      ),
    ).toEqual({ kind: "login" });
  });

  it("sends everything else to the system", () => {
    for (const url of [
      "https://example.com",
      "https://notcloudflareaccess.com",
      "mailto:a@b.co",
      "not a url",
    ]) {
      expect(destinationFor(url, "polen", POLEN)).toEqual({ kind: "external" });
    }
  });

  it("opens every address of ZumZum in the address the app signs in to", () => {
    for (const host of ["meetings.northwind.example", "notes.northwind.example"]) {
      const shared = `https://${host}/n/1?a=2#t`;
      expect(destinationFor(shared, "zumzum", "zumzum.northwind.example")).toEqual({
        kind: "tool",
        tool: "zumzum",
      });
      expect(homeOf("zumzum", shared)).toBe("https://zumzum.northwind.example/n/1?a=2#t");
    }
    expect(homeOf("polen", `https://${POLEN}/drive`)).toBe(`https://${POLEN}/drive`);
  });

  it("opens the previous address of Favo in the new one", () => {
    const notice = "https://crm.northwind.example/deals/1";
    expect(destinationFor(notice, "favo", "favo.northwind.example")).toEqual({
      kind: "tool",
      tool: "favo",
    });
    expect(homeOf("favo", "https://crm.northwind.example/deals/1?pane=chat")).toBe(
      "https://favo.northwind.example/deals/1?pane=chat",
    );
  });

  it("does not trust a host that only looks like ours", () => {
    expect(toolForHost("polen.northwind.example.example.com")).toBeNull();
    expect(toolForHost("evil-polen.northwind.example")).toBeNull();
  });
});

describe("the Hive link", () => {
  it("keeps the server and the pairing code", () => {
    expect(parseHiveLink(" https://hive.example.com/phone/?code=ABCD1234 ")).toBe(
      "https://hive.example.com/phone/?code=ABCD1234",
    );
  });

  it("accepts the server address alone", () => {
    expect(parseHiveLink("https://hive.example.com")).toBe(
      "https://hive.example.com/phone/",
    );
  });

  it("refuses anything that is not https", () => {
    for (const text of ["http://hive.example.com", "ABCD1234", "", "javascript:1"]) {
      expect(parseHiveLink(text)).toBeNull();
    }
  });
});

describe("the QR code the Hive shows", () => {
  it("opens the server with the pairing code", () => {
    expect(
      parseHiveQrCode("https://hive.example.com/phone/?code=ABCD1234#token=ABCD1234"),
    ).toBe("https://hive.example.com/phone/?code=ABCD1234");
  });

  it("refuses a QR code from anywhere else", () => {
    for (const data of [
      "https://menu.example.com/?code=ABCD1234",
      "https://hive.example.com/phone/",
      "http://hive.example.com/phone/?code=ABCD1234",
      "WIFI:S:office;T:WPA;P:secret;;",
      "ABCD1234",
      "",
    ]) {
      expect(parseHiveQrCode(data)).toBeNull();
    }
  });
});

describe("parseHiveAddress", () => {
  it("keeps the address without the code", () => {
    expect(parseHiveAddress("https://hive.example/phone/?code=abc")).toBe(
      "https://hive.example/phone/",
    );
    expect(parseHiveAddress("http://hive.example")).toBeNull();
    expect(parseHiveAddress("hive")).toBeNull();
  });
});

it("hears a page only from the same host", () => {
  expect(isSameHost("https://zumzum.example/n/1", "https://zumzum.example/")).toBe(true);
  expect(isSameHost("https://zumzum.example.evil/", "https://zumzum.example/")).toBe(false);
  expect(isSameHost("", "")).toBe(false);
  expect(isSameHost("about:blank", "https://zumzum.example/")).toBe(false);
});
