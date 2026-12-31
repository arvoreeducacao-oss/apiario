import type { HiveCall } from "../../modules/hive-replies/calls";

import { stateLine } from "./line";

const call: HiveCall = {
  id: "one",
  title: "Release notes",
  phase: "listening",
  startedAt: 0,
  words: "",
  said: "",
  answers: [],
  muted: false,
  speaker: false,
  hears: true,
};

describe("what the call is doing", () => {
  it("invites the person to speak only when it can hear", () => {
    expect(stateLine(call)).toBe("Pode falar");
    expect(stateLine({ ...call, muted: true })).toBe("Seu microfone está mudo");
    expect(stateLine({ ...call, hears: false })).toBe("Toque em uma resposta ou digite");
  });

  it("does not invite the person to speak while they type", () => {
    expect(stateLine(call, true)).toBe("Microfone em pausa");
    expect(stateLine({ ...call, phase: "waiting" }, true)).toBe("O chat está respondendo");
  });

  it("says when the words are on their way and when the chat works on them", () => {
    expect(stateLine({ ...call, phase: "speaking", muted: true })).toBe("Falando");
    expect(stateLine({ ...call, phase: "sending" })).toBe("Passando para o chat");
    expect(stateLine({ ...call, phase: "waiting" })).toBe("O chat está respondendo");
  });
});
