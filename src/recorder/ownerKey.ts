import AsyncStorage from "@react-native-async-storage/async-storage";

import { checkOwnerKey, type OwnerKey } from "./seal";
import { request } from "./site";

export type OwnerOutcome =
  | { kind: "ready"; owner: OwnerKey }
  | { kind: "changed"; owner: OwnerKey }
  | { kind: "no-key" }
  | { kind: "invalid" };

const KNOWN_KEY = "zumzum-owner-key";

function readKey(body: unknown): OwnerKey | null {
  const key = body as Partial<OwnerKey> | null;
  return typeof key?.email === "string" &&
    typeof key.version === "number" &&
    typeof key.publicIdentity === "string" &&
    typeof key.accountSignature === "string"
    ? { ...(key as OwnerKey), endorsement: key.endorsement ?? null }
    : null;
}

export async function knownOwner(): Promise<OwnerKey | null> {
  const stored = await AsyncStorage.getItem(KNOWN_KEY).catch(() => null);
  try {
    return stored ? readKey(JSON.parse(stored)) : null;
  } catch {
    return null;
  }
}

export function trustOwner(owner: OwnerKey): Promise<void> {
  return AsyncStorage.setItem(KNOWN_KEY, JSON.stringify(owner));
}

export async function fetchOwner(): Promise<OwnerOutcome> {
  const answer = await request("GET", "/api/e2e/me/public-key");
  if (answer.status === 404) {
    return { kind: "no-key" };
  }
  const owner = answer.status === 200 ? readKey(answer.body) : null;
  if (!owner) {
    throw new Error(`ZumZum answered ${answer.status} for the key`);
  }
  const known = await knownOwner();
  const check = checkOwnerKey(owner, known?.email === owner.email ? known : null);
  if (check === "invalid") {
    return { kind: "invalid" };
  }
  if (check === "changed") {
    return { kind: "changed", owner };
  }
  await trustOwner(owner);
  return { kind: "ready", owner };
}
