import type { SystemBarContent } from "../../modules/system-bar";

export type PageBarAction = { id: string; label: string; icon: string };

export type PageBarItem = PageBarAction & { iconOn: string; badge: number };

export type PageBar = {
  items: PageBarItem[];
  active: string | null;
  action: PageBarAction | null;
};

export type BarRequest = { do: "arrive" | "hide" } | { do: "show"; bar: PageBar };

export type DrawnBar = { page: number; bar: PageBar | null; up: boolean };

export const NO_BAR: DrawnBar = { page: 0, bar: null, up: false };

const MOST_ITEMS = 5;
const NAME_LIMIT = 40;
const ICON_LIMIT = 8000;
const DRAWS_ONLY_SHAPES = /^<svg[\s>](?![\s\S]*<(?:image|use|foreignObject|script|style)\b)/i;
const WITHOUT_FILL = /^<svg(?![^>]*\sfill=)/i;
const ROOT = /^<svg[^>]*>/i;
const ROOT_SIZE = /\s(?:width|height)=(?:"[^"]*"|'[^']*')/gi;

export const PAGE_BAR_SCRIPT = `
(function () {
  if (window.toolsAppBar) { return true; }
  function ask(message) {
    message.type = "bar";
    window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
  window.toolsAppBar = {
    version: 2,
    show: function (bar) { ask({ do: "show", bar: bar }); },
    hide: function () { ask({ do: "hide" }); }
  };
  ask({ do: "arrive" });
})();
true;
`;

export function barAfter(
  drawn: DrawnBar,
  change: BarRequest | { do: "choose"; id: string },
): DrawnBar {
  switch (change.do) {
    case "arrive":
      return { page: drawn.page + 1, bar: null, up: false };
    case "hide":
      return { ...drawn, up: false };
    case "show":
      return { ...drawn, bar: change.bar, up: true };
    case "choose":
      return drawn.bar?.items.some(({ id }) => id === change.id)
        ? { ...drawn, bar: { ...drawn.bar, active: change.id } }
        : drawn;
  }
}

export function systemBarOf(
  { items, active, action }: PageBar,
  draw: (svg: string) => string,
): SystemBarContent {
  return {
    items: items.map((item) => ({ ...item, icon: draw(item.icon), iconOn: draw(item.iconOn) })),
    ...(active !== null && { active }),
    ...(action && { action: { ...action, icon: draw(action.icon) } }),
  };
}

export const coveredFoot = (foot: number, barHeight: number): number =>
  Math.max(foot, barHeight);

export const footScript = (covered: number): string =>
  `document.documentElement.style.setProperty("--tools-app-foot","${covered}px");true;`;

export const choosingScript = (id: string): string =>
  `window.dispatchEvent(new CustomEvent("toolsappbar",{detail:${JSON.stringify(id)}}));true;`;

type Loose = Record<string, unknown>;

const isLoose = (value: unknown): value is Loose => typeof value === "object" && value !== null;

const isName = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= NAME_LIMIT;

function readIcon(value: unknown): string | null {
  if (typeof value !== "string" || value.length > ICON_LIMIT || !DRAWS_ONLY_SHAPES.test(value)) {
    return null;
  }
  return value
    .replace(WITHOUT_FILL, '<svg fill="currentColor"')
    .replace(ROOT, (root) => root.replace(ROOT_SIZE, ""));
}

const complain = (about: string) => console.error(`toolsAppBar: ${about}`);

function readPlace(value: unknown): Omit<PageBarAction, "icon"> | null {
  return isLoose(value) && isName(value.id) && isName(value.label)
    ? { id: value.id, label: value.label }
    : null;
}

function readAction(value: unknown): PageBarAction | null {
  const place = readPlace(value);
  const icon = isLoose(value) ? readIcon(value.icon) : null;
  if (place && icon) {
    return { ...place, icon };
  }
  if (value !== undefined && value !== null) {
    complain("the round button needs an id, a label and an icon");
  }
  return null;
}

function readItem(value: unknown, index: number): PageBarItem | null {
  const place = readPlace(value);
  if (!place || !isLoose(value)) {
    complain(`item ${index} needs an id and a label`);
    return null;
  }
  const icon = readIcon(value.icon);
  if (!icon) {
    complain(`item ${index} came without an icon the app can draw`);
  }
  const { badge } = value;
  return {
    ...place,
    icon: icon ?? "",
    iconOn: readIcon(value.iconOn) ?? icon ?? "",
    badge: typeof badge === "number" && badge > 0 ? Math.floor(badge) : 0,
  };
}

function readBar(value: unknown): PageBar | null {
  const asked = isLoose(value) && Array.isArray(value.items) ? value.items : [];
  if (asked.length > MOST_ITEMS) {
    complain(`${asked.length} items, and only the first ${MOST_ITEMS} fit`);
  }
  const items = asked.slice(0, MOST_ITEMS).flatMap((item, index) => readItem(item, index) ?? []);
  if (!isLoose(value) || items.length === 0) {
    complain("no item to draw");
    return null;
  }
  return {
    items,
    active: isName(value.active) ? value.active : null,
    action: readAction(value.action),
  };
}

export function readBarRequest(data: string): BarRequest | null {
  try {
    const message: unknown = JSON.parse(data);
    if (!isLoose(message) || message.type !== "bar") {
      return null;
    }
    if (message.do === "arrive" || message.do === "hide") {
      return { do: message.do };
    }
    const bar = message.do === "show" ? readBar(message.bar) : null;
    return bar && { do: "show", bar };
  } catch {
    return null;
  }
}
