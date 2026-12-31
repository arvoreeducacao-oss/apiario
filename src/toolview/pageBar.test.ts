import {
  barAfter,
  type BarRequest,
  choosingScript,
  coveredFoot,
  footScript,
  NO_BAR,
  PAGE_BAR_SCRIPT,
  readBarRequest,
  systemBarOf,
} from "./pageBar";

const HOUSE = '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9H4z"/></svg>';
const FULL_HOUSE = HOUSE.replace("M4 11", "M3 11");

type Bar = { version: number; show: (bar: unknown) => void; hide: () => void };

function openPage() {
  const sent: string[] = [];
  const page: { toolsAppBar?: Bar; [name: string]: unknown } = {
    ReactNativeWebView: { postMessage: (message: string) => sent.push(message) },
  };
  const run = () => new Function("window", PAGE_BAR_SCRIPT)(page);
  run();
  const bar = page.toolsAppBar;
  if (!bar) {
    throw new Error("the page has no bar");
  }
  return { bar, run, sent };
}

const showing = (bar: unknown) => readBarRequest(JSON.stringify({ type: "bar", do: "show", bar }));

it("carries the bar of the page", () => {
  const { bar, sent } = openPage();
  expect(bar.version).toBe(2);
  bar.show({
    items: [
      { id: "day", label: "Meu Dia", icon: HOUSE, iconOn: FULL_HOUSE },
      { id: "talks", label: "Conversas", icon: HOUSE, badge: 5 },
    ],
    active: "talks",
    action: { id: "search", label: "Buscar", icon: HOUSE },
  });
  bar.hide();
  expect(sent.map(readBarRequest)).toEqual([
    { do: "arrive" },
    {
      do: "show",
      bar: {
        items: [
          { id: "day", label: "Meu Dia", icon: HOUSE, iconOn: FULL_HOUSE, badge: 0 },
          { id: "talks", label: "Conversas", icon: HOUSE, iconOn: HOUSE, badge: 5 },
        ],
        active: "talks",
        action: { id: "search", label: "Buscar", icon: HOUSE },
      },
    },
    { do: "hide" },
  ]);
});

it("gives the color of the bar to an icon that names none", () => {
  const line = '<svg fill="none" stroke="currentColor"><path d="M4 11l8-7"/></svg>';
  const request = showing({
    items: [
      { id: "day", label: "Meu Dia", icon: '<svg viewBox="0 0 24 24"><path d="M4 11"/></svg>' },
      { id: "talks", label: "Conversas", icon: line },
    ],
  });
  expect(request).toMatchObject({
    bar: {
      items: [
        { icon: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M4 11"/></svg>' },
        { icon: line },
      ],
    },
  });
});

it("draws an icon at the size of the bar, and not at the size the page gave", () => {
  const sized =
    '<svg width="16" height="16" fill="none" viewBox="0 0 24 24"><path stroke-width="2" d="M4 11"/></svg>';
  expect(showing({ items: [{ id: "day", label: "Meu Dia", icon: sized }] })).toMatchObject({
    bar: {
      items: [
        { icon: '<svg fill="none" viewBox="0 0 24 24"><path stroke-width="2" d="M4 11"/></svg>' },
      ],
    },
  });
});

it("arrives once in each page", () => {
  const { run, sent } = openPage();
  run();
  expect(sent).toHaveLength(1);
});

describe("a bar with something wrong", () => {
  const item = { id: "day", label: "Meu Dia", icon: HOUSE };
  const drawn = { ...item, iconOn: HOUSE, badge: 0 };
  let complained: jest.SpyInstance;

  beforeEach(() => {
    complained = jest.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => complained.mockRestore());

  it("is drawn with what is right in it, and says what is not", () => {
    const talks = { id: "talks", label: "Conversas" };
    const picture = '<svg><image href="https://example.com/a.png"/></svg>';
    const right = { items: [drawn], active: null, action: null };
    const withoutIcon = { ...right, items: [drawn, { ...talks, icon: "", iconOn: "", badge: 0 }] };
    for (const [bar, expected] of [
      [{ items: [item, { ...talks, label: "" }] }, right],
      [{ items: [item, null] }, right],
      [{ items: [item, talks] }, withoutIcon],
      [{ items: [item, { ...talks, icon: "house" }] }, withoutIcon],
      [{ items: [item, { ...talks, icon: picture }] }, withoutIcon],
      [{ items: [item], action: { id: "new", label: "Nova conversa" } }, right],
    ]) {
      complained.mockClear();
      expect(showing(bar)).toEqual({ do: "show", bar: expected });
      expect(complained).toHaveBeenCalledTimes(1);
    }
  });

  it("keeps the first five places", () => {
    const items = Array.from({ length: 6 }, (_, index) => ({ ...item, id: `place-${index}` }));
    const request = showing({ items });
    expect(request?.do === "show" && request.bar.items.map(({ id }) => id)).toEqual(
      items.slice(0, 5).map(({ id }) => id),
    );
    expect(complained).toHaveBeenCalledTimes(1);
  });

  it("is refused out loud when there is no place to draw", () => {
    for (const bar of [null, {}, { items: [] }]) {
      complained.mockClear();
      expect(showing(bar)).toBeNull();
      expect(complained).toHaveBeenCalledTimes(1);
    }
  });

  it("does not complain about a bar without a mark and without a round button", () => {
    expect(showing({ items: [item], active: null, action: null })).not.toBeNull();
    expect(complained).not.toHaveBeenCalled();
  });
});

it("ignores a message that is not of the bar", () => {
  for (const message of ["", "null", '{"type":"bar"}', '{"type":"haptic","do":"hide"}']) {
    expect(readBarRequest(message)).toBeNull();
  }
});

it("covers the foot with the bar the system measured", () => {
  expect(coveredFoot(34, 83)).toBe(83);
  expect(coveredFoot(34, 0)).toBe(34);
  expect(coveredFoot(0, 0)).toBe(0);
});

it("tells the page the foot and the choice", () => {
  const styles: Record<string, string> = {};
  const documentGiven = {
    documentElement: {
      style: {
        setProperty: (name: string, value: string) => {
          styles[name] = value;
        },
      },
    },
  };
  new Function("document", footScript(90))(documentGiven);
  expect(styles).toEqual({ "--tools-app-foot": "90px" });

  const heard: unknown[] = [];
  class PageEvent {
    constructor(
      readonly type: string,
      readonly given: { detail: unknown },
    ) {}
  }
  const page = { dispatchEvent: (event: PageEvent) => heard.push([event.type, event.given.detail]) };
  new Function("window", "CustomEvent", choosingScript('a"b'))(page, PageEvent);
  expect(heard).toEqual([["toolsappbar", 'a"b']]);
});

describe("the bar the system gets", () => {
  const drawing = (svg: string) => `drawn ${svg.length}`;
  const day = { id: "day", label: "Meu Dia", icon: HOUSE, iconOn: FULL_HOUSE, badge: 2 };
  const drawnDay = { ...day, icon: drawing(HOUSE), iconOn: drawing(FULL_HOUSE) };

  it("has no empty field, because Expo drops a whole bar with a null inside", () => {
    const asked = readBarRequest(
      JSON.stringify({ type: "bar", do: "show", bar: { items: [day], active: null } }),
    );
    const bar = asked?.do === "show" ? systemBarOf(asked.bar, drawing) : null;
    expect(bar).toStrictEqual({ items: [drawnDay] });
  });

  it("has the mark and the round button when the page asks for them", () => {
    const action = { id: "search", label: "Buscar", icon: HOUSE };
    expect(systemBarOf({ items: [day], active: "day", action }, drawing)).toStrictEqual({
      items: [drawnDay],
      active: "day",
      action: { ...action, icon: drawing(HOUSE) },
    });
  });
});

describe("the mark of the bar", () => {
  const chats: BarRequest = {
    do: "show",
    bar: {
      items: ["chats", "drive"].map((id) => ({ id, label: id, icon: HOUSE, iconOn: HOUSE, badge: 0 })),
      active: "chats",
      action: { id: "new", label: "Nova conversa", icon: HOUSE },
    },
  };
  const shown = barAfter(NO_BAR, chats);

  it("follows the touch, and goes back when the page says it did not leave", () => {
    const touched = barAfter(shown, { do: "choose", id: "drive" });
    expect(touched.bar?.active).toBe("drive");
    expect(barAfter(touched, chats).bar?.active).toBe("chats");
  });

  it("stays when the person touches the round button", () => {
    expect(barAfter(shown, { do: "choose", id: "new" })).toBe(shown);
  });

  it("is gone in a new page, and stays in place while the bar is away", () => {
    expect(barAfter(shown, { do: "hide" })).toEqual({ ...shown, up: false });
    expect(barAfter(shown, { do: "arrive" })).toEqual({ page: 1, bar: null, up: false });
  });
});
