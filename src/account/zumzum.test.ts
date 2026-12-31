import { openZumZumSession } from "./zumzum";

jest.mock("./account", () => ({
  freshToken: jest.fn(async () => "google"),
  readZumZumToken: jest.fn(async () => "device"),
  saveZumZumToken: jest.fn(async () => undefined),
}));

const SITE = "https://zumzum.northwind.example";
const LINK = "/api/app/session?code=abc.1.def";

const answer = (status: number, url: string, body: unknown = {}) =>
  ({ status, ok: status < 400, url, json: async () => body }) as Response;

describe("opening a ZumZum session", () => {
  const request = jest.fn();

  beforeEach(() => {
    request.mockReset();
    globalThis.fetch = request;
    request.mockResolvedValueOnce(
      answer(200, `${SITE}/api/app/session`, { url: `https://notes.northwind.example${LINK}` }),
    );
  });

  it("follows the link in the address the app uses, whatever host the server names", async () => {
    request.mockResolvedValueOnce(answer(401, "https://notes.northwind.example/"));
    await expect(openZumZumSession()).resolves.toBe(SITE);
    expect(request).toHaveBeenLastCalledWith(`${SITE}${LINK}`, { credentials: "include" });
  });

  it("fails when the link is refused instead of redirecting", async () => {
    request.mockResolvedValueOnce(answer(401, `${SITE}${LINK}`));
    await expect(openZumZumSession()).rejects.toThrow("401");
  });
});
