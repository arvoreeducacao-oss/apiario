import { requireOptionalNativeModule } from "expo";

export type SharedFile = { name: string; mime: string; size: number };

export type SharedBatch = { id: string; tool: string; text: string; files: SharedFile[] };

type ShareInboxModule = {
  waiting: () => SharedBatch | null;
  read: (id: string, file: number, offset: number, length: number) => Promise<string>;
  remove: (id: string) => void;
};

export const shareInbox = requireOptionalNativeModule<ShareInboxModule>("ShareInbox");
