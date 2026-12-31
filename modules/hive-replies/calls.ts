import { type EventSubscription, requireOptionalNativeModule } from "expo";

export type CallPhase = "speaking" | "listening" | "sending" | "waiting";

export type HiveCall = {
  id: string;
  title: string;
  phase: CallPhase;
  startedAt: number;
  words: string;
  said: string;
  answers: string[];
  muted: boolean;
  speaker: boolean;
  hears: boolean;
};

type HiveCallsModule = {
  level: () => number;
  current: () => Promise<HiveCall | null>;
  token: () => Promise<string | null>;
  allow: () => Promise<boolean>;
  rehearse: (title: string, line: string) => Promise<void>;
  answer: (text: string) => Promise<void>;
  mute: (muted: boolean) => Promise<void>;
  type: (typing: boolean) => Promise<void>;
  speaker: (on: boolean) => Promise<void>;
  hangUp: () => Promise<void>;
  addListener: {
    (event: "onCall", listener: (told: { call: HiveCall | null }) => void): EventSubscription;
    (event: "onCallToken", listener: () => void): EventSubscription;
  };
};

export const hiveCalls = requireOptionalNativeModule<HiveCallsModule>("HiveCalls");
