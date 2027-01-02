import {
  type DictationPhone,
  dictationView,
  type PageDictationView,
  pageDictationScript,
  readDictationRequest,
  showingDictation,
} from "./pageDictation";

type Dictation = {
  version: number;
  phone: DictationPhone;
  view: PageDictationView | null;
  open: () => void;
  close: () => void;
  openSettings: () => void;
};

class PageEvent {
  readonly detail: unknown;

  constructor(
    readonly type: string,
    given: { detail: unknown },
  ) {
    this.detail = given.detail;
  }
}

function openPage(phone: DictationPhone = "ios") {
  const sent: string[] = [];
  const heard: string[] = [];
  const page: { toolsAppDictation?: Dictation; [name: string]: unknown } = {
    ReactNativeWebView: { postMessage: (message: string) => sent.push(message) },
    dispatchEvent: ({ type }: PageEvent) => heard.push(type),
  };
  const run = (script: string) => new Function("window", "CustomEvent", script)(page, PageEvent);
  run(pageDictationScript(phone));
  const dictation = page.toolsAppDictation;
  if (!dictation) {
    throw new Error("the page has no dictation");
  }
  return { dictation, heard, run, sent };
}

const state = {
  microphone: "granted",
  keyboard: true,
  openAccess: false,
  signedIn: true,
} as const;

it("carries what the page asks about the keyboard", () => {
  const { dictation, heard, sent } = openPage();
  dictation.open();
  dictation.openSettings();
  dictation.close();
  expect(heard).toEqual(["toolsappdictationready"]);
  expect(sent.map(readDictationRequest)).toEqual([
    { do: "open" },
    { do: "settings" },
    { do: "close" },
  ]);
});

it("says which phone it is, in a version a page with only the iPhone steps does not know", () => {
  expect(openPage("ios").dictation).toMatchObject({ version: 1, phone: "ios" });
  expect(openPage("android").dictation).toMatchObject({ version: 2, phone: "android" });
});

it("tells the page what is on, and never the key", () => {
  const { dictation, heard, run } = openPage();
  expect(dictation.view).toBeNull();
  run(showingDictation(dictationView(state, true)));
  expect(dictation.view).toEqual({
    microphone: "granted",
    keyboard: true,
    openAccess: false,
    connected: true,
  });
  expect(heard).toEqual(["toolsappdictationready", "toolsappdictation"]);
});

it.each([
  "",
  "null",
  "{}",
  '{"type":"dictation"}',
  '{"type":"dictation","do":"save"}',
  '{"type":"recorder","do":"open"}',
])("ignores %s", (data) => {
  expect(readDictationRequest(data)).toBeNull();
});
