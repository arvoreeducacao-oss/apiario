import { Platform } from "react-native";

import { freshToken } from "@/account/account";
import { company } from "@/company/company";
import type { ToolId } from "@/tools/tools";

import { type NoticeChoices, readChoices } from "./notice";

export const SERVICE = process.env.EXPO_PUBLIC_NOTICES_URL ?? company.notices;
const REQUEST_LIMIT_MS = 8000;

export type Device = {
  pushToken: string;
  platform: "android" | "ios";
  appVersion?: string;
  previousToken?: string;
  callToken?: string;
  takesCalls?: boolean;
  readsNotices?: boolean;
  cardToken?: string;
  cardKey?: string;
};

export class ServiceRefusal extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`The notices service answered ${status}`);
    this.status = status;
  }
}

async function send(method: "PUT" | "DELETE", path: string, body: unknown): Promise<unknown> {
  const token = await freshToken();
  if (!token) {
    throw new Error("The notices service needs a signed in person");
  }
  const response = await fetch(`${SERVICE}${path}`, {
    method,
    credentials: "omit",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_LIMIT_MS),
  });
  if (!response.ok) {
    throw new ServiceRefusal(response.status);
  }
  return response.status === 204 ? null : response.json();
}

export async function saveDevice(device: Device): Promise<NoticeChoices> {
  return readChoices(await send("PUT", "/v1/device", device));
}

export async function forgetDevice(pushToken: string): Promise<void> {
  await send("DELETE", "/v1/device", { pushToken });
}

export async function saveChoice(tool: ToolId, enabled: boolean): Promise<void> {
  await send("PUT", `/v1/preferences/${tool}`, { enabled });
}

export async function saveWidgetPhone(key: string): Promise<string> {
  const platform = Platform.OS === "ios" ? "ios" : "android";
  const { token } = (await send("PUT", "/v1/widgets/phone", { key, platform })) as { token?: unknown };
  if (typeof token !== "string") {
    throw new Error("The notices service sent no widget token");
  }
  return token;
}
