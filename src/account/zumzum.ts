import Constants from "expo-constants";

import { renewDictation } from "@/dictation/access";
import { TOOLS } from "@/tools/tools";

import { freshToken, readZumZumToken, saveZumZumToken } from "./account";

export class SignedOut extends Error {}

const SITE = TOOLS.zumzum.url ?? "";
const DEVICE = Constants.deviceName ?? "Celular";

async function newToken(): Promise<string> {
  const credential = await freshToken();
  if (!credential) {
    throw new SignedOut();
  }
  const response = await fetch(`${SITE}/api/app/sign-in`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ credential, label: DEVICE }),
  });
  if (response.status === 401 || response.status === 403) {
    throw new SignedOut();
  }
  const body = (await response.json()) as { token?: unknown };
  if (!response.ok || typeof body.token !== "string") {
    throw new Error(`ZumZum answered ${response.status}`);
  }
  await saveZumZumToken(body.token);
  renewDictation(body.token);
  return body.token;
}

async function sessionWith(token: string): Promise<string | null> {
  const response = await fetch(`${SITE}/api/app/session`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
  });
  if (response.status === 401) {
    return null;
  }
  const body = (await response.json()) as { url?: unknown };
  if (!response.ok || typeof body.url !== "string") {
    throw new Error(`ZumZum answered ${response.status}`);
  }
  return body.url;
}

async function sessionUrl(): Promise<string> {
  const saved = await readZumZumToken();
  const known = saved ? await sessionWith(saved) : null;
  const url = known ?? (await sessionWith(await newToken()));
  if (!url) {
    throw new SignedOut();
  }
  return url;
}

export async function zumzumToken(): Promise<string> {
  const saved = await readZumZumToken();
  return saved && (await sessionWith(saved)) ? saved : newToken();
}

export async function openZumZumSession(): Promise<string> {
  const { pathname, search } = new URL(await sessionUrl());
  const response = await fetch(`${SITE}${pathname}${search}`, { credentials: "include" });
  const redirected = new URL(response.url).pathname !== pathname;
  if (!redirected) {
    throw new Error(`ZumZum answered ${response.status} for the session`);
  }
  return SITE;
}
