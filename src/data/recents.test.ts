import { TOOL_ORDER } from "@/tools/tools";

import {
  cleanTitle,
  continuePages,
  pageToRemember,
  readStoredPages,
  rememberPage,
  searchEverything,
} from "./recents";
import type { RecentPage } from "./types";

const page = (tool: RecentPage["tool"], title: string, visitedAt = 0): RecentPage => ({
  tool,
  title,
  url: `https://${tool}/${title}`,
  visitedAt,
});

describe("recent pages", () => {
  it("drops the name of the tool from the title", () => {
    expect(cleanTitle("Resumo da semana · Pólen", "polen")).toBe("Resumo da semana");
    expect(cleanTitle("Colmeia | Política de viagens", "colmeia")).toBe("Política de viagens");
    expect(cleanTitle("Pólen", "polen")).toBe("Pólen");
    expect(cleanTitle("Propolis", "propolis")).toBe("Própolis");
    expect(cleanTitle("", "favo")).toBe("Favo");
    expect(cleanTitle("(2) Pólen", "polen")).toBe("Pólen");
  });

  it("moves a page seen again to the top without repeating it", () => {
    const first = page("polen", "a", 1);
    const pages = rememberPage([page("colmeia", "b", 2), first], { ...first, visitedAt: 3 });
    expect(pages.map(({ title }) => title)).toEqual(["a", "b"]);
    expect(pages[0]?.visitedAt).toBe(3);
  });

  it("never keeps more than sixty pages", () => {
    const pages = Array.from({ length: 80 }, (_, index) => page("favo", `p${index}`));
    const kept = pages.reduce<RecentPage[]>(rememberPage, []);
    expect(kept).toHaveLength(60);
    expect(kept[0]?.title).toBe("p79");
  });

  it("offers the last page of every tool at home", () => {
    const pages = [
      page("polen", "a"),
      page("polen", "b"),
      ...TOOL_ORDER.filter((tool) => tool !== "polen").map((tool) => page(tool, "c")),
    ];
    expect(continuePages(pages).map(({ tool, title }) => `${tool} ${title}`)).toEqual([
      "polen a",
      "hive c",
      "zumzum c",
      "favo c",
      "colmeia c",
      "propolis c",
      "revoada c",
      "wiki c",
    ]);
  });

  it("prefers a page with its own name and keeps only one without", () => {
    const home = (visitedAt: number, path: string) => ({
      ...page("polen", "Pólen", visitedAt),
      url: `https://polen/${path}`,
    });
    const named = page("polen", "a", 1);
    const pages = [named, home(2, ""), home(3, "?new")].reduce<RecentPage[]>(rememberPage, []);
    expect(pages.map(({ visitedAt }) => visitedAt)).toEqual([3, 1]);
    expect(continuePages(pages)).toEqual([named]);
    expect(continuePages([home(3, "")])).toHaveLength(1);
  });
});

describe("search", () => {
  const pages = [page("colmeia", "Política de viagens"), page("polen", "Resumo da semana")];

  it("ignores accents and the order of the words", () => {
    expect(searchEverything("viagens politica", pages).pages).toEqual([pages[0]]);
    expect(searchEverything("propolis", pages).tools).toEqual(["propolis"]);
  });

  it("finds pages by the tool they live in", () => {
    expect(searchEverything("polen", pages)).toEqual({
      tools: ["polen"],
      pages: [pages[1]],
    });
  });

  it("leaves out a page that only has the name of the tool", () => {
    expect(searchEverything("", [page("hive", "Hive")]).pages).toEqual([]);
  });

  it("lists everything before anything is typed", () => {
    expect(searchEverything("  ", pages).tools).toEqual(TOOL_ORDER);
    expect(searchEverything("", pages).pages).toHaveLength(2);
  });
});

describe("stored pages", () => {
  it("survives a broken or old store", () => {
    expect(readStoredPages(null)).toEqual([]);
    expect(readStoredPages("{")).toEqual([]);
    expect(readStoredPages('{"a":1}')).toEqual([]);
    expect(readStoredPages('[{"tool":"gone","title":"x","url":"y","visitedAt":1}]')).toEqual(
      [],
    );
  });

  it("remembers a page with its own title", () => {
    expect(
      pageToRemember(
        "colmeia",
        {
          title: "Política de viagens · Colmeia",
          heading: "Viagens",
          url: "https://colmeia.northwind.example/doc/1",
        },
        7,
      ),
    ).toEqual({
      tool: "colmeia",
      title: "Política de viagens",
      url: "https://colmeia.northwind.example/doc/1",
      visitedAt: 7,
    });
  });

  it("reads the name on the screen when the tab only has the name of the tool", () => {
    const url = "https://propolis.northwind.example/r/1";
    const open = (title: string, heading: string) =>
      pageToRemember("propolis", { title, heading, url }, 0)?.title;
    expect(open("Própolis", "Acesso ao Metabase")).toBe("Acesso ao Metabase");
    expect(open("(1) Própolis", "")).toBe("Própolis");
  });

  it("does not remember the login or a broken address", () => {
    const open = (title: string, url: string) =>
      pageToRemember("polen", { title, heading: "", url }, 0);
    expect(open("Pólen", "https://polen.northwind.example/")?.title).toBe("Pólen");
    expect(open("Entrar na conta", "https://polen.northwind.example/login")).toBeNull();
    expect(open("Resumo", "http://polen.northwind.example/a")).toBeNull();
    expect(open("Resumo", "about:blank")).toBeNull();
    expect(open("Resumo", "")).toBeNull();
  });

  it("does not remember the page that only receives what was shared", () => {
    const open = (tool: RecentPage["tool"], url: string) =>
      pageToRemember(tool, { title: "Áudio compartilhado", heading: "", url }, 0);
    expect(open("zumzum", "https://zumzum.northwind.example/share")).toBeNull();
    expect(open("hive", "https://hive-ana.northwind.example/phone/?new=share&share=2")).toBeNull();
    expect(open("revoada", "https://revoada.northwind.example/#share=1f0c")).toBeNull();
    expect(open("revoada", "https://revoada.northwind.example/#share=1f0c&to=general")).toBeNull();
    expect(open("zumzum", "https://zumzum.northwind.example/meetings/7")).not.toBeNull();
    expect(open("wiki", "https://wiki.northwind.example/share")).not.toBeNull();
  });

  it("remembers a conversation that received something as the conversation alone", () => {
    const open = (tool: RecentPage["tool"], url: string) =>
      pageToRemember(tool, { title: "Estande", heading: "", url }, 0)?.url;
    expect(open("polen", "https://polen.northwind.example/c/7?compose=share")).toBe(
      "https://polen.northwind.example/c/7",
    );
    expect(open("propolis", "https://propolis.northwind.example/r/REQ-4?share=1&tab=notes")).toBe(
      "https://propolis.northwind.example/r/REQ-4?tab=notes",
    );
    expect(open("polen", "https://polen.northwind.example/c/7?compose=voice")).toBe(
      "https://polen.northwind.example/c/7?compose=voice",
    );
  });

  it("keeps the chat of the Hive and never its pairing code", () => {
    const open = (query: string) =>
      pageToRemember(
        "hive",
        { title: "Hive", heading: "Chat novo", url: `https://hive.example/phone/${query}` },
        0,
      )?.url;
    expect(open("?code=abc#x")).toBe("https://hive.example/phone/");
    expect(open("?open=a%20b&code=abc")).toBe("https://hive.example/phone/?open=a%20b");
  });
});
