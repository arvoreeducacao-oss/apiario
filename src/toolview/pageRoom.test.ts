import {
  askingControl,
  companyOf,
  faceOf,
  PAGE_ROOM_SCRIPT,
  type PageRoom,
  readRoomRequest,
} from "./pageRoom";

type Heard = { type: string; detail: unknown };

type Rooms = { show: (room: unknown) => void; leave: () => void };

class PageEvent {
  readonly detail: unknown;

  constructor(
    readonly type: string,
    given: { detail: unknown },
  ) {
    this.detail = given.detail;
  }
}

function openPage() {
  const sent: string[] = [];
  const heard: Heard[] = [];
  const page: { toolsAppRoom?: Rooms; [name: string]: unknown } = {
    ReactNativeWebView: { postMessage: (message: string) => sent.push(message) },
    dispatchEvent: ({ type, detail }: PageEvent) => heard.push({ type, detail }),
  };
  const run = (script: string) => new Function("window", "CustomEvent", script)(page, PageEvent);
  run(PAGE_ROOM_SCRIPT);
  const rooms = page.toolsAppRoom;
  if (!rooms) {
    throw new Error("the page has no rooms");
  }
  return { heard, rooms, run, sent };
}

const room: PageRoom = {
  title: "Sala",
  people: ["Bia", "Caio"],
  since: 1_700_000_000_000,
  muted: false,
  connected: true,
};

it("carries the room the page is in, and the moment it leaves", () => {
  const { rooms, sent } = openPage();
  rooms.show(room);
  rooms.leave();
  expect(sent.map(readRoomRequest)).toEqual([
    { do: "arrive" },
    { do: "show", room },
    { do: "leave" },
  ]);
});

it("hands the page what the person asked on the card", () => {
  const { heard, run } = openPage();
  run(askingControl("microphone"));
  run(askingControl("leave"));
  expect(heard).toEqual([
    { type: "toolsapproomready", detail: undefined },
    { type: "toolsapproomcontrol", detail: "microphone" },
    { type: "toolsapproomcontrol", detail: "leave" },
  ]);
});

it("does nothing on a page without rooms", () => {
  expect(() => new Function("window", askingControl("leave"))({})).not.toThrow();
});

it("arrives once when the script runs again on the same page", () => {
  const { run, sent } = openPage();
  run(PAGE_ROOM_SCRIPT);
  expect(sent).toHaveLength(1);
});

it("ignores a room it cannot draw", () => {
  for (const given of [
    null,
    [],
    {},
    { ...room, title: " " },
    { ...room, people: "Bia" },
    { ...room, people: [1] },
    { ...room, since: "now" },
    { ...room, since: Number.NaN },
    { ...room, muted: undefined },
    { ...room, connected: 1 },
  ]) {
    expect(readRoomRequest(JSON.stringify({ type: "room", do: "show", room: given }))).toBeNull();
  }
  for (const message of ["", "null", "[]", '{"type":"room"}', '{"type":"recorder","do":"leave"}']) {
    expect(readRoomRequest(message)).toBeNull();
  }
});

it("cuts what does not fit and sends whole milliseconds", () => {
  const long = { ...room, title: "S".repeat(90), people: ["B".repeat(90)], since: 1000.6 };
  expect(readRoomRequest(JSON.stringify({ type: "room", do: "show", room: long }))).toEqual({
    do: "show",
    room: { ...room, title: "S".repeat(40), people: ["B".repeat(24)], since: 1001 },
  });
});

it.each([
  [[], "Só você"],
  [["Bia"], "Bia"],
  [["Bia", "Caio"], "Bia e Caio"],
  [["Bia", "Caio", "Davi"], "Bia, Caio e mais 1"],
  [["Bia", "", "Davi"], "Bia e Davi"],
  [["Bia Magalhães", "Valentina", "Davi"], "Bia Magalhães e mais 2"],
])("names who is in the room: %j", (people, line) => {
  expect(companyOf(people)).toBe(line);
});

it("never starts the clock in the future", () => {
  expect(faceOf({ ...room, since: Date.now() + 60_000 }).since).toBeLessThanOrEqual(Date.now());
});
