import { hiveReplies } from "../../modules/hive-replies";

export type HiveMessage =
  | { type: "hive-app-ready"; audience: string }
  | { type: "hive-app-code"; code: string };

export const ASK_HIVE_CODE_SCRIPT = `window.dispatchEvent(new Event("hive-app-asks-code")); true;`;

export function readHiveMessage(data: string): HiveMessage | null {
  try {
    const message = JSON.parse(data) as Record<string, unknown> | null;
    if (message?.type === "hive-app-ready" && typeof message.audience === "string") {
      return { type: message.type, audience: message.audience };
    }
    if (message?.type === "hive-app-code" && typeof message.code === "string") {
      return { type: message.type, code: message.code };
    }
    return null;
  } catch {
    return null;
  }
}

export function needsHiveKey(host: string, audience: string): boolean {
  if (!hiveReplies) {
    return false;
  }
  const known = hiveReplies.known();
  return known?.host !== host || known.audience !== audience;
}

export async function takeHiveKey(host: string, code: string): Promise<void> {
  await hiveReplies?.pair(host, code).catch(() => undefined);
}

export async function forgetHiveKey(): Promise<void> {
  await hiveReplies?.leave().catch(() => undefined);
}
