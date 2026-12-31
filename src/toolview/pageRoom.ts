import type { RoomControl, RoomFace } from "../../modules/room-card";

export type PageRoom = {
  title: string;
  people: string[];
  since: number;
  muted: boolean;
  connected: boolean;
};

export type RoomRequest = { do: "arrive" } | { do: "leave" } | { do: "show"; room: PageRoom };

const TITLE_MAX = 40;
const NAME_MAX = 24;
const PEOPLE_MAX = 200;
const LINE_MAX = 22;

export const PAGE_ROOM_SCRIPT = `
(function () {
  if (window.toolsAppRoom) { return true; }
  function ask(message) {
    message.type = "room";
    window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
  function tell(name, detail) {
    window.dispatchEvent(new CustomEvent(name, { detail: detail }));
  }
  window.toolsAppRoom = {
    version: 1,
    show: function (room) { ask({ do: "show", room: room }); },
    leave: function () { ask({ do: "leave" }); }
  };
  window.__toolsAppRoomApp = {
    control: function (control) { tell("toolsapproomcontrol", control); }
  };
  ask({ do: "arrive" });
  tell("toolsapproomready");
})();
true;
`;

export const askingControl = (control: RoomControl): string =>
  `window.__toolsAppRoomApp&&window.__toolsAppRoomApp.control(${JSON.stringify(control)});true;`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readRoom(value: unknown): PageRoom | null {
  if (!isRecord(value)) {
    return null;
  }
  const { title, people, since, muted, connected } = value;
  if (
    typeof title !== "string" ||
    title.trim() === "" ||
    !Array.isArray(people) ||
    !people.every((name) => typeof name === "string") ||
    typeof since !== "number" ||
    !Number.isFinite(since) ||
    since <= 0 ||
    typeof muted !== "boolean" ||
    typeof connected !== "boolean"
  ) {
    return null;
  }
  return {
    title: title.trim().slice(0, TITLE_MAX),
    people: people.slice(0, PEOPLE_MAX).map((name: string) => name.trim().slice(0, NAME_MAX)),
    since: Math.round(since),
    muted,
    connected,
  };
}

export function readRoomRequest(data: string): RoomRequest | null {
  try {
    const message: unknown = JSON.parse(data);
    if (!isRecord(message) || message.type !== "room") {
      return null;
    }
    if (message.do === "arrive" || message.do === "leave") {
      return { do: message.do };
    }
    const room = message.do === "show" ? readRoom(message.room) : null;
    return room && { do: "show", room };
  } catch {
    return null;
  }
}

export function companyOf(people: readonly string[]): string {
  const names = people.filter((name) => name !== "");
  const [first, second] = names;
  if (first === undefined) {
    return "Só você";
  }
  if (second === undefined) {
    return first;
  }
  const rest = names.length - 2;
  const both = rest === 0 ? `${first} e ${second}` : `${first}, ${second} e mais ${rest}`;
  return both.length > LINE_MAX ? `${first} e mais ${names.length - 1}` : both;
}

export const faceOf = ({ title, people, since, muted, connected }: PageRoom): RoomFace => ({
  title,
  people: companyOf(people),
  since: Math.min(since, Date.now()),
  muted,
  connected,
});
