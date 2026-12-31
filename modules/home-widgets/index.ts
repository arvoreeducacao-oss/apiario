import { type EventSubscription, requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

export type KeptNotice = {
  id: string;
  tool: string;
  title: string;
  body: string;
  url: string;
  at: number;
};

export type PlacedWidget = {
  id: number;
  kind: string;
  look: string;
  width: number;
  height: number;
};

export type KeptWidget = { id: string; title: string; read: boolean };

type PinnedWidgets = {
  placed: () => PlacedWidget[];
  saveLook: (id: number, kind: string, look: string) => void;
  canAdd: () => boolean;
  inWorkProfile: () => boolean;
  add: (kind: string, look: string) => boolean;
  preview: (kind: string, look: string, width: number, height: number) => Promise<string | null>;
};

type HomeWidgetsModule = {
  notices: () => KeptNotice[];
  keepNotice: (notice: KeptNotice) => void;
  removeNotices: (ids: string[]) => void;
  takeAsked: () => string | null;
  showApp: (app: { home: string[]; noticesOn: boolean }) => void;
  showRecording: (recording: { recordedMs: number; runningSince: number | null } | null) => void;
  showSample: (contents: string | null) => void;
  widgetsLinked: () => boolean;
  widgetsKey: () => string | null;
  linkWidgets: (token: string, service: string) => void;
  unlinkWidgets: () => Promise<void>;
  readWidgets: () => Promise<KeptWidget[]>;
  addListener: (event: "onAsk", listener: () => void) => EventSubscription;
};

export const homeWidgets = requireOptionalNativeModule<HomeWidgetsModule>("HomeWidgets");

export const pinnedWidgets =
  Platform.OS === "android"
    ? requireOptionalNativeModule<PinnedWidgets>("HomeWidgets")
    : null;
