import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { AppState } from "react-native";

import { loadPerson } from "@/account/account";
import { SignedOut } from "@/account/zumzum";
import { isTool } from "@/tools/tools";

import { toolCards } from "../../modules/hive-replies/tool-cards";
import { recorder, type RecorderStatus } from "../../modules/meeting-recorder";
import {
  assertSender,
  deliver,
  DeliveryRefused,
  isDelivered,
  newRecording,
  type Recording,
} from "./delivery";
import { fetchOwner, knownOwner, type OwnerOutcome, trustOwner } from "./ownerKey";
import type { OwnerKey } from "./seal";
import { request, transcribe } from "./site";

export type StoredRecording = Recording & { refused: string | null };

export type RecordedMeeting = Pick<Recording, "title" | "eventId">;

export type StartOutcome =
  | "started"
  | "unsupported"
  | "not-allowed"
  | "signed-out"
  | "no-key"
  | "offline"
  | "failed"
  | { changedKey: OwnerKey };

export type RecordingsView = {
  status: RecorderStatus | null;
  waiting: readonly StoredRecording[];
  offline: boolean;
  delivered: { meetingId: string } | null;
};

const STORE = "recordings";
const WHOLE_FILE = 2 ** 31 - 1;
const RETRY_MS = [5_000, 15_000, 60_000, 300_000];

const recordings = new Map<string, StoredRecording>();
const listeners = new Set<() => void>();
let view: RecordingsView = { status: null, waiting: [], offline: false, delivered: null };
let running: Promise<void> | null = null;
let again = false;
let failures = 0;
let retry: ReturnType<typeof setTimeout> | undefined;
let prepared: Promise<void> | null = null;

function show(next: Partial<RecordingsView>): void {
  view = { ...view, ...next, waiting: [...recordings.values()] };
  for (const listener of listeners) {
    listener();
  }
}

export function currentView(): RecordingsView {
  return view;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function persist(): Promise<void> {
  await AsyncStorage.setItem(STORE, JSON.stringify([...recordings.values()]));
}

async function update(id: string, change: Partial<StoredRecording>): Promise<void> {
  const current = recordings.get(id);
  if (current) {
    recordings.set(id, { ...current, ...change });
    show({});
    await persist();
  }
}

async function forget(id: string): Promise<void> {
  recordings.delete(id);
  await persist();
  await recorder.remove(id);
}

async function refreshOwner(): Promise<OwnerKey | null> {
  const outcome = await fetchOwner();
  return outcome.kind === "ready" ? outcome.owner : null;
}

async function send(recording: StoredRecording): Promise<void> {
  const { id, mime } = recording;
  try {
    const person = await loadPerson();
    if (person) {
      assertSender(recording, person.email);
    }
    const sent = await deliver(recording, {
      request,
      refreshOwner,
      random: (length) => Crypto.getRandomBytes(length),
      read: (target, offset, length) => recorder.read(target, offset, length),
      transcribe: (_, grant) =>
        transcribe({ mime, bytes: () => recorder.read(id, 0, WHOLE_FILE) }, grant),
      save: async ({ closed, recordedMs: _recordedMs, ...progress }) => {
        await update(id, progress);
        if (closed) {
          recorder.tell(id, "sending", progress.sentBytes);
        }
      },
    });
    if (isDelivered(sent)) {
      if (sent.meetingId) {
        recorder.tell(id, "sent");
      }
      await forget(id);
      show({ delivered: sent.meetingId ? { meetingId: sent.meetingId } : null });
    }
  } catch (error) {
    if (!(error instanceof DeliveryRefused)) {
      throw error;
    }
    await update(id, { refused: error.message });
    recorder.tell(id, "held");
  }
}

async function sendAll(): Promise<void> {
  let failed = false;
  do {
    again = false;
    for (const { id, refused } of [...recordings.values()]) {
      const recording = recordings.get(id);
      if (recording && refused === null) {
        await send(recording).catch(() => {
          failed = true;
        });
      }
    }
  } while (again && !failed);
  clearTimeout(retry);
  failures = failed ? failures + 1 : 0;
  if (failed) {
    retry = setTimeout(sync, RETRY_MS[Math.min(failures, RETRY_MS.length) - 1]);
  }
  show({ offline: failed });
  if ([...recordings.values()].every(({ refused }) => refused !== null)) {
    await recorder.release();
  }
}

export function sync(): void {
  if (running) {
    again = true;
    return;
  }
  running = sendAll().finally(() => {
    running = null;
    if (again && failures === 0) {
      sync();
    }
  });
}

function recordedNow({ recordedMs, runningSince }: RecorderStatus): number {
  return runningSince === null ? recordedMs : recordedMs + Date.now() - runningSince;
}

async function follow(status: RecorderStatus): Promise<void> {
  show({ status });
  await update(status.id, {
    recordedMs: recordedNow(status),
    closed: status.state === "stopped",
  });
  sync();
}

async function restore(): Promise<void> {
  const stored = await AsyncStorage.getItem(STORE).catch(() => null);
  const live = recorder.status();
  for (const recording of JSON.parse(stored ?? "[]") as StoredRecording[]) {
    const open = live?.id === recording.id && live.state !== "stopped";
    recordings.set(recording.id, { ...recording, closed: !open });
  }
  show({ status: live });
  sync();
}

export function prepareRecordings(): Promise<void> {
  prepared ??= (async () => {
    recorder.onChange((status) => void follow(status));
    recorder.onTick((status) => void follow(status));
    AppState.addEventListener("change", (state) => {
      if (state === "active" && recordings.size > 0) {
        sync();
      }
    });
    await restore();
  })();
  return prepared;
}

async function ownerNow(): Promise<OwnerOutcome | "signed-out" | "offline"> {
  try {
    return await fetchOwner();
  } catch (error) {
    if (error instanceof SignedOut) {
      return "signed-out";
    }
    const [owner, person] = await Promise.all([knownOwner(), loadPerson()]);
    return owner && owner.email === person?.email ? { kind: "ready", owner } : "offline";
  }
}

export async function startRecording(
  meeting: RecordedMeeting = {},
  confirmed?: OwnerKey,
): Promise<StartOutcome> {
  if (!recorder.isSupported()) {
    return "unsupported";
  }
  if (!(await recorder.requestPermission())) {
    return "not-allowed";
  }
  if (confirmed) {
    await trustOwner(confirmed);
  }
  const outcome = await ownerNow();
  if (typeof outcome === "string") {
    return outcome;
  }
  if (outcome.kind === "changed") {
    return { changedKey: outcome.owner };
  }
  if (outcome.kind !== "ready") {
    return outcome.kind === "no-key" ? "no-key" : "failed";
  }
  return begin(outcome.owner, meeting);
}

async function begin(owner: OwnerKey, meeting: RecordedMeeting): Promise<StartOutcome> {
  const id = Crypto.randomUUID();
  const first = new Promise<RecorderStatus>((resolve) => {
    const subscription = recorder.onChange((status) => {
      if (status.id === id) {
        subscription.remove();
        resolve(status);
      }
    });
  });
  try {
    await recorder.start(id);
  } catch {
    return "failed";
  }
  const status = await first;
  if (status.state === "stopped") {
    await recorder.remove(id);
    return "failed";
  }
  toolCards?.end("zumzum").catch(() => undefined);
  const { startedAt, mime } = status;
  recordings.set(id, { ...newRecording({ id, startedAt, mime, ...meeting }, owner), refused: null });
  show({ status, delivered: null });
  await persist();
  sync();
  return "started";
}

export async function retryRecording(id: string): Promise<void> {
  await update(id, { refused: null, restarts: 0 });
  sync();
}

export async function discardRecording(id: string): Promise<void> {
  await forget(id);
  show({});
}

export const canRecord = () => isTool("zumzum") && recorder.isSupported();
export const pauseRecording = () => recorder.pause();
export const resumeRecording = () => recorder.resume();
export const stopRecording = () => recorder.stop();
export const recordingLevel = () => recorder.level();
