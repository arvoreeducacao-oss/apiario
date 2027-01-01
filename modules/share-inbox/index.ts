import { requireOptionalNativeModule } from "expo";

export type SharedFile = { name: string; mime: string; size: number };

export type SharedBatch = {
  id: string;
  tool: string;
  talk: string;
  text: string;
  files: SharedFile[];
};

export type Talk = {
  id: string;
  title: string;
  note?: string;
  at?: number;
  state?: "works" | "waits";
};

type ShareInboxModule = {
  waiting: () => SharedBatch | null;
  read: (id: string, file: number, offset: number, length: number) => Promise<string>;
  remove: (id: string) => void;
  keepTalks: (tool: string, talks: Talk[]) => void;
  offerTalk: (tool: string, id: string) => void;
  forgetTalks: () => void;
};

export const shareInbox = requireOptionalNativeModule<ShareInboxModule>("ShareInbox");
