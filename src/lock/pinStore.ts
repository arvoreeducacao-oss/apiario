import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";

import { toBase64Url } from "@/bytes/bytes";

import { appLock } from "../../modules/app-lock";
import { MOST_TRIES, waitAfter } from "./pin";

type StoredPin = {
  salt: string;
  rounds: number;
  key: string;
  failures: number;
  waitUntil: number;
};

export type Attempt =
  | { kind: "right" }
  | { kind: "wrong"; left: number }
  | { kind: "wait"; until: number; left: number }
  | { kind: "over" };

export type Standing = { until: number | null; left: number };

export type Protection = "none" | "pin" | "over";

const PIN = "app-pin";
const ROUNDS = 120_000;
const SALT_BYTES = 16;
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

let turn: Promise<unknown> = Promise.resolve();

function inTurn<Result>(task: () => Promise<Result>): Promise<Result> {
  const result = turn.then(task, task);
  turn = result.catch(() => undefined);
  return result;
}

function parse(text: string): StoredPin {
  const stored = JSON.parse(text) as Partial<StoredPin>;
  if (
    typeof stored.salt !== "string" ||
    typeof stored.key !== "string" ||
    typeof stored.rounds !== "number" ||
    typeof stored.failures !== "number" ||
    typeof stored.waitUntil !== "number"
  ) {
    throw new Error("The stored PIN is broken");
  }
  return stored as StoredPin;
}

async function load(): Promise<StoredPin | null> {
  const text = await SecureStore.getItemAsync(PIN, OPTIONS);
  return text === null ? null : parse(text);
}

async function store(pin: StoredPin): Promise<void> {
  await SecureStore.setItemAsync(PIN, JSON.stringify(pin), OPTIONS);
}

function waitLeft({ failures, waitUntil }: StoredPin, now: number): number {
  return Math.min(Math.max(waitUntil - now, 0), waitAfter(failures));
}

export async function readProtection(): Promise<Protection> {
  const stored = await load();
  if (!stored) {
    return "none";
  }
  return stored.failures >= MOST_TRIES ? "over" : "pin";
}

export function savePin(pin: string): Promise<void> {
  return inTurn(async () => {
    const salt = toBase64Url(Crypto.getRandomBytes(SALT_BYTES));
    const key = await appLock.stretch(pin, salt, ROUNDS);
    await store({ salt, rounds: ROUNDS, key, failures: 0, waitUntil: 0 });
  });
}

export function tryPin(pin: string): Promise<Attempt> {
  return inTurn(async () => {
    const stored = await load();
    if (!stored || stored.failures >= MOST_TRIES) {
      return { kind: "over" };
    }
    const now = Date.now();
    const left = waitLeft(stored, now);
    if (left > 0) {
      return { kind: "wait", until: now + left, left: MOST_TRIES - stored.failures };
    }
    const failures = stored.failures + 1;
    const wait = waitAfter(failures);
    await store({ ...stored, failures, waitUntil: now + wait });
    if ((await appLock.stretch(pin, stored.salt, stored.rounds)) === stored.key) {
      await store({ ...stored, failures: 0, waitUntil: 0 });
      return { kind: "right" };
    }
    if (failures >= MOST_TRIES) {
      return { kind: "over" };
    }
    return wait > 0
      ? { kind: "wait", until: now + wait, left: MOST_TRIES - failures }
      : { kind: "wrong", left: MOST_TRIES - failures };
  });
}

export async function readStanding(): Promise<Standing> {
  const stored = await load().catch(() => null);
  const now = Date.now();
  const wait = stored ? waitLeft(stored, now) : 0;
  return { until: wait > 0 ? now + wait : null, left: MOST_TRIES - (stored?.failures ?? 0) };
}

export function spendTries(): Promise<void> {
  return inTurn(async () => {
    const stored = await load();
    if (stored) {
      await store({ ...stored, failures: MOST_TRIES });
    }
  });
}

export function forgetPin(): Promise<void> {
  return inTurn(() => SecureStore.deleteItemAsync(PIN, OPTIONS));
}
