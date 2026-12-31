import { requireOptionalNativeModule } from "expo";

export type HiveKey = { host: string; audience: string };

export type HiveNotice = { id: string; url: string };

export type ToolNotice = { title: string; message: string; body: string };

type HiveRepliesModule = {
  known: () => HiveKey | null;
  pair: (host: string, code: string) => Promise<void>;
  leave: () => Promise<void>;
  show?: (notice: HiveNotice) => Promise<boolean>;
  showTool?: (notice: ToolNotice) => Promise<boolean>;
  dismiss?: (ids: string[]) => void;
};

export const hiveReplies = requireOptionalNativeModule<HiveRepliesModule>("HiveReplies");
